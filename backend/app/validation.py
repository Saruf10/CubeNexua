"""Upload validation: signatures, archive safety and document sanity checks."""

from __future__ import annotations

import io
import zipfile
from dataclasses import dataclass
from pathlib import Path

from .config import settings

ZIP_MAGIC = b"PK\x03\x04"
OLE_MAGIC = b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1"
PDF_MAGIC = b"%PDF-"

# Upper bounds for compressed Office/ODF containers.
MAX_ARCHIVE_ENTRIES = 5_000
MAX_ARCHIVE_UNCOMPRESSED = 1_000 * 1024 * 1024  # 1 GiB
MAX_COMPRESSION_RATIO = 200


class ValidationError(Exception):
    def __init__(self, code: str, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class ValidatedUpload:
    filename: str
    extension: str
    size: int
    mime: str


def _starts_with(data: bytes, prefix: bytes) -> bool:
    return data[: len(prefix)] == prefix


def _is_text_like(data: bytes) -> bool:
    sample = data[:4096]
    if b"\x00" in sample:
        return False
    try:
        sample.decode("utf-8")
        return True
    except UnicodeDecodeError:
        try:
            sample.decode("latin-1")
            return True
        except UnicodeDecodeError:  # pragma: no cover - latin-1 never fails
            return False


def _detect_ftyp(data: bytes, declared: str) -> str | None:
    if len(data) < 12 or data[4:8] != b"ftyp":
        return None
    brand = data[8:12]
    if brand in {
        b"heic",
        b"heix",
        b"hevc",
        b"hevx",
        b"mif1",
        b"msf1",
        b"heim",
        b"heis",
        b"hevm",
        b"hevs",
    }:
        return "heic"
    if brand in {b"avif", b"avis"}:
        return "avif"
    if brand == b"qt  ":
        return "mov"
    if brand in {b"M4A ", b"M4B ", b"M4P "}:
        return "m4a"
    if brand in {b"isom", b"iso2", b"mp41", b"mp42", b"avc1", b"mp71", b"f4v ", b"dash", b"MSNV"}:
        if declared in {"mov", "m4a"}:
            return declared
        return "mp4"
    return None


def _detect_zip_kind(data: bytes) -> str | None:
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            names = set(archive.namelist())
            if "mimetype" in names:
                try:
                    mimetype = archive.read("mimetype").decode("utf-8", "ignore").strip()
                except (KeyError, RuntimeError):
                    mimetype = ""
                if mimetype == "application/vnd.oasis.opendocument.text":
                    return "odt"
                if mimetype == "application/vnd.oasis.opendocument.spreadsheet":
                    return "ods"
                if mimetype == "application/vnd.oasis.opendocument.presentation":
                    return "odp"
                if mimetype == "application/epub+zip":
                    return "epub"
            if "[Content_Types].xml" in names:
                if any(name.startswith("word/") for name in names):
                    return "docx"
                if any(name.startswith("xl/") for name in names):
                    return "xlsx"
                if any(name.startswith("ppt/") for name in names):
                    return "pptx"
    except (zipfile.BadZipFile, RuntimeError, OSError):
        return None
    return None


def inspect_archive(data: bytes) -> None:
    """Reject archive bombs and path-traversal entries in Office/ODF files."""
    try:
        with zipfile.ZipFile(io.BytesIO(data)) as archive:
            infos = archive.infolist()
            if len(infos) > MAX_ARCHIVE_ENTRIES:
                raise ValidationError(
                    "archive_too_complex",
                    "The document contains too many internal entries to process safely.",
                )
            total_uncompressed = 0
            for info in infos:
                name = info.filename
                if name.startswith("/") or ".." in Path(name).parts:
                    raise ValidationError(
                        "unsafe_archive",
                        "The document contains an unsafe internal path and was rejected.",
                    )
                total_uncompressed += info.file_size
                if total_uncompressed > MAX_ARCHIVE_UNCOMPRESSED:
                    raise ValidationError(
                        "archive_bomb",
                        "The document expands to an unsafe size and was rejected.",
                    )
                if (
                    info.compress_size > 0
                    and info.file_size > 5 * 1024 * 1024
                    and info.file_size / info.compress_size > MAX_COMPRESSION_RATIO
                ):
                    raise ValidationError(
                        "archive_bomb",
                        "The document has a suspicious compression ratio and was rejected.",
                    )
    except zipfile.BadZipFile as exc:
        raise ValidationError("corrupt_document", "The document is not a valid ZIP container.") from exc


def detect_extension(data: bytes, filename: str) -> str:
    """Return the extension implied by the actual file content."""
    declared = Path(filename).suffix.lower().lstrip(".")

    if _starts_with(data, PDF_MAGIC):
        return "pdf"
    if _starts_with(data, b"\xff\xd8\xff"):
        return "jpg"
    if _starts_with(data, b"\x89PNG\r\n\x1a\n"):
        return "png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    if data[:4] == b"RIFF" and data[8:12] == b"WAVE":
        return "wav"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return "gif"
    ftyp_kind = _detect_ftyp(data, declared)
    if ftyp_kind:
        return ftyp_kind
    if data[:4] == b"II*\x00" or data[:4] == b"MM\x00*":
        return "tiff"
    if _starts_with(data, b"\x00\x00\x01\x00"):
        return "ico"
    if _starts_with(data, b"fLaC"):
        return "flac"
    if _starts_with(data, b"ID3") or (len(data) >= 2 and data[0] == 0xFF and (data[1] & 0xE0) == 0xE0):
        return "mp3"
    if _starts_with(data, b"Rar!\x1a\x07"):
        return "rar"
    if _starts_with(data, b"\x1aE\xdf\xa3"):
        return "webm"
    if _starts_with(data, OLE_MAGIC):
        if declared in {"xls", "doc", "ppt"}:
            return declared
        raise ValidationError(
            "unsupported_binary",
            "Legacy binary Office files must be sent to a supported legacy tool.",
        )

    stripped = data.lstrip()
    if stripped[:5].lower() == b"<?xml" or stripped[:4].lower() == b"<svg":
        head = data[:2048].decode("utf-8", "ignore").lower()
        if "<svg" in head:
            return "svg"
        if declared == "xml" or stripped[:5].lower() == b"<?xml":
            return "xml"
    if data[:5].lower() == b"{\\rtf":
        return "rtf"

    if _starts_with(data, ZIP_MAGIC):
        kind = _detect_zip_kind(data)
        if kind:
            inspect_archive(data)
            return kind
        raise ValidationError(
            "unsupported_archive",
            "This ZIP container is not a recognised Office or OpenDocument file.",
        )

    # Text formats have no magic number; trust the declaration only for known
    # text extensions, and still require the content to look like text.
    if declared in {"txt", "csv", "html", "htm", "md", "rtf", "svg", "json", "xml"}:
        if _is_text_like(data):
            return declared
        raise ValidationError(
            "corrupt_document",
            "The file does not contain readable text.",
        )

    raise ValidationError(
        "unsupported_type",
        "The file type could not be verified from its contents.",
    )


def check_pdf(path: Path, *, allow_encrypted: bool = False) -> int:
    """Validate a PDF and return its page count."""
    import fitz  # PyMuPDF

    try:
        document = fitz.open(path)
    except Exception as exc:
        raise ValidationError("corrupt_document", "The PDF could not be opened.") from exc
    try:
        if (document.needs_pass or document.is_encrypted) and not allow_encrypted:
            raise ValidationError(
                "password_protected",
                "This PDF is password protected. Remove the password before uploading.",
            )
        pages = document.page_count
        if pages == 0 and not (allow_encrypted and document.is_encrypted):
            raise ValidationError("empty_document", "The PDF does not contain any pages.")
        if pages > settings.max_pdf_pages:
            raise ValidationError(
                "too_many_pages",
                f"The PDF has {pages} pages; the limit is {settings.max_pdf_pages}.",
            )
        return pages
    finally:
        document.close()


def validate_upload(filename: str, data: bytes, allowed: set[str]) -> ValidatedUpload:
    if not data:
        raise ValidationError("empty_file", "The uploaded file is empty.")
    if len(data) > settings.max_upload_mb * 1024 * 1024:
        raise ValidationError(
            "file_too_large",
            f"Each file must be {settings.max_upload_mb} MB or smaller.",
        )
    if not filename or len(filename) > 255:
        raise ValidationError("invalid_filename", "The uploaded file name is invalid.")

    extension = detect_extension(data, filename)
    if extension == "jpeg":
        extension = "jpg"
    if extension == "heif":
        extension = "heic"
    if extension == "htm":
        extension = "html"

    # Accept a couple of harmless aliases.
    aliases = {"jpeg": "jpg", "heif": "heic", "htm": "html"}
    normalized_allowed = {aliases.get(item, item) for item in allowed}
    if extension not in normalized_allowed:
        expected = ", ".join(sorted(item.upper() for item in normalized_allowed))
        raise ValidationError(
            "wrong_file_type",
            f"This tool expects {expected}; the uploaded file appears to be {extension.upper()}.",
        )

    mime = {
        "pdf": "application/pdf",
        "jpg": "image/jpeg",
        "png": "image/png",
        "webp": "image/webp",
        "heic": "image/heic",
        "gif": "image/gif",
        "svg": "image/svg+xml",
        "tiff": "image/tiff",
        "avif": "image/avif",
        "ico": "image/x-icon",
        "mp4": "video/mp4",
        "mov": "video/quicktime",
        "webm": "video/webm",
        "mp3": "audio/mpeg",
        "wav": "audio/wav",
        "flac": "audio/flac",
        "m4a": "audio/mp4",
        "epub": "application/epub+zip",
        "rar": "application/vnd.rar",
        "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        "odt": "application/vnd.oasis.opendocument.text",
        "ods": "application/vnd.oasis.opendocument.spreadsheet",
        "odp": "application/vnd.oasis.opendocument.presentation",
        "doc": "application/msword",
        "xls": "application/vnd.ms-excel",
        "ppt": "application/vnd.ms-powerpoint",
        "csv": "text/csv",
        "txt": "text/plain",
        "html": "text/html",
        "md": "text/markdown",
        "json": "application/json",
        "xml": "application/xml",
        "rtf": "application/rtf",
    }.get(extension, "application/octet-stream")

    return ValidatedUpload(filename=filename, extension=extension, size=len(data), mime=mime)


OUTPUT_MIME = {
    "pdf": "application/pdf",
    "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    "odt": "application/vnd.oasis.opendocument.text",
    "ods": "application/vnd.oasis.opendocument.spreadsheet",
    "odp": "application/vnd.oasis.opendocument.presentation",
    "rtf": "application/rtf",
    "jpg": "image/jpeg",
    "png": "image/png",
    "webp": "image/webp",
    "gif": "image/gif",
    "ico": "image/x-icon",
    "svg": "image/svg+xml",
    "csv": "text/csv",
    "txt": "text/plain",
    "html": "text/html",
    "md": "text/markdown",
    "json": "application/json",
    "xml": "application/xml",
    "epub": "application/epub+zip",
    "mp4": "video/mp4",
    "mov": "video/quicktime",
    "webm": "video/webm",
    "mp3": "audio/mpeg",
    "wav": "audio/wav",
    "flac": "audio/flac",
    "zip": "application/zip",
}


def output_mime(extension: str) -> str:
    return OUTPUT_MIME.get(extension.lstrip(".").lower(), "application/octet-stream")


def check_output(path: Path, expected: set[str]) -> str:
    """Validate a generated file and return its extension.

    A job must never offer a download the platform cannot open, so every
    output is verified with a format-aware check before it is marked complete.
    """
    import fitz

    if not path.exists():
        raise ValidationError("missing_output", "The converter did not produce an output file.")
    size = path.stat().st_size
    if size == 0:
        raise ValidationError("empty_output", "The converter produced an empty file.")

    suffix = path.suffix.lower().lstrip(".")
    if suffix not in {item.lstrip(".").lower() for item in expected}:
        raise ValidationError(
            "wrong_output_type",
            f"The converter produced {suffix.upper()} instead of the expected format.",
        )

    if suffix == "pdf":
        try:
            document = fitz.open(path)
        except Exception as exc:
            raise ValidationError("invalid_output", "The generated PDF could not be opened.") from exc
        try:
            if document.page_count == 0:
                raise ValidationError("invalid_output", "The generated PDF has no pages.")
        finally:
            document.close()
        return suffix

    if suffix in {"docx", "xlsx", "pptx"}:
        try:
            with zipfile.ZipFile(path) as archive:
                names = archive.namelist()
                if "[Content_Types].xml" not in names or not names:
                    raise ValidationError(
                        "invalid_output",
                        "The generated Office file is missing its content types.",
                    )
                if archive.testzip() is not None:
                    raise ValidationError("invalid_output", "The generated Office file is corrupt.")
        except zipfile.BadZipFile as exc:
            raise ValidationError("invalid_output", "The generated Office file is not a valid package.") from exc
        return suffix

    if suffix in {"jpg", "png", "webp", "gif", "ico"}:
        from PIL import Image

        try:
            with Image.open(path) as image:
                image.verify()
        except Exception as exc:
            raise ValidationError("invalid_output", "The generated image could not be decoded.") from exc
        return suffix

    if suffix in {"odt", "ods", "odp", "epub"}:
        try:
            with zipfile.ZipFile(path) as archive:
                if archive.testzip() is not None or not archive.namelist():
                    raise ValidationError("invalid_output", f"The generated {suffix.upper()} package is invalid.")
        except zipfile.BadZipFile as exc:
            raise ValidationError("invalid_output", f"The generated {suffix.upper()} file is not a valid package.") from exc
        return suffix

    if suffix == "zip":
        try:
            with zipfile.ZipFile(path) as archive:
                if archive.testzip() is not None:
                    raise ValidationError("invalid_output", "The generated ZIP archive is corrupt.")
                if not archive.namelist():
                    raise ValidationError("invalid_output", "The generated ZIP archive is empty.")
        except zipfile.BadZipFile as exc:
            raise ValidationError("invalid_output", "The generated ZIP archive is invalid.") from exc
        return suffix

    head = path.read_bytes()[:4096]
    if suffix == "svg":
        lowered = head.lower()
        if b"<svg" not in lowered and not lowered.startswith(b"<?xml"):
            raise ValidationError("invalid_output", "The generated SVG is invalid.")
        return suffix
    if suffix == "json":
        import json

        try:
            json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:
            raise ValidationError("invalid_output", "The generated JSON is not valid.") from exc
        return suffix
    if suffix == "xml":
        import xml.etree.ElementTree as ET

        try:
            ET.fromstring(path.read_text(encoding="utf-8"))
        except Exception as exc:
            raise ValidationError("invalid_output", "The generated XML is not valid.") from exc
        return suffix
    if suffix in {"csv", "txt", "html", "md", "rtf"}:
        if not head.strip():
            raise ValidationError("invalid_output", "The generated text output is empty.")
        return suffix
    if suffix == "wav" and not (head[:4] == b"RIFF" and head[8:12] == b"WAVE"):
        raise ValidationError("invalid_output", "The generated WAV header is invalid.")
    if suffix == "flac" and not head.startswith(b"fLaC"):
        raise ValidationError("invalid_output", "The generated FLAC header is invalid.")
    if suffix == "webm" and not head.startswith(b"\x1aE\xdf\xa3"):
        raise ValidationError("invalid_output", "The generated WebM header is invalid.")

    return suffix
