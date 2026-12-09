"""Word, text, RTF, ODT and HTML conversions."""

from __future__ import annotations

import base64
import textwrap
from pathlib import Path
from xml.sax.saxutils import escape

from ..engines import EngineUnavailable, libreoffice_convert
from .base import ConversionContext, output_name


def _docx_to_reportlab(source: Path, destination: Path) -> None:
    from docx import Document
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

    document = Document(str(source))
    styles = getSampleStyleSheet()
    body = styles["BodyText"]
    body.fontSize = 10
    body.leading = 14
    heading = styles["Heading2"]

    story = []
    for paragraph in document.paragraphs:
        text = paragraph.text.strip()
        if not text:
            story.append(Spacer(1, 6))
            continue
        style = heading if paragraph.style and paragraph.style.name.lower().startswith("heading") else body
        story.append(Paragraph(escape(text), style))

    for table in document.tables:
        data = []
        for row in table.rows:
            data.append([cell.text.strip() for cell in row.cells])
        if not data:
            continue
        rendered = Table(data, repeatRows=1)
        rendered.setStyle(
            TableStyle(
                [
                    ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#B9C4CF")),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#EDF2F7")),
                    ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                    ("FONTSIZE", (0, 0), (-1, -1), 9),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ]
            )
        )
        story.append(rendered)
        story.append(Spacer(1, 10))

    if not story:
        story.append(Paragraph("This document did not contain extractable content.", body))

    SimpleDocTemplate(
        str(destination),
        pagesize=A4,
        leftMargin=20 * 2.834645,
        rightMargin=20 * 2.834645,
        topMargin=20 * 2.834645,
        bottomMargin=20 * 2.834645,
        title=source.stem,
        author="CUBE Nexus",
    ).build(story)


def _text_to_pdf(text: str, destination: Path, font_size: int = 10, page_size: str = "a4") -> None:
    from reportlab.lib.pagesizes import A4, LETTER
    from reportlab.pdfgen import canvas

    width, height = LETTER if page_size == "letter" else A4
    margin = 56
    usable = width - margin * 2
    line_height = font_size * 1.4
    character_width = font_size * 0.6
    wrap_at = max(20, int(usable / character_width))

    pdf = canvas.Canvas(str(destination), pagesize=(width, height))
    pdf.setTitle(destination.stem)
    pdf.setAuthor("CUBE Nexus")
    pdf.setFont("Courier", font_size)

    y = height - margin
    for raw_line in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        if raw_line == "\f":
            pdf.showPage()
            pdf.setFont("Courier", font_size)
            y = height - margin
            continue
        wrapped = textwrap.wrap(raw_line, width=wrap_at, replace_whitespace=False) or [""]
        for line in wrapped:
            if y < margin:
                pdf.showPage()
                pdf.setFont("Courier", font_size)
                y = height - margin
            pdf.drawString(margin, y, line)
            y -= line_height
    pdf.save()


def docx_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(20, "Rendering Word document")
    try:
        converted = libreoffice_convert(source, ctx.work_dir, "pdf")
        ctx.report(90, "Rendered with LibreOffice")
        return ctx.publish(converted, output_name(source, "pdf"))
    except (EngineUnavailable, RuntimeError) as error:
        ctx.notes.append("LibreOffice unavailable; used text reconstruction fallback.")
        ctx.report(40, "Falling back to text reconstruction")
        destination = ctx.work_dir / output_name(source, "pdf")
        _docx_to_reportlab(source, destination)
        if not destination.exists() or destination.stat().st_size == 0:
            raise RuntimeError(f"Could not produce a PDF from this document: {error}") from error
        return ctx.publish(destination, output_name(source, "pdf"))


def docx_to_txt(paths: list[Path], ctx: ConversionContext) -> Path:
    from docx import Document

    source = paths[0]
    document = Document(str(source))
    lines: list[str] = []
    for paragraph in document.paragraphs:
        lines.append(paragraph.text)
    for table_index, table in enumerate(document.tables, start=1):
        lines.append("")
        lines.append(f"[Table {table_index}]")
        for row in table.rows:
            lines.append("\t".join(cell.text.strip() for cell in row.cells))
    body = "\n".join(lines).strip()
    if not body:
        raise ValueError("This Word document does not contain extractable text.")
    ctx.report(80, "Extracted document text")
    return ctx.publish_bytes((body + "\n").encode("utf-8"), output_name(source, "txt"))


def txt_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    raw = source.read_bytes()
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            text = raw.decode(encoding)
            break
        except UnicodeDecodeError:
            continue
    else:  # pragma: no cover - latin-1 always decodes
        text = raw.decode("utf-8", "replace")

    font_size = ctx.int_option("fontSize", 10)
    page_size = str(ctx.option("pageSize", "a4")).lower()
    destination = ctx.work_dir / output_name(source, "pdf")
    ctx.report(30, "Typesetting text")
    _text_to_pdf(text, destination, font_size=max(8, min(16, font_size)), page_size=page_size)
    return ctx.publish(destination, output_name(source, "pdf"))


