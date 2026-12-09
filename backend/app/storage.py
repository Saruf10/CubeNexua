"""Private temporary storage for uploads and generated outputs."""

from __future__ import annotations

import re
import shutil
import uuid
from pathlib import Path

from .config import settings


def _safe_segment(value: str) -> str:
    cleaned = re.sub(r"[^a-zA-Z0-9._-]+", "_", value).strip("._-")
    return cleaned[:80] or "file"


def display_name(filename: str) -> str:
    """Return a safe, human-readable filename for a download."""
    base = Path(filename.replace("\\", "/")).name
    stem = _safe_segment(Path(base).stem) if base else "output"
    suffix = Path(base).suffix.lower() if base else ""
    return f"{stem}{suffix}"


def job_dir(job_id: str) -> Path:
    return settings.storage_dir / job_id


def input_dir(job_id: str) -> Path:
    return job_dir(job_id) / "input"


def output_dir(job_id: str) -> Path:
    return job_dir(job_id) / "output"


def work_dir(job_id: str) -> Path:
    return job_dir(job_id) / "work"


def prepare_job_dirs(job_id: str) -> None:
    for directory in (input_dir(job_id), output_dir(job_id), work_dir(job_id)):
        directory.mkdir(parents=True, exist_ok=True)


def save_input(job_id: str, extension: str, data: bytes) -> Path:
    directory = input_dir(job_id)
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / f"{uuid.uuid4().hex}.{extension}"
    target.write_bytes(data)
    return target


def write_placeholder_input(job_id: str, extension: str) -> Path:
    """Used by tests and adapters that stream instead of buffering memory."""
    directory = input_dir(job_id)
    directory.mkdir(parents=True, exist_ok=True)
    target = directory / f"{uuid.uuid4().hex}.{extension}"
    target.touch()
    return target


def output_path(job_id: str, filename: str) -> Path:
    directory = output_dir(job_id)
    directory.mkdir(parents=True, exist_ok=True)
    return directory / display_name(filename)


def remove_job_files(job_id: str) -> None:
    directory = job_dir(job_id)
    if directory.exists():
        shutil.rmtree(directory, ignore_errors=True)


def remove_path(path: str | Path | None) -> None:
    if not path:
        return
    try:
        Path(path).unlink(missing_ok=True)
    except OSError:
        pass


def total_storage_bytes() -> int:
    total = 0
    for directory in (settings.input_dir, settings.output_dir, settings.work_dir):
        if not directory.exists():
            continue
        for path in directory.rglob("*"):
            if path.is_file():
                try:
                    total += path.stat().st_size
                except OSError:
                    continue
    return total


def disk_free_bytes() -> int | None:
    try:
        return shutil.disk_usage(settings.storage_dir).free
    except OSError:
        return None
