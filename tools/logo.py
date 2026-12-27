"""Builds the Nyajjo Bazar logo set.

The mark: a balance scale (fairness - "ন্যায্য") standing on a pillar of bonded bricks over a stepped
brick foundation (construction), with a steel I-beam as the scale beam (engineering) and one brick on
each pan, level with each other - the slogan "প্রতিটি ইটে ন্যায্যতা" / "Fairness in every brick".

Outputs
  frontend/images/logo-mark.svg        detailed mark (light from the upper left), used on the website
  frontend/images/favicon.svg          flat mark for small sizes
  brand/*.svg, brand/*.png            mark, flat mark, horizontal and stacked lockups (Bangla and English,
                                      for light and dark backgrounds), with lettering converted to outlines
Lettering: SolaimanLipi Bold (SIL OFL 1.1) for Bangla, Anek Latin Bold (SIL OFL 1.1) for English.
Run: python3 tools/logo.py   (needs fonttools, uharfbuzz, cairosvg; font files paths below)
"""
import io
import os

import cairosvg
import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOLAIMAN_BOLD = os.environ.get("SOLAIMAN_BOLD", "/tmp/bwf/fonts/solaiman-lipi/solaimanlipi-bold-v1.0.ttf")
SOLAIMAN_REG = os.environ.get("SOLAIMAN_REG", "/tmp/bwf/fonts/solaiman-lipi/solaimanlipi-normal-v1.0.ttf")
ANEK = os.path.join(ROOT, "node_modules/@fontsource-variable/anek-bangla/files/anek-bangla-latin-wght-normal.woff2")

TEAL, TEAL_D, BRICK, INK, MUTED = "#0b5d63", "#06454a", "#b4472a", "#142023", "#4b5b5f"


# ---------------------------------------------------------------- the mark
def bricks_row(x0, y, width, h, pattern, gid, gap=1.6):
    """One course of bricks: pattern is a list of brick widths (fractions of the course)."""
    out, x = [], x0
    for frac in pattern:
        w = width * frac
        out.append(
            f'<rect x="{x + gap / 2:.2f}" y="{y + gap / 2:.2f}" width="{w - gap:.2f}" height="{h - gap:.2f}" rx="1" fill="url(#{gid})"/>'
            f'<rect x="{x + gap / 2:.2f}" y="{y + gap / 2:.2f}" width="{w - gap:.2f}" height="1.3" rx=".6" fill="#ffffff" opacity=".28"/>'
        )
        x += w
    return "".join(out)


