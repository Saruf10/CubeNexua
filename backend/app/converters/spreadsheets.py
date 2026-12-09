"""Spreadsheet and delimited-data conversions."""

from __future__ import annotations

import csv
import io
from pathlib import Path

from ..engines import EngineUnavailable, libreoffice_convert
from .base import ConversionContext, output_name


def _delimiter_for(source: Path, choice: str) -> str:
    mapping = {"comma": ",", "semicolon": ";", "tab": "\t"}
    if choice in mapping:
        return mapping[choice]
    try:
        sample = source.read_text(encoding="utf-8-sig", errors="replace")[:8192]
        return csv.Sniffer().sniff(sample, delimiters=",;\t|").delimiter
    except (csv.Error, OSError):
        return ","


def _read_rows(source: Path, delimiter: str, encoding: str = "utf-8-sig") -> list[list[str]]:
    with source.open("r", encoding=encoding, errors="replace", newline="") as handle:
        return [row for row in csv.reader(handle, delimiter=delimiter)]


def csv_to_xlsx(paths: list[Path], ctx: ConversionContext) -> Path:
    from openpyxl import Workbook
    from openpyxl.styles import Font, PatternFill
    from openpyxl.utils import get_column_letter

    source = paths[0]
    delimiter = _delimiter_for(source, str(ctx.option("delimiter", "auto")).lower())
    rows = _read_rows(source, delimiter)
    if not rows:
        raise ValueError("The CSV file is empty.")

    workbook = Workbook()
    sheet = workbook.active
    sheet.title = "Data"
    for row_index, row in enumerate(rows, start=1):
        for column_index, value in enumerate(row, start=1):
            cell = sheet.cell(row=row_index, column=column_index, value=value)
            if row_index == 1:
                cell.font = Font(bold=True, color="FFFFFF")
                cell.fill = PatternFill("solid", fgColor="1B4B66")

    for column_index in range(1, min(len(rows[0]), 26) + 1):
        values = [str(row[column_index - 1]) for row in rows[:200] if column_index - 1 < len(row)]
        width = min(48, max(10, max((len(value) for value in values), default=8) + 2))
        sheet.column_dimensions[get_column_letter(column_index)].width = width
    sheet.freeze_panes = "A2"

    destination = ctx.work_dir / output_name(source, "xlsx")
    workbook.save(destination)
    ctx.report(80, "Wrote Excel workbook")
    return ctx.publish(destination, output_name(source, "xlsx"))


def xlsx_to_csv(paths: list[Path], ctx: ConversionContext) -> Path:
    from openpyxl import load_workbook

    source = paths[0]
    workbook = load_workbook(source, data_only=True, read_only=True)
    mode = str(ctx.option("sheet", "first")).lower()

    def sheet_csv(sheet) -> bytes:
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        for row in sheet.iter_rows(values_only=True):
            if row is None:
                continue
            writer.writerow(["" if value is None else value for value in row])
        return buffer.getvalue().encode("utf-8-sig")

    names = workbook.sheetnames
    if not names:
        raise ValueError("The workbook does not contain any worksheets.")

    if mode == "all" and len(names) > 1:
        entries = []
        for name in names:
            content = sheet_csv(workbook[name])
            temporary = ctx.work_dir / f"{source.stem}-{name}.csv"
            temporary.write_bytes(content)
            entries.append((f"{name}.csv", temporary))
        workbook.close()
        ctx.report(80, "Exported all worksheets")
        return ctx.publish_zip(entries, f"{source.stem}-csv.zip")

    content = sheet_csv(workbook[names[0]])
    workbook.close()
    ctx.report(80, "Exported worksheet")
    return ctx.publish_bytes(content, output_name(source, "csv"))


def xls_to_xlsx(paths: list[Path], ctx: ConversionContext) -> Path:
    import xlrd
    from openpyxl import Workbook

    source = paths[0]
    book = xlrd.open_workbook(str(source))
    workbook = Workbook()
    workbook.remove(workbook.active)
    for sheet_index in range(book.nsheets):
        origin = book.sheet_by_index(sheet_index)
        sheet = workbook.create_sheet(origin.name[:31] or f"Sheet{sheet_index + 1}")
        for row_index in range(origin.nrows):
            for column_index in range(origin.ncols):
                cell = origin.cell(row_index, column_index)
                value = cell.value
                if cell.ctype == xlrd.XL_CELL_DATE:
                    try:
                        value = xlrd.xldate_as_datetime(value, book.datemode)
                    except (ValueError, OverflowError):
                        value = str(cell.value)
                elif cell.ctype == xlrd.XL_CELL_BOOLEAN:
                    value = bool(value)
                elif cell.ctype == xlrd.XL_CELL_ERROR:
                    value = f"#ERROR({value})"
                sheet.cell(row=row_index + 1, column=column_index + 1, value=value)
    if not workbook.worksheets:
        raise ValueError("The XLS workbook is empty.")
    destination = ctx.work_dir / output_name(source, "xlsx")
    workbook.save(destination)
    ctx.report(80, "Upgraded legacy workbook")
    return ctx.publish(destination, output_name(source, "xlsx"))


