"""The conversion pipeline that executes a claimed job."""

from __future__ import annotations

import logging
import threading
from concurrent.futures import ThreadPoolExecutor
from functools import partial
from pathlib import Path

from . import jobs, storage
from .config import settings
from .converters import HANDLERS
from .converters.base import ConversionContext
from .db import session_scope
from .engines import EngineUnavailable
from .models import Job
from .registry import TOOL_MAP
from .validation import ValidationError, check_output, output_mime

logger = logging.getLogger("cube_nexus.pipeline")


def _progress_writer(job_id: str, last: dict) -> callable:
    def report(value: float, message: str) -> None:
        rounded = round(float(value))
        if rounded <= last.get("value", -1):
            return
        last["value"] = rounded
        with session_scope() as session:
            jobs.set_progress(session, job_id, rounded, message)
    return report


def execute_job(job_id: str) -> None:
    """Run one claimed job to completion, updating its persisted state."""
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None or job.status != "processing":
            return
        tool_slug = job.tool
        job_settings = dict(job.settings or {})
        input_entries = list(job.input_files or [])

    spec = TOOL_MAP.get(tool_slug)
    if spec is None:
        _fail(job_id, "unknown_tool", "This tool is not available on the worker.")
        return

    handler = HANDLERS.get(spec.handler)
    if handler is None:
        _fail(job_id, "engine_unavailable", "The conversion engine for this tool is not installed.")
        return

    input_paths = [Path(entry.get("path", "")) for entry in input_entries]
    if not input_paths or any(not path.exists() for path in input_paths):
        _fail(job_id, "input_missing", "The uploaded file is no longer available. Please upload it again.")
        return

    context = ConversionContext(
        job_id=job_id,
        settings=job_settings,
        work_dir=storage.work_dir(job_id),
        output_dir=storage.output_dir(job_id),
        progress=_progress_writer(job_id, {}),
    )
    storage.prepare_job_dirs(job_id)

    expected = {spec.to, *(entry["value"] for entry in spec.outputs), "zip"}
    timeout = max(15, settings.conversion_timeout_seconds)
    executor = ThreadPoolExecutor(max_workers=1, thread_name_prefix=f"convert-{job_id[:6]}")
    try:
        future = executor.submit(partial(handler, input_paths, context))
        result = future.result(timeout=timeout)
    except TimeoutError:
        _fail(job_id, "timeout", "The conversion exceeded the time limit and was stopped.")
        executor.shutdown(wait=False, cancel_futures=True)
        return
    except EngineUnavailable as error:
        _fail(job_id, "engine_unavailable", str(error))
        executor.shutdown(wait=False, cancel_futures=True)
        return
    except ValidationError as error:
        _fail(job_id, error.code, error.message)
        executor.shutdown(wait=False, cancel_futures=True)
        return
    except ValueError as error:
        _fail(job_id, "conversion_failed", str(error))
        executor.shutdown(wait=False, cancel_futures=True)
        return
    except Exception as error:  # noqa: BLE001 - surfaced to the client with a stable code
        logger.exception("Job %s failed during conversion", job_id)
        _fail(job_id, "internal_error", f"The conversion engine reported an unexpected error: {error}")
        executor.shutdown(wait=False, cancel_futures=True)
        return
    else:
        executor.shutdown(wait=True)

    if not isinstance(result, (str, Path)):
        _fail(job_id, "missing_output", "The converter did not return an output file.")
        return

    output_path = Path(result)
    try:
        extension = check_output(output_path, expected)
    except ValidationError as error:
        _fail(job_id, error.code, error.message)
        return

    note = " ".join(context.notes) if context.notes else None
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None:
            return
        if job.deleted or job.status != "processing":
            storage.remove_job_files(job_id)
            return
        jobs.complete_job(
            session,
            job_id,
            path=str(output_path),
            filename=output_path.name,
            mime=output_mime(extension),
            note=note,
        )


def _fail(job_id: str, code: str, message: str) -> None:
    logger.info("Job %s failed (%s): %s", job_id, code, message)
    with session_scope() as session:
        job = session.get(Job, job_id)
        if job is None:
            return
        if job.status in {"completed", "expired"}:
            return
        jobs.fail_job(session, job_id, code, message)


def run_in_thread(job_id: str) -> threading.Thread:
    thread = threading.Thread(target=execute_job, args=(job_id,), daemon=True)
    thread.start()
    return thread
