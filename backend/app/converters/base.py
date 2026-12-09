"""Shared helpers for conversion handlers."""

from __future__ import annotations

import shutil
import zipfile
from dataclasses import dataclass, field
from pathlib import Path
from typing import Callable

from .. import storage

ProgressFn = Callable[[float, str], None]


@dataclass
class ConversionContext:
    job_id: str
    settings: dict
    work_dir: Path
    output_dir: Path
    progress: ProgressFn
    notes: list[str] = field(default_factory=list)

    def option(self, key: str, default=None):
        value = (self.settings or {}).get(key, default)
        return default if value in (None, "") else value

    def int_option(self, key: str, default: int) -> int:
        try:
            return int(float(self.option(key, default)))
        except (TypeError, ValueError):
            return default

    def bool_option(self, key: str, default: bool) -> bool:
        value = self.option(key, default)
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            return value.strip().lower() in {"1", "true", "yes", "on"}
        return bool(value)

    def report(self, value: float, message: str) -> None:
        try:
            self.progress(max(0.0, min(99.0, value)), message)
        except Exception:  # pragma: no cover - progress must never break a job
            pass

    def publish(self, source: Path, filename: str) -> Path:
        destination = self.output_dir / storage.display_name(filename)
        if source.resolve() != destination.resolve():
            shutil.move(str(source), str(destination))
        return destination

    def publish_bytes(self, data: bytes, filename: str) -> Path:
        destination = self.output_dir / storage.display_name(filename)
        destination.write_bytes(data)
        return destination

    def publish_zip(self, entries: list[tuple[str, Path]], filename: str) -> Path:
        archive_path = self.output_dir / storage.display_name(filename)
        with zipfile.ZipFile(archive_path, "w", compression=zipfile.ZIP_DEFLATED) as archive:
            for arcname, path in entries:
                archive.write(path, arcname=arcname)
        return archive_path


def output_name(source: Path, extension: str) -> str:
    return f"{source.stem}.{extension.lstrip('.')}"


def merged_name(source: Path, extension: str, count: int) -> str:
    suffix = extension.lstrip(".")
    if count > 1:
        return f"{source.stem}-and-{count - 1}-more.{suffix}"
    return f"{source.stem}.{suffix}"


def human_size(size: int) -> str:
    units = ["B", "KB", "MB", "GB"]
    value = float(size)
    for unit in units:
        if value < 1024 or unit == units[-1]:
            return f"{value:.0f} {unit}" if unit == "B" else f"{value:.1f} {unit}"
        value /= 1024
    return f"{size} B"
