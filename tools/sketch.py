"""Draws the faint background sketch (frontend/images/sketch.svg).

An engineer's pencil study of the company's work: a building elevation with dimension lines,
a tower crane, an arch truss bridge over water, a frame under scaffolding, a column section and
a north arrow. Every line is drawn twice with small wobbles and overshoots, like a hand sketch,
so it does not look machine-perfect. A fixed seed keeps the output stable between builds.

Run: python3 tools/sketch.py
"""
import math
import random

random.seed(26)
W, H = 1600, 1000
# Three pencil weights, like a real drawing: firm outlines, normal lines, light hatching/guides
strokes: dict[str, list[str]] = {"heavy": [], "mid": [], "light": []}
PEN = ["mid"]


class pen:
    """with pen("heavy"): ... draws the enclosed lines with that weight."""

    def __init__(self, w):
        self.w = w

    def __enter__(self):
        PEN.append(self.w)

    def __exit__(self, *a):
        PEN.pop()


def add(d):
    strokes[PEN[-1]].append(d)


def jitter_line(x1, y1, x2, y2, wob=1.3, over=6):
    """One pencil stroke: overshoot at both ends, slight bow and wobble along the way."""
    dx, dy = x2 - x1, y2 - y1
    length = math.hypot(dx, dy) or 1
    ux, uy = dx / length, dy / length
    nx, ny = -uy, ux
    o1, o2 = random.uniform(0, over), random.uniform(0, over)
    sx, sy = x1 - ux * o1, y1 - uy * o1
    ex, ey = x2 + ux * o2, y2 + uy * o2
    steps = max(2, int(length / 60))
    bow = random.uniform(-1, 1) * min(4, length / 120)
    pts = []
    for i in range(steps + 1):
        t = i / steps
        b = bow * math.sin(math.pi * t)
        w = random.uniform(-wob, wob) if 0 < i < steps else 0
        pts.append((sx + (ex - sx) * t + nx * (b + w), sy + (ey - sy) * t + ny * (b + w)))
    return "M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts)


def line(x1, y1, x2, y2, double=True):
    add(jitter_line(x1, y1, x2, y2))
    if double and random.random() < 0.7:
        add(jitter_line(x1 + random.uniform(-1.5, 1.5), y1 + random.uniform(-1.5, 1.5), x2, y2, wob=1.8, over=10))


def rect(x, y, w, h, double=True):
    line(x, y, x + w, y, double)
    line(x + w, y, x + w, y + h, double)
    line(x + w, y + h, x, y + h, double)
    line(x, y + h, x, y, double)


