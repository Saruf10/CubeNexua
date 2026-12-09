"""Raster and vector image conversions."""

from __future__ import annotations

import base64
import io
from pathlib import Path

from PIL import Image, ImageOps

from .base import ConversionContext, merged_name, output_name

PDF_PAGE_SIZES = {
    "a4": (595.28, 841.89),
    "letter": (612.0, 792.0),
}


def _register_heif() -> None:
    from pillow_heif import register_heif_opener

    register_heif_opener()


def _open_image(path: Path) -> Image.Image:
    suffix = path.suffix.lower()
    if suffix in {".heic", ".heif"}:
        _register_heif()
    return ImageOps.exif_transpose(Image.open(path))


def _flatten(image: Image.Image, background: str) -> Image.Image:
    if image.mode in {"RGBA", "LA", "P"}:
        converted = image.convert("RGBA")
        if background == "transparent":
            return converted
        color = (0, 0, 0, 255) if background == "black" else (255, 255, 255, 255)
        canvas = Image.new("RGBA", converted.size, color)
        canvas.alpha_composite(converted)
        return canvas.convert("RGB")
    return image.convert("RGB")


def image_convert(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    target = str(ctx.option("target", "png")).lower()
    quality = ctx.int_option("quality", 90)
    background = str(ctx.option("background", "white")).lower()

    with _open_image(source) as image:
        ctx.report(30, "Decoding image")
        if target == "jpg":
            prepared = _flatten(image, background)
            destination = ctx.work_dir / output_name(source, "jpg")
            prepared.save(destination, "JPEG", quality=max(50, min(100, quality)), optimize=True)
        elif target == "webp":
            has_alpha = image.mode in {"RGBA", "LA"} or "transparency" in image.info
            prepared = image.convert("RGBA" if has_alpha else "RGB")
            destination = ctx.work_dir / output_name(source, "webp")
            prepared.save(
                destination,
                "WEBP",
                quality=max(50, min(100, quality)),
                method=6,
            )
        else:
            prepared = image.convert("RGBA") if image.mode in {"RGBA", "LA", "P"} else image.convert("RGB")
            destination = ctx.work_dir / output_name(source, "png")
            prepared.save(destination, "PNG", optimize=True)
    ctx.report(85, "Encoded image")
    return ctx.publish(destination, output_name(source, target))


def heic_to_image(paths: list[Path], ctx: ConversionContext) -> Path:
    _register_heif()
    return image_convert(paths, ctx)


def svg_to_png(paths: list[Path], ctx: ConversionContext) -> Path:
    import fitz
    from reportlab.graphics import renderPDF
    from svglib.svglib import svg2rlg

    source = paths[0]
    scale = ctx.int_option("scale", 2)
    scale = max(1, min(4, scale))
    background = str(ctx.option("background", "white")).lower()

    drawing = svg2rlg(str(source))
    if drawing is None:
        raise ValueError("The SVG could not be parsed. Check that it contains valid vector markup.")
    if not drawing.width or not drawing.height:
        drawing.width = 800
        drawing.height = 600

    # Render through a vector PDF first: this keeps curves and text sharp and
    # avoids depending on the optional renderPM/Cairo binary backend.
    vector_pdf = ctx.work_dir / f"{source.stem}-vector.pdf"
    renderPDF.drawToFile(drawing, str(vector_pdf))
    ctx.report(55, "Rasterised vector artwork")

    document = fitz.open(vector_pdf)
    page = document[0]
    pixmap = page.get_pixmap(matrix=fitz.Matrix(scale, scale), alpha=True)
    document.close()

    with Image.open(io.BytesIO(pixmap.tobytes("png"))) as rendered:
        rendered = rendered.convert("RGBA")
        if background == "transparent":
            final = ctx.work_dir / output_name(source, "png")
            rendered.save(final, "PNG", optimize=True)
        else:
            color = (0, 0, 0, 255) if background == "black" else (255, 255, 255, 255)
            canvas = Image.new("RGBA", rendered.size, color)
            canvas.alpha_composite(rendered)
            final = ctx.work_dir / output_name(source, "png")
            canvas.convert("RGB").save(final, "PNG", optimize=True)

    return ctx.publish(final, output_name(source, "png"))


def png_to_svg(paths: list[Path], ctx: ConversionContext) -> Path:
    source = paths[0]
    with Image.open(source) as image:
        width, height = image.size
        data = source.read_bytes()
    encoded = base64.b64encode(data).decode("ascii")
    svg = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        f'<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '
        f'width="{width}" height="{height}" viewBox="0 0 {width} {height}">\n'
        f'  <image width="{width}" height="{height}" '
        f'xlink:href="data:image/png;base64,{encoded}" />\n'
        "</svg>\n"
    )
    ctx.report(70, "Embedded raster data in SVG")
    return ctx.publish_bytes(svg.encode("utf-8"), output_name(source, "svg"))


