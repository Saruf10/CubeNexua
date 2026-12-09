"""Presentation conversions."""

from __future__ import annotations

import io
from pathlib import Path

from ..engines import EngineUnavailable, libreoffice_convert
from .base import ConversionContext, output_name


def _pptx_text(path: Path) -> list[list[str]]:
    from pptx import Presentation

    presentation = Presentation(str(path))
    slides: list[list[str]] = []
    for slide in presentation.slides:
        lines: list[str] = []
        shapes = sorted(
            (shape for shape in slide.shapes if shape.has_text_frame),
            key=lambda shape: (shape.top or 0, shape.left or 0),
        )
        for shape in shapes:
            for paragraph in shape.text_frame.paragraphs:
                text = "".join(run.text for run in paragraph.runs).strip()
                if text:
                    lines.append(text)
        slides.append(lines)
    return slides


def _text_pdf(slides: list[list[str]], destination: Path, title: str) -> None:
    from reportlab.lib.pagesizes import A4, landscape
    from reportlab.pdfgen import canvas

    width, height = landscape(A4)
    pdf = canvas.Canvas(str(destination), pagesize=(width, height))
    pdf.setTitle(title)
    pdf.setAuthor("CUBE Nexus")
    margin = 48
    for index, lines in enumerate(slides, start=1):
        pdf.setFont("Helvetica-Bold", 9)
        pdf.setFillColorRGB(0.45, 0.5, 0.55)
        pdf.drawString(margin, height - margin, f"S L I D E   {index}")
        y = height - margin - 26
        pdf.setFillColorRGB(0.1, 0.14, 0.18)
        if not lines:
            pdf.setFont("Helvetica-Oblique", 11)
            pdf.drawString(margin, y, "This slide contained no extractable text.")
        for line_index, line in enumerate(lines):
            size = 20 if line_index == 0 else 12
            pdf.setFont("Helvetica-Bold" if line_index == 0 else "Helvetica", size)
            remaining = line
            while remaining and y > margin:
                chunk = remaining[:110]
                if len(remaining) > 110:
                    cut = chunk.rfind(" ")
                    if cut > 40:
                        chunk = chunk[:cut]
                pdf.drawString(margin, y, chunk)
                remaining = remaining[len(chunk):].lstrip()
                y -= size * 1.4
            y -= 6
        pdf.showPage()
    pdf.save()


def pptx_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(15, "Rendering presentation")
    try:
        converted = libreoffice_convert(source, ctx.work_dir, "pdf")
        ctx.report(90, "Rendered with LibreOffice")
        return ctx.publish(converted, output_name(source, "pdf"))
    except (EngineUnavailable, RuntimeError):
        ctx.notes.append("LibreOffice unavailable; built a text-only PDF from slide content.")

    slides = _pptx_text(source)
    if not slides:
        raise ValueError("The presentation does not contain any slides.")
    ctx.report(55, "Rebuilt slide text")
    destination = ctx.work_dir / output_name(source, "pdf")
    _text_pdf(slides, destination, source.stem)
    return ctx.publish(destination, output_name(source, "pdf"))


def pptx_to_image(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz
    from PIL import Image

    source = paths[0]
    target = str(ctx.option("target", "png")).lower()
    dpi = ctx.int_option("dpi", 150)
    quality = ctx.int_option("quality", 90)

    pdf = libreoffice_convert(source, ctx.work_dir, "pdf")
    document = fitz.open(pdf)
    zoom = max(48, min(400, dpi)) / 72.0
    entries: list[tuple[str, Path]] = []
    for index in range(document.page_count):
        page = document[index]
        pixmap = page.get_pixmap(matrix=fitz.Matrix(zoom, zoom), alpha=False)
        stem = f"{source.stem}-slide-{index + 1:03d}"
        if target == "jpg":
            image = Image.open(io.BytesIO(pixmap.tobytes("png"))).convert("RGB")
            path = ctx.work_dir / f"{stem}.jpg"
            image.save(path, "JPEG", quality=quality, optimize=True)
        else:
            path = ctx.work_dir / f"{stem}.png"
            path.write_bytes(pixmap.tobytes("png"))
        entries.append((f"{stem}.{target}", path))
        ctx.report(20 + (index + 1) / max(1, document.page_count) * 70, f"Rendered slide {index + 1}")
    document.close()

    if not entries:
        raise ValueError("No slides were rendered.")
    return ctx.publish_zip(entries, f"{source.stem}-{target}.zip")


def ppt_to_pptx(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(20, "Converting legacy presentation")
    converted = libreoffice_convert(source, ctx.work_dir, "pptx")
    ctx.report(90, "Converted with LibreOffice")
    return ctx.publish(converted, output_name(source, "pptx"))


def pptx_to_odp(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting PowerPoint to OpenDocument")
    converted = libreoffice_convert(source, ctx.work_dir, "odp")
    ctx.report(90, "Converted with LibreOffice")
    return ctx.publish(converted, output_name(source, "odp"))


def odp_to_pptx(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting OpenDocument to PowerPoint")
    converted = libreoffice_convert(source, ctx.work_dir, "pptx")
    ctx.report(90, "Converted with LibreOffice")
    return ctx.publish(converted, output_name(source, "pptx"))


__all__ = ["pptx_to_pdf", "pptx_to_image", "ppt_to_pptx", "pptx_to_odp", "odp_to_pptx"]
