"""Archive conversion handlers (RAR -> ZIP)."""

from __future__ import annotations

import os
import shutil
import subprocess
from pathlib import Path

from ..config import settings
from ..engines import EngineUnavailable
from .base import ConversionContext, output_name


def rar_to_zip(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    tar_bin = shutil.which("tar")
    if not tar_bin:
        raise EngineUnavailable("bsdtar is not available on this worker to extract RAR archives.")

    extract_dir = ctx.work_dir / "extracted"
    extract_dir.mkdir(parents=True, exist_ok=True)
    ctx.report(25, "Extracting RAR archive")
    try:
        result = subprocess.run(
            [tar_bin, "-xf", str(source), "-C", str(extract_dir)],
            capture_output=True,
            text=True,
            timeout=settings.conversion_timeout_seconds,
        )
    except subprocess.TimeoutExpired as exc:
        raise EngineUnavailable("Archive extraction timed out.") from exc

    if result.returncode != 0:
        detail = (result.stderr or result.stdout or "").strip().splitlines()
        reason = detail[-1] if detail else "unable to extract RAR archive"
        raise ValueError(f"Could not extract RAR archive: {reason}")

    entries: list[tuple[str, Path]] = []
    root_resolved = extract_dir.resolve()
    for item in sorted(extract_dir.rglob("*")):
        if item.is_symlink() or not item.is_file():
            continue
        resolved = item.resolve()
        try:
            rel = resolved.relative_to(root_resolved)
        except ValueError:
            continue
        stat = resolved.stat()
        if stat.st_mtime < 315619200:
            os.utime(resolved, (315619200, 315619200))
        entries.append((rel.as_posix(), resolved))

    if not entries:
        raise ValueError("The RAR archive did not contain any extractable files.")

    ctx.report(75, "Packing ZIP archive")
    return ctx.publish_zip(entries, output_name(source, "zip"))


__all__ = ["rar_to_zip"]