def images_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    page_size = str(ctx.option("pageSize", "a4")).lower()
    orientation = str(ctx.option("orientation", "auto")).lower()
    margin_choice = str(ctx.option("margin", "none")).lower()
    margin = {"none": 0, "small": 12, "medium": 24}.get(margin_choice, 0)

    pages: list[Image.Image] = []
    for index, path in enumerate(paths):
        with _open_image(path) as image:
            flattened = _flatten(image, "white")
            if page_size == "fit":
                width_pt = max(1, round(flattened.width * 72 / 96))
                height_pt = max(1, round(flattened.height * 72 / 96))
            else:
                base_width, base_height = PDF_PAGE_SIZES.get(page_size, PDF_PAGE_SIZES["a4"])
                if orientation == "auto":
                    landscape = flattened.width > flattened.height
                else:
                    landscape = orientation == "landscape"
                width_pt, height_pt = (
                    (base_height, base_width) if landscape else (base_width, base_height)
                )

            target_width_px = max(1, int(round(width_pt * 96 / 72)))
            target_height_px = max(1, int(round(height_pt * 96 / 72)))
            canvas = Image.new("RGB", (target_width_px, target_height_px), (255, 255, 255))
            available_width = max(1, target_width_px - int(margin * 2 * 96 / 72))
            available_height = max(1, target_height_px - int(margin * 2 * 96 / 72))
            ratio = min(available_width / flattened.width, available_height / flattened.height)
            resized = flattened.resize(
                (max(1, int(flattened.width * ratio)), max(1, int(flattened.height * ratio))),
                Image.LANCZOS,
            )
            offset = (
                (target_width_px - resized.width) // 2,
                (target_height_px - resized.height) // 2,
            )
            canvas.paste(resized, offset)
            pages.append(canvas)
        ctx.report(10 + (index + 1) / max(1, len(paths)) * 70, f"Prepared image {index + 1}")

    if not pages:
        raise ValueError("No images were provided.")

    destination = ctx.work_dir / merged_name(paths[0], "pdf", len(paths))
    pages[0].save(
        destination,
        "PDF",
        resolution=96.0,
        save_all=True,
        append_images=pages[1:],
        quality=95,
    )
    for page in pages:
        page.close()
    return ctx.publish(destination, merged_name(paths[0], "pdf", len(paths)))


def png_to_ico(paths: list[Path], ctx: ConversionContext) -> Path:
    from PIL import Image

    source = paths[0]
    raw_sizes = str(ctx.option("sizes", "16,32,48,64,128,256"))
    sizes = []
    for part in raw_sizes.split(","):
        part = part.strip()
        if part.isdigit():
            val = max(16, min(256, int(part)))
            sizes.append((val, val))
    if not sizes:
        sizes = [(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)]

    ctx.report(25, "Rendering multi-size ICO")
    image = _open_image(source).convert("RGBA")
    destination = ctx.work_dir / output_name(source, "ico")
    image.save(destination, format="ICO", sizes=sizes)
    image.close()
    ctx.report(90, "Icon created")
    return ctx.publish(destination, output_name(source, "ico"))


def compress_image(paths: list[Path], ctx: ConversionContext) -> Path:
    from PIL import Image

    source = paths[0]
    quality = max(10, min(95, ctx.int_option("quality", 75)))
    target = str(ctx.option("output", "")).lower().lstrip(".")
    if target not in {"jpg", "jpeg", "png", "webp"}:
        ext = source.suffix.lower().lstrip(".")
        target = "jpg" if ext in {"jpg", "jpeg", ""} else ext
    if target == "jpeg":
        target = "jpg"

    ctx.report(25, "Compressing image")
    image = _open_image(source)
    destination = ctx.work_dir / output_name(source, target)
    if target == "jpg":
        flattened = _flatten(image, "#ffffff")
        flattened.save(destination, format="JPEG", quality=quality, optimize=True, progressive=True)
        flattened.close()
    elif target == "png":
        if image.mode not in {"P", "RGBA", "RGB"}:
            image = image.convert("RGBA")
        image.save(destination, format="PNG", optimize=True, compress_level=9)
    else:
        image.save(destination, format="WEBP", quality=quality, method=6)
    image.close()
    ctx.report(90, "Image compressed")
    return ctx.publish(destination, output_name(source, target))


