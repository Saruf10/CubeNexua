"""Web and structured-data conversion handlers (HTML, Markdown, JSON, XML, CSV)."""

from __future__ import annotations

import csv
import html as html_lib
import io
import json
import xml.etree.ElementTree as ET
from pathlib import Path

from bs4 import BeautifulSoup, NavigableString, Tag

from ..engines import libreoffice_available, libreoffice_convert
from .base import ConversionContext, output_name
from .documents import _text_to_pdf


def _read_text(path: Path) -> str:
    raw = path.read_bytes()
    for encoding in ("utf-8-sig", "utf-8", "cp1252", "latin-1"):
        try:
            return raw.decode(encoding)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def html_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(20, "Rendering HTML")
    if libreoffice_available():
        try:
            html_copy = ctx.work_dir / f"{source.stem}.html"
            if source.suffix.lower() not in {".html", ".htm"}:
                html_copy.write_bytes(source.read_bytes())
            else:
                html_copy = source
            produced = libreoffice_convert(html_copy, ctx.work_dir, "pdf")
            return ctx.publish(produced, output_name(source, "pdf"))
        except Exception:
            pass

    soup = BeautifulSoup(_read_text(source), "html.parser")
    for tag in soup(["script", "style"]):
        tag.decompose()
    text = soup.get_text("\n")
    lines = [line.strip() for line in text.splitlines() if line.strip()]
    destination = ctx.work_dir / output_name(source, "pdf")
    _text_to_pdf("\n".join(lines) or source.stem, destination)
    return ctx.publish(destination, output_name(source, "pdf"))


def _flatten_record(record: object, prefix: str = "") -> dict[str, str]:
    flat: dict[str, str] = {}
    if isinstance(record, dict):
        for key, value in record.items():
            full_key = f"{prefix}.{key}" if prefix else str(key)
            if isinstance(value, dict):
                flat.update(_flatten_record(value, full_key))
            elif isinstance(value, list):
                flat[full_key] = json.dumps(value, ensure_ascii=False)
            elif value is None:
                flat[full_key] = ""
            else:
                flat[full_key] = str(value)
    else:
        flat[prefix or "value"] = "" if record is None else str(record)
    return flat