def circle(cx, cy, r, turns=1.08):
    n = 48
    start = random.uniform(0, 2 * math.pi)
    pts = []
    for i in range(int(n * turns) + 1):
        a = start + 2 * math.pi * i / n
        rr = r * (1 + random.uniform(-0.025, 0.025))
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    add("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts))


def arc(cx, cy, rx, ry, a0, a1, n=40):
    pts = []
    for i in range(n + 1):
        a = a0 + (a1 - a0) * i / n
        j = random.uniform(-1, 1)
        pts.append((cx + rx * math.cos(a) + j, cy + ry * math.sin(a) + j))
    add("M" + " L".join(f"{x:.1f} {y:.1f}" for x, y in pts))


def hatch(x, y, w, h, gap=9, slope=1.0):
    """Short diagonal hatching inside a box (ground, cut sections)."""
    k = -h
    while k < w:
        xa, ya = x + k, y + h
        xb, yb = x + k + h * slope, y
        # clip to box
        if xa < x:
            ya -= (x - xa) / slope
            xa = x
        if xb > x + w:
            yb += (xb - (x + w)) / slope
            xb = x + w
        if xb > xa:
            add(jitter_line(xa, ya, xb, yb, wob=0.6, over=2))
        k += gap


def dim_vertical(x, y1, y2):
    line(x, y1, x, y2, False)
    for yy in (y1, y2):
        line(x - 8, yy + 8, x + 8, yy - 8, False)  # architect's tick
        line(x - 14, yy, x + 6, yy, False)


def dim_horizontal(y, x1, x2):
    line(x1, y, x2, y, False)
    for xx in (x1, x2):
        line(xx - 8, y + 8, xx + 8, y - 8, False)
        line(xx, y - 6, xx, y + 14, False)


GROUND = 860

# Ground line with soil hatching
line(0, GROUND, W, GROUND)
for gx in range(0, W, 160):
    hatch(gx + 10, GROUND + 6, 120, 26, gap=11)

# 1. Building elevation (left) with dimension lines
bx, by, bw, bh = 90, 360, 270, GROUND - 360
with pen("heavy"):
    rect(bx, by, bw, bh)
# side face in perspective with shade hatching, roof tank and door
side = [(bx + bw, by), (bx + bw + 46, by + 22), (bx + bw + 46, GROUND), (bx + bw, GROUND)]
with pen("heavy"):
    line(*side[0], *side[1])
    line(*side[1], *side[2])
with pen("light"):
    yy = by + 30
    while yy < GROUND - 6:
        line(bx + bw + 4, yy, bx + bw + 42, yy - 18, False)
        yy += 9
    rect(bx + 30, by - 46, 60, 36, double=False)
    line(bx + 40, by - 10, bx + 40, by, False)
    line(bx + 80, by - 10, bx + 80, by, False)
rect(bx + bw / 2 - 22, GROUND - 58, 44, 58)
line(bx - 10, by, bx + bw + 10, by)  # parapet
for fy in range(by + 70, GROUND, 70):
    line(bx, fy, bx + bw, fy, double=random.random() < 0.5)
    for wx in range(bx + 24, bx + bw - 40, 62):
        rect(wx, fy - 52, 34, 36, double=False)
        with pen("light"):
            line(wx + 17, fy - 52, wx + 17, fy - 16, False)
            line(wx + 3, fy - 48, wx + 12, fy - 40, False)
dim_vertical(bx - 40, by, GROUND)
dim_horizontal(by - 34, bx, bx + bw)

# 2. Tower crane
mx = 520
with pen("heavy"):
    line(mx, GROUND, mx, 150)
    line(mx + 26, GROUND, mx + 26, 150)
for yy in range(170, GROUND, 46):
    line(mx, yy, mx + 26, yy + 23, False)
    line(mx + 26, yy + 23, mx, yy + 46, False)
line(380, 150, 900, 150)
line(380, 170, 900, 170)
for xx in range(392, 890, 34):
    line(xx, 170, xx + 17, 150, False)
    line(xx + 17, 150, xx + 34, 170, False)
line(mx + 13, 80, 400, 150)
line(mx + 13, 80, 900, 150)
line(mx + 13, 80, mx + 13, 150)
rect(mx - 12, 170, 50, 40, double=False)
rect(840, 172, 50, 34, double=False)  # counterweight
with pen("light"):
    for k in range(0, 50, 7):
        line(840 + k, 206, 840 + k + 14, 172, False)
line(760, 170, 760, 330, False)  # hoist cable
rect(700, 330, 120, 14, double=False)  # beam on the hook

# 3. Arch truss bridge over water
deck, x0, x1 = 700, 720, 1260
with pen("heavy"):
    line(x0 - 40, deck, x1 + 40, deck)
    line(x0 - 40, deck + 16, x1 + 40, deck + 16)
with pen("light"):
    for xx in range(x0 - 30, x1 + 30, 12):
        line(xx, deck + 18, xx + 10, deck + 28, False)  # shade under the deck
arc((x0 + x1) / 2, deck, (x1 - x0) / 2, 150, math.pi, 2 * math.pi)
for i in range(1, 12):
    xx = x0 + (x1 - x0) * i / 12
    top = deck - 150 * math.sin(math.pi * i / 12)
    line(xx, top, xx, deck, False)
for px in (x0 + 60, x1 - 60):
    rect(px - 14, deck + 16, 28, GROUND - deck - 16, double=False)
for wy in range(deck + 50, GROUND - 10, 34):
    xs = x0 - 20 + random.uniform(0, 40)
    while xs < x1 + 20:
        seg = random.uniform(30, 70)
        add(jitter_line(xs, wy, xs + seg, wy + random.uniform(-2, 2), wob=1.5, over=0))
        xs += seg + random.uniform(20, 50)

# 4. Frame under construction with scaffolding (right)
fx, fw = 1310, 220
for c in range(4):
    line(fx + c * fw / 3, GROUND, fx + c * fw / 3, 430)
for fy in range(430, GROUND, 86):
    line(fx - 10, fy, fx + fw + 10, fy)
for c in range(3):
    line(fx + c * fw / 3, 430, fx + (c + 1) * fw / 3, 516, False)  # bracing
sx = fx + fw + 36
line(sx, GROUND, sx, 400)
line(sx + 22, GROUND, sx + 22, 400)
for yy in range(420, GROUND, 40):
    line(sx, yy, sx + 22, yy, False)
    line(sx, yy, sx + 22, yy + 40, False)

# Construction guide lines and a person for scale
with pen("light"):
    line(0, by, W, by, False)
    line(0, 150, W, 150, False)
    line(bx + bw + 46, 120, bx + bw + 46, GROUND, False)
    hx, hy = 1270, GROUND
    circle(hx, hy - 52, 5, turns=1.1)
    line(hx, hy - 46, hx, hy - 22, False)
    line(hx, hy - 22, hx - 6, hy, False)
    line(hx, hy - 22, hx + 6, hy, False)
    line(hx - 9, hy - 38, hx + 9, hy - 38, False)

# 5. Column section detail with rebar (top left) and north arrow (top right)
circle(230, 170, 70)
circle(230, 170, 56)
for k in range(8):
    a = 2 * math.pi * k / 8
    circle(230 + 44 * math.cos(a), 170 + 44 * math.sin(a), 5, turns=1.2)
line(130, 170, 330, 170, False)
line(230, 70, 230, 270, False)
circle(1450, 150, 48)
line(1450, 90, 1450, 210)
line(1450, 90, 1434, 130)
line(1450, 90, 1466, 130)

# 6. A few cloud scribbles
for cx, cy, s in ((980, 210, 1.0), (1180, 300, 0.7), (420, 320, 0.6)):
    arc(cx, cy, 40 * s, 20 * s, math.pi, 2 * math.pi, 18)
    arc(cx + 48 * s, cy - 6 * s, 34 * s, 24 * s, math.pi, 2 * math.pi, 18)
    line(cx - 40 * s, cy, cx + 82 * s, cy, False)

weights = {"heavy": (2.3, 1), "mid": (1.5, 0.9), "light": (0.9, 0.7)}
paths = "".join(
    f'<path d="{" ".join(strokes[k])}" stroke-width="{w}" stroke-opacity="{o}"/>' for k, (w, o) in weights.items() if strokes[k]
)
svg = (
    f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">'
    f'<g fill="none" stroke="#000" stroke-linecap="round" stroke-linejoin="round">{paths}</g>'
    "</svg>\n"
)
with open("frontend/images/sketch.svg", "w") as f:
    f.write(svg)
print(f"sketch.svg: {sum(len(v) for v in strokes.values())} strokes, {len(svg) // 1024} KB")
