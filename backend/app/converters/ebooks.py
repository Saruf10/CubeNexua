"""Ebook conversion handlers (EPUB <-> PDF) using PyMuPDF."""

from __future__ import annotations

import html as html_lib
import zipfile
from pathlib import Path

from ..engines import parse_pages
from .base import ConversionContext, output_name


def epub_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    source = paths[0]
    ctx.report(20, "Reading EPUB book")
    doc = fitz.open(source)
    try:
        pdf_bytes = doc.convert_to_pdf()
    finally:
        doc.close()

    pdf_doc = fitz.open("pdf", pdf_bytes)
    try:
        destination = ctx.work_dir / output_name(source, "pdf")
        pdf_doc.save(destination, garbage=3, deflate=True)
    finally:
        pdf_doc.close()
    ctx.report(90, "Generated paginated PDF")
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_to_epub(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    source = paths[0]
    doc = fitz.open(source)
    if doc.needs_pass or doc.is_encrypted:
        doc.close()
        raise ValueError("The PDF is password protected and cannot be converted.")

    try:
        pages = parse_pages(ctx.option("pages", "all"), doc.page_count)
        title = html_lib.escape(source.stem)
        chapters: list[tuple[str, str]] = []
        for pos, page_index in enumerate(pages):
            text = doc[page_index].get_text("text").strip()
            paragraphs = [
                f"<p>{html_lib.escape(line.strip())}</p>"
                for line in text.splitlines()
                if line.strip()
            ]
            body = "\n".join(paragraphs) if paragraphs else "<p>(Blank page)</p>"
            xhtml = (
                '<?xml version="1.0" encoding="utf-8"?>\n'
                '<html xmlns="http://www.w3.org/1999/xhtml">\n'
                f"<head><title>{title} - Page {page_index + 1}</title></head>\n"
                f"<body><h2>Page {page_index + 1}</h2>\n{body}\n</body></html>\n"
            )
            chapters.append((f"page_{page_index + 1:03d}.xhtml", xhtml))
            ctx.report(10 + (pos + 1) / max(1, len(pages)) * 75, f"Reflowed page {page_index + 1}")
    finally:
        doc.close()

    manifest_items = "\n".join(
        f'    <item id="p{i}" href="{name}" media-type="application/xhtml+xml"/>'
        for i, (name, _) in enumerate(chapters, 1)
    )
    spine_items = "\n".join(f'    <itemref idref="p{i}"/>' for i in range(1, len(chapters) + 1))
    opf = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid">\n'
        '  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n'
        f'    <dc:identifier id="uid">cube-nexus-{source.stem}</dc:identifier>\n'
        f"    <dc:title>{title}</dc:title>\n"
        "    <dc:language>en</dc:language>\n"
        "  </metadata>\n"
        "  <manifest>\n"
        f"{manifest_items}\n"
        "  </manifest>\n"
        "  <spine>\n"
        f"{spine_items}\n"
        "  </spine>\n"
        "</package>\n"
    )
    container_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n'
        "  <rootfiles>\n"
        '    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>\n'
        "  </rootfiles>\n"
        "</container>\n"
    )

    destination = ctx.work_dir / output_name(source, "epub")
    with zipfile.ZipFile(destination, "w") as epub:
        epub.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        epub.writestr("META-INF/container.xml", container_xml, compress_type=zipfile.ZIP_DEFLATED)
        epub.writestr("OEBPS/content.opf", opf, compress_type=zipfile.ZIP_DEFLATED)
        for name, xhtml in chapters:
            epub.writestr(f"OEBPS/{name}", xhtml, compress_type=zipfile.ZIP_DEFLATED)

    return ctx.publish(destination, output_name(source, "epub"))


__all__ = ["epub_to_pdf", "pdf_to_epub"]