def resize_image(paths: list[Path], ctx: ConversionContext) -> Path:
    from PIL import Image

    source = paths[0]
    width = ctx.int_option("width", 0)
    height = ctx.int_option("height", 0)
    keep_aspect = ctx.bool_option("keepAspect", True)
    quality = max(10, min(100, ctx.int_option("quality", 90)))
    ext = source.suffix.lower().lstrip(".")
    target = "jpg" if ext in {"jpg", "jpeg", ""} else (ext if ext in {"png", "webp"} else "jpg")

    image = _open_image(source)
    orig_w, orig_h = image.size
    if width <= 0 and height <= 0:
        width = max(1, orig_w // 2)
        height = max(1, orig_h // 2)
    elif width > 0 and height <= 0:
        height = max(1, int(round(orig_h * (width / orig_w))))
    elif height > 0 and width <= 0:
        width = max(1, int(round(orig_w * (height / orig_h))))
    elif keep_aspect:
        ratio = min(width / orig_w, height / orig_h)
        width = max(1, int(round(orig_w * ratio)))
        height = max(1, int(round(orig_h * ratio)))

    ctx.report(35, f"Resizing to {width}x{height}")
    resized = image.resize((width, height), Image.LANCZOS)
    destination = ctx.work_dir / output_name(source, target)
    if target == "jpg":
        flattened = _flatten(resized, "#ffffff")
        flattened.save(destination, format="JPEG", quality=quality, optimize=True)
        flattened.close()
    elif target == "png":
        resized.save(destination, format="PNG", optimize=True)
    else:
        resized.save(destination, format="WEBP", quality=quality)
    resized.close()
    image.close()
    ctx.report(90, "Image resized")
    return ctx.publish(destination, output_name(source, target))


def tiff_to_jpg(paths: list[Path], ctx: ConversionContext) -> Path:
    from PIL import Image, ImageSequence

    source = paths[0]
    quality = max(10, min(100, ctx.int_option("quality", 90)))
    background = str(ctx.option("background", "#ffffff"))
    image = _open_image(source)
    frames: list[Path] = []
    for index, frame in enumerate(ImageSequence.Iterator(image)):
        flattened = _flatten(frame.copy(), background)
        frame_path = ctx.work_dir / f"{source.stem}-page-{index + 1:03d}.jpg"
        flattened.save(frame_path, format="JPEG", quality=quality, optimize=True)
        flattened.close()
        frames.append(frame_path)
    image.close()
    if not frames:
        raise ValueError("TIFF file contained no image frames.")
    if len(frames) == 1:
        return ctx.publish(frames[0], output_name(source, "jpg"))
    return ctx.publish_zip([(p.name, p) for p in frames], f"{source.stem}-jpg.zip")


def tiff_to_pdf(paths: list[Path], ctx: ConversionContext) -> Path:
    from PIL import Image, ImageSequence

    source = paths[0]
    image = _open_image(source)
    pages: list[Image.Image] = []
    for frame in ImageSequence.Iterator(image):
        pages.append(_flatten(frame.copy(), "#ffffff"))
    image.close()
    if not pages:
        raise ValueError("TIFF file contained no image frames.")
    destination = ctx.work_dir / output_name(source, "pdf")
    pages[0].save(
        destination,
        "PDF",
        resolution=150.0,
        save_all=True,
        append_images=pages[1:],
        quality=95,
    )
    for page in pages:
        page.close()
    return ctx.publish(destination, output_name(source, "pdf"))


__all__ = [
    "image_convert",
    "heic_to_image",
    "svg_to_png",
    "png_to_svg",
    "images_to_pdf",
    "png_to_ico",
    "compress_image",
    "resize_image",
    "tiff_to_jpg",
    "tiff_to_pdf",
]
