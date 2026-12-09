"""Conversion handler registry."""

from __future__ import annotations

from typing import Callable

from . import archive, documents, ebook, images, media, pdf, presentations, spreadsheets, web

Handler = Callable[..., object]

HANDLERS: dict[str, Handler] = {
    # PDF
    "pdf_to_docx": pdf.pdf_to_docx,
    "pdf_to_image": pdf.pdf_to_image,
    "pdf_to_txt": pdf.pdf_to_txt,
    "pdf_to_xlsx": pdf.pdf_to_xlsx,
    "pdf_to_pptx": pdf.pdf_to_pptx,
    "pdf_ocr": pdf.pdf_ocr,
    "pdf_merge": pdf.pdf_merge,
    "pdf_split": pdf.pdf_split,
    "pdf_compress": pdf.pdf_compress,
    "pdf_rotate": pdf.pdf_rotate,
    "pdf_protect": pdf.pdf_protect,
    "pdf_unlock": pdf.pdf_unlock,
    "pdf_watermark": pdf.pdf_watermark,
    "pdf_to_html": pdf.pdf_to_html,
    "pdf_to_markdown": pdf.pdf_to_markdown,
    # Images
    "image_convert": images.image_convert,
    "heic_to_image": images.heic_to_image,
    "svg_to_png": images.svg_to_png,
    "png_to_svg": images.png_to_svg,
    "images_to_pdf": images.images_to_pdf,
    "png_to_ico": images.png_to_ico,
    "compress_image": images.compress_image,
    "resize_image": images.resize_image,
    "tiff_to_jpg": images.tiff_to_jpg,
    "tiff_to_pdf": images.tiff_to_pdf,
    # Documents
    "docx_to_pdf": documents.docx_to_pdf,
    "docx_to_txt": documents.docx_to_txt,
    "txt_to_pdf": documents.txt_to_pdf,
    "docx_to_html": documents.docx_to_html,
    "html_to_docx": documents.html_to_docx,
    "odt_to_docx": documents.odt_to_docx,
    "rtf_to_pdf": documents.rtf_to_pdf,
    "doc_to_docx": documents.doc_to_docx,
    "docx_to_odt": documents.docx_to_odt,
    "docx_to_rtf": documents.docx_to_rtf,
    "txt_to_docx": documents.txt_to_docx,
    "markdown_to_docx": documents.markdown_to_docx,
    # Spreadsheets
    "csv_to_xlsx": spreadsheets.csv_to_xlsx,
    "xlsx_to_csv": spreadsheets.xlsx_to_csv,
    "xls_to_xlsx": spreadsheets.xls_to_xlsx,
    "xlsx_to_pdf": spreadsheets.xlsx_to_pdf,
    "csv_to_pdf": spreadsheets.csv_to_pdf,
    "xlsx_to_html": spreadsheets.xlsx_to_html,
    "xlsx_to_ods": spreadsheets.xlsx_to_ods,
    "ods_to_xlsx": spreadsheets.ods_to_xlsx,
    "xlsx_to_json": spreadsheets.xlsx_to_json,
    "json_to_xlsx": spreadsheets.json_to_xlsx,
    # Presentations
    "pptx_to_pdf": presentations.pptx_to_pdf,
    "pptx_to_image": presentations.pptx_to_image,
    "ppt_to_pptx": presentations.ppt_to_pptx,
    "pptx_to_odp": presentations.pptx_to_odp,
    "odp_to_pptx": presentations.odp_to_pptx,
    # Web & Code
    "html_to_pdf": web.html_to_pdf,
    "json_to_csv": web.json_to_csv,
    "csv_to_json": web.csv_to_json,
    "xml_to_json": web.xml_to_json,
    "json_to_xml": web.json_to_xml,
    "md_to_html": web.md_to_html,
    "html_to_md": web.html_to_md,
    # Ebook
    "epub_to_pdf": ebook.epub_to_pdf,
    "pdf_to_epub": ebook.pdf_to_epub,
    # Archive
    "rar_to_zip": archive.rar_to_zip,
    # Video & Audio
    "mp4_to_mov": media.mp4_to_mov,
    "mov_to_mp4": media.mov_to_mp4,
    "mp4_to_gif": media.mp4_to_gif,
    "gif_to_mp4": media.gif_to_mp4,
    "mp4_to_webm": media.mp4_to_webm,
    "compress_video": media.compress_video,
    "video_to_mp3": media.video_to_mp3,
    "mp3_to_wav": media.mp3_to_wav,
    "wav_to_mp3": media.wav_to_mp3,
    "audio_to_mp3": media.wav_to_mp3,
    "audio_to_mp3": media.wav_to_mp3,
    "audio_to_mp3": media.wav_to_mp3,
    "mp3_to_flac": media.mp3_to_flac,
    "flac_to_mp3": media.flac_to_mp3,
    "m4a_to_mp3": media.m4a_to_mp3,
    "audio_to_text": media.audio_to_text,
}

__all__ = ["HANDLERS", "Handler"]
