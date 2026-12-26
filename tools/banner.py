"""Banner fuer Daemon's Plugins: 320 x 80 Zellen, 4 px pro Zelle, eigene Pixelschrift und eigenes Pentagramm.
Aufruf: python3 tools/banner.py  -> assets/banner-dark.svg/.png, assets/banner-light.svg/.png"""
import math, random, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from font5x7 import glyph
from PIL import Image

W, H, CELL = 320, 80, 4
TITLE = "Dämon's"
WORD = "PLUGINS"
SUB = "for BLECHTRIBE on the red Electribe"

def build(theme):
    random.seed(666)
    dark = theme == "dark"
    C = {
        "bg": "#0a0a0b" if dark else "#f2eee8",
        "dots": "#8a1a1f",
        "text": "#ececec" if dark else "#141414",
        "red": "#d6262f",
        "redhi": "#ff5a52" if dark else "#e8352f",
        "shadow": "#4a0b0f" if dark else "#c9b9b4",
        "wshadow": "#3a3a3c" if dark else "#c8c2bb",
        "stone": "#7d7778" if dark else "#6b6566",
        "sub": "#c9a3a5" if dark else "#7a2a2e",
    }
    px = {}
    def put(x, y, col):
        if 0 <= x < W and 0 <= y < H: px[(x, y)] = col

    # Raster-Punkte an den Raendern (wie ausklingender Rauch)
    for y in range(0, H, 2):
        for x in range(0, W, 2):
            edge = min(x, W - 1 - x)
            if edge < 36:
                p = (36 - edge) / 36
                if random.random() < p * 0.55:
                    put(x, y, C["dots"])

    # Pentagramm: fuenf Linien, Stein grau mit rotem Kern
    cx, cy, r = 44, 38, 33
    pts = [(cx + r * math.sin(math.radians(a)), cy - r * math.cos(math.radians(a))) for a in (180, 252, 324, 36, 108)]
    # Spitze nach unten wie im Logo: Punkte um 180 Grad gedreht
    def line(a, b, col, thick):
        n = int(max(abs(b[0] - a[0]), abs(b[1] - a[1])) * 2) + 1
        for i in range(n + 1):
            t = i / n
            x = a[0] + (b[0] - a[0]) * t; y = a[1] + (b[1] - a[1]) * t
            for dx in range(-thick, thick + 1):
                for dy in range(-thick, thick + 1):
                    if dx * dx + dy * dy <= thick * thick:
                        put(round(x + dx), round(y + dy), col)
    for i in range(5):
        line(pts[i], pts[(i + 2) % 5], C["stone"], 2)
    for i in range(5):
        line(pts[i], pts[(i + 2) % 5], C["red"], 1)
    for i in range(5):
        line(pts[i], pts[(i + 2) % 5], C["redhi"], 0)
    # Risse im Stein
    for _ in range(40):
        i = random.randrange(5); a, b = pts[i], pts[(i + 2) % 5]; t = random.random()
        put(round(a[0] + (b[0] - a[0]) * t) + random.choice((-2, 2)), round(a[1] + (b[1] - a[1]) * t), C["bg"])

    def text(s, x0, y0, scale, col, shadow=None, chips=0, drips=None):
        x = x0
        cells = []
        for ch in s:
            g = glyph(ch)
            for gy, row in enumerate(g):
                for gx, v in enumerate(row):
                    if v:
                        for sy in range(scale):
                            for sx in range(scale):
                                cells.append((x + gx * scale + sx, y0 + gy * scale + sy))
            x += 6 * scale
        if shadow:
            o = 1 if scale <= 2 else 2
            for (a, b) in cells: put(a + o, b + o, shadow)
        for (a, b) in cells: put(a, b, col)
        for _ in range(chips):
            a, b = random.choice(cells); put(a, b, C["bg"])
        return cells, x

    # klein und rot: von wem es ist
    cells, _ = text(TITLE, 92, 2, 2, C["red"], shadow=C["shadow"])
    bottom = max(b for _, b in cells)
    lows = sorted({a for a, b in cells if b == bottom})
    for x in random.sample(lows, 4):
        n = random.randint(1, 2)
        for k in range(1, n + 1): put(x, bottom + k, C["red"])
    # gross: das Wort selbst
    text(WORD, 92, 22, 5, C["text"], shadow=C["wshadow"], chips=20)
    text(SUB, 92, 69, 1, C["sub"])
    return px, C

def svg(px, C, theme):
    by = {}
    for (x, y), col in px.items(): by.setdefault(col, []).append((x, y))
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W*CELL}" height="{H*CELL}" role="img" aria-label="Dämon\'s Plugins for BLECHTRIBE">',
           "<title>Dämon's Plugins for BLECHTRIBE</title>", f'<rect width="{W}" height="{H}" fill="{C["bg"]}"/>', '<g shape-rendering="crispEdges">']
    for col, cells in by.items():
        cells.sort(key=lambda c: (c[1], c[0])); d = []; i = 0
        while i < len(cells):
            x, y = cells[i]; n = 1
            while i + n < len(cells) and cells[i + n] == (x + n, y): n += 1
            d.append(f"M{x} {y}h{n}v1h-{n}z"); i += n
        out.append(f'<path fill="{col}" d="{"".join(d)}"/>')
    out.append("</g></svg>")
    return "\n".join(out)

def png(px, C):
    im = Image.new("RGB", (W * CELL, H * CELL), C["bg"])
    for (x, y), col in px.items():
        im.paste(col, (x * CELL, y * CELL, x * CELL + CELL, y * CELL + CELL))
    return im

root = os.path.join(os.path.dirname(__file__), "..", "assets")
for theme in ("dark", "light"):
    px, C = build(theme)
    open(os.path.join(root, f"banner-{theme}.svg"), "w", encoding="utf-8").write(svg(px, C, theme))
    png(px, C).save(os.path.join(root, f"banner-{theme}.png"))
print("ok")
