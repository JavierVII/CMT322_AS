#!/usr/bin/env python3
"""Generate italic MutiaLine wordmarks and compact ML marks as outlined SVGs.

Build dependencies only: fonttools 4.67.0 and uharfbuzz 0.56.3.
  python -m pip install --target E:/web/sites/.tools/fonttools fonttools uharfbuzz
Font source: https://github.com/google/fonts/tree/main/ofl/barlowcondensed
The original font and OFL are in assets/fonts/. SVGs have no font dependency.
Curves are original project geometry. Only the four brand SVGs are written.
"""
from __future__ import annotations

import argparse
from io import BytesIO
from pathlib import Path
import sys
from xml.etree import ElementTree

WEBSITE = Path(__file__).resolve().parents[2]
FONT = WEBSITE / "assets/fonts/barlow-condensed-extrabold-italic.ttf"
NS = "http://www.w3.org/2000/svg"
INK = "#214e61"
OUTER_SWEEP = "M20 58C-5 54-3 35 24 25C62 10 139 7 218 10"
# The left curve rises before the M. Two separated peaks suggest bridge cables.
# Their tips sit below the outer sweep with a visible gap, never crossing it.
BRIDGE_SWEEP = "M17 36C22 26 45 22 78 21L105 18L123 22L151 16L178 23C190 22 205 22 219 23"
SMALL_SWEEPS = ("M8 42C-2 30 9 8 40 6", "M6 23C14 12 29 10 42 12")


def number(value: float) -> str:
    return f"{value:.4f}".rstrip("0").rstrip(".") or "0"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dependencies", type=Path,
                        default=WEBSITE.parents[2] / "sites/.tools/fonttools")
    args = parser.parse_args()
    if args.dependencies.is_dir():
        sys.path.insert(0, str(args.dependencies))
    try:
        import uharfbuzz as hb
        from fontTools.pens.boundsPen import BoundsPen
        from fontTools.pens.svgPathPen import SVGPathPen
        from fontTools.pens.transformPen import TransformPen
        from fontTools.ttLib import TTFont
    except ImportError as error:
        parser.error(f"{error}. Install fonttools and uharfbuzz; see script header.")

    font_bytes = FONT.read_bytes()
    source_font = TTFont(BytesIO(font_bytes))
    glyph_set = source_font.getGlyphSet()
    glyph_order = source_font.getGlyphOrder()
    face = hb.Face(font_bytes)
    shaped_font = hb.Font(face)
    shaped_font.scale = (face.upem, face.upem)

    def outline(text: str, size: float, x: float, baseline: float,
                tracking: float = 0) -> tuple[list[str], tuple[float, ...]]:
        scale = size / face.upem
        buffer = hb.Buffer()
        buffer.add_str(text)
        buffer.direction, buffer.script, buffer.language = "ltr", "Latn", "en"
        hb.shape(shaped_font, buffer)
        paths, bounds = [], []
        cursor = x
        for info, position in zip(buffer.glyph_infos, buffer.glyph_positions):
            name = glyph_order[info.codepoint]
            transform = (scale, 0, 0, -scale,
                         cursor + position.x_offset * scale,
                         baseline - position.y_offset * scale)
            path_pen = SVGPathPen(glyph_set, ntos=number)
            glyph_set[name].draw(TransformPen(path_pen, transform))
            bounds_pen = BoundsPen(glyph_set)
            glyph_set[name].draw(TransformPen(bounds_pen, transform))
            if bounds_pen.bounds is not None:
                paths.append(path_pen.getCommands())
                bounds.append(bounds_pen.bounds)
            cursor += position.x_advance * scale + tracking
        total_bounds = (min(b[0] for b in bounds), min(b[1] for b in bounds),
                        max(b[2] for b in bounds), max(b[3] for b in bounds))
        return paths, total_bounds

    main_paths, main_bounds = outline("MUTIALINE", 39, 30, 55, tracking=0.15)
    hub_paths, hub_bounds = outline("HUB", 22, main_bounds[2] + 6, 55)
    _, small_bounds = outline("ML", 30, 0, 39)
    small_x = (48 - (small_bounds[2] - small_bounds[0])) / 2 - small_bounds[0]
    small_paths, small_bounds = outline("ML", 30, small_x, 39)

    def header(width: int, height: int, description: str) -> str:
        return f'''<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="{NS}" width="{width}" height="{height}" viewBox="0 0 {width} {height}" role="img" aria-labelledby="logo-title logo-description">
  <title id="logo-title">MutiaLine Hub</title>
  <desc id="logo-description">{description}</desc>
'''

    def path_group(paths: list[str], color: str) -> str:
        content = "\n".join(f'    <path d="{path}"/>' for path in paths)
        return f'  <g fill="{color}" aria-hidden="true">\n{content}\n  </g>\n'

    def full_logo(color: str) -> str:
        svg = header(236, 68, "原创槟城桥索双峰与流线，搭配粗斜体 MUTIALINE HUB 字标")
        svg += f'''  <g fill="none" stroke="{color}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="{OUTER_SWEEP}" stroke-width="2"/>
    <path d="{BRIDGE_SWEEP}" stroke-width="2.1"/>
  </g>
'''
        return svg + path_group(main_paths + hub_paths, color) + "</svg>\n"

    def small_logo(favicon: bool = False) -> str:
        color = "#ffffff" if favicon else INK
        svg = header(48, 48, "原创粗斜体 ML 与两道简化流线标志")
        if favicon:
            svg += f'  <rect width="48" height="48" rx="10" fill="{INK}"/>\n'
        svg += f'  <g fill="none" stroke="{color}" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">\n'
        svg += "\n".join(f'    <path d="{path}"/>' for path in SMALL_SWEEPS)
        svg += "\n  </g>\n"
        return svg + path_group(small_paths, color) + "</svg>\n"

    outputs = {
        "brand-logo.svg": full_logo(INK),
        "brand-logo-light.svg": full_logo("#ffffff"),
        "brand-mark.svg": small_logo(),
        "favicon.svg": small_logo(favicon=True),
    }
    for filename, svg in outputs.items():
        root = ElementTree.fromstring(svg)
        tags = {node.tag.rsplit("}", 1)[-1] for node in root.iter()}
        assert tags <= {"svg", "title", "desc", "g", "path", "rect"}
        assert not any("href" in key for node in root.iter() for key in node.attrib)
        target = WEBSITE / "assets" / filename
        target.write_text(svg, encoding="utf-8", newline="\n")
        print(f"{filename}: {root.attrib['width']} x {root.attrib['height']}; {target.stat().st_size} bytes")
    assert outputs["brand-logo.svg"].replace(INK, "#ffffff") == outputs["brand-logo-light.svg"]
    print("MUTIALINE ink bounds:", tuple(round(value, 4) for value in main_bounds))
    print("HUB ink bounds:", tuple(round(value, 4) for value in hub_bounds))
    print("ML ink bounds:", tuple(round(value, 4) for value in small_bounds))


if __name__ == "__main__":
    main()