def mark(detailed=True, size=120, prefix="nb"):
    """Return the mark as an SVG string (viewBox 0 0 120 120)."""
    g = lambda n: f"{prefix}-{n}"  # noqa: E731  unique gradient ids per use
    if detailed:
        defs = f"""<defs>
<linearGradient id="{g('tile')}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#11808a"/><stop offset=".55" stop-color="{TEAL}"/><stop offset="1" stop-color="#043a3f"/></linearGradient>
<radialGradient id="{g('glow')}" cx=".28" cy=".2" r=".75"><stop offset="0" stop-color="#ffffff" stop-opacity=".22"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<linearGradient id="{g('brick')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d4643f"/><stop offset="1" stop-color="#9c3b20"/></linearGradient>
<linearGradient id="{g('steel')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6fafb"/><stop offset=".5" stop-color="#c9d5d8"/><stop offset="1" stop-color="#8fa2a7"/></linearGradient>
<linearGradient id="{g('pan')}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#aebec2"/></linearGradient>
</defs>"""
        tile = f'<rect width="120" height="120" rx="24" fill="url(#{g("tile")})"/><rect width="120" height="120" rx="24" fill="url(#{g("glow")})"/><rect x="1" y="1" width="118" height="118" rx="23" fill="none" stroke="#ffffff" stroke-opacity=".14" stroke-width="1.5"/>'
        shadow = '<ellipse cx="60" cy="101.5" rx="36" ry="3.2" fill="#000" opacity=".22"/>'
        brick, steel, pan = f"url(#{g('brick')})", f"url(#{g('steel')})", f"url(#{g('pan')})"
        bid = g("brick")
    else:
        defs, shadow = "", ""
        tile = f'<rect width="120" height="120" rx="24" fill="{TEAL}"/>'
        brick, steel, pan = BRICK, "#ffffff", "#ffffff"
        bid = None

    def course(x0, y, w, h, pattern):
        if bid:
            return bricks_row(x0, y, w, h, pattern, bid)
        out, x = [], x0
        for frac in pattern:
            ww = w * frac
            out.append(f'<rect x="{x + .8:.2f}" y="{y + .8:.2f}" width="{ww - 1.6:.2f}" height="{h - 1.6:.2f}" rx="1" fill="{brick}"/>')
            x += ww
        return "".join(out)

    # Stepped foundation and the bonded brick pillar (running bond: joints alternate every course)
    parts = [
        course(28, 92, 64, 8, [0.25, 0.25, 0.25, 0.25]),
        course(36, 84, 48, 8, [1 / 6, 1 / 3, 1 / 3, 1 / 6]),
    ]
    y = 76
    for i in range(5):
        parts.append(course(51, y, 18, 8, [1.0] if i % 2 == 0 else [0.5, 0.5]))
        y -= 8
    pillar_top = y + 8  # 44
    # Fulcrum, I-beam (two flanges and a web), pivot pin
    beam = (
        f'<path d="M60 31 L52.5 {pillar_top} H67.5 Z" fill="{steel}"/>'
        f'<rect x="14" y="27" width="92" height="3" rx=".8" fill="{steel}"/>'
        f'<rect x="16" y="30" width="88" height="3.2" fill="{steel}" opacity=".72"/>'
        f'<rect x="14" y="33.2" width="92" height="3" rx=".8" fill="{steel}"/>'
        f'<circle cx="60" cy="31.6" r="3.4" fill="{brick}"/><circle cx="60" cy="31.6" r="1.3" fill="{steel}"/>'
    )

    def side(cx):
        return (
            f'<path d="M{cx} 36.2 L{cx - 11} 61 M{cx} 36.2 L{cx + 11} 61" stroke="{steel}" stroke-width="1.5" fill="none" stroke-linecap="round"/>'
            f'<circle cx="{cx}" cy="37" r="1.8" fill="{steel}"/>'
            f'<path d="M{cx - 14} 61 H{cx + 14} Q{cx + 12} 69 {cx} 69 Q{cx - 12} 69 {cx - 14} 61 Z" fill="{pan}"/>'
            + course(cx - 8, 53.5, 16, 7.5, [1.0])
        )

    body = defs + tile + shadow + "".join(parts) + beam + side(24) + side(96)
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="{size}" height="{size}" role="img" aria-label="Nyajjo Bazar Limited">{body}</svg>'


# ---------------------------------------------------------------- lettering as outlines
_fonts = {}


def font(path, wght=None):
    key = (path, wght)
    if key not in _fonts:
        tt = TTFont(path)
        if wght is not None and "fvar" in tt:
            tt = instancer.instantiateVariableFont(tt, {"wght": wght})
            tt.flavor = None  # HarfBuzz reads TrueType, not WOFF2
            buf = io.BytesIO()
            tt.save(buf)
            data = buf.getvalue()
            tt = TTFont(io.BytesIO(data))
        else:
            with open(path, "rb") as f:
                data = f.read()
            if path.endswith(".woff2"):
                buf = io.BytesIO()
                tt.flavor = None
                tt.save(buf)
                data = buf.getvalue()
        _fonts[key] = (tt, data)
    return _fonts[key]


def text_path(s, path, px, x, y, fill, wght=None):
    """Shape `s` with HarfBuzz (proper Bangla conjuncts) and return (svg path, advance width)."""
    tt, data = font(path, wght)
    face = hb.Face(data)
    hfont = hb.Font(face)
    upem = face.upem
    buf = hb.Buffer()
    buf.add_str(s)
    buf.guess_segment_properties()
    hb.shape(hfont, buf, {"kern": True, "liga": True})
    gs = tt.getGlyphSet()
    order = tt.getGlyphOrder()
    scale = px / upem
    pen = SVGPathPen(gs)
    cx = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        name = order[info.codepoint]
        t = TransformPen(pen, (scale, 0, 0, -scale, x + (cx + pos.x_offset) * scale, y - pos.y_offset * scale))
        gs[name].draw(t)
        cx += pos.x_advance
    return f'<path d="{pen.getCommands()}" fill="{fill}"/>', cx * scale


