"""Job persistence and lifecycle helpers shared by the API and workers."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from typing import Iterable

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from . import storage
from .config import settings
from .models import Job, utcnow
from .security import issue_download_token, verify_download_token


def _iso(value: datetime | None) -> str | None:
    if value is None:
        return None
    return value.replace(microsecond=0).isoformat() + "Z"


def _epoch(value: datetime) -> int:
    return int(value.replace(tzinfo=timezone.utc).timestamp())


def serialize_job(job: Job) -> dict:
    token = issue_download_token(job.id, _epoch(job.expires_at))
    output = None
    if job.output and job.status == "completed" and not job.deleted:
        output = {
            "filename": job.output.get("filename"),
            "size": job.output.get("size", 0),
            "mime": job.output.get("mime", "application/octet-stream"),
            "download_url": f"/api/download/{job.id}?token={token}",
            "expires_at": _iso(job.expires_at),
        }
    return {
        "id": job.id,
        "tool": job.tool,
        "status": job.status,
        "progress": round(float(job.progress or 0), 1),
        "message": job.message or "",
        "input_files": [
            {"name": entry.get("name"), "size": entry.get("size", 0), "type": entry.get("type", "")}
            for entry in (job.input_files or [])
        ],
        "output": output,
        "error": job.error,
        "settings": job.settings or {},
        "created_at": _iso(job.created_at),
        "updated_at": _iso(job.updated_at),
        "expires_at": _iso(job.expires_at),
        "download_token": token,
        "is_owner": True,
    }


def create_job(
    session: Session,
    *,
    tool: str,
    files: Iterable[dict],
    job_settings: dict,
    owner_id: str | None,
    client_id: str | None,
    ttl_seconds: int | None = None,
) -> Job:
    created = utcnow()
    job = Job(
        tool=tool,
        status="queued",
        progress=0.0,
        message="Queued for conversion",
        input_files=list(files),
        settings=job_settings,
        owner_id=owner_id,
        client_id=client_id,
        is_anonymous=owner_id is None,
        created_at=created,
        updated_at=created,
        expires_at=created + timedelta(seconds=ttl_seconds or settings.file_ttl_seconds),
    )
    session.add(job)
    session.flush()
    return job


def access_allowed(
    job: Job,
    *,
    owner_id: str | None,
    client_id: str | None,
    token: str | None,
) -> bool:
    if token and verify_download_token(job.id, token):
        return True
    if owner_id and job.owner_id and job.owner_id == owner_id:
        return True
    if client_id and job.client_id and job.client_id == client_id:
        return True
    return False


def list_jobs(
    session: Session,
    *,
    owner_id: str | None,
    client_id: str | None,
    limit: int = 50,
) -> list[Job]:
    statement = select(Job).where(Job.deleted.is_(False))
    if owner_id:
        statement = statement.where(Job.owner_id == owner_id)
    elif client_id:
        statement = statement.where(Job.client_id == client_id, Job.owner_id.is_(None))
    else:
        return []
    statement = statement.order_by(Job.created_at.desc()).limit(max(1, min(limit, 200)))
    return list(session.scalars(statement))


def claim_next(session: Session, worker_id: str) -> Job | None:
    """Atomically claim the oldest queued job for a worker."""
    statement = (
        select(Job.id)
        .where(Job.status == "queued", Job.deleted.is_(False))
        .order_by(Job.created_at.asc())
        .limit(1)
    )
    if session.bind and session.bind.dialect.name != "sqlite":
        statement = statement.with_for_update(skip_locked=True)
    job_id = session.scalar(statement)
    if not job_id:
        return None

    result = session.execute(
        update(Job)
        .where(Job.id == job_id, Job.status == "queued")
        .values(
            status="processing",
            progress=5.0,
            message="Preparing conversion",
            worker_id=worker_id,
            started_at=utcnow(),
            updated_at=utcnow(),
            attempts=Job.attempts + 1,
        )
    )
    if result.rowcount != 1:
        session.rollback()
        return None
    session.commit()
    return session.get(Job, job_id)


def set_progress(session: Session, job_id: str, progress: float, message: str | None = None) -> None:
    values = {"progress": max(0.0, min(99.0, float(progress))), "updated_at": utcnow()}
    if message:
        values["message"] = message[:255]
    session.execute(update(Job).where(Job.id == job_id).values(**values))
    session.commit()


def complete_job(
    session: Session,
    job_id: str,
    *,
    path: str,
    filename: str,
    mime: str,
    note: str | None = None,
) -> None:
    size = 0
    from pathlib import Path

    try:
        size = Path(path).stat().st_size
    except OSError:
        size = 0
    session.execute(
        update(Job)
        .where(Job.id == job_id)
        .values(
            status="completed",
            progress=100.0,
            message=note or "Conversion complete",
            output={"path": path, "filename": filename, "size": size, "mime": mime},
            error=None,
            completed_at=utcnow(),
            updated_at=utcnow(),
        )
    )
    session.commit()


def fail_job(session: Session, job_id: str, code: str, message: str) -> None:
    session.execute(
        update(Job)
        .where(Job.id == job_id)
        .values(
            status="failed",
            message=message[:255],
            error={"code": code, "message": message},
            completed_at=utcnow(),
            updated_at=utcnow(),
        )
    )
    session.commit()


def requeue_stale(session: Session, older_than_seconds: int) -> int:
    cutoff = utcnow() - timedelta(seconds=older_than_seconds)
    result = session.execute(
        update(Job)
        .where(Job.status == "processing", Job.started_at < cutoff)
        .values(status="queued", progress=0.0, message="Requeued after a worker timeout", updated_at=utcnow())
    )
    session.commit()
    return result.rowcount or 0


def expire_jobs(session: Session) -> int:
    """Delete files and mark jobs past their retention window as expired."""
    now = utcnow()
    statement = select(Job).where(
        Job.expires_at <= now,
        Job.status.in_(["queued", "processing", "completed", "failed"]),
    )
    expired = list(session.scalars(statement))
    for job in expired:
        storage.remove_job_files(job.id)
        job.status = "expired"
        job.output = None
        job.message = "Expired and deleted"
        job.progress = 0.0
        job.deleted = True
        job.updated_at = now
    session.commit()
    return len(expired)


def purge_job(session: Session, job: Job) -> None:
    storage.remove_job_files(job.id)
    job.output = None
    job.deleted = True
    job.status = "expired"
    job.message = "Deleted by the owner"
    job.updated_at = utcnow()
    session.commit()
