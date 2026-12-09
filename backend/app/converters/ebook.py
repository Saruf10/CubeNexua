"""Ebook conversion handlers (EPUB <-> PDF)."""

from __future__ import annotations

import html as html_lib
import uuid
import zipfile
from pathlib import Path

from bs4 import BeautifulSoup

from .base import ConversionContext, output_name
from .documents import _text_to_pdf
from .pdf import _open_pdf


def epub_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz

    source = paths[0]
    ctx.report(20, "Opening EPUB")
    try:
        ebook = fitz.open(source)
        try:
            pdf_bytes = ebook.convert_to_pdf()
        finally:
            ebook.close()
        pdf_doc = fitz.open("pdf", pdf_bytes)
        try:
            if pdf_doc.page_count > 0:
                destination = ctx.work_dir / output_name(source, "pdf")
                pdf_doc.save(destination, garbage=3, deflate=True)
                return ctx.publish(destination, output_name(source, "pdf"))
        finally:
            pdf_doc.close()
    except Exception:
        pass

    # Fallback: extract XHTML chapters and render via ReportLab
    chapters: list[str] = []
    with zipfile.ZipFile(source) as archive:
        for name in sorted(archive.namelist()):
            if name.lower().endswith((".xhtml", ".html", ".htm")):
                soup = BeautifulSoup(archive.read(name).decode("utf-8", errors="replace"), "html.parser")
                text = soup.get_text("\n").strip()
                if text:
                    chapters.append(text)
    if not chapters:
        raise ValueError("No readable text was found inside this EPUB.")
    destination = ctx.work_dir / output_name(source, "pdf")
    _text_to_pdf("\n\n".join(chapters), destination)
    return ctx.publish(destination, output_name(source, "pdf"))


def pdf_to_epub(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    document = _open_pdf(source)
    book_id = str(uuid.uuid4())
    title = html_lib.escape(source.stem)
    pages_xhtml: list[tuple[str, str]] = []
    try:
        total = document.page_count
        for index in range(total):
            text = document[index].get_text("text").strip()
            paragraphs = [
                f"<p>{html_lib.escape(line.strip())}</p>"
                for line in text.splitlines()
                if line.strip()
            ] or ["<p></p>"]
            xhtml = (
                '<?xml version="1.0" encoding="utf-8"?>\n'
                '<!DOCTYPE html>\n'
                '<html xmlns="http://www.w3.org/1999/xhtml" lang="en">\n'
                f'<head><title>{title} - Page {index + 1}</title></head>\n'
                f'<body><h2>Page {index + 1}</h2>{"".join(paragraphs)}</body>\n'
                '</html>\n'
            )
            pages_xhtml.append((f"page_{index + 1:03d}.xhtml", xhtml))
            ctx.report(10 + (index + 1) / max(1, total) * 75, f"Converted page {index + 1}")
    finally:
        document.close()

    manifest_items = [
        '<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
        '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
    ]
    spine_items: list[str] = []
    nav_links: list[str] = []
    ncx_points: list[str] = []

    for idx, (filename, _) in enumerate(pages_xhtml, start=1):
        item_id = f"p{idx}"
        manifest_items.append(f'<item id="{item_id}" href="{filename}" media-type="application/xhtml+xml"/>')
        spine_items.append(f'<itemref idref="{item_id}"/>')
        nav_links.append(f'<li><a href="{filename}">Page {idx}</a></li>')
        ncx_points.append(
            f'<navPoint id="navPoint-{idx}" playOrder="{idx}">'
            f'<navLabel><text>Page {idx}</text></navLabel>'
            f'<content src="{filename}"/></navPoint>'
        )

    opf = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0">\n'
        '  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">\n'
        f'    <dc:identifier id="bookid">urn:uuid:{book_id}</dc:identifier>\n'
        f'    <dc:title>{title}</dc:title>\n'
        '    <dc:language>en</dc:language>\n'
        '  </metadata>\n'
        f'  <manifest>{"".join(manifest_items)}</manifest>\n'
        f'  <spine toc="ncx">{"".join(spine_items)}</spine>\n'
        '</package>\n'
    )
    nav = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="en">\n'
        f'<head><title>{title}</title></head>\n'
        f'<body><nav epub:type="toc"><h1>Contents</h1><ol>{"".join(nav_links)}</ol></nav></body>\n'
        '</html>\n'
    )
    ncx = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">\n'
        f'  <head><meta name="dtb:uid" content="urn:uuid:{book_id}"/></head>\n'
        f'  <docTitle><text>{title}</text></docTitle>\n'
        f'  <navMap>{"".join(ncx_points)}</navMap>\n'
        '</ncx>\n'
    )
    container = (
        '<?xml version="1.0" encoding="utf-8"?>\n'
        '<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">\n'
        '  <rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles>\n'
        '</container>\n'
    )

    destination = ctx.work_dir / output_name(source, "epub")
    with zipfile.ZipFile(destination, "w") as epub:
        epub.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        epub.writestr("META-INF/container.xml", container, compress_type=zipfile.ZIP_DEFLATED)
        epub.writestr("OEBPS/content.opf", opf, compress_type=zipfile.ZIP_DEFLATED)
        epub.writestr("OEBPS/nav.xhtml", nav, compress_type=zipfile.ZIP_DEFLATED)
        epub.writestr("OEBPS/toc.ncx", ncx, compress_type=zipfile.ZIP_DEFLATED)
        for filename, xhtml in pages_xhtml:
            epub.writestr(f"OEBPS/{filename}", xhtml, compress_type=zipfile.ZIP_DEFLATED)

    return ctx.publish(destination, output_name(source, "epub"))


__all__ = ["epub_to_pdf", "pdf_to_epub"]
