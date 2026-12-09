"""Pytest fixtures: isolated storage, database and sample files."""

from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest

TEMP_ROOT = Path(tempfile.mkdtemp(prefix="cube-nexus-tests-"))
STORAGE = TEMP_ROOT / "storage"
DATABASE = TEMP_ROOT / "test.db"

os.environ.update(
    {
        "ENVIRONMENT": "test",
        "DATABASE_URL": f"sqlite:///{DATABASE.as_posix()}",
        "STORAGE_DIR": str(STORAGE),
        "QUEUE_MODE": "external",
        "WORKER_COUNT": "1",
        "DOWNLOAD_SECRET": "test-download-secret-value",
        "ADMIN_API_KEY": "test-admin-key",
        "RATE_LIMIT_PER_MINUTE": "10000",
        "LOG_LEVEL": "WARNING",
        "MAX_UPLOAD_MB": "20",
        "FILE_TTL_SECONDS": "3600",
    }
)


@pytest.fixture(scope="session")
def sample_dir() -> Path:
    directory = TEMP_ROOT / "samples"
    directory.mkdir(parents=True, exist_ok=True)
    return directory


def _make_pdf(path: Path) -> Path:
    from reportlab.lib.pagesizes import A4
    from reportlab.pdfgen import canvas

    pdf = canvas.Canvas(str(path), pagesize=A4)
    for page in range(2):
        pdf.setFont("Helvetica-Bold", 18)
        pdf.drawString(60, 780, f"CUBE Nexus sample page {page + 1}")
        pdf.setFont("Helvetica", 11)
        pdf.drawString(60, 740, "This document is generated for automated conversion tests.")
        pdf.drawString(60, 720, "It contains two pages, headings and body text.")
        pdf.line(60, 690, 540, 690)
        pdf.drawString(60, 670, "Name        Value        Notes")
        pdf.drawString(60, 650, "Alpha       10           first row")
        pdf.drawString(60, 630, "Beta        20           second row")
        pdf.showPage()
    pdf.save()
    return path


def _make_docx(path: Path) -> Path:
    from docx import Document
    from docx.shared import Inches

    document = Document()
    document.add_heading("CUBE Nexus sample document", level=1)
    document.add_paragraph(
        "This Word document is generated for automated conversion tests. "
        "It includes a heading, body text, a table and a picture."
    )
    table = document.add_table(rows=3, cols=3)
    table.style = "Table Grid"
    for column, value in enumerate(["Item", "Quantity", "Notes"]):
        table.cell(0, column).text = value
    table.cell(1, 0).text = "Alpha"
    table.cell(1, 1).text = "10"
    table.cell(1, 2).text = "first"
    table.cell(2, 0).text = "Beta"
    table.cell(2, 1).text = "20"
    table.cell(2, 2).text = "second"

    from PIL import Image

    image_path = path.with_suffix(".png")
    Image.new("RGB", (240, 120), (26, 75, 102)).save(image_path)
    document.add_picture(str(image_path), width=Inches(2.4))
    document.save(path)
    return path


def _make_xlsx(path: Path) -> Path:
    from openpyxl import Workbook
    from openpyxl.styles import Font

    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Data"
    rows = [
        ["Item", "Quantity", "Unit price"],
        ["Alpha", 10, 2.5],
        ["Beta", 20, 3.75],
        ["Gamma", 5, 10],
    ]
    for row in rows:
        sheet.append(row)
    for cell in sheet[1]:
        cell.font = Font(bold=True)
    second = workbook.create_sheet("Notes")
    second["A1"] = "Second worksheet for export tests"
    workbook.save(path)
    return path


def _make_pptx(path: Path) -> Path:
    from pptx import Presentation
    from pptx.util import Inches

    presentation = Presentation()
    slide = presentation.slides.add_slide(presentation.slide_layouts[5])
    slide.shapes.title.text = "CUBE Nexus sample deck"
    textbox = slide.shapes.add_textbox(Inches(0.6), Inches(1.8), Inches(8), Inches(2))
    textbox.text_frame.text = "First bullet line\nSecond bullet line"
    second = presentation.slides.add_slide(presentation.slide_layouts[6])
    box = second.shapes.add_textbox(Inches(0.8), Inches(1.0), Inches(8), Inches(2))
    box.text_frame.text = "Second slide content"
    presentation.save(path)
    return path


def _make_odt(path: Path) -> Path:
    from odf.opendocument import OpenDocumentText
    from odf.text import H, P

    document = OpenDocumentText()
    document.text.addElement(H(outlinelevel=1, text="CUBE Nexus sample ODT"))
    document.text.addElement(P(text="OpenDocument text generated for conversion tests."))
    document.save(str(path))
    return path


def _make_rtf(path: Path) -> Path:
    content = (
        r"{\rtf1\ansi\deff0{\fonttbl{\f0 Helvetica;}}"
        r"\f0\fs24 CUBE Nexus RTF sample\par "
        r"This rich text document is generated for conversion tests.\par"
        r"}"
    )
    path.write_text(content, encoding="ascii")
    return path