def _rows_for_sheet(sheet) -> list[list[str]]:
    rows: list[list[str]] = []
    for row in sheet.iter_rows(values_only=True):
        if row is None or all(value is None or str(value).strip() == "" for value in row):
            continue
        rows.append(["" if value is None else str(value) for value in row])
    return rows


def _table_pdf(
    sections: list[tuple[str, list[list[str]]]],
    destination: Path,
    *,
    orientation: str = "portrait",
    page_size: str = "a4",
    font_size: float = 8,
) -> None:
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import A4, LETTER, landscape
    from reportlab.lib.styles import ParagraphStyle
    from reportlab.lib.units import mm
    from reportlab.platypus import LongTable, Paragraph, SimpleDocTemplate, Spacer, TableStyle

    page = LETTER if page_size == "letter" else A4
    if orientation == "landscape":
        page = landscape(page)
    margin = 14 * mm
    available_width = page[0] - margin * 2
    style = ParagraphStyle("Cell", fontName="Helvetica", fontSize=font_size, leading=font_size * 1.25)
    heading = ParagraphStyle("Heading", fontName="Helvetica-Bold", fontSize=13, leading=16, spaceAfter=6)

    story = []
    for title, rows in sections:
        if title:
            story.append(Paragraph(title, heading))
        if not rows:
            story.append(Paragraph("This sheet is empty.", style))
            story.append(Spacer(1, 12))
            continue
        columns = max(len(row) for row in rows)
        normalized = [row + [""] * (columns - len(row)) for row in rows]
        column_width = available_width / max(1, columns)
        table = LongTable(
            [[Paragraph(value.replace("&", "&amp;").replace("<", "&lt;"), style) for value in row] for row in normalized],
            colWidths=[column_width] * columns,
            repeatRows=1,
        )
        table.setStyle(
            TableStyle(
                [
                    ("GRID", (0, 0), (-1, -1), 0.3, colors.HexColor("#B9C4CF")),
                    ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#E7EEF4")),
                    ("VALIGN", (0, 0), (-1, -1), "TOP"),
                    ("LEFTPADDING", (0, 0), (-1, -1), 3),
                    ("RIGHTPADDING", (0, 0), (-1, -1), 3),
                ]
            )
        )
        story.append(table)
        story.append(Spacer(1, 14))

    if not story:
        story.append(Paragraph("No data was found in this workbook.", style))
    SimpleDocTemplate(
        str(destination),
        pagesize=page,
        leftMargin=margin,
        rightMargin=margin,
        topMargin=margin,
        bottomMargin=margin,
        title=destination.stem,
        author="CUBE Nexus",
    ).build(story)


def xlsx_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    from openpyxl import load_workbook

    source = paths[0]
    orientation = str(ctx.option("orientation", "landscape")).lower()
    mode = str(ctx.option("sheet", "first")).lower()
    ctx.report(15, "Reading workbook")

    prepared = source
    if mode == "first":
        workbook = load_workbook(source)
        if len(workbook.sheetnames) > 1:
            for name in workbook.sheetnames[1:]:
                workbook.remove(workbook[name])
            prepared = ctx.work_dir / f"{source.stem}-first-sheet.xlsx"
            workbook.save(prepared)
        workbook.close()

    try:
        converted = libreoffice_convert(prepared, ctx.work_dir, "pdf")
        ctx.report(90, "Rendered with LibreOffice")
        return ctx.publish(converted, output_name(source, "pdf"))
    except (EngineUnavailable, RuntimeError):
        ctx.notes.append("LibreOffice unavailable; rendered a table-based PDF fallback.")

    workbook = load_workbook(prepared, data_only=True, read_only=True)
    names = workbook.sheetnames if mode == "all" else workbook.sheetnames[:1]
    sections = [(name, _rows_for_sheet(workbook[name])) for name in names]
    workbook.close()
    destination = ctx.work_dir / output_name(source, "pdf")
    _table_pdf(sections, destination, orientation=orientation)
    return ctx.publish(destination, output_name(source, "pdf"))


def csv_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    import pandas as pd

    source = paths[0]
    page_size = str(ctx.option("pageSize", "a4")).lower()
    orientation = str(ctx.option("orientation", "auto")).lower()
    delimiter = _delimiter_for(source, "auto")

    frame = pd.read_csv(source, sep=delimiter, dtype=str, keep_default_na=False)
    if frame.empty or not list(frame.columns):
        raise ValueError("The CSV file is empty.")
    rows = [list(frame.columns)] + frame.astype(str).values.tolist()
    if orientation == "auto":
        orientation = "landscape" if len(frame.columns) > 5 else "portrait"
    destination = ctx.work_dir / output_name(source, "pdf")

    _table_pdf(
        [("", rows)],
        destination,
        orientation="landscape" if orientation == "landscape" else "portrait",
        page_size=page_size,
        font_size=8 if len(frame.columns) <= 8 else 6,
    )
    ctx.report(85, "Typeset CSV table")
    return ctx.publish(destination, output_name(source, "pdf"))


