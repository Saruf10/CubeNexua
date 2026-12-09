"""PDF conversion handlers built on PyMuPDF, pdfplumber and Tesseract."""

from __future__ import annotations

import io
from pathlib import Path

from ..config import settings as app_settings
from ..engines import parse_pages
from .base import ConversionContext, output_name


def _open_pdf(path: Path):
    import fitz

    document = fitz.open(path)
    if document.needs_pass or document.is_encrypted:
        document.close()
        raise ValueError("The PDF is password protected and cannot be processed.")
    return document


def pdf_to_docx(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz
    from docx import Document
    from docx.shared import Inches, Pt

    source = paths[0]
    document = _open_pdf(source)
    pages = parse_pages(ctx.option("pages", "all"), document.page_count)
    include_images = ctx.bool_option("includeImages", True)
    output = Document()
    ctx.report(10, "Reading PDF structure")

    for position, page_index in enumerate(pages):
        page = document[page_index]
        table_boxes = []
        tables = []
        try:
            finder = page.find_tables()
            for table in finder.tables:
                extracted = table.extract()
                if extracted and any(any(cell for cell in row) for row in extracted):
                    tables.append(extracted)
                    table_boxes.append(fitz.Rect(table.bbox))
        except Exception:
            tables = []

        blocks = page.get_text("dict", sort=True).get("blocks", [])
        for block in blocks:
            if block.get("type") != 0:
                continue
            bbox = fitz.Rect(block.get("bbox", (0, 0, 0, 0)))
            if any(box.intersects(bbox) for box in table_boxes):
                continue
            text = " ".join(
                "".join(span.get("text", "") for span in line.get("spans", []))
                for line in block.get("lines", [])
            ).strip()
            if not text:
                continue
            paragraph = output.add_paragraph()
            for line in block.get("lines", []):
                for span in line.get("spans", []):
                    content = span.get("text", "")
                    if not content:
                        continue
                    run = paragraph.add_run(content)
                    size = span.get("size")
                    if size:
                        run.font.size = Pt(round(min(28, max(7, float(size))), 1))
                    if int(span.get("flags", 0)) & 16:
                        run.bold = True

        for rows in tables:
            columns = max(len(row) for row in rows) if rows else 0
            if not columns:
                continue
            table = output.add_table(rows=len(rows), cols=columns)
            try:
                table.style = "Table Grid"
            except Exception:
                pass
            for row_index, row in enumerate(rows):
                for column_index in range(columns):
                    cell_text = row[column_index] if column_index < len(row) else ""
                    table.cell(row_index, column_index).text = (cell_text or "").strip()

        if include_images:
            for image in page.get_images(full=True):
                try:
                    pixmap = fitz.Pixmap(document, image[0])
                    if pixmap.width < 24 or pixmap.height < 24:
                        continue
                    if pixmap.n - pixmap.alpha >= 4:
                        pixmap = fitz.Pixmap(fitz.csRGB, pixmap)
                    png = pixmap.tobytes("png")
                    width_inches = min(6.0, max(1.0, pixmap.width / 96))
                    output.add_picture(io.BytesIO(png), width=Inches(width_inches))
                except Exception:
                    continue

        if position < len(pages) - 1:
            output.add_page_break()
        ctx.report(10 + (position + 1) / max(1, len(pages)) * 70, f"Reconstructed page {position + 1}")

    document.close()
    if not output.paragraphs and not output.tables:
        output.add_paragraph("This PDF did not contain extractable text or images.")
    destination = ctx.work_dir / output_name(source, "docx")
    output.save(destination)
    return ctx.publish(destination, output_name(source, "docx"))


def pdf_to_image(paths: list[Path], ctx: ConversionContext) -> Path:
    from PIL import Image

    source = paths[0]
    target = str(ctx.option("target", "png")).lower()
    dpi = ctx.int_option("dpi", 150)
    quality = ctx.int_option("quality", 90)
    document = _open_pdf(source)
    pages = parse_pages(ctx.option("pages", "all"), document.page_count)
    zoom = max(48, min(600, dpi)) / 72.0
    matrix = __import__("fitz").Matrix(zoom, zoom)
    rendered: list[tuple[str, Path]] = []

    for position, page_index in enumerate(pages):
        page = document[page_index]
        pixmap = page.get_pixmap(matrix=matrix, alpha=False)
        stem = f"{source.stem}-page-{position + 1:03d}"
        if target == "jpg":
            image = Image.open(io.BytesIO(pixmap.tobytes("png"))).convert("RGB")
            temporary = ctx.work_dir / f"{stem}.jpg"
            image.save(temporary, "JPEG", quality=quality, optimize=True)
        else:
            temporary = ctx.work_dir / f"{stem}.png"
            temporary.write_bytes(pixmap.tobytes("png"))
        rendered.append((f"{stem}.{target}", temporary))
        ctx.report(10 + (position + 1) / max(1, len(pages)) * 80, f"Rendered page {position + 1}")
    document.close()

    if not rendered:
        raise ValueError("No pages were rendered from the PDF.")
    if len(rendered) == 1:
        return ctx.publish(rendered[0][1], f"{source.stem}.{target}")
    return ctx.publish_zip(rendered, f"{source.stem}-{target}.zip")


def pdf_to_txt(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    mode = str(ctx.option("mode", "plain")).lower()
    document = _open_pdf(source)
    pages = parse_pages(ctx.option("pages", "all"), document.page_count)
    chunks: list[str] = []
    for position, page_index in enumerate(pages):
        page = document[page_index]
        if mode == "layout":
            text = page.get_text("text", sort=True)
        else:
            text = page.get_text("text", sort=True)
            lines = [line.rstrip() for line in text.splitlines()]
            compact: list[str] = []
            for line in lines:
                if not line and (not compact or not compact[-1]):
                    continue
                compact.append(line)
            text = "\n".join(compact)
        if text.strip():
            chunks.append(text.strip())
        ctx.report(10 + (position + 1) / max(1, len(pages)) * 80, f"Extracted page {position + 1}")
    document.close()
    if not chunks:
        raise ValueError(
            "No text layer was found. Use PDF OCR to recognise text in a scanned document."
        )
    body = "\n\n".join(chunks) + "\n"
    return ctx.publish_bytes(body.encode("utf-8"), output_name(source, "txt"))


def pdf_to_xlsx(paths: list[Path], ctx: ConversionContext) -> Path:
    import pdfplumber
    from openpyxl import Workbook
    from openpyxl.styles import Font

    source = paths[0]
    mode = str(ctx.option("mode", "tables")).lower()
    document = _open_pdf(source)
    page_total = document.page_count
    document.close()
    pages = parse_pages(ctx.option("pages", "all"), page_total)

    workbook = Workbook()
    workbook.remove(workbook.active)
    table_count = 0
    text_sections: list[tuple[int, str]] = []

    with pdfplumber.open(source) as pdf:
        for page_index in pages:
            page = pdf.pages[page_index]
            tables = []
            try:
                tables = page.extract_tables() or []
            except Exception:
                tables = []
            for rows in tables:
                cleaned = [
                    [("" if cell is None else str(cell).strip()) for cell in row]
                    for row in rows
                    if any(cell not in (None, "") for cell in row)
                ]
                if not cleaned:
                    continue
                table_count += 1
                sheet = workbook.create_sheet(f"Table {table_count}")
                for row_index, row in enumerate(cleaned, start=1):
                    for column_index, value in enumerate(row, start=1):
                        cell = sheet.cell(row=row_index, column=column_index, value=value)
                        if row_index == 1:
                            cell.font = Font(bold=True)
                sheet.freeze_panes = "A2"
            extracted_text = page.extract_text() or ""
            if extracted_text.strip():
                text_sections.append((page_index + 1, extracted_text.strip()))
            ctx.report(10 + (pages.index(page_index) + 1) / max(1, len(pages)) * 75, f"Scanned page {page_index + 1}")

    if table_count == 0 or mode == "tables-text":
        sheet = workbook.create_sheet("Text" if table_count else "Extracted text")
        sheet.cell(row=1, column=1, value="Page").font = Font(bold=True)
        sheet.cell(row=1, column=2, value="Content").font = Font(bold=True)
        for row_index, (page_number, text) in enumerate(text_sections, start=2):
            sheet.cell(row=row_index, column=1, value=page_number)
            sheet.cell(row=row_index, column=2, value=text)
        sheet.column_dimensions["A"].width = 8
        sheet.column_dimensions["B"].width = 110

    if not workbook.worksheets:
        sheet = workbook.create_sheet("Empty")
        sheet["A1"] = "No tables or text could be extracted from this PDF."
    destination = ctx.work_dir / output_name(source, "xlsx")
    workbook.save(destination)
    return ctx.publish(destination, output_name(source, "xlsx"))


def pdf_to_pptx(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz
    from pptx import Presentation
    from pptx.dml.color import RGBColor
    from pptx.util import Emu, Pt

    source = paths[0]
    mode = str(ctx.option("mode", "editable")).lower()
    document = _open_pdf(source)
    pages = parse_pages(ctx.option("pages", "all"), document.page_count)

    first_rect = document[0].rect
    slide_width = Emu(int(first_rect.width * 12700))
    slide_height = Emu(int(first_rect.height * 12700))
    presentation = Presentation()
    presentation.slide_width = slide_width
    presentation.slide_height = slide_height
    blank = presentation.slide_layouts[6]

    for position, page_index in enumerate(pages):
        page = document[page_index]
        slide = presentation.slides.add_slide(blank)
        if mode == "visual":
            zoom = 200 / 72.0
            pixmap = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
            image_stream = io.BytesIO(pixmap.tobytes("png"))
            slide.shapes.add_picture(image_stream, 0, 0, width=slide_width, height=slide_height)
        else:
            scale_x = float(slide_width) / max(1.0, page.rect.width)
            scale_y = float(slide_height) / max(1.0, page.rect.height)
            for block in page.get_text("dict", sort=True).get("blocks", []):
                if block.get("type") != 0:
                    continue
                x0, y0, x1, y1 = block.get("bbox", (0, 0, 0, 0))
                text = "\n".join(
                    "".join(span.get("text", "") for span in line.get("spans", []))
                    for line in block.get("lines", [])
                ).strip()
                if not text:
                    continue
                box = slide.shapes.add_textbox(
                    Emu(int(x0 * scale_x)),
                    Emu(int(y0 * scale_y)),
                    Emu(max(int((x1 - x0) * scale_x), 200000)),
                    Emu(max(int((y1 - y0) * scale_y), 200000)),
                )
                frame = box.text_frame
                frame.word_wrap = True
                sizes = [
                    float(span.get("size", 12))
                    for line in block.get("lines", [])
                    for span in line.get("spans", [])
                    if span.get("size")
                ]
                size = min(48, max(7, sum(sizes) / len(sizes))) if sizes else 12
                paragraph = frame.paragraphs[0]
                run = paragraph.add_run()
                run.text = text
                run.font.size = Pt(round(size, 1))
                run.font.color.rgb = RGBColor(0x1A, 0x1A, 0x1A)
        ctx.report(10 + (position + 1) / max(1, len(pages)) * 80, f"Rebuilt slide {position + 1}")

    document.close()
    destination = ctx.work_dir / output_name(source, "pptx")
    presentation.save(destination)
    return ctx.publish(destination, output_name(source, "pptx"))


def pdf_ocr(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz
    import pytesseract
    from PIL import Image

    binary = app_settings.tesseract_binary
    if not binary:
        raise RuntimeError("Tesseract is not installed on this worker.")
    pytesseract.pytesseract.tesseract_cmd = binary

    source = paths[0]
    language = str(ctx.option("language", "eng"))
    dpi = ctx.int_option("dpi", 200)
    wanted = str(ctx.option("output", "pdf")).lower()
    document = _open_pdf(source)
    pages = parse_pages(ctx.option("pages", "all"), document.page_count)
    text_chunks: list[str] = []

    for position, page_index in enumerate(pages):
        page = document[page_index]
        zoom = max(72, min(400, dpi)) / 72.0
        pixmap = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        image = Image.open(io.BytesIO(pixmap.tobytes("png")))
        if wanted == "txt":
            text_chunks.append(pytesseract.image_to_string(image, lang=language).strip())
        else:
            scale = page.rect.width / max(1, image.width)
            data = pytesseract.image_to_data(
                image, lang=language, output_type=pytesseract.Output.DICT
            )
            for index, word in enumerate(data.get("text", [])):
                cleaned = (word or "").strip()
                if not cleaned:
                    continue
                try:
                    left = float(data["left"][index]) * scale
                    top = float(data["top"][index]) * scale
                    height = float(data["height"][index]) * scale
                except (KeyError, IndexError, TypeError, ValueError):
                    continue
                if height <= 0.5:
                    continue
                page.insert_text(
                    (left, top + height * 0.85),
                    cleaned,
                    fontsize=max(2.0, height * 0.85),
                    render_mode=3,
                )
        ctx.report(10 + (position + 1) / max(1, len(pages)) * 80, f"Recognised page {position + 1}")

    if wanted == "txt":
        document.close()
        body = "\n\n".join(chunk for chunk in text_chunks if chunk).strip()
        if not body:
            raise ValueError("Tesseract did not recognise any text in this document.")
        return ctx.publish_bytes((body + "\n").encode("utf-8"), output_name(source, "txt"))

    destination = ctx.work_dir / output_name(source, "pdf")
    document.save(destination, garbage=3, deflate=True)
    document.close()
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_merge(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    if not paths:
        raise ValueError("Upload at least one PDF file to merge.")
    target = fitz.open()
    try:
        for idx, path in enumerate(paths):
            with _open_pdf(path) as document:
                target.insert_pdf(document)
            ctx.report(10 + (idx + 1) / len(paths) * 80, f"Merged {path.name}")
        if target.page_count == 0:
            raise ValueError("The uploaded PDFs contain no pages.")
        destination = ctx.work_dir / output_name(paths[0], "pdf")
        target.save(destination, garbage=3, deflate=True)
    finally:
        target.close()
    return ctx.publish(destination, output_name(paths[0], "pdf"))


def pdf_split(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    source = paths[0]
    document = _open_pdf(source)
    try:
        pages = parse_pages(ctx.option("pages", "all"), document.page_count)
        mode = str(ctx.option("mode", "each")).lower()
        if mode == "extract" or len(pages) == 1:
            extracted = fitz.open()
            try:
                for page_index in pages:
                    extracted.insert_pdf(document, from_page=page_index, to_page=page_index)
                destination = ctx.work_dir / output_name(source, "pdf")
                extracted.save(destination, garbage=3, deflate=True)
            finally:
                extracted.close()
            return ctx.publish(destination, output_name(source, "pdf"))

        entries: list[tuple[str, Path]] = []
        for idx, page_index in enumerate(pages):
            single = fitz.open()
            try:
                single.insert_pdf(document, from_page=page_index, to_page=page_index)
                part_name = f"{source.stem}-page-{page_index + 1}.pdf"
                part_path = ctx.work_dir / part_name
                single.save(part_path, garbage=3, deflate=True)
                entries.append((part_name, part_path))
            finally:
                single.close()
            ctx.report(10 + (idx + 1) / len(pages) * 80, f"Split page {page_index + 1}")
        return ctx.publish_zip(entries, output_name(source, "zip"))
    finally:
        document.close()


def pdf_compress(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    level = str(ctx.option("level", "medium")).lower()
    document = _open_pdf(source)
    try:
        ctx.report(25, "Optimising PDF streams and embedded assets")
        if level in {"medium", "high"} and hasattr(document, "rewrite_images"):
            dpi = 120 if level == "medium" else 85
            quality = 75 if level == "medium" else 55
            try:
                document.rewrite_images(dpi_threshold=dpi, dpi_target=dpi, quality=quality)
            except Exception:
                pass
        destination = ctx.work_dir / output_name(source, "pdf")
        document.save(destination, garbage=4, deflate=True, clean=True)
    finally:
        document.close()
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_rotate(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    angle = ctx.int_option("angle", 90) % 360
    if angle not in {0, 90, 180, 270}:
        angle = 90
    document = _open_pdf(source)
    try:
        pages = parse_pages(ctx.option("pages", "all"), document.page_count)
        for idx, page_index in enumerate(pages):
            page = document[page_index]
            page.set_rotation((page.rotation + angle) % 360)
            ctx.report(10 + (idx + 1) / max(1, len(pages)) * 80, f"Rotated page {page_index + 1}")
        destination = ctx.work_dir / output_name(source, "pdf")
        document.save(destination, garbage=3, deflate=True)
    finally:
        document.close()
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_protect(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    source = paths[0]
    password = str(ctx.option("password", "")).strip()
    if not password:
        raise ValueError("Please provide a password to protect this PDF.")
    document = _open_pdf(source)
    try:
        ctx.report(50, "Encrypting PDF with AES-256")
        destination = ctx.work_dir / output_name(source, "pdf")
        document.save(
            destination,
            encryption=fitz.PDF_ENCRYPT_AES_256,
            user_pw=password,
            owner_pw=password,
            permissions=fitz.PDF_PERM_PRINT | fitz.PDF_PERM_COPY,
        )
    finally:
        document.close()
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_unlock(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    source = paths[0]
    password = str(ctx.option("password", "")).strip()
    document = fitz.open(source)
    try:
        if document.needs_pass or document.is_encrypted:
            if not password or not document.authenticate(password):
                raise ValueError("The PDF password is missing or incorrect.")
        ctx.report(50, "Removing PDF encryption")
        destination = ctx.work_dir / f"{source.stem}-unlocked.pdf"
        document.save(destination, encryption=fitz.PDF_ENCRYPT_NONE)
    finally:
        document.close()
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_watermark(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    text = str(ctx.option("text", "CONFIDENTIAL")).strip() or "CONFIDENTIAL"
    opacity = max(0.05, min(1.0, float(ctx.int_option("opacity", 25)) / 100.0))
    document = _open_pdf(source)
    try:
        pages = parse_pages(ctx.option("pages", "all"), document.page_count)
        for idx, page_index in enumerate(pages):
            page = document[page_index]
            rect = page.rect
            font_size = max(24.0, min(rect.width, rect.height) * 0.08)
            box = type(rect)(0, rect.height * 0.35, rect.width, rect.height * 0.65)
            page.insert_textbox(
                box,
                text,
                fontsize=font_size,
                fontname="helv",
                color=(0.45, 0.45, 0.45),
                fill_opacity=opacity,
                align=1,
                overlay=True,
            )
            ctx.report(10 + (idx + 1) / max(1, len(pages)) * 80, f"Watermarked page {page_index + 1}")
        destination = ctx.work_dir / output_name(source, "pdf")
        document.save(destination, garbage=3, deflate=True)
    finally:
        document.close()
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_to_html(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    document = _open_pdf(source)
    try:
        pages = parse_pages(ctx.option("pages", "all"), document.page_count)
        sections: list[str] = []
        for idx, page_index in enumerate(pages):
            page_html = document[page_index].get_text("html")
            sections.append(f'<section class="pdf-page" data-page="{page_index + 1}">{page_html}</section>')
            ctx.report(10 + (idx + 1) / max(1, len(pages)) * 80, f"Converted page {page_index + 1}")
    finally:
        document.close()
    html = (
        "<!DOCTYPE html><html lang='en'><head><meta charset='utf-8'/>"
        f"<title>{source.stem}</title>"
        "<style>body{font-family:system-ui,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;}"
        ".pdf-page{margin-bottom:2rem;padding-bottom:1.5rem;border-bottom:1px solid #e2e8f0;}</style>"
        f"</head><body>{''.join(sections)}</body></html>"
    )
    return ctx.publish_bytes(html.encode("utf-8"), output_name(source, "html"))


def pdf_to_markdown(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    document = _open_pdf(source)
    try:
        pages = parse_pages(ctx.option("pages", "all"), document.page_count)
        parts: list[str] = []
        for idx, page_index in enumerate(pages):
            page = document[page_index]
            page_dict = page.get_text("dict")
            page_lines: list[str] = []
            for block in page_dict.get("blocks", []):
                if block.get("type") != 0:
                    continue
                for line in block.get("lines", []):
                    spans = line.get("spans", [])
                    text = "".join(span.get("text", "") for span in spans).strip()
                    if not text:
                        continue
                    max_size = max((span.get("size", 11.0) for span in spans), default=11.0)
                    if max_size >= 17.0:
                        page_lines.append(f"# {text}")
                    elif max_size >= 14.0:
                        page_lines.append(f"## {text}")
                    else:
                        page_lines.append(text)
            if page_lines:
                parts.append("\n\n".join(page_lines))
            ctx.report(10 + (idx + 1) / max(1, len(pages)) * 80, f"Extracted page {page_index + 1}")
    finally:
        document.close()
    body = "\n\n---\n\n".join(parts).strip()
    if not body:
        raise ValueError("No readable text was found in this PDF.")
    return ctx.publish_bytes((body + "\n").encode("utf-8"), output_name(source, "md"))


__all__ = [
    "pdf_to_docx",
    "pdf_to_image",
    "pdf_to_txt",
    "pdf_to_xlsx",
    "pdf_to_pptx",
    "pdf_ocr",
    "pdf_merge",
    "pdf_split",
    "pdf_compress",
    "pdf_rotate",
    "pdf_protect",
    "pdf_unlock",
    "pdf_watermark",
    "pdf_to_html",
    "pdf_to_markdown",
]
