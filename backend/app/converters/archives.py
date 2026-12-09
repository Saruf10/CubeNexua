"""Archive conversion handlers."""

from __future__ import annotations

import shutil
import subprocess
import zipfile
from pathlib import Path

from ..engines import EngineUnavailable
from .base import ConversionContext, output_name


def rar_to_zip(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    tar_bin = shutil.which("tar")
    if not tar_bin:
        raise EngineUnavailable("Archive extraction requires bsdtar on this worker.")

    extract_dir = ctx.work_dir / "extracted"
    extract_dir.mkdir(parents=True, exist_ok=True)
    ctx.report(25, "Extracting RAR archive")
    result = subprocess.run(
        [tar_bin, "-xf", str(source), "-C", str(extract_dir)],
        capture_output=True,
        text=True,
        timeout=120,
    )
    if result.returncode != 0:
        detail = (result.stderr or result.stdout or "").strip().splitlines()
        reason = detail[-1] if detail else "RAR extraction failed"
        raise ValueError(f"Could not extract RAR archive: {reason}")

    files = [p for p in extract_dir.rglob("*") if p.is_file()]
    if not files:
        raise ValueError("The RAR archive is empty.")

    ctx.report(70, "Creating ZIP archive")
    destination = ctx.work_dir / output_name(source, "zip")
    with zipfile.ZipFile(destination, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        for file_path in files:
            rel = file_path.relative_to(extract_dir)
            if ".." in rel.parts or rel.is_absolute():
                continue
            archive.write(file_path, arcname=rel.as_posix())
    return ctx.publish(destination, output_name(source, "zip"))


__all__ = ["rar_to_zip"]
