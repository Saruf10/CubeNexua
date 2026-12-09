"""FastAPI application for CUBE Nexus."""

from __future__ import annotations

import json
import logging
import re
from contextlib import asynccontextmanager
from datetime import datetime, timezone

from fastapi import (
    Depends,
    FastAPI,
    File,
    Form,
    Header,
    HTTPException,
    Request,
    UploadFile,
)
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from sqlalchemy import func, select

from . import jobs, storage
from .config import settings
from .db import init_db, session_scope
from .engines import engine_status, tool_available
from .models import Job, utcnow
from .registry import CATEGORIES, TOOLS, TOOL_MAP, tool_payload
from .security import (
    RateLimiter,
    admin_authorized,
    bearer_token,
    client_identifier,
    decode_access_token,
    verify_download_token,
)
from .validation import ValidationError, check_pdf, validate_upload
from .worker import configure_logging

logger = logging.getLogger("cube_nexus.api")

API_VERSION = "1.0.0"
CLIENT_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]{8,80}$")
rate_limiter = RateLimiter(limit=settings.rate_limit_per_minute, window_seconds=60)


@asynccontextmanager
async def lifespan(app: FastAPI):
    configure_logging()
    init_db()
    from . import pipeline  # noqa: F401  (ensures converters import cleanly)
    from . import jobs as job_module

    with session_scope() as session:
        job_module.expire_jobs(session)
        job_module.requeue_stale(session, max(120, settings.conversion_timeout_seconds + 60))

    workers = []
    maintenance = None
    if settings.queue_mode.lower() == "embedded":
        from .worker import start_embedded_workers

        workers, maintenance = start_embedded_workers()
        logger.info("Embedded workers started: %s", len(workers))
    yield
    for worker in workers:
        worker.stop()
    if maintenance:
        maintenance.stop()


app = FastAPI(
    title="CUBE Nexus API",
    description="File conversion API for CUBE Nexus, CUBE IIT Madras.",
    version=API_VERSION,
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-Client-ID", "X-Admin-Key"],
    expose_headers=["Content-Disposition"],
)

NO_STORE = {"Cache-Control": "no-store"}


def _error(status: int, code: str, message: str) -> HTTPException:
    return HTTPException(status_code=status, detail={"code": code, "message": message})


class Identity:
    def __init__(self, owner_id: str | None, client_id: str | None) -> None:
        self.owner_id = owner_id
        self.client_id = client_id


def identity(
    authorization: str | None = Header(default=None),
    x_client_id: str | None = Header(default=None),
) -> Identity:
    owner_id = None
    token = bearer_token(authorization)
    if token:
        payload = decode_access_token(token)
        if payload:
            owner_id = str(payload.get("sub") or "") or None
    client_id = None
    if x_client_id and CLIENT_ID_PATTERN.match(x_client_id):
        client_id = x_client_id
    return Identity(owner_id=owner_id, client_id=client_id)


def require_admin(x_admin_key: str | None = Header(default=None)) -> None:
    if not admin_authorized(x_admin_key):
        raise _error(401, "admin_unauthorized", "A valid admin key is required.")


@app.exception_handler(ValidationError)
async def validation_error_handler(_request: Request, exc: ValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={"detail": {"code": exc.code, "message": exc.message}},
    )


@app.get("/api/health")
def health() -> dict:
    return {
        "status": "ok",
        "version": API_VERSION,
        "queue_mode": settings.queue_mode,
        "engines": engine_status(),
    }


@app.get("/api/config")
def public_config() -> dict:
    """Public, non-secret configuration for the frontend."""
    return {
        "version": API_VERSION,
        "queue_mode": settings.queue_mode,
        "engines": engine_status(),
        "limits": {
            "max_upload_mb": settings.max_upload_mb,
            "max_files": settings.max_files,
            "max_pdf_pages": settings.max_pdf_pages,
            "file_ttl_seconds": settings.file_ttl_seconds,
            "conversion_timeout_seconds": settings.conversion_timeout_seconds,
            "rate_limit_per_minute": settings.rate_limit_per_minute,
        },
        "auth": {"supabase": bool(settings.supabase_url)},
        "storage_backend": settings.storage_backend,
    }


@app.get("/api/tools")
def list_tools() -> dict:
    status = engine_status()
    payload = [
        tool_payload(tool, tool_available(tool.requires))
        for tool in TOOLS
    ]
    return {
        "tools": payload,
        "categories": list(CATEGORIES),
        "limits": {
            "max_upload_mb": settings.max_upload_mb,
            "max_files": settings.max_files,
            "file_ttl_seconds": settings.file_ttl_seconds,
            "conversion_timeout_seconds": settings.conversion_timeout_seconds,
        },
        "engines": status,
    }


