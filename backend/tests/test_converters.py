"""Every advertised conversion must produce a valid, non-empty file."""

from __future__ import annotations

import uuid
from pathlib import Path

import pytest

from app import storage
from app.converters import HANDLERS
from app.converters.base import ConversionContext
from app.engines import engine_status
from app.registry import TOOLS
from app.validation import check_output


def _settings_for(spec) -> dict:
    merged = dict(spec.settings)
    merged.setdefault("output", spec.outputs[0]["value"])
    if spec.slug in {"protect-pdf", "unlock-pdf"}:
        merged["password"] = "cube-test-password"
    return merged


def _context(spec) -> ConversionContext:
    job_id = f"test{uuid.uuid4().hex[:12]}"
    storage.prepare_job_dirs(job_id)
    return ConversionContext(
        job_id=job_id,
        settings=_settings_for(spec),
        work_dir=storage.work_dir(job_id),
        output_dir=storage.output_dir(job_id),
        progress=lambda *_args: None,
    )


@pytest.mark.parametrize("spec", TOOLS, ids=[tool.slug for tool in TOOLS])
def test_every_tool_produces_valid_output(spec, samples):
    from app.engines import EngineUnavailable

    status = engine_status()
    missing = [engine for engine in spec.requires if not status.get(engine, False)]
    if missing:
        pytest.skip(f"required engine not installed: {', '.join(missing)}")

    inputs = [samples[fmt] for fmt in spec.from_formats if fmt in samples]
    assert inputs, f"no sample fixture for {spec.from_formats}"
    if spec.multiple:
        inputs = [inputs[0], inputs[0]]

    context = _context(spec)
    if spec.slug == "unlock-pdf":
        import fitz

        locked = context.work_dir / "locked.pdf"
        with fitz.open(inputs[0]) as doc:
            doc.save(locked, encryption=fitz.PDF_ENCRYPT_AES_256, user_pw="cube-test-password", owner_pw="cube-test-password")
        inputs = [locked]

    handler = HANDLERS[spec.handler]
    try:
        result = handler(inputs, context)
    except EngineUnavailable as exc:
        pytest.skip(str(exc))

    assert isinstance(result, Path)
    assert result.exists(), "converter did not create the output file"
    extension = check_output(result, {spec.to, "zip"})
    assert result.stat().st_size > 0
    assert extension in {spec.to, "zip"}


def test_pdf_text_extraction_contains_content(samples):
    from app.registry import TOOL_MAP

    spec = TOOL_MAP["pdf-to-txt"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["pdf"]], context)
    text = result.read_text(encoding="utf-8")
    assert "CUBE Nexus sample page 1" in text
    assert "page 2" in text


def test_pdf_to_docx_rebuilds_editable_text(samples):
    from docx import Document

    from app.registry import TOOL_MAP

    spec = TOOL_MAP["pdf-to-word"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["pdf"]], context)
    document = Document(str(result))
    content = "\n".join(paragraph.text for paragraph in document.paragraphs)
    assert "CUBE Nexus sample page 1" in content


def test_xlsx_to_csv_exports_real_values(samples):
    from app.registry import TOOL_MAP

    spec = TOOL_MAP["xlsx-to-csv"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["xlsx"]], context)
    content = result.read_text(encoding="utf-8-sig")
    assert "Alpha" in content
    assert "Gamma" in content


def test_docx_to_html_preserves_heading(samples):
    from app.registry import TOOL_MAP

    spec = TOOL_MAP["docx-to-html"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["docx"]], context)
    html = result.read_text(encoding="utf-8")
    assert "CUBE Nexus sample document" in html
    assert "<h1" in html.lower()


def test_png_to_svg_is_raster_embedded(samples):
    from app.registry import TOOL_MAP

    spec = TOOL_MAP["png-to-svg"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["png"]], context)
    svg = result.read_text(encoding="utf-8")
    assert svg.lstrip().startswith("<?xml")
    assert "data:image/png;base64," in svg


def test_multi_image_pdf_has_one_page_per_image(samples):
    import fitz

    from app.registry import TOOL_MAP

    spec = TOOL_MAP["jpg-to-pdf"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["jpg"], samples["jpg"], samples["png"]], context)
    document = fitz.open(result)
    assert document.page_count == 3
    document.close()


def test_pdf_to_image_zip_contains_pages(samples):
    import zipfile

    from app.registry import TOOL_MAP

    spec = TOOL_MAP["pdf-to-png"]
    context = _context(spec)
    result = HANDLERS[spec.handler]([samples["pdf"]], context)
    assert result.suffix == ".zip"
    with zipfile.ZipFile(result) as archive:
        names = archive.namelist()
        assert len(names) == 2
        assert all(name.endswith(".png") for name in names)