def _make_html(path: Path) -> Path:
    path.write_text(
        """<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>Sample</title></head>
<body>
  <h1>CUBE Nexus sample HTML</h1>
  <p>This paragraph includes <strong>bold</strong> and <em>italic</em> text.</p>
  <ul><li>First item</li><li>Second item</li></ul>
  <table><tr><th>Item</th><th>Qty</th></tr><tr><td>Alpha</td><td>10</td></tr></table>
</body></html>
""",
        encoding="utf-8",
    )
    return path


def _make_csv(path: Path) -> Path:
    path.write_text(
        "Item,Quantity,Unit price\nAlpha,10,2.5\nBeta,20,3.75\nGamma,5,10\n",
        encoding="utf-8",
    )
    return path


def _make_svg(path: Path) -> Path:
    path.write_text(
        """<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="240" height="160" viewBox="0 0 240 160">
  <rect width="240" height="160" fill="#1a4b66"/>
  <circle cx="80" cy="80" r="48" fill="#4fd8d1"/>
  <text x="140" y="88" font-family="Arial" font-size="20" fill="#ffffff">CUBE</text>
</svg>
""",
        encoding="utf-8",
    )
    return path


def _make_image(path: Path, fmt: str) -> Path:
    from PIL import Image

    image = Image.new("RGB", (320, 200), (26, 75, 102))
    for x in range(0, 320, 20):
        for y in range(0, 200, 20):
            image.putpixel((x, y), (79, 216, 209))
    image.save(path, fmt)
    return path


def _make_heic(path: Path) -> Path:
    from PIL import Image
    from pillow_heif import register_heif_opener

    register_heif_opener()
    Image.new("RGB", (320, 200), (26, 75, 102)).save(path, "HEIF")
    return path


def _make_xls(path: Path) -> Path:
    import xlwt

    book = xlwt.Workbook()
    sheet = book.add_sheet("Legacy")
    rows = [
        ["Item", "Quantity"],
        ["Alpha", 10],
        ["Beta", 20],
    ]
    for row_index, row in enumerate(rows):
        for column_index, value in enumerate(row):
            sheet.write(row_index, column_index, value)
    book.save(str(path))
    return path


def _make_txt(path: Path) -> Path:
    path.write_text(
        "CUBE Nexus sample text\n"
        "======================\n\n"
        "This plain-text file is generated for automated conversion tests.\n"
        "It contains several lines of text so pagination can be exercised.\n\n"
        + "\n".join(f"Line {index:02d} of sample content." for index in range(1, 40))
        + "\n",
        encoding="utf-8",
    )
    return path


def _make_json(path: Path) -> Path:
    import json

    path.write_text(
        json.dumps(
            [
                {"item": "Alpha", "quantity": 10, "notes": "first"},
                {"item": "Beta", "quantity": 20, "notes": "second"},
            ],
            indent=2,
        ),
        encoding="utf-8",
    )
    return path


def _make_xml(path: Path) -> Path:
    path.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<records><record id="1"><name>Alpha</name><value>10</value></record></records>\n',
        encoding="utf-8",
    )
    return path


def _make_md(path: Path) -> Path:
    path.write_text(
        "# CUBE Nexus Sample\n\nThis is a **Markdown** fixture for automated tests.\n\n- Alpha\n- Beta\n",
        encoding="utf-8",
    )
    return path


def _make_epub(path: Path) -> Path:
    import zipfile

    with zipfile.ZipFile(path, "w") as epub:
        epub.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        epub.writestr(
            "META-INF/container.xml",
            '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">'
            '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>'
            "</container>",
        )
        epub.writestr(
            "OEBPS/content.opf",
            '<?xml version="1.0"?><package xmlns="http://www.idpf.org/2007/opf" unique-identifier="id" version="3.0">'
            '<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:test</dc:identifier>'
            '<dc:title>Sample</dc:title><dc:language>en</dc:language></metadata>'
            '<manifest><item id="p1" href="page1.xhtml" media-type="application/xhtml+xml"/></manifest>'
            '<spine><itemref idref="p1"/></spine></package>',
        )
        epub.writestr(
            "OEBPS/page1.xhtml",
            '<?xml version="1.0"?><html xmlns="http://www.w3.org/1999/xhtml"><head><title>Sample</title></head>'
            "<body><h1>Sample EPUB</h1><p>CUBE Nexus ebook test content.</p></body></html>",
        )
    return path