def _read_limited(upload: UploadFile) -> bytes:
    limit = settings.max_upload_mb * 1024 * 1024
    chunks: list[bytes] = []
    total = 0
    while True:
        chunk = upload.file.read(1024 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > limit:
            raise ValidationError(
                "file_too_large",
                f"Each file must be {settings.max_upload_mb} MB or smaller.",
            )
        chunks.append(chunk)
    return b"".join(chunks)


def _parse_settings(raw: str) -> dict:
    if not raw or not raw.strip():
        return {}
    if len(raw) > 20_000:
        raise _error(422, "settings_too_large", "The conversion settings payload is too large.")
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise _error(422, "invalid_settings", "Conversion settings must be valid JSON.") from exc
    if not isinstance(parsed, dict):
        raise _error(422, "invalid_settings", "Conversion settings must be a JSON object.")
    return parsed


@app.post("/api/convert", status_code=201, response_model=None)
def create_conversion(
    request: Request,
    tool: str = Form(...),
    settings_raw: str = Form("{}", alias="settings"),
    files: list[UploadFile] = File(...),
    who: Identity = Depends(identity),
):
    spec = TOOL_MAP.get(tool)
    if spec is None:
        raise _error(404, "unknown_tool", "This conversion tool does not exist or is not implemented.")

    if not tool_available(spec.requires):
        raise _error(
            503,
            "engine_unavailable",
            "The engine required by this tool is not installed on the worker.",
        )

    forwarded = {key.lower(): value for key, value in request.headers.items()}
    rate_key = client_identifier(forwarded, request.client.host if request.client else None, settings.trust_proxy)
    allowed, remaining = rate_limiter.hit(f"convert:{rate_key}")
    if not allowed:
        raise _error(429, "rate_limited", "Too many conversions. Wait a minute and try again.")

    if not files:
        raise _error(422, "no_files", "Choose at least one file to convert.")
    if len(files) > spec.max_files:
        raise _error(
            422,
            "too_many_files",
            f"This tool accepts up to {spec.max_files} file{'s' if spec.max_files > 1 else ''} at once.",
        )

    job_settings = _parse_settings(settings_raw)
    allowed_extensions = set(spec.from_formats)

    with session_scope() as session:
        job = jobs.create_job(
            session,
            tool=tool,
            files=[],
            job_settings=job_settings,
            owner_id=who.owner_id,
            client_id=who.client_id,
        )
        job_id = job.id
        expires_at = job.expires_at

    entries: list[dict] = []
    try:
        storage.prepare_job_dirs(job_id)
        for upload in files:
            data = _read_limited(upload)
            validated = validate_upload(upload.filename or "upload", data, allowed_extensions)
            path = storage.save_input(job_id, validated.extension, data)
            if validated.extension == "pdf":
                check_pdf(path, allow_encrypted=(spec.slug == "unlock-pdf"))
            entries.append(
                {
                    "name": storage.display_name(upload.filename or "upload"),
                    "size": validated.size,
                    "type": validated.mime,
                    "path": str(path),
                    "extension": validated.extension,
                }
            )
    except ValidationError as exc:
        storage.remove_job_files(job_id)
        with session_scope() as session:
            row = session.get(Job, job_id)
            if row:
                session.delete(row)
        raise _error(422, exc.code, exc.message) from exc
    except HTTPException:
        storage.remove_job_files(job_id)
        with session_scope() as session:
            row = session.get(Job, job_id)
            if row:
                session.delete(row)
        raise
    except Exception as exc:  # noqa: BLE001
        storage.remove_job_files(job_id)
        logger.exception("Upload failed for job %s", job_id)
        raise _error(500, "upload_failed", "The upload could not be stored.") from exc

    with session_scope() as session:
        row = session.get(Job, job_id)
        if row is None:
            raise _error(500, "job_lost", "The conversion job could not be created.")
        row.input_files = entries
        row.expires_at = expires_at
        session.flush()
        payload = jobs.serialize_job(row)

    response = JSONResponse(status_code=201, content=payload, headers=NO_STORE)
    response.headers["X-RateLimit-Remaining"] = str(remaining)
    return response


@app.get("/api/jobs")
def list_jobs(limit: int = 50, who: Identity = Depends(identity)) -> dict:
    with session_scope() as session:
        rows = jobs.list_jobs(
            session,
            owner_id=who.owner_id,
            client_id=who.client_id,
            limit=limit,
        )
        return {"jobs": [jobs.serialize_job(row) for row in rows]}


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str, who: Identity = Depends(identity)) -> dict:
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None or job.deleted:
            raise _error(404, "not_found", "This conversion job does not exist or has expired.")
        if not jobs.access_allowed(
            job, owner_id=who.owner_id, client_id=who.client_id, token=None
        ):
            raise _error(404, "not_found", "This conversion job does not exist or has expired.")
        if job.expires_at <= utcnow() and job.status != "expired":
            storage.remove_job_files(job.id)
            job.status = "expired"
            job.output = None
            job.deleted = True
            session.flush()
        return jobs.serialize_job(job)


@app.delete("/api/jobs/{job_id}")
def delete_job(
    job_id: str,
    token: str | None = None,
    who: Identity = Depends(identity),
) -> dict:
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None:
            raise _error(404, "not_found", "This conversion job does not exist.")
        if not jobs.access_allowed(job, owner_id=who.owner_id, client_id=who.client_id, token=token):
            raise _error(404, "not_found", "This conversion job does not exist.")
        jobs.purge_job(session, job)
        return {"deleted": True, "id": job_id}