def docx_to_html(paths: list[Path], ctx: ConversionContext) -> Path:
    import mammoth

    source = paths[0]
    with source.open("rb") as handle:
        result = mammoth.convert_to_html(handle)
    body = result.value
    if not body.strip():
        raise ValueError("This Word document did not produce any HTML content.")
    html = (
        "<!DOCTYPE html>\n"
        '<html lang="en">\n<head>\n<meta charset="utf-8" />\n'
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />\n"
        f"<title>{escape(source.stem)}</title>\n"
        "<style>body{font-family:system-ui,Segoe UI,Arial,sans-serif;line-height:1.6;"
        "max-width:820px;margin:40px auto;padding:0 20px;color:#1a2430;}"
        "table{border-collapse:collapse;width:100%;}td,th{border:1px solid #c9d3dd;padding:6px 8px;}"
        "img{max-width:100%;height:auto;}h1,h2,h3{line-height:1.25;}</style>\n</head>\n<body>\n"
        f"{body}\n</body>\n</html>\n"
    )
    ctx.report(80, "Generated semantic HTML")
    return ctx.publish_bytes(html.encode("utf-8"), output_name(source, "html"))


def _add_inline(
    paragraph,
    node,
    *,
    bold: bool = False,
    italic: bool = False,
    mono: bool = False,
    picture_width=None,
) -> None:
    """Copy an HTML subtree into a paragraph, preserving order and emphasis."""
    import io

    from bs4 import NavigableString, Tag
    from docx.shared import Inches

    for child in node.children:
        if isinstance(child, NavigableString):
            text = str(child)
            if not text.strip() and text != " ":
                continue
            run = paragraph.add_run(text)
            run.bold = bold or None
            run.italic = italic or None
            if mono:
                run.font.name = "Courier New"
            continue
        if not isinstance(child, Tag):
            continue
        name = child.name.lower()
        if name in {"script", "style"}:
            continue
        if name == "br":
            paragraph.add_run().add_break()
            continue
        if name == "img":
            src = child.get("src", "")
            if src.startswith("data:"):
                header, _, payload = src.partition(",")
                if "base64" in header:
                    try:
                        paragraph.add_run().add_picture(
                            io.BytesIO(base64.b64decode(payload)),
                            width=picture_width or Inches(4.5),
                        )
                    except Exception:
                        continue
            continue
        _add_inline(
            paragraph,
            child,
            bold=bold or name in {"strong", "b"},
            italic=italic or name in {"em", "i"},
            mono=mono or name == "code",
            picture_width=picture_width,
        )


def html_to_docx(paths: list[Path], ctx: ConversionContext) -> Path:
    from bs4 import BeautifulSoup, Tag
    from docx import Document

    source = paths[0]
    soup = BeautifulSoup(source.read_bytes(), "html.parser")
    for tag in soup(["script", "style", "noscript"]):
        tag.decompose()

    document = Document()
    body = soup.body or soup

    def walk(node) -> None:
        if not isinstance(node, Tag):
            return
        name = node.name.lower()
        if name in {"h1", "h2", "h3", "h4", "h5", "h6"}:
            level = min(4, int(name[1]))
            document.add_heading(node.get_text(" ", strip=True), level=level)
            return
        if name == "p":
            paragraph = document.add_paragraph()
            _add_inline(paragraph, node)
            return
        if name in {"ul", "ol"}:
            style = "List Bullet" if name == "ul" else "List Number"
            for item in node.find_all("li", recursive=False):
                paragraph = document.add_paragraph(style=style)
                _add_inline(paragraph, item)
            return
        if name == "table":
            rows = node.find_all("tr")
            columns = max((len(row.find_all(["td", "th"])) for row in rows), default=0)
            if not rows or not columns:
                return
            table = document.add_table(rows=len(rows), cols=columns)
            try:
                table.style = "Table Grid"
            except Exception:
                pass
            for row_index, row in enumerate(rows):
                for column_index, cell in enumerate(row.find_all(["td", "th"])):
                    target = table.cell(row_index, column_index)
                    target.text = cell.get_text(" ", strip=True)
                    if cell.name == "th":
                        for run in target.paragraphs[0].runs:
                            run.bold = True
            return
        if name in {"div", "section", "article", "main", "header", "footer", "body", "html"}:
            for child in node.children:
                walk(child)
            return
        if name in {"img", "br", "hr"}:
            return
        text = node.get_text(" ", strip=True)
        if text:
            document.add_paragraph(text)
        else:
            for child in node.children:
                walk(child)

    for child in body.children:
        walk(child)

    if not document.paragraphs and not document.tables:
        document.add_paragraph("This HTML document did not contain importable content.")
    destination = ctx.work_dir / output_name(source, "docx")
    document.save(destination)
    ctx.report(80, "Built Word document")
    return ctx.publish(destination, output_name(source, "docx"))


