"""External engine discovery and helpers (LibreOffice, Tesseract)."""

from __future__ import annotations

import importlib.util
import os
import shutil
import subprocess
import tempfile
from pathlib import Path

from .config import settings


class EngineUnavailable(RuntimeError):
    """Raised when a required external engine is not installed."""


def python_module_available(name: str) -> bool:
    try:
        return importlib.util.find_spec(name) is not None
    except (ImportError, ValueError):
        return False


def libreoffice_available() -> bool:
    return settings.libreoffice_binary is not None


def tesseract_available() -> bool:
    return settings.tesseract_binary is not None


def ffmpeg_binary() -> str | None:
    found = shutil.which("ffmpeg")
    if found:
        return found
    try:
        import imageio_ffmpeg

        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and Path(exe).is_file():
            return exe
    except Exception:
        pass
    return None


def ffmpeg_available() -> bool:
    return ffmpeg_binary() is not None


def bsdtar_available() -> bool:
    return shutil.which("tar") is not None


def engine_status() -> dict[str, bool]:
    return {
        "libreoffice": libreoffice_available(),
        "tesseract": tesseract_available(),
        "ffmpeg": ffmpeg_available(),
        "bsdtar": bsdtar_available(),
        "pillow-heif": python_module_available("pillow_heif"),
        "svglib": python_module_available("svglib"),
        "odfpy": python_module_available("odf"),
        "xlrd": python_module_available("xlrd"),
        "striprtf": python_module_available("striprtf"),
        "pdfplumber": python_module_available("pdfplumber"),
        "markdown": python_module_available("markdown"),
        "vosk": python_module_available("vosk"),
    }


def tool_available(requires: tuple[str, ...]) -> bool:
    status = engine_status()
    return all(status.get(name, False) for name in requires)


def parse_pages(specification: object, total: int) -> list[int]:
    """Turn a page specification into a sorted list of zero-based indexes."""
    if total <= 0:
        return []
    if specification is None:
        return list(range(total))
    text = str(specification).strip().lower()
    if text in {"", "all", "*"}:
        return list(range(total))

    selected: set[int] = set()
    for chunk in text.replace(" ", "").split(","):
        if not chunk:
            continue
        if "-" in chunk:
            start_raw, _, end_raw = chunk.partition("-")
            try:
                start = int(start_raw) if start_raw else 1
                end = int(end_raw) if end_raw else total
            except ValueError:
                continue
            for page in range(start, end + 1):
                if 1 <= page <= total:
                    selected.add(page - 1)
        else:
            try:
                page = int(chunk)
            except ValueError:
                continue
            if 1 <= page <= total:
                selected.add(page - 1)
    return sorted(selected) or list(range(total))


def _libreoffice_profile_arg() -> str:
    profile = Path(tempfile.gettempdir()) / "cube-nexus-libreoffice"
    profile.mkdir(parents=True, exist_ok=True)
    return f"-env:UserInstallation={profile.as_uri()}"


def libreoffice_convert(
    source: Path,
    output_directory: Path,
    target: str,
    timeout: int | None = None,
) -> Path:
    """Convert a document with headless LibreOffice and return the output path."""
    binary = settings.libreoffice_binary
    if not binary:
        raise EngineUnavailable(
            "LibreOffice is not installed on this worker. Install it or use a tool with a built-in fallback."
        )
    output_directory.mkdir(parents=True, exist_ok=True)
    env = dict(os.environ)
    env.setdefault("HOME", tempfile.gettempdir())
    with tempfile.TemporaryDirectory(prefix="cube-nexus-lo-") as profile_dir:
        profile_arg = f"-env:UserInstallation={Path(profile_dir).as_uri()}"
        command = [
            binary,
            "--headless",
            "--norestore",
            "--nolockcheck",
            "--nodefault",
            "--nofirststartwizard",
            profile_arg,
            "--convert-to",
            target,
            "--outdir",
            str(output_directory),
            str(source),
        ]
        try:
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=timeout or settings.conversion_timeout_seconds,
                env=env,
            )
        except subprocess.TimeoutExpired as exc:
            raise EngineUnavailable("LibreOffice timed out while converting this document.") from exc

    candidates = sorted(
        output_directory.glob(f"{source.stem}.*"),
        key=lambda path: path.stat().st_mtime,
        reverse=True,
    )
    expected_suffix = f".{target.split(':')[0].lower()}"
    for candidate in candidates:
        if candidate.suffix.lower() == expected_suffix and candidate.stat().st_size > 0:
            return candidate

    if result.returncode != 0 or not candidates:
        detail = (result.stderr or result.stdout or "").strip().splitlines()
        reason = detail[-1] if detail else "no output was produced"
        raise RuntimeError(f"LibreOffice could not convert the document: {reason}")
    raise RuntimeError("LibreOffice finished without producing the expected output file.")


def ffmpeg_run(args: list[str], timeout: int | None = None) -> subprocess.CompletedProcess[str]:
    """Run an FFmpeg command and raise a clean error on failure."""
    binary = ffmpeg_binary()
    if not binary:
        raise EngineUnavailable("FFmpeg is not installed on this worker.")
    command = [binary, "-y", "-hide_banner", "-loglevel", "error", *args]
    try:
        result = subprocess.run(
            command,
            capture_output=True,
            text=True,
            timeout=timeout or settings.conversion_timeout_seconds,
        )
    except subprocess.TimeoutExpired as exc:
        raise EngineUnavailable("FFmpeg timed out while processing this media file.") from exc
    if result.returncode != 0:
        detail = (result.stderr or result.stdout or "").strip().splitlines()
        reason = detail[-1] if detail else "media conversion failed"
        raise ValueError(f"FFmpeg could not process the file: {reason}")
    return result