@app.get("/api/download/{job_id}")
def download(job_id: str, token: str | None = None, who: Identity = Depends(identity)):
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None or job.deleted:
            raise _error(404, "not_found", "This download link is no longer valid.")
        if not jobs.access_allowed(job, owner_id=who.owner_id, client_id=who.client_id, token=token):
            if token and not verify_download_token(job_id, token):
                raise _error(403, "invalid_token", "This download link is invalid or has expired.")
            raise _error(404, "not_found", "This download link is no longer valid.")
        if job.status != "completed" or not job.output:
            raise _error(409, "not_ready", "This conversion is not ready for download.")
        if job.expires_at <= utcnow():
            storage.remove_job_files(job.id)
            job.status = "expired"
            job.output = None
            job.deleted = True
            session.flush()
            raise _error(410, "expired", "This conversion has expired and its files were deleted.")

        path = job.output.get("path")
        filename = job.output.get("filename") or "download"
        mime = job.output.get("mime") or "application/octet-stream"

    from pathlib import Path

    if not path or not Path(path).exists():
        raise _error(410, "file_missing", "The output file was removed from storage.")

    return FileResponse(
        path,
        media_type=mime,
        filename=filename,
        headers={
            "Cache-Control": "no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@app.get("/api/admin/health")
def admin_health(_: None = Depends(require_admin)) -> dict:
    with session_scope() as session:
        queued = session.scalar(select(func.count(Job.id)).where(Job.status == "queued")) or 0
        processing = session.scalar(
            select(func.count(Job.id)).where(Job.status == "processing")
        ) or 0
    return {
        "status": "ok",
        "version": API_VERSION,
        "queue_mode": settings.queue_mode,
        "engines": engine_status(),
        "queue": {"queued": queued, "processing": processing},
        "storage": {
            "backend": settings.storage_backend,
            "bytes": storage.total_storage_bytes(),
            "disk_free_bytes": storage.disk_free_bytes(),
        },
    }


@app.get("/api/admin/stats")
def admin_stats(_: None = Depends(require_admin)) -> dict:
    today = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0, tzinfo=None)
    with session_scope() as session:
        total = session.scalar(select(func.count(Job.id))) or 0
        by_status = {
            status: count
            for status, count in session.execute(
                select(Job.status, func.count(Job.id)).group_by(Job.status)
            ).all()
        }
        completed_today = session.scalar(
            select(func.count(Job.id)).where(Job.status == "completed", Job.completed_at >= today)
        ) or 0
        failed_today = session.scalar(
            select(func.count(Job.id)).where(Job.status == "failed", Job.completed_at >= today)
        ) or 0
        active = session.scalar(
            select(func.count(Job.id)).where(Job.status == "processing")
        ) or 0
        top_tools = [
            {"tool": tool, "count": count}
            for tool, count in session.execute(
                select(Job.tool, func.count(Job.id))
                .group_by(Job.tool)
                .order_by(func.count(Job.id).desc())
                .limit(5)
            ).all()
        ]
        durations = session.execute(
            select(Job.started_at, Job.completed_at).where(
                Job.status == "completed",
                Job.started_at.is_not(None),
                Job.completed_at.is_not(None),
            )
        ).all()
        average = None
        if durations:
            seconds = [
                (completed - started).total_seconds()
                for started, completed in durations
                if completed and started
            ]
            if seconds:
                average = round(sum(seconds) / len(seconds), 2)

    return {
        "total_jobs": total,
        "by_status": by_status,
        "completed_today": completed_today,
        "failed_today": failed_today,
        "storage_bytes": storage.total_storage_bytes(),
        "average_processing_seconds": average,
        "top_tools": top_tools,
        "workers": {
            "queue_mode": settings.queue_mode,
            "active": active,
            "libreoffice": engine_status()["libreoffice"],
            "tesseract": engine_status()["tesseract"],
            "disk_free_bytes": storage.disk_free_bytes(),
        },
    }


@app.get("/api/admin/jobs")
def admin_jobs(limit: int = 100, _: None = Depends(require_admin)) -> dict:
    with session_scope() as session:
        rows = session.scalars(
            select(Job).order_by(Job.created_at.desc()).limit(max(1, min(limit, 500)))
        ).all()
        return {"jobs": [jobs.serialize_job(row) for row in rows]}


@app.post("/api/admin/jobs/{job_id}/expire")
def admin_expire(job_id: str, _: None = Depends(require_admin)) -> dict:
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None:
            raise _error(404, "not_found", "This conversion job does not exist.")
        jobs.purge_job(session, job)
        return {"expired": True, "id": job_id}


@app.get("/")
def root() -> dict:
    return {
        "name": "CUBE Nexus API",
        "version": API_VERSION,
        "docs": "/docs",
        "health": "/api/health",
        "tools": "/api/tools",
    }