def odt_to_docx(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(20, "Converting OpenDocument text")
    try:
        converted = libreoffice_convert(source, ctx.work_dir, "docx")
        ctx.report(90, "Converted with LibreOffice")
        return ctx.publish(converted, output_name(source, "docx"))
    except (EngineUnavailable, RuntimeError):
        from odf import teletype
        from odf.opendocument import load
        from odf.text import H, P

        from docx import Document

        ctx.notes.append("LibreOffice unavailable; rebuilt text with the ODF fallback.")
        document = load(str(source))
        output = Document()
        for paragraph in document.getElementsByType(P):
            text = teletype.extractText(paragraph)
            if text.strip():
                output.add_paragraph(text.strip())
        for heading in document.getElementsByType(H):
            text = teletype.extractText(heading)
            if text.strip():
                output.add_heading(text.strip(), level=2)
        if not output.paragraphs:
            output.add_paragraph("This OpenDocument file did not contain extractable text.")
        destination = ctx.work_dir / output_name(source, "docx")
        output.save(destination)
        return ctx.publish(destination, output_name(source, "docx"))


def rtf_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(20, "Converting Rich Text")
    try:
        converted = libreoffice_convert(source, ctx.work_dir, "pdf")
        ctx.report(90, "Converted with LibreOffice")
        return ctx.publish(converted, output_name(source, "pdf"))
    except (EngineUnavailable, RuntimeError):
        from striprtf.striprtf import rtf_to_text

        ctx.notes.append("LibreOffice unavailable; used plain-text RTF reconstruction.")
        raw = source.read_bytes().decode("latin-1", "ignore")
        text = rtf_to_text(raw, errors="ignore")
        if not text.strip():
            raise ValueError("This RTF file did not contain extractable text.")
        destination = ctx.work_dir / output_name(source, "pdf")
        _text_to_pdf(text, destination, font_size=10)
        return ctx.publish(destination, output_name(source, "pdf"))


def doc_to_docx(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Upgrading legacy Word document")
    converted = libreoffice_convert(source, ctx.work_dir, "docx")
    ctx.report(90, "Converted with LibreOffice")
    return ctx.publish(converted, output_name(source, "docx"))


def docx_to_odt(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting Word to OpenDocument")
    converted = libreoffice_convert(source, ctx.work_dir, "odt")
    ctx.report(90, "Converted with LibreOffice")
    return ctx.publish(converted, output_name(source, "odt"))


def docx_to_rtf(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting Word to Rich Text")
    try:
        converted = libreoffice_convert(source, ctx.work_dir, "rtf")
        ctx.report(90, "Converted with LibreOffice")
        return ctx.publish(converted, output_name(source, "rtf"))
    except (EngineUnavailable, RuntimeError):
        from docx import Document

        ctx.notes.append("LibreOffice unavailable; generated RTF with built-in writer.")
        doc = Document(str(source))
        lines = []
        for para in doc.paragraphs:
            escaped = para.text.replace("\\", "\\\\").replace("{", "\\{").replace("}", "\\}")
            lines.append(escaped + "\\par")
        rtf_body = "{\\rtf1\\ansi\\deff0\n" + "\n".join(lines) + "\n}"
        return ctx.publish_bytes(rtf_body.encode("utf-8"), output_name(source, "rtf"))


def txt_to_docx(paths: list[Path], ctx: ConversionContext) -> Path:
    from docx import Document

    source = paths[0]
    text = source.read_text(encoding="utf-8", errors="replace")
    ctx.report(30, "Building Word document from text")
    doc = Document()
    for block in text.splitlines():
        doc.add_paragraph(block)
    destination = ctx.work_dir / output_name(source, "docx")
    doc.save(destination)
    ctx.report(90, "Word document created")
    return ctx.publish(destination, output_name(source, "docx"))


def markdown_to_docx(paths: list[Path], ctx: ConversionContext) -> Path:
    import markdown as md_lib

    source = paths[0]
    raw_md = source.read_text(encoding="utf-8", errors="replace")
    html = md_lib.markdown(raw_md, extensions=["tables", "fenced_code"])
    html_path = ctx.work_dir / f"{source.stem}.html"
    html_path.write_text(f"<html><body>{html}</body></html>", encoding="utf-8")
    result = html_to_docx([html_path], ctx)
    final_name = output_name(source, "docx")
    final_path = ctx.output_dir / final_name
    if result.name != final_name:
        shutil.move(str(result), str(final_path))
        return final_path
    return result


__all__ = [
    "docx_to_pdf",
    "docx_to_txt",
    "txt_to_pdf",
    "docx_to_html",
    "html_to_docx",
    "odt_to_docx",
    "rtf_to_pdf",
    "doc_to_docx",
    "docx_to_odt",
    "docx_to_rtf",
    "txt_to_docx",
    "markdown_to_docx",
]
