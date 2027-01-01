# /// script
# requires-python = ">=3.10"
# dependencies = ["fonttools", "brotli"]
# ///
"""Cuts QUL's calligraphic sura names into small files, so a page only downloads the names it shows.

Source: "Surah name fonts v4" (CC BY 4.0), https://qul.tarteel.ai/resources/font/surah-name-fonts-v4
Run by hand when the font or the home page's list changes: uv run scripts/sura-font.py surah-name-v4.woff2

Sura N is the single character U+E000+N. The outlines stay as drawn; only the ligature codes, the
spare glyphs and the side bearings change (three names used to hang out of their own box).
"""
import sys
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

POPULAR = [18, 32, 36, 48, 55, 56, 62, 67, 78]  # the same suras as POPULAR in app/page.tsx
PARTS = 4
OUT = Path(__file__).parent.parent / "app" / "fonts"
source = sys.argv[1]


def level_bearings(font):
    glyf, cmap = font["glyf"], font.getBestCmap()
    for order in range(1, 115):
        name = cmap[0xE000 + order]
        glyph = glyf[name]
        glyph.coordinates.translate((10 - glyph.xMin, 0))
        glyph.recalcBounds(glyf)
        font["hmtx"][name] = (glyph.xMax + 10, glyph.xMin)


def groups():
    glyf, cmap = (font := TTFont(source))["glyf"], font.getBestCmap()
    rest = [n for n in range(1, 115) if n not in POPULAR]
    weight = {n: len(glyf[cmap[0xE000 + n]].coordinates) for n in rest}
    total, seen, parts = sum(weight.values()), 0, [[] for _ in range(PARTS)]
    for n in rest:
        parts[min(PARTS - 1, seen * PARTS // total)].append(n)
        seen += weight[n]
    return {"sik": POPULAR, **{str(i): part for i, part in enumerate(parts, 1)}}


def ranges(orders):
    runs = []
    for n in sorted(orders):
        if runs and runs[-1][1] == n - 1:
            runs[-1][1] = n
        else:
            runs.append([n, n])
    return ", ".join(f"U+{0xE000 + a:X}" + (f"-{0xE000 + b:X}" if b > a else "") for a, b in runs)


css = ["/* Written by scripts/sura-font.py. Sura names from QUL (qul.tarteel.ai), CC BY 4.0. */"]
for key, orders in groups().items():
    options = subset.Options(
        flavor="woff2", layout_features=[], name_IDs=[0, 1, 2, 13, 14], notdef_outline=False, hinting=False, glyph_names=False
    )
    options.drop_tables += ["gasp"]
    font = subset.load_font(source, options)
    level_bearings(font)
    cutter = subset.Subsetter(options)
    cutter.populate(unicodes=[0xE000 + n for n in orders])
    cutter.subset(font)
    path = OUT / f"sure-adlari-{key}.woff2"
    subset.save_font(font, path, options)
    css.append(
        f"@font-face {{ font-family: 'Sure Adlari'; src: url('./fonts/{path.name}') format('woff2'); font-display: block; unicode-range: {ranges(orders)}; }}"
    )
    print(path.name, len(orders), "names", path.stat().st_size, "bytes")
(OUT.parent / "sura-font.css").write_text("\n".join(css) + "\n")