def xlsx_to_html(paths: list[Path], ctx: ConversionContext) -> Path:
    import pandas as pd

    source = paths[0]
    mode = str(ctx.option("sheet", "first")).lower()
    sheet_name = None if mode == "all" else 0
    sheets = pd.read_excel(source, sheet_name=sheet_name, dtype=str)
    if isinstance(sheets, dict):
        frames = list(sheets.items())
    else:
        frames = [(source.stem, sheets)]

    sections = []
    for name, frame in frames:
        frame = frame.fillna("")
        table = frame.to_html(index=False, border=0, classes="data-table", escape=True)
        sections.append(f"<h2>{name}</h2>\n{table}")

    html = (
        "<!DOCTYPE html>\n<html lang=\"en\"><head><meta charset=\"utf-8\" />"
        "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\" />"
        f"<title>{source.stem}</title><style>"
        "body{font-family:system-ui,Segoe UI,Arial,sans-serif;margin:40px auto;max-width:1100px;"
        "padding:0 20px;color:#16212c;}h2{margin-top:32px;}"
        ".data-table{border-collapse:collapse;width:100%;font-size:13px;}"
        ".data-table th,.data-table td{border:1px solid #c9d3dd;padding:6px 9px;text-align:left;}"
        ".data-table thead th{background:#eaf1f7;position:sticky;top:0;}"
        ".data-table tbody tr:nth-child(even){background:#f7fafc;}"
        "</style></head><body>\n"
        + "\n".join(sections)
        + "\n</body></html>\n"
    )
    ctx.report(80, "Rendered worksheet HTML")
    return ctx.publish_bytes(html.encode("utf-8"), output_name(source, "html"))


def xlsx_to_ods(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting Excel to OpenDocument")
    converted = libreoffice_convert(source, ctx.work_dir, "ods")
    ctx.report(90, "Converted with LibreOffice")
    return ctx.publish(converted, output_name(source, "ods"))


def ods_to_xlsx(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    ctx.report(25, "Converting OpenDocument to Excel")
    try:
        converted = libreoffice_convert(source, ctx.work_dir, "xlsx")
        ctx.report(90, "Converted with LibreOffice")
        return ctx.publish(converted, output_name(source, "xlsx"))
    except (EngineUnavailable, RuntimeError):
        import pandas as pd

        ctx.notes.append("LibreOffice unavailable; converted ODS sheets via pandas/odfpy.")
        sheets = pd.read_excel(source, engine="odf", sheet_name=None)
        destination = ctx.work_dir / output_name(source, "xlsx")
        with pd.ExcelWriter(destination, engine="openpyxl") as writer:
            for name, frame in sheets.items():
                frame.to_excel(writer, sheet_name=str(name)[:31], index=False)
        return ctx.publish(destination, output_name(source, "xlsx"))


def xlsx_to_json(paths: list[Path], ctx: ConversionContext) -> Path:
    import json
    import pandas as pd

    source = paths[0]
    mode = str(ctx.option("sheet", "first")).lower()
    ctx.report(25, "Reading Excel workbook")
    if mode == "all":
        sheets = pd.read_excel(source, sheet_name=None)
        payload = {
            name: frame.where(pd.notnull(frame), None).to_dict(orient="records")
            for name, frame in sheets.items()
        }
    else:
        frame = pd.read_excel(source, sheet_name=0)
        payload = frame.where(pd.notnull(frame), None).to_dict(orient="records")
    ctx.report(85, "Serialising JSON")
    return ctx.publish_bytes(
        (json.dumps(payload, indent=2, default=str, ensure_ascii=False) + "\n").encode("utf-8"),
        output_name(source, "json"),
    )


def json_to_xlsx(paths: list[Path], ctx: ConversionContext) -> Path:
    import json
    import pandas as pd

    source = paths[0]
    raw = json.loads(source.read_text(encoding="utf-8", errors="replace"))
    ctx.report(25, "Normalising JSON records")
    destination = ctx.work_dir / output_name(source, "xlsx")
    if isinstance(raw, dict) and raw and all(isinstance(v, list) for v in raw.values()):
        with pd.ExcelWriter(destination, engine="openpyxl") as writer:
            for name, records in raw.items():
                pd.json_normalize(records).to_excel(writer, sheet_name=str(name)[:31] or "Sheet1", index=False)
    else:
        records = raw if isinstance(raw, list) else [raw]
        frame = pd.json_normalize(records)
        frame.to_excel(destination, index=False, engine="openpyxl")
    ctx.report(90, "Excel workbook created")
    return ctx.publish(destination, output_name(source, "xlsx"))


__all__ = [
    "csv_to_xlsx",
    "xlsx_to_csv",
    "xls_to_xlsx",
    "xlsx_to_pdf",
    "csv_to_pdf",
    "xlsx_to_html",
    "xlsx_to_ods",
    "ods_to_xlsx",
    "xlsx_to_json",
    "json_to_xlsx",
]