def json_to_csv(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Parsing JSON records")
    data = json.loads(_read_text(source))
    if isinstance(data, dict):
        if len(data) == 1 and isinstance(next(iter(data.values())), list):
            rows_raw = next(iter(data.values()))
        else:
            rows_raw = [data]
    elif isinstance(data, list):
        rows_raw = data
    else:
        rows_raw = [{"value": data}]

    if not rows_raw:
        raise ValueError("The JSON file does not contain any records to export.")

    records = [_flatten_record(item) for item in rows_raw]
    fieldnames: list[str] = []
    seen: set[str] = set()
    for record in records:
        for key in record:
            if key not in seen:
                seen.add(key)
                fieldnames.append(key)

    buffer = io.StringIO()
    writer = csv.DictWriter(buffer, fieldnames=fieldnames, extrasaction="ignore")
    writer.writeheader()
    writer.writerows(records)
    return ctx.publish_bytes(buffer.getvalue().encode("utf-8-sig"), output_name(source, "csv"))


def csv_to_json(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Reading CSV rows")
    text = _read_text(source)
    reader = csv.DictReader(io.StringIO(text))
    records = [dict(row) for row in reader]
    if not records:
        rows = list(csv.reader(io.StringIO(text)))
        if not rows:
            raise ValueError("The CSV file is empty.")
        records = [{"column_" + str(i + 1): cell for i, cell in enumerate(row)} for row in rows]
    payload = json.dumps(records, indent=2, ensure_ascii=False) + "\n"
    return ctx.publish_bytes(payload.encode("utf-8"), output_name(source, "json"))


def _element_to_obj(element: ET.Element) -> object:
    result: dict[str, object] = {}
    for attr_key, attr_val in element.attrib.items():
        result[f"@{attr_key}"] = attr_val
    children = list(element)
    text = (element.text or "").strip()
    if not children and not result:
        return text
    if text:
        result["#text"] = text
    for child in children:
        tag = child.tag.split("}")[-1] if "}" in child.tag else child.tag
        child_val = _element_to_obj(child)
        if tag in result:
            existing = result[tag]
            if isinstance(existing, list):
                existing.append(child_val)
            else:
                result[tag] = [existing, child_val]
        else:
            result[tag] = child_val
    return result


def xml_to_json(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(30, "Parsing XML document")
    root = ET.fromstring(_read_text(source))
    root_tag = root.tag.split("}")[-1] if "}" in root.tag else root.tag
    payload = json.dumps({root_tag: _element_to_obj(root)}, indent=2, ensure_ascii=False) + "\n"
    return ctx.publish_bytes(payload.encode("utf-8"), output_name(source, "json"))


def _obj_to_element(tag: str, value: object) -> ET.Element:
    safe_tag = "".join(ch if ch.isalnum() or ch in {"_", "-", "."} else "_" for ch in str(tag)) or "item"
    if safe_tag[0].isdigit():
        safe_tag = f"item_{safe_tag}"
    element = ET.Element(safe_tag)
    if isinstance(value, dict):
        for k, v in value.items():
            key_str = str(k)
            if key_str.startswith("@") and len(key_str) > 1:
                element.set(key_str[1:], "" if v is None else str(v))
            elif key_str == "#text":
                element.text = "" if v is None else str(v)
            elif isinstance(v, list):
                for item in v:
                    element.append(_obj_to_element(key_str, item))
            else:
                element.append(_obj_to_element(key_str, v))
    elif isinstance(value, list):
        for item in value:
            element.append(_obj_to_element("item", item))
    elif value is not None:
        element.text = str(value)
    return element


def json_to_xml(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(30, "Serialising JSON to XML")
    data = json.loads(_read_text(source))
    if isinstance(data, dict) and len(data) == 1:
        root_key, root_val = next(iter(data.items()))
        root = _obj_to_element(root_key, root_val)
    else:
        root = _obj_to_element("root", data)
    ET.indent(root, space="  ")
    xml_bytes = b'<?xml version="1.0" encoding="utf-8"?>\n' + ET.tostring(root, encoding="utf-8") + b"\n"
    return ctx.publish_bytes(xml_bytes, output_name(source, "xml"))


def md_to_html(paths: list[Path], ctx: ConversionContext) -> Path:
    import markdown

    source = paths[0]
    ctx.report(30, "Rendering Markdown")
    body = markdown.markdown(_read_text(source), extensions=["tables", "fenced_code", "toc", "sane_lists"])
    document_html = (
        "<!doctype html><html lang=\"en\"><head><meta charset=\"utf-8\">"
        f"<title>{html_lib.escape(source.stem)}</title>"
        "<style>body{font-family:system-ui,-apple-system,sans-serif;max-width:820px;margin:2rem auto;padding:0 1.25rem;line-height:1.65;color:#0f172a;}"
        "pre,code{background:#f1f5f9;border-radius:4px;padding:0.15em 0.35em;}pre{padding:1rem;overflow-x:auto;}"
        "table{border-collapse:collapse;width:100%;margin:1rem 0;}th,td{border:1px solid #cbd5e1;padding:0.5rem 0.75rem;text-align:left;}"
        "blockquote{border-left:3px solid #94a3b8;margin:1rem 0;padding-left:1rem;color:#475569;}</style>"
        f"</head><body>{body}</body></html>\n"
    )
    return ctx.publish_bytes(document_html.encode("utf-8"), output_name(source, "html"))


def _node_to_md(node) -> str:
    if isinstance(node, NavigableString):
        return str(node)
    if not isinstance(node, Tag):
        return ""
    name = node.name.lower()
    if name in {"script", "style", "noscript"}:
        return ""
    inner = "".join(_node_to_md(child) for child in node.children)
    if name in {"h1", "h2", "h3", "h4", "h5", "h6"}:
        level = int(name[1])
        return f"\n\n{'#' * level} {inner.strip()}\n\n"
    if name == "p":
        return f"\n\n{inner.strip()}\n\n"
    if name == "br":
        return "  \n"
    if name == "hr":
        return "\n\n---\n\n"
    if name in {"strong", "b"}:
        return f"**{inner.strip()}**" if inner.strip() else ""
    if name in {"em", "i"}:
        return f"*{inner.strip()}*" if inner.strip() else ""
    if name == "code":
        if node.parent and node.parent.name == "pre":
            return inner
        return f"`{inner.strip()}`"
    if name == "pre":
        return f"\n\n```\n{node.get_text()}\n```\n\n"
    if name == "a":
        href = node.get("href", "").strip()
        label = inner.strip() or href
        return f"[{label}]({href})" if href else label
    if name == "blockquote":
        lines = [f"> {line}" for line in inner.strip().splitlines() if line.strip()]
        return "\n\n" + "\n".join(lines) + "\n\n"
    if name in {"ul", "ol"}:
        items: list[str] = []
        for idx, li in enumerate(node.find_all("li", recursive=False), start=1):
            prefix = f"{idx}. " if name == "ol" else "- "
            items.append(prefix + "".join(_node_to_md(c) for c in li.children).strip())
        return "\n\n" + "\n".join(items) + "\n\n"
    if name == "li":
        return f"- {inner.strip()}\n"
    return inner


def html_to_md(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(30, "Converting HTML to Markdown")
    soup = BeautifulSoup(_read_text(source), "html.parser")
    root = soup.body or soup
    raw_md = "".join(_node_to_md(child) for child in root.children)
    lines = [line.rstrip() for line in raw_md.splitlines()]
    cleaned: list[str] = []
    blank = 0
    for line in lines:
        if not line:
            blank += 1
            if blank <= 1:
                cleaned.append("")
        else:
            blank = 0
            cleaned.append(line)
    output = "\n".join(cleaned).strip()
    if not output:
        raise ValueError("No readable content was found in the HTML file.")
    return ctx.publish_bytes((output + "\n").encode("utf-8"), output_name(source, "md"))


__all__ = [
    "html_to_pdf",
    "json_to_csv",
    "csv_to_json",
    "xml_to_json",
    "json_to_xml",
    "md_to_html",
    "html_to_md",
]