def lockup(lang, layout, dark=False):
    name_c = "#ffffff" if dark else TEAL
    sub_c = "#e9b7a6" if dark else BRICK
    slog_c = "#cfe0de" if dark else MUTED
    m = mark(True, 120, prefix=f"lk{lang}{layout}{int(dark)}")
    m_inner = m[m.index(">") + 1 : -6]
    if lang == "bn":
        f_name, f_sub = (SOLAIMAN_BOLD, None), (SOLAIMAN_REG, None)
        name, sub, slogan = "ন্যায্য বাজার", "লিমিটেড", "প্রতিটি ইটে ন্যায্যতা"
        name_px, sub_px, slog_px = 60, 30, 27
    else:
        f_name, f_sub = (ANEK, 720), (ANEK, 480)
        name, sub, slogan = "Nyajjo Bazar", "Limited", "Fairness in every brick"
        name_px, sub_px, slog_px = 54, 28, 24
    if layout == "h":
        x0 = 146
        p1, w1 = text_path(name, f_name[0], name_px, x0, 62, name_c, f_name[1])
        p2, w2 = text_path(sub, f_sub[0], sub_px, x0 + w1 + 12, 62, sub_c, f_sub[1])
        p3, w3 = text_path(slogan, f_sub[0], slog_px, x0 + 30, 102, slog_c, f_sub[1])
        rule = f'<rect x="{x0}" y="{88}" width="20" height="4" fill="{BRICK}"/><rect x="{x0 + 3}" y="{94}" width="20" height="4" fill="{BRICK}"/>'
        w = max(x0 + w1 + 12 + w2, x0 + 30 + w3) + 8
        return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:.0f} 120" width="{w:.0f}" height="120"><g>{m_inner}</g>{p1}{p2}{rule}{p3}</svg>'
    # stacked
    p1, w1 = text_path(name, f_name[0], name_px, 0, 0, name_c, f_name[1])
    p2, w2 = text_path(sub, f_sub[0], sub_px, 0, 0, sub_c, f_sub[1])
    p3, w3 = text_path(slogan, f_sub[0], slog_px, 0, 0, slog_c, f_sub[1])
    W = max(w1 + 12 + w2, w3, 120) + 20
    cx = W / 2
    p1, _ = text_path(name, f_name[0], name_px, cx - (w1 + 12 + w2) / 2, 196, name_c, f_name[1])
    p2, _ = text_path(sub, f_sub[0], sub_px, cx - (w1 + 12 + w2) / 2 + w1 + 12, 196, sub_c, f_sub[1])
    p3, _ = text_path(slogan, f_sub[0], slog_px, cx - w3 / 2, 240, slog_c, f_sub[1])
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W:.0f} 256" width="{W:.0f}" height="256"><g transform="translate({cx - 60:.1f} 0)">{m_inner}</g>{p1}{p2}{p3}</svg>'


def write(rel, svg, png_width=None, bg=None):
    path = os.path.join(ROOT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w") as f:
        f.write(svg + "\n")
    if png_width:
        cairosvg.svg2png(bytestring=svg.encode(), write_to=path[:-4] + ".png", output_width=png_width, background_color=bg)


if __name__ == "__main__":
    write("frontend/images/logo-mark.svg", mark(True, 120, "nbm"))
    write("frontend/images/favicon.svg", mark(False, 64, "nbf"))
    write("brand/logo-mark.svg", mark(True, 120, "nbm"), 1024)
    write("brand/logo-mark-flat.svg", mark(False, 120, "nbf"), 1024)
    for lang in ("bn", "en"):
        write(f"brand/logo-horizontal-{lang}.svg", lockup(lang, "h"), 1600)
        write(f"brand/logo-horizontal-{lang}-on-dark.svg", lockup(lang, "h", True), 1600, "#06454a")
        write(f"brand/logo-stacked-{lang}.svg", lockup(lang, "s"), 1000)
    print("logo set written")


def og_image():
    """1200x630 link-preview image: the Bangla lockup centred on white over the faint sketch."""
    from PIL import Image

    W, H = 1200, 630
    bg = Image.new("RGBA", (W, H), "#ffffff")
    sketch = os.path.join(ROOT, "frontend/images/sketch.svg")
    if os.path.exists(sketch):
        sk = Image.open(io.BytesIO(cairosvg.svg2png(url=sketch, output_width=W))).convert("RGBA")
        alpha = sk.getchannel("A").point(lambda a: a * 0.09)
        tint = Image.new("RGBA", sk.size, TEAL)
        tint.putalpha(alpha)
        bg.alpha_composite(tint, (0, H - sk.size[1]))
    lk = Image.open(io.BytesIO(cairosvg.svg2png(bytestring=lockup("bn", "h").encode(), output_width=980))).convert("RGBA")
    bg.alpha_composite(lk, ((W - lk.size[0]) // 2, (H - lk.size[1]) // 2))
    out = os.path.join(ROOT, "frontend/images/og.png")
    bg.convert("RGB").save(out)


if __name__ == "__main__":
    og_image()