def _make_rar(path: Path) -> Path:
    import struct
    import zlib

    content = b"CUBE Nexus RAR sample\n"
    fname = b"hello.txt"
    mark = b"Rar!\x1a\x07\x00"
    main_body = struct.pack("<BHHHI", 0x73, 0, 13, 0, 0)
    main_head = struct.pack("<H", zlib.crc32(main_body) & 0xFFFF) + main_body
    hdr_size = 32 + len(fname)
    file_crc = zlib.crc32(content) & 0xFFFFFFFF
    file_body = (
        struct.pack(
            "<BHHIIBIIBBHI",
            0x74,
            0x8000,
            hdr_size,
            len(content),
            len(content),
            0,
            file_crc,
            0,
            20,
            0x30,
            len(fname),
            0x20,
        )
        + fname
    )
    file_head = struct.pack("<H", zlib.crc32(file_body) & 0xFFFF) + file_body
    path.write_bytes(mark + main_head + file_head + content)
    return path


MAKERS = {
    "pdf": _make_pdf,
    "docx": _make_docx,
    "xlsx": _make_xlsx,
    "pptx": _make_pptx,
    "odt": _make_odt,
    "rtf": _make_rtf,
    "html": _make_html,
    "csv": _make_csv,
    "txt": _make_txt,
    "svg": _make_svg,
    "xls": _make_xls,
    "json": _make_json,
    "xml": _make_xml,
    "md": _make_md,
    "epub": _make_epub,
    "rar": _make_rar,
}


@pytest.fixture(scope="session")
def samples(sample_dir: Path) -> dict[str, Path]:
    created: dict[str, Path] = {}
    for fmt, maker in MAKERS.items():
        created[fmt] = maker(sample_dir / f"sample.{fmt}")
    for fmt, suffix, pillow_format in (
        ("png", "png", "PNG"),
        ("jpg", "jpg", "JPEG"),
        ("jpeg", "jpg", "JPEG"),
        ("webp", "webp", "WEBP"),
        ("tiff", "tiff", "TIFF"),
        ("avif", "avif", "AVIF"),
        ("gif", "gif", "GIF"),
    ):
        created[fmt] = _make_image(sample_dir / f"sample-image-{fmt}.{suffix}", pillow_format)
    created["tif"] = created["tiff"]
    created["heic"] = _make_heic(sample_dir / "sample.heic")
    created["heif"] = created["heic"]
    created["htm"] = created["html"]

    # Legacy Office & OpenDocument fixtures via LibreOffice when installed
    try:
        from app.engines import libreoffice_available, libreoffice_convert

        if libreoffice_available():
            src_ppt = sample_dir / "sample-ppt-source.pptx"
            if not src_ppt.exists():
                _make_pptx(src_ppt)
            created["ppt"] = libreoffice_convert(src_ppt, sample_dir, "ppt")
            created["odp"] = libreoffice_convert(src_ppt, sample_dir, "odp")

            src_doc = sample_dir / "sample-doc-source.docx"
            if not src_doc.exists():
                _make_docx(src_doc)
            created["doc"] = libreoffice_convert(src_doc, sample_dir, "doc")

            src_xlsx = sample_dir / "sample-xlsx-source.xlsx"
            if not src_xlsx.exists():
                _make_xlsx(src_xlsx)
            created["ods"] = libreoffice_convert(src_xlsx, sample_dir, "ods")
    except Exception:
        pass

    # Audio & Video fixtures via FFmpeg when installed
    try:
        from app.engines import ffmpeg_available, ffmpeg_run

        if ffmpeg_available():
            wav_path = sample_dir / "sample.wav"
            ffmpeg_run(["-f", "lavfi", "-i", "sine=frequency=440:duration=0.4", "-c:a", "pcm_s16le", str(wav_path)])
            created["wav"] = wav_path

            mp3_path = sample_dir / "sample.mp3"
            ffmpeg_run(["-i", str(wav_path), "-c:a", "libmp3lame", "-b:a", "128k", str(mp3_path)])
            created["mp3"] = mp3_path

            flac_path = sample_dir / "sample.flac"
            ffmpeg_run(["-i", str(wav_path), "-c:a", "flac", str(flac_path)])
            created["flac"] = flac_path

            m4a_path = sample_dir / "sample.m4a"
            ffmpeg_run(["-i", str(wav_path), "-c:a", "aac", "-b:a", "128k", str(m4a_path)])
            created["m4a"] = m4a_path

            mp4_path = sample_dir / "sample.mp4"
            ffmpeg_run([
                "-f", "lavfi", "-i", "color=c=blue:s=160x120:d=0.4",
                "-f", "lavfi", "-i", "sine=frequency=440:duration=0.4",
                "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest",
                str(mp4_path),
            ])
            created["mp4"] = mp4_path

            mov_path = sample_dir / "sample.mov"
            ffmpeg_run(["-i", str(mp4_path), "-c", "copy", str(mov_path)])
            created["mov"] = mov_path
    except Exception:
        pass
    return created


@pytest.fixture(autouse=True)
def _clean_storage():
    from app import storage
    from app.config import settings

    yield
    for directory in (settings.input_dir, settings.output_dir, settings.work_dir):
        if directory.exists():
            for child in directory.iterdir():
                storage.remove_path(child)
                if child.is_dir():
                    import shutil

                    shutil.rmtree(child, ignore_errors=True)
