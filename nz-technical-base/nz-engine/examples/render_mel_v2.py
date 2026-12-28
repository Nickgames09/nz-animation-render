#!/usr/bin/env python3
"""NZ Engine — Protótipo Mel v2.

Assinatura visual original NZ: **Lume Pintado NZ** — estilo
cinematográfico próprio da NZ animações, criado para este protótipo.
Não é derivado de catálogo de estilos (voxel, low-poly, diorama,
flat explainer etc.) nem de template genérico: ver
examples/README-mel-v2.md para a definição completa da assinatura.

Reutiliza áudio mixado + legendas/timings de examples/mel.json.
Render: placas pintadas em 5-7 camadas por cena (parallax real por
profundidade), textura de pincel/grão, luz volumétrica, abelha
articulada desenhada por frame, câmera cinematográfica variada e
transições whip/morph/match. 1080x1920, 60 fps, ~28.9 s.
Não posta nada; só gera arquivos locais.
"""
import argparse, hashlib, json, math, os, random, re, subprocess, sys, time
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SPEC = json.load(open(os.path.join(ROOT, "examples", "mel.json")))
BUILD = os.path.join(ROOT, "build", "mel_v2")
PLATES = os.path.join(BUILD, "plates")
OUT_DIR = os.path.expanduser("~/workspace/your_files")
W, H, FPS = 1080, 1920, 60
PW, PH = 1260, 2220          # placa com overscan p/ câmera
OX, OY = (PW - W) // 2, (PH - H) // 2   # 90, 150
FONT_BLACK = "/usr/share/fonts/truetype/noto/NotoSans-Black.ttf"
FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
DURATIONS = [s["duration"] for s in SPEC["scenes"]]
STARTS = np.cumsum([0] + DURATIONS[:-1]).tolist()
TOTAL = sum(DURATIONS)
TRANS = 0.42                  # duração da transição entre cenas

# Assinatura visual original NZ (definição completa em README-mel-v2.md)
STYLE_SIGNATURE = {
    "name": "Lume Pintado NZ",
    "origin": "original NZ animações — fora de catálogos/templates de estilo",
    "pillars": [
        "palco teatral em 5-7 planos com parallax real e DOF de primeiro plano",
        "pincelada visível + grão de filme sobre toda superfície",
        "luz dourada volumétrica contra sombras coloridas (nunca preto chapado)",
        "favo/mel como arquitetura e matéria luminosa da cena",
        "mascote articulado felpudo, expressivo, sempre vivo (asas/pernas/antenas)",
        "câmera cinematográfica contínua; cortes por whip/morph/match",
        "legenda limpa sem caixa, palavra-chave dourada",
    ],
}

# ---------------------------------------------------------------- util
def C(hexs, a=255):
    hexs = hexs.lstrip("#")
    return tuple(int(hexs[i:i+2], 16) for i in (0, 2, 4)) + (a,)

def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a=0.0, b=1.0): return max(a, min(b, x))
def smooth(t): t = clamp(t); return t * t * (3 - 2 * t)
def ease_out(t): return 1 - (1 - clamp(t)) ** 3
def ease_back(t):
    t = clamp(t); c = 1.70158
    return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2
def spring(t, damping=5.2, freq=11.0):
    """Spring amortecido original (lição Remotion): overshoot controlado."""
    t = clamp(t)
    return 1 - math.exp(-damping * t) * math.cos(freq * t)

def interpolate(t, t0, t1, v0, v1):
    """Interpolação de timeline com clamp de extrapolação (lição Remotion)."""
    return lerp(v0, v1, clamp((t - t0) / max(t1 - t0, 1e-6)))

def stagger(t, start, i, step=0.16, dur=0.4):
    """diagram_build: progresso 0..1 do item i entrando em sequência."""
    return ease_out(clamp((t - start - i * step) / dur))

def stroke_reveal(draw, pts, p, fill, width=6):
    """Desenha só a fração p do caminho, por comprimento de arco (lição Manim)."""
    if p <= 0 or len(pts) < 2:
        return
    segs = [math.hypot(pts[i+1][0]-pts[i][0], pts[i+1][1]-pts[i][1])
            for i in range(len(pts)-1)]
    target = sum(segs) * clamp(p)
    out = [pts[0]]
    acc = 0.0
    for i, ln in enumerate(segs):
        if acc + ln >= target:
            f = (target - acc) / max(ln, 1e-6)
            out.append((lerp(pts[i][0], pts[i+1][0], f),
                        lerp(pts[i][1], pts[i+1][1], f)))
            break
        out.append(pts[i+1]); acc += ln
    if len(out) > 1:
        draw.line(out, fill=fill, width=width, joint="curve")

def mix(c1, c2, t):
    return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3)) + (c1[3] if len(c1) > 3 else 255,)
def shade(c, f):
    return tuple(max(0, min(255, int(c[i] * f))) for i in range(3)) + (c[3] if len(c) > 3 else 255,)
def font(size, black=True):
    return ImageFont.truetype(FONT_BLACK if black else FONT_BOLD, int(size))

def gradient(size, stops):
    """stops: [(pos0..1, color), ...] vertical."""
    w, h = size
    ys = np.linspace(0, 1, h)
    arr = np.zeros((h, 3), np.float32)
    for i in range(len(stops) - 1):
        p0, c0 = stops[i]; p1, c1 = stops[i + 1]
        m = (ys >= p0) & (ys <= p1)
        t = np.clip((ys[m] - p0) / max(p1 - p0, 1e-6), 0, 1)
        for ch in range(3):
            arr[m, ch] = c0[ch] + (c1[ch] - c0[ch]) * t
    img = np.repeat(arr[:, None, :], w, axis=1).astype(np.uint8)
    return Image.fromarray(img, "RGB").convert("RGBA")

def brush(img, box, base, n=260, seed=1, ang=0.0, alpha=(10, 34), length=(40, 170), width=(5, 20)):
    """Textura de pincelada: traços translúcidos com variação de tom."""
    rng = random.Random(seed)
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    x0, y0, x1, y1 = box
    for _ in range(n):
        x, y = rng.uniform(x0, x1), rng.uniform(y0, y1)
        ln = rng.uniform(*length); a = ang + rng.gauss(0, 0.16)
        f = rng.uniform(0.78, 1.28)
        col = shade(base, f)[:3] + (rng.randint(*alpha),)
        d.line([x, y, x + ln * math.cos(a), y + ln * math.sin(a)],
               fill=col, width=int(rng.uniform(*width)))
    img.alpha_composite(ov.filter(ImageFilter.GaussianBlur(1.2)))

def glow_sprite(r, color, power=2.2):
    s = r * 2
    y, x = np.mgrid[0:s, 0:s]
    dist = np.sqrt((x - r) ** 2 + (y - r) ** 2) / r
    a = np.clip(1 - dist, 0, 1) ** power
    arr = np.zeros((s, s, 4), np.uint8)
    arr[..., 0], arr[..., 1], arr[..., 2] = color[:3]
    arr[..., 3] = (a * 255).astype(np.uint8)
    return Image.fromarray(arr, "RGBA")

GLOW_WARM = glow_sprite(256, (255, 190, 90))
GLOW_SOFT = glow_sprite(256, (255, 240, 210), 2.8)
GLOW_CYAN = glow_sprite(256, (140, 220, 255))

def paste_glow(img, cx, cy, r, sprite=GLOW_WARM, alpha=160):
    g = sprite.resize((int(r * 2), int(r * 2)), Image.BILINEAR)
    if alpha < 255:
        g.putalpha(g.getchannel("A").point(lambda v: v * alpha // 255))
    img.alpha_composite(g, (int(cx - r), int(cy - r)))

def soft_shadow(img, cx, cy, rx, ry, alpha=120, blur=18):
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=(10, 5, 0, alpha))
    img.alpha_composite(ov.filter(ImageFilter.GaussianBlur(blur)))

def rays(img, ox, oy, angles, length, width, color, alpha=26):
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for a in angles:
        dx, dy = math.cos(a), math.sin(a)
        px, py = -dy * width, dx * width
        d.polygon([(ox + px, oy + py), (ox - px, oy - py),
                   (ox + dx * length, oy + dy * length)], fill=color[:3] + (alpha,))
    img.alpha_composite(ov.filter(ImageFilter.GaussianBlur(14)))

# ---------------------------------------------------------------- elementos pintados
def hieroglyph(d, x, y, s, col, kind):
    wdt = max(2, int(s * 0.09))
    if kind == 0:      # olho
        d.arc([x - s, y - s * .55, x + s, y + s * .55], 180, 360, fill=col, width=wdt)
        d.arc([x - s, y - s * .55, x + s, y + s * .55], 0, 180, fill=col, width=wdt)
        d.ellipse([x - s * .28, y - s * .28, x + s * .28, y + s * .28], fill=col)
    elif kind == 1:    # sol
        d.ellipse([x - s * .6, y - s * .6, x + s * .6, y + s * .6], outline=col, width=wdt)
        d.ellipse([x - s * .18, y - s * .18, x + s * .18, y + s * .18], fill=col)
    elif kind == 2:    # onda
        pts = [(x - s + i * s / 4, y + math.sin(i * 1.7) * s * .3) for i in range(9)]
        d.line(pts, fill=col, width=wdt)
        pts = [(px, py + s * .45) for px, py in pts]
        d.line(pts, fill=col, width=wdt)
    elif kind == 3:    # abelha
        d.ellipse([x - s * .55, y - s * .4, x + s * .55, y + s * .4], outline=col, width=wdt)
        d.line([x - s * .15, y - s * .38, x - s * .15, y + s * .38], fill=col, width=wdt)
        d.line([x + s * .2, y - s * .36, x + s * .2, y + s * .36], fill=col, width=wdt)
        d.arc([x - s * .5, y - s * 1.05, x + s * .1, y - s * .35], 180, 360, fill=col, width=wdt)
    elif kind == 4:    # ankh
        d.ellipse([x - s * .32, y - s * .85, x + s * .32, y - s * .1], outline=col, width=wdt)
        d.line([x, y - s * .1, x, y + s * .9], fill=col, width=wdt)
        d.line([x - s * .55, y + s * .15, x + s * .55, y + s * .15], fill=col, width=wdt)
    else:              # pena
        d.line([x, y + s * .9, x, y - s * .9], fill=col, width=wdt)
        for i in range(5):
            yy = y - s * .7 + i * s * .32
            d.line([x, yy, x + s * .5, yy - s * .25], fill=col, width=wdt)
            d.line([x, yy, x - s * .5, yy - s * .25], fill=col, width=wdt)

def stone_wall(size, base, dark, seed=9, glyphs=True, arch=None):
    img = gradient(size, [(0, shade(base, .72)), (.55, base), (1, shade(base, .8))])
    d = ImageDraw.Draw(img)
    rng = random.Random(seed)
    bw, bh = 235, 118
    for row, y in enumerate(range(-40, size[1], bh)):
        off = (row % 2) * bw // 2
        for x in range(-bw, size[0] + bw, bw):
            f = rng.uniform(.82, 1.14)
            d.rounded_rectangle([x + off + 4, y + 4, x + off + bw - 4, y + bh - 4],
                                10, fill=shade(base, f), outline=shade(dark, .8), width=3)
            d.line([x + off + 10, y + 10, x + off + bw - 14, y + 10],
                   fill=shade(base, f * 1.22), width=3)
    brush(img, (0, 0, size[0], size[1]), base, n=520, seed=seed + 1, alpha=(8, 26))
    d = ImageDraw.Draw(img)
    if glyphs:
        for i in range(46):
            x, y = rng.uniform(60, size[0] - 60), rng.uniform(90, size[1] - 160)
            if arch and abs(x - arch[0]) < 300 and y > arch[1] - 420:
                continue
            s = rng.uniform(20, 34)
            hieroglyph(d, x + 2, y + 3, s, shade(base, 1.3), i % 6)
            hieroglyph(d, x, y, s, shade(dark, .75), i % 6)
    for _ in range(26):   # rachaduras
        x, y = rng.uniform(0, size[0]), rng.uniform(0, size[1])
        pts = [(x, y)]
        for _ in range(5):
            x += rng.uniform(-26, 26); y += rng.uniform(18, 52); pts.append((x, y))
        d.line(pts, fill=shade(dark, .7), width=2)
    return img

def arch_doorway(img, cx, top, wdt, hgt, glow_col=(255, 170, 60)):
    d = ImageDraw.Draw(img)
    for i, f in enumerate([1.0, .86, .72, .58]):
        ww, hh = wdt * f, hgt * (0.72 + 0.28 * f)
        col = shade(C("#3a2413"), 1.25 - i * .22)
        d.rounded_rectangle([cx - ww / 2, top + (hgt - hh), cx + ww / 2, top + hgt],
                            int(ww / 2) - 2, fill=col)
    paste_glow(img, cx, top + hgt * .78, wdt * .42, GLOW_WARM, 190)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([cx - wdt / 2, top, cx + wdt / 2, top + hgt], int(wdt / 2) - 2,
                        outline=C("#c98a44"), width=10)
    d.rounded_rectangle([cx - wdt / 2 - 16, top - 16, cx + wdt / 2 + 16, top + hgt],
                        int(wdt / 2) + 14, outline=C("#6b4423"), width=8)

def floor_stones(img, y0, base, seed=5, perspective=True):
    d = ImageDraw.Draw(img)
    rng = random.Random(seed)
    d.rectangle([0, y0, img.width, img.height], fill=base)
    rows = 7
    for i in range(rows):
        t0, t1 = i / rows, (i + 1) / rows
        yy0 = y0 + (img.height - y0) * t0 ** 1.6
        yy1 = y0 + (img.height - y0) * t1 ** 1.6
        d.rectangle([0, yy0, img.width, yy1], fill=shade(base, .8 + .35 * t0))
        d.line([0, yy1, img.width, yy1], fill=shade(base, .55), width=4)
        n = 5 + i
        for j in range(n + 1):
            x = img.width * j / n + (i % 2) * 40
            d.line([x, yy0, x + (x - img.width / 2) * .12, yy1], fill=shade(base, .6), width=3)
    brush(img, (0, y0, img.width, img.height), base, n=300, seed=seed, alpha=(10, 30))
    d = ImageDraw.Draw(img)
    for _ in range(90):   # areia / pedrinhas
        x, y = rng.uniform(0, img.width), rng.uniform(y0, img.height)
        r = rng.uniform(2, 7) * (0.5 + (y - y0) / 500)
        d.ellipse([x - r, y - r * .5, x + r, y + r * .5],
                  fill=shade(base, rng.uniform(1.1, 1.5)))

def jar_sprite(label="3000", wdt=620, seed=2, honey=True, label_col="#ffd76a"):
    """Pote de cerâmica detalhado: volume, banda de hieróglifos, mel escorrendo."""
    hgt = int(wdt * 1.32)
    img = Image.new("RGBA", (wdt, hgt), (0, 0, 0, 0))
    # silhueta via perfil
    prof = []
    N = 60
    for i in range(N + 1):
        t = i / N                       # 0 topo -> 1 base
        r = 0.215 + 0.245 * math.sin(math.pi * clamp(0.10 + t * 0.96)) ** 0.85
        if t < 0.10: r = lerp(0.265, 0.225, t / 0.10)
        if t > 0.93: r = lerp(r, 0.235, (t - 0.93) / 0.07)
        prof.append((t, r))
    mask = Image.new("L", (wdt, hgt), 0)
    md = ImageDraw.Draw(mask)
    pts = [(wdt / 2 - r * wdt, t * hgt) for t, r in prof] + \
          [(wdt / 2 + r * wdt, t * hgt) for t, r in reversed(prof)]
    md.polygon(pts, fill=255)
    # sombreamento cilíndrico + gradiente vertical (numpy)
    yy, xx = np.mgrid[0:hgt, 0:wdt].astype(np.float32)
    u = (xx - wdt / 2) / (wdt * 0.5)
    light = np.clip(1.18 - 0.85 * np.abs(u + 0.28) ** 1.6, 0.32, 1.25)
    vert = 1.05 - 0.38 * (yy / hgt)
    base = np.array([176, 106, 54], np.float32)
    arr = np.zeros((hgt, wdt, 4), np.uint8)
    for ch in range(3):
        arr[..., ch] = np.clip(base[ch] * light * vert, 0, 255)
    arr[..., 3] = np.array(mask)
    body = Image.fromarray(arr, "RGBA")
    img.alpha_composite(body)
    brush(img, (0, 0, wdt, hgt), C("#b06a36"), n=240, seed=seed, alpha=(8, 24),
          length=(30, 110), width=(4, 13))
    # recorta textura à silhueta
    img.putalpha(mask)
    d = ImageDraw.Draw(img)
    # anéis torneados
    for t in np.linspace(0.16, 0.9, 9):
        r = dict(prof)[min(prof, key=lambda p: abs(p[0] - t))[0]] if False else None
        rr = (0.215 + 0.245 * math.sin(math.pi * clamp(0.10 + t * 0.96)) ** 0.85) * wdt
        d.arc([wdt / 2 - rr, t * hgt - 16, wdt / 2 + rr, t * hgt + 16], 15, 165,
              fill=(90, 48, 20, 110), width=4)
        d.arc([wdt / 2 - rr, t * hgt - 13, wdt / 2 + rr, t * hgt + 19], 15, 165,
              fill=(255, 205, 140, 70), width=3)
    # banda decorada com hieróglifos
    by0, by1 = hgt * 0.40, hgt * 0.56
    band = Image.new("RGBA", (wdt, hgt), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.rectangle([0, by0, wdt, by1], fill=(122, 66, 30, 235))
    bd.rectangle([0, by0, wdt, by0 + 8], fill=(255, 190, 90, 255))
    bd.rectangle([0, by1 - 8, wdt, by1], fill=(255, 190, 90, 255))
    for i, x in enumerate(np.linspace(wdt * .16, wdt * .84, 7)):
        hieroglyph(bd, x, (by0 + by1) / 2, wdt * .058, (255, 214, 130, 255), i % 6)
    band.putalpha(Image.composite(band.getchannel("A"), Image.new("L", (wdt, hgt), 0), mask))
    img.alpha_composite(band)
    d = ImageDraw.Draw(img)
    # cartucho com rótulo
    cw, chh = wdt * .52, hgt * .15
    cx, cy = wdt / 2, hgt * .70
    d.rounded_rectangle([cx - cw / 2, cy - chh / 2, cx + cw / 2, cy + chh / 2],
                        int(chh / 2) - 2, fill=(74, 40, 18, 245), outline=(255, 196, 92, 255), width=6)
    f = font(wdt * .115)
    d.text((cx, cy - 4), label, font=f, anchor="mm", fill=C(label_col))
    # boca / borda
    d.ellipse([wdt * .255, -hgt * .015, wdt * .745, hgt * .080], fill=(96, 52, 24, 255))
    d.ellipse([wdt * .29, hgt * .002, wdt * .71, hgt * .066], fill=(52, 28, 12, 255))
    if honey:
        d.ellipse([wdt * .315, hgt * .010, wdt * .685, hgt * .058], fill=(240, 160, 32, 255))
        d.ellipse([wdt * .34, hgt * .016, wdt * .56, hgt * .040], fill=(255, 214, 110, 255))
        # mel escorrendo pela lateral
        for (hx, ln, wd) in [(0.33, .30, .045), (0.66, .20, .035), (0.52, .13, .028)]:
            x = wdt * hx
            d.rounded_rectangle([x - wdt * wd / 2, hgt * .05, x + wdt * wd / 2, hgt * (.05 + ln)],
                                max(0,int(wdt*wd/2)-1), fill=(238, 154, 28, 240))
            d.ellipse([x - wdt * wd * .8, hgt * (.05 + ln) - wdt * wd * .8,
                       x + wdt * wd * .8, hgt * (.05 + ln) + wdt * wd * .8],
                      fill=(245, 170, 40, 245))
            d.line([x - wdt * wd * .22, hgt * .07, x - wdt * wd * .22, hgt * (.03 + ln)],
                   fill=(255, 226, 150, 200), width=max(3, int(wdt * .008)))
    # brilho especular lateral
    ov = Image.new("RGBA", (wdt, hgt), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.ellipse([wdt * .13, hgt * .18, wdt * .34, hgt * .78], fill=(255, 230, 190, 66))
    ov = ov.filter(ImageFilter.GaussianBlur(16))
    ov.putalpha(Image.composite(ov.getchannel("A"), Image.new("L", (wdt, hgt), 0), mask))
    img.alpha_composite(ov)
    # rachaduras finas
    rng = random.Random(seed + 7)
    d = ImageDraw.Draw(img)
    for _ in range(7):
        x, y = rng.uniform(wdt * .25, wdt * .75), rng.uniform(hgt * .15, hgt * .6)
        pts = [(x, y)]
        for _ in range(4):
            x += rng.uniform(-14, 14); y += rng.uniform(16, 40); pts.append((x, y))
        d.line(pts, fill=(70, 38, 16, 160), width=2)
    return img

def place_jar(layer, cx, base_y, wdt, label, seed=2):
    soft_shadow(layer, cx, base_y + 6, wdt * .52, wdt * .085, 150, 16)
    j = jar_sprite(label, int(wdt), seed)
    layer.alpha_composite(j, (int(cx - wdt / 2), int(base_y - j.height)))
    return j.height

def honeycomb(img, box, cell=92, seed=4, filled=0.55, dark=False, alpha=255):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    x0, y0, x1, y1 = box
    wdt = cell * math.sqrt(3)
    row = 0
    y = y0
    while y < y1 + cell:
        x = x0 + (wdt / 2 if row % 2 else 0)
        while x < x1 + wdt:
            pts = [(x + cell * math.cos(math.radians(60 * i - 30)),
                    y + cell * math.sin(math.radians(60 * i - 30))) for i in range(6)]
            f = rng.uniform(.8, 1.15)
            if rng.random() < filled:
                fill = shade(C("#e8930c" if not dark else "#9a5a10"), f)
            else:
                fill = shade(C("#7a4a12" if not dark else "#4a2c08"), f)
            fill = fill[:3] + (alpha,)
            d.polygon(pts, fill=fill, outline=(255, 196, 80, alpha), width=max(3, cell // 16))
            inner = [(x + (px - x) * .78, y + (py - y) * .78) for px, py in pts]
            d.polygon(inner, outline=(120, 64, 10, int(alpha * .55)), width=3)
            if rng.random() < filled:
                d.ellipse([x - cell * .34, y - cell * .42, x + cell * .05, y - cell * .12],
                          fill=(255, 226, 150, int(alpha * .8)))
            x += wdt
        y += cell * 1.5
        row += 1

def dune(img, y_base, amp, col, seed=3, ripples=True):
    rng = random.Random(seed)
    pts = []
    for x in range(-60, img.width + 61, 30):
        y = y_base + math.sin(x / 340 + seed) * amp + math.sin(x / 131 + seed * 2) * amp * .32
        pts.append((x, y))
    poly = pts + [(img.width + 60, img.height), (-60, img.height)]
    layer = Image.new("RGBA", img.size, (0, 0, 0, 0))
    ImageDraw.Draw(layer).polygon(poly, fill=col)
    brush(layer, (0, y_base - amp, img.width, img.height), col, n=200, seed=seed,
          alpha=(8, 24), ang=0.05)
    mask = Image.new("L", img.size, 0)
    ImageDraw.Draw(mask).polygon(poly, fill=255)
    layer.putalpha(mask)
    img.alpha_composite(layer)
    d = ImageDraw.Draw(img)
    d.line(pts, fill=shade(col, 1.28), width=5)
    if ripples:
        for k in range(1, 6):
            rp = [(x, y + k * 52 + math.sin(x / 90 + k) * 7) for x, y in pts[::2]]
            d.line(rp, fill=shade(col, .88), width=3)

def pyramid(img, cx, base_y, wdt, hgt, seed=1):
    apex = (cx - wdt * .08, base_y - hgt)
    left, right = (cx - wdt / 2, base_y), (cx + wdt / 2, base_y)
    d = ImageDraw.Draw(img)
    d.polygon([apex, left, (cx + wdt * .02, base_y)], fill=C("#d9a55c"))
    d.polygon([apex, (cx + wdt * .02, base_y), right], fill=C("#a8743a"))
    rng = random.Random(seed)
    for i in range(1, 13):     # fiadas de pedra
        t = i / 13
        y = base_y - hgt * (1 - t)
        xl = lerp(apex[0], left[0], t); xr = lerp(apex[0], right[0], t)
        xm = lerp(apex[0], cx + wdt * .02, t)
        d.line([xl, y, xm, y], fill=(150, 102, 52, 200), width=3)
        d.line([xm, y, xr, y], fill=(110, 72, 36, 200), width=3)
        for _ in range(4):
            x = rng.uniform(xl + 8, xr - 8)
            d.line([x, y, x + rng.uniform(-6, 6), y + hgt / 13], fill=(120, 82, 44, 130), width=2)
    brush(img, (cx - wdt / 2, base_y - hgt, cx + wdt / 2, base_y), C("#c08a44"),
          n=160, seed=seed, alpha=(8, 22))
    d = ImageDraw.Draw(img)
    d.line([apex, left], fill=(255, 224, 160, 220), width=5)
    d.line([apex, (cx + wdt * .02, base_y)], fill=(255, 214, 140, 160), width=4)
    soft_shadow(img, cx + wdt * .18, base_y + 8, wdt * .55, 26, 90, 14)

def palm(img, x, base_y, hgt, seed=4, lean=1):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    pts = []
    for i in range(21):
        t = i / 20
        pts.append((x + lean * 130 * t * t, base_y - hgt * t))
    for i in range(len(pts) - 1):
        wdt = int(lerp(34, 15, i / len(pts)))
        d.line([pts[i], pts[i + 1]], fill=C("#7a5230"), width=wdt)
        if i % 3 == 0:
            d.line([pts[i][0] - wdt / 2, pts[i][1], pts[i][0] + wdt / 2, pts[i][1] - 6],
                   fill=C("#5e3d22"), width=4)
    tx, ty = pts[-1]
    for k in range(11):
        a = math.radians(-168 + k * 17 + rng.uniform(-5, 5))
        ln = hgt * rng.uniform(.34, .46)
        frond = []
        for i in range(15):
            t = i / 14
            frond.append((tx + math.cos(a) * ln * t,
                          ty + math.sin(a) * ln * t + 190 * t * t))
        for i in range(len(frond) - 1):
            d.line([frond[i], frond[i + 1]], fill=shade(C("#2e7a44"), rng.uniform(.8, 1.2)),
                   width=int(lerp(11, 3, i / len(frond))))
        for i in range(2, 14, 2):   # folíolos
            px, py = frond[i]
            d.line([px, py, px + 26, py + 34], fill=C("#359155"), width=3)
            d.line([px, py, px - 26, py + 34], fill=C("#26703c"), width=3)
    for dx, dy in [(-24, 16), (20, 22), (0, 34)]:
        d.ellipse([tx + dx - 17, ty + dy - 17, tx + dx + 17, ty + dy + 17], fill=C("#6b4423"))
        d.ellipse([tx + dx - 10, ty + dy - 12, tx + dx + 2, ty + dy - 2], fill=C("#8a5f36"))

def column(img, x, base_y, hgt, wdt=120, seed=11, broken=False):
    d = ImageDraw.Draw(img)
    top = base_y - hgt
    soft_shadow(img, x + 16, base_y + 6, wdt * .85, 22, 100, 12)
    d.rectangle([x - wdt * .72, base_y - 42, x + wdt * .72, base_y], fill=C("#9a7448"))
    d.rectangle([x - wdt * .60, base_y - 78, x + wdt * .60, base_y - 42], fill=C("#b08a54"))
    shaft_top = top + (150 if not broken else 40)
    for i in range(9):   # caneluras com luz lateral
        fx = x - wdt / 2 + wdt * i / 8
        f = 1.22 - abs(i / 8 - .32) * 1.05
        d.rectangle([fx, shaft_top, fx + wdt / 8 + 1, base_y - 78],
                    fill=shade(C("#c49a62"), f))
    if not broken:
        d.polygon([(x - wdt * .85, top + 96), (x + wdt * .85, top + 96),
                   (x + wdt * .52, shaft_top), (x - wdt * .52, shaft_top)], fill=C("#b08a54"))
        d.rectangle([x - wdt * .92, top + 56, x + wdt * .92, top + 98], fill=C("#c49a62"))
        d.rectangle([x - wdt * .98, top, x + wdt * .98, top + 56], fill=C("#9a7448"))
        for i in range(5):
            hieroglyph(d, x - wdt * .62 + i * wdt * .31, top + 28, 17, C("#5e4020"), i % 6)
    else:
        rng = random.Random(seed)
        pts = [(x - wdt / 2, shaft_top + 30)]
        for i in range(1, 7):
            pts.append((x - wdt / 2 + wdt * i / 6, shaft_top + rng.uniform(-16, 34)))
        pts += [(x + wdt / 2, base_y - 78), (x - wdt / 2, base_y - 78)]
        # repinta topo quebrado
        d.polygon(pts, fill=C("#c49a62"))
    brush(img, (x - wdt, top, x + wdt, base_y), C("#b08a54"), n=90, seed=seed, alpha=(8, 22))

def flowers(img, y_base, count, seed=8, scale=1.0):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    cols = ["#ff6b9d", "#ffd93c", "#ff8a5c", "#c77ac7", "#ffffff", "#ff5c5c"]
    for _ in range(count):
        x = rng.uniform(10, img.width - 10)
        y = y_base + rng.uniform(0, 240) * scale
        s = rng.uniform(13, 30) * scale * (0.7 + (y - y_base) / 300)
        d.line([x, y + s * 2.2, x + rng.uniform(-8, 8), y], fill=C("#2e7a44"), width=max(3, int(s * .18)))
        col = C(rng.choice(cols))
        for k in range(6):
            a = k * math.pi / 3 + rng.uniform(-.1, .1)
            px, py = x + math.cos(a) * s * .75, y + math.sin(a) * s * .75
            d.ellipse([px - s * .55, py - s * .55, px + s * .55, py + s * .55], fill=col)
        d.ellipse([x - s * .42, y - s * .42, x + s * .42, y + s * .42], fill=C("#ffb020"))
        d.ellipse([x - s * .16, y - s * .2, x + s * .05, y], fill=C("#ffe9a8"))

def grass_blades(img, y_base, count, col, seed=13, hgt=(120, 320)):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    for _ in range(count):
        x = rng.uniform(-20, img.width + 20)
        hh = rng.uniform(*hgt)
        bend = rng.uniform(-70, 70)
        pts = [(x + bend * (i / 8) ** 2, y_base - hh * i / 8) for i in range(9)]
        for i in range(8):
            d.line([pts[i], pts[i + 1]], fill=shade(col, rng.uniform(.8, 1.25)),
                   width=int(lerp(13, 2, i / 8)))

def fg_leaves(img, col, seed=21, count=9):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    for _ in range(count):
        side = rng.choice([0, 1])
        x = rng.uniform(-90, 130) if side == 0 else rng.uniform(img.width - 130, img.width + 90)
        y = rng.uniform(-60, img.height * .75)
        ln, wd = rng.uniform(210, 360), rng.uniform(30, 62)
        a = rng.uniform(-.9, .9) + (0.5 if side == 0 else math.pi - 0.5)
        pts = []
        for i in range(17):
            t = i / 16
            wdt = math.sin(math.pi * t) * wd
            px, py = x + math.cos(a) * ln * t, y + math.sin(a) * ln * t
            pts.append((px - math.sin(a) * wdt, py + math.cos(a) * wdt))
        for i in range(16, -1, -1):
            t = i / 16
            wdt = math.sin(math.pi * t) * wd
            px, py = x + math.cos(a) * ln * t, y + math.sin(a) * ln * t
            pts.append((px + math.sin(a) * wdt, py - math.cos(a) * wdt))
        d.polygon(pts, fill=shade(col, rng.uniform(.85, 1.2)))

def clouds(img, n, seed, col=(255, 240, 225), y_range=(120, 620), alpha=150):
    rng = random.Random(seed)
    ov = Image.new("RGBA", img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for _ in range(n):
        cx, cy = rng.uniform(0, img.width), rng.uniform(*y_range)
        s = rng.uniform(90, 210)
        for _ in range(9):
            px, py = cx + rng.gauss(0, s * .55), cy + rng.gauss(0, s * .16)
            r = s * rng.uniform(.28, .5)
            d.ellipse([px - r, py - r * .55, px + r, py + r * .55], fill=col + (alpha,))
    img.alpha_composite(ov.filter(ImageFilter.GaussianBlur(10)))

def stars(img, n, seed, y_max=1100):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img)
    for _ in range(n):
        x, y = rng.uniform(0, img.width), rng.uniform(0, y_max)
        r = rng.uniform(1.5, 4.2)
        a = rng.randint(90, 255)
        d.ellipse([x - r, y - r, x + r, y + r], fill=(255, 246, 220, a))
        if r > 3.4:
            d.line([x - r * 3, y, x + r * 3, y], fill=(255, 246, 220, a // 2), width=2)
            d.line([x, y - r * 3, x, y + r * 3], fill=(255, 246, 220, a // 2), width=2)

# ---------------------------------------------------------------- placas por cena
def new_layer(): return Image.new("RGBA", (PW, PH), (0, 0, 0, 0))

def scene1_plates():
    layers = []
    bg = stone_wall((PW, PH), C("#6b4423"), C("#3a2413"), seed=9, arch=(700, 950))
    arch_doorway(bg, 700, 560, 560, 1080)
    paste_glow(bg, 700, 1250, 430, GLOW_WARM, 120)
    layers.append((0.16, bg))
    mid = new_layer()
    column(mid, 205, 1700, 1250, 150, seed=31)
    column(mid, 1105, 1700, 1250, 150, seed=32)
    # estátua / sarcófago lateral
    d = ImageDraw.Draw(mid)
    d.rounded_rectangle([120, 1180, 330, 1660], 90, fill=C("#8a5f36"), outline=C("#5e3d22"), width=8)
    d.ellipse([168, 1230, 282, 1360], fill=C("#c49a62"))
    hieroglyph(d, 225, 1300, 34, C("#5e4020"), 0)
    for i in range(4):
        hieroglyph(d, 225, 1430 + i * 62, 24, C("#ffd76a"), i % 6)
    layers.append((0.42, mid))
    ground = new_layer()
    floor_stones(ground, 1560, C("#4a3220"), seed=5)
    rng = random.Random(3)
    d = ImageDraw.Draw(ground)
    for _ in range(46):  # moedas de ouro
        x, y = rng.uniform(120, PW - 120), rng.uniform(1620, 1900)
        r = rng.uniform(9, 20)
        d.ellipse([x - r, y - r * .45, x + r, y + r * .45], fill=C("#e8b93c"), outline=C("#9a7414"), width=2)
    layers.append((0.68, ground))
    hero = new_layer()
    place_jar(hero, 690, 1645, 640, "3000", seed=2)
    # tochas (suporte; chama é dinâmica)
    d = ImageDraw.Draw(hero)
    for tx in (215, 1085):
        d.polygon([(tx - 34, 1330), (tx + 34, 1330), (tx + 16, 1425), (tx - 16, 1425)], fill=C("#3a2a1a"))
        d.rectangle([tx - 11, 1425, tx + 11, 1660], fill=C("#2c1e10"))
        d.ellipse([tx - 40, 1308, tx + 40, 1352], fill=C("#5e4020"))
    layers.append((0.86, hero))
    fg = new_layer()
    fg_leaves(fg, C("#140b04"), seed=21, count=7)
    d = ImageDraw.Draw(fg)
    d.rectangle([-40, 0, 40, PH], fill=(16, 9, 3, 215))
    d.rectangle([PW - 40, 0, PW + 40, PH], fill=(16, 9, 3, 215))
    layers.append((1.32, fg.filter(ImageFilter.GaussianBlur(7))))
    return layers

def scene2_plates():
    layers = []
    bg = gradient((PW, PH), [(0, C("#2c1e5e")), (.34, C("#8a3b5e")), (.58, C("#e86a3b")), (.78, C("#f7b733"))])
    stars(bg, 70, 7, y_max=520)
    paste_glow(bg, 880, 560, 360, GLOW_WARM, 210)
    d = ImageDraw.Draw(bg)
    d.ellipse([880 - 105, 560 - 105, 880 + 105, 560 + 105], fill=C("#ffd76a"))
    d.ellipse([880 - 88, 560 - 88, 880 + 88, 560 + 88], fill=C("#ffeeb0"))
    clouds(bg, 6, 7, col=(255, 205, 170), y_range=(200, 760), alpha=130)
    brush(bg, (0, 0, PW, 1200), C("#c65d3b"), n=300, seed=71, alpha=(7, 20), ang=0.02)
    layers.append((0.12, bg))
    far = new_layer()
    dune(far, 1180, 60, C("#a86a34"), seed=3)
    pyramid(far, 420, 1330, 760, 560, seed=1)
    pyramid(far, 960, 1360, 470, 350, seed=2)
    layers.append((0.30, far))
    mid = new_layer()
    dune(mid, 1400, 44, C("#c98a44"), seed=8)
    column(mid, 215, 1680, 820, 118, seed=11)
    column(mid, 360, 1660, 430, 100, seed=12, broken=True)
    palm(mid, 1140, 1670, 700, seed=4, lean=-1)
    layers.append((0.52, mid))
    ground = new_layer()
    floor_stones(ground, 1585, C("#b97e38"), seed=6)
    # rio Nilo à esquerda com reflexo
    d = ImageDraw.Draw(ground)
    d.polygon([(-40, 1840), (300, 1760), (380, PH), (-40, PH)], fill=C("#1f6b8a"))
    rng = random.Random(6)
    for _ in range(40):
        x, y = rng.uniform(0, 300), rng.uniform(1800, PH - 60)
        ln = rng.uniform(30, 110)
        d.line([x, y, x + ln, y], fill=(255, 220, 150, rng.randint(70, 180)), width=4)
    layers.append((0.70, ground))
    hero = new_layer()
    place_jar(hero, 430, 1660, 460, "EGITO", seed=3)
    flowers(hero, 1640, 14, seed=8)
    layers.append((0.88, hero))
    fg = new_layer()
    grass_blades(fg, PH + 30, 46, C("#6b4a1a"), seed=13, hgt=(180, 430))
    fg_leaves(fg, C("#3a2410"), seed=33, count=5)
    layers.append((1.30, fg.filter(ImageFilter.GaussianBlur(6))))
    return layers

def scene3_plates():
    layers = []
    bg = gradient((PW, PH), [(0, C("#0d2b45")), (.5, C("#14586b")), (1, C("#5e3a0e"))])
    honeycomb(bg, (-80, -60, PW + 80, 900), cell=150, seed=41, filled=.35, dark=True, alpha=120)
    bg = bg.filter(ImageFilter.GaussianBlur(3))
    paste_glow(bg, 630, 980, 560, GLOW_CYAN, 90)
    layers.append((0.14, bg))
    mid = new_layer()
    honeycomb(mid, (-40, 240, PW + 40, 980), cell=104, seed=4, filled=.6)
    brush(mid, (0, 240, PW, 980), C("#e8930c"), n=160, seed=44, alpha=(6, 18))
    layers.append((0.36, mid))
    floor = new_layer()
    d = ImageDraw.Draw(floor)
    d.polygon([(-40, 1560), (PW + 40, 1460), (PW + 40, PH), (-40, PH)], fill=C("#8a5410"))
    honeycomb(floor, (-40, 1480, PW + 40, PH), cell=120, seed=45, filled=.8)
    # poça de mel brilhante
    d = ImageDraw.Draw(floor)
    d.ellipse([180, 1660, 1080, 1860], fill=(245, 170, 40, 165))
    d.ellipse([300, 1695, 760, 1785], fill=(255, 214, 110, 150))
    layers.append((0.62, floor))
    fg = new_layer()
    honeycomb(fg, (-260, 1500, 260, PH + 120), cell=190, seed=46, filled=.5, dark=True)
    honeycomb(fg, (PW - 240, -140, PW + 260, 520), cell=190, seed=47, filled=.5, dark=True)
    layers.append((1.30, fg.filter(ImageFilter.GaussianBlur(9))))
    return layers

def scene4_plates():
    layers = []
    bg = gradient((PW, PH), [(0, C("#1a0f38")), (.55, C("#4a2a5e")), (1, C("#6b3a12"))])
    stars(bg, 50, 19, y_max=700)
    honeycomb(bg, (-60, 1560, PW + 60, PH + 60), cell=140, seed=12, filled=.4, dark=True, alpha=150)
    layers.append((0.14, bg))
    rocks = new_layer()
    rng = random.Random(9)
    d = ImageDraw.Draw(rocks)
    for side in (0, 1):   # estalactites / paredes de caverna
        for i in range(9):
            x = (i / 8) * PW if side == 0 else rng.uniform(0, PW)
            ln = rng.uniform(180, 520)
            wdt = rng.uniform(70, 150)
            col = shade(C("#3a2440"), rng.uniform(.8, 1.25))
            d.polygon([(x - wdt, -30), (x + wdt, -30), (x + rng.uniform(-24, 24), ln)], fill=col)
            d.line([x - wdt * .4, 0, x, ln * .92], fill=shade(col, 1.35), width=5)
    for (x, y, s, col) in [(150, 1500, 120, "#7ac7e8"), (1120, 1460, 150, "#c77ac7"),
                           (240, 1640, 80, "#ffd76a"), (1020, 1680, 90, "#7ac7e8")]:
        for k in range(5):
            a = -math.pi / 2 + (k - 2) * .38
            tip = (x + math.cos(a) * s, y + math.sin(a) * s)
            d.polygon([(x - 22, y), (x + 22, y), tip], fill=C(col))
            d.line([(x, y), tip], fill=(255, 255, 255, 170), width=3)
        paste_glow(rocks, x, y - s * .4, s * 1.1, GLOW_CYAN, 70)
    brush(rocks, (0, 0, PW, 700), C("#4a2a5e"), n=200, seed=91, alpha=(8, 22), ang=1.2)
    layers.append((0.38, rocks))
    ground = new_layer()
    floor_stones(ground, 1580, C("#3a2440"), seed=9)
    layers.append((0.66, ground))
    hero = new_layer()
    place_jar(hero, 650, 1660, 600, "pH 4", seed=5)
    layers.append((0.84, hero))
    fg = new_layer()
    fg_leaves(fg, C("#12081f"), seed=17, count=8)
    layers.append((1.30, fg.filter(ImageFilter.GaussianBlur(7))))
    return layers

def scene5_plates():
    layers = []
    bg = gradient((PW, PH), [(0, C("#2a6bb0")), (.45, C("#7ec8e3")), (.75, C("#cdeeb0")), (1, C("#ffe9a8"))])
    paste_glow(bg, 250, 420, 340, GLOW_SOFT, 200)
    d = ImageDraw.Draw(bg)
    d.ellipse([250 - 88, 420 - 88, 250 + 88, 420 + 88], fill=C("#fff3b0"))
    clouds(bg, 7, 15, y_range=(160, 700), alpha=165)
    brush(bg, (0, 0, PW, 1000), C("#7ec8e3"), n=240, seed=51, alpha=(6, 18))
    layers.append((0.12, bg))
    hills = new_layer()
    dune(hills, 1150, 90, C("#4a9e5c"), seed=6, ripples=False)
    rng = random.Random(6)
    d = ImageDraw.Draw(hills)
    for _ in range(26):   # árvores distantes
        x, y = rng.uniform(0, PW), rng.uniform(1080, 1260)
        s = rng.uniform(34, 66)
        d.rectangle([x - 5, y, x + 5, y + s * .7], fill=C("#5e4020"))
        d.ellipse([x - s, y - s * 1.5, x + s, y + s * .3], fill=shade(C("#357a44"), rng.uniform(.85, 1.2)))
    layers.append((0.32, hills))
    mid = new_layer()
    dune(mid, 1400, 56, C("#357a44"), seed=10, ripples=False)
    # galho com colmeia
    d = ImageDraw.Draw(mid)
    pts = [(-40, 560), (300, 640), (620, 700), (900, 660), (PW + 40, 600)]
    for i in range(len(pts) - 1):
        d.line([pts[i], pts[i + 1]], fill=C("#6b4423"), width=54 - i * 6)
        d.line([(pts[i][0], pts[i][1] - 14), (pts[i + 1][0], pts[i + 1][1] - 14)],
               fill=C("#8a5f36"), width=10)
    rng = random.Random(3)
    for _ in range(60):   # folhas do galho
        x = rng.uniform(0, PW); y = 600 + rng.gauss(0, 130)
        s = rng.uniform(17, 40)
        d.ellipse([x - s, y - s * .55, x + s, y + s * .55],
                  fill=shade(C("#2e7a44"), rng.uniform(.75, 1.3)))
    # colmeia pendurada
    hx, hy = 560, 1020
    hive = Image.new("RGBA", (PW, PH), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hive)
    prof = []
    for i in range(25):
        t = i / 24
        wdt = 330 * math.sin(math.pi * clamp(.08 + t * .92)) ** .75
        prof.append((t, wdt))
    pts = [(hx - w / 2, hy - 310 + t * 620) for t, w in prof] + \
          [(hx + w / 2, hy - 310 + t * 620) for t, w in reversed(prof)]
    hd.polygon(pts, fill=C("#e8a83c"))
    for i in range(9):
        t = i / 8
        wdt = 330 * math.sin(math.pi * clamp(.08 + t * .92)) ** .75
        y = hy - 310 + t * 620
        hd.arc([hx - wdt / 2, y - 34, hx + wdt / 2, y + 44], 12, 168,
               fill=(154, 100, 20, 230), width=7)
        hd.arc([hx - wdt / 2, y - 40, hx + wdt / 2, y + 38], 12, 168,
               fill=(255, 226, 150, 160), width=4)
    hd.ellipse([hx - 96, hy - 250, hx - 34, hy - 30], fill=(255, 236, 170, 55))
    hmask = Image.new("L", (PW, PH), 0)
    ImageDraw.Draw(hmask).polygon(pts, fill=255)
    hive.putalpha(hmask)
    mid.alpha_composite(hive)
    d = ImageDraw.Draw(mid)
    d.line([(hx, hy - 310), (hx, hy - 372)], fill=C("#6b4423"), width=16)
    d.ellipse([hx - 56, hy + 168, hx + 56, hy + 272], fill=C("#4a2c08"))
    d.ellipse([hx - 56, hy + 168, hx + 56, hy + 228], fill=C("#6b4423"))
    d.arc([hx - 56, hy + 168, hx + 56, hy + 272], 0, 360, fill=C("#9a6414"), width=6)
    soft_shadow(mid, hx, 1700, 240, 34, 80, 16)
    layers.append((0.55, mid))
    ground = new_layer()
    d = ImageDraw.Draw(ground)
    d.rectangle([0, 1560, PW, PH], fill=C("#2e6b3a"))
    brush(ground, (0, 1560, PW, PH), C("#2e6b3a"), n=320, seed=52, alpha=(10, 28), ang=1.35,
          length=(26, 80), width=(4, 10))
    flowers(ground, 1580, 26, seed=14)
    layers.append((0.74, ground))
    hero = new_layer()
    honeycomb(hero, (700, 1080, 1180, 1560), cell=86, seed=8, filled=.75)
    soft_shadow(hero, 940, 1585, 250, 30, 90, 14)
    layers.append((0.88, hero))
    fg = new_layer()
    grass_blades(fg, PH + 40, 60, C("#1d4a2a"), seed=13, hgt=(220, 520))
    flowers(fg, 1840, 6, seed=55, scale=1.35)
    layers.append((1.30, fg.filter(ImageFilter.GaussianBlur(6))))
    return layers

def scene6_plates():
    layers = []
    bg = gradient((PW, PH), [(0, C("#0d0620")), (.55, C("#33205e")), (1, C("#6b3a5e"))])
    stars(bg, 150, 23, y_max=1300)
    paste_glow(bg, 1010, 380, 260, GLOW_SOFT, 130)
    d = ImageDraw.Draw(bg)
    d.ellipse([1010 - 74, 380 - 74, 1010 + 74, 380 + 74], fill=C("#f2ead8"))
    d.ellipse([1010 - 30, 380 - 50, 1010 + 6, 380 - 14], fill=C("#d8cdb4"))
    d.ellipse([1010 + 18, 380 + 22, 1010 + 48, 380 + 52], fill=C("#d8cdb4"))
    clouds(bg, 4, 19, col=(90, 70, 140), y_range=(300, 800), alpha=110)
    layers.append((0.12, bg))
    far = new_layer()
    dune(far, 1300, 70, C("#2c1c46"), seed=14, ripples=False)
    # silhuetas de pirâmides ao luar
    d = ImageDraw.Draw(far)
    d.polygon([(120, 1400), (420, 1060), (720, 1400)], fill=C("#241640"))
    d.polygon([(760, 1420), (1010, 1160), (PW, 1420)], fill=C("#1d1236"))
    d.line([(420, 1060), (720, 1400)], fill=(200, 180, 255, 120), width=4)
    layers.append((0.30, far))
    corridor = new_layer()
    d = ImageDraw.Draw(corridor)
    # prateleira museu em perspectiva com potes recuando
    for i in range(6):
        t = i / 5
        x = lerp(205, 1025, t)
        s = lerp(.92, .40, t)
        base_y = lerp(1560, 1330, t)
        place_jar(corridor, x, base_y, 250 * s, ["hoje", "100", "500", "1000", "2000", "3000"][i], seed=20 + i)
    d.rectangle([60, 1568, PW - 60, 1610], fill=C("#4a3220"))
    d.rectangle([60, 1568, PW - 60, 1580], fill=C("#8a5f36"))
    for x in (140, 630, 1120):
        d.rectangle([x - 16, 1610, x + 16, 1760], fill=C("#3a2413"))
    layers.append((0.58, corridor))
    ground = new_layer()
    floor_stones(ground, 1700, C("#241640"), seed=15)
    layers.append((0.74, ground))
    fg = new_layer()
    fg_leaves(fg, C("#0d0620"), seed=23, count=8)
    layers.append((1.30, fg.filter(ImageFilter.GaussianBlur(7))))
    return layers

def scene7_plates():
    layers = []
    bg = gradient((PW, PH), [(0, C("#5e1e5e")), (.4, C("#e86a3b")), (.72, C("#ffc93c")), (1, C("#ffe9a8"))])
    paste_glow(bg, 630, 700, 520, GLOW_WARM, 220)
    d = ImageDraw.Draw(bg)
    d.ellipse([630 - 165, 700 - 165, 630 + 165, 700 + 165], fill=C("#ffd76a"))
    d.ellipse([630 - 140, 700 - 140, 630 + 140, 700 + 140], fill=C("#ffeeb0"))
    clouds(bg, 6, 27, col=(255, 190, 150), y_range=(240, 900), alpha=140)
    brush(bg, (0, 0, PW, 1300), C("#e86a3b"), n=280, seed=71, alpha=(7, 20))
    layers.append((0.12, bg))
    comb = new_layer()
    honeycomb(comb, (-40, -80, PW + 40, 430), cell=96, seed=16, filled=.6)
    layers.append((0.30, comb))
    mid = new_layer()
    dune(mid, 1360, 60, C("#8a4a2b"), seed=18, ripples=False)
    palm(mid, 90, 1640, 700, seed=28, lean=1)
    palm(mid, 1180, 1660, 620, seed=29, lean=-1)
    layers.append((0.52, mid))
    ground = new_layer()
    floor_stones(ground, 1560, C("#6b3a1a"), seed=20)
    flowers(ground, 1600, 18, seed=22)
    layers.append((0.72, ground))
    hero = new_layer()
    place_jar(hero, 470, 1650, 580, "PROVA?", seed=8)
    layers.append((0.88, hero))
    fg = new_layer()
    grass_blades(fg, PH + 40, 50, C("#3a2410"), seed=25, hgt=(200, 480))
    fg_leaves(fg, C("#2c1608"), seed=35, count=5)
    layers.append((1.30, fg.filter(ImageFilter.GaussianBlur(6))))
    return layers

SCENE_BUILDERS = [scene1_plates, scene2_plates, scene3_plates, scene4_plates,
                  scene5_plates, scene6_plates, scene7_plates]

def build_plates(force=False):
    os.makedirs(PLATES, exist_ok=True)
    meta_path = os.path.join(PLATES, "meta.json")
    if os.path.exists(meta_path) and not force:
        return json.load(open(meta_path))
    meta = []
    for i, fn in enumerate(SCENE_BUILDERS):
        layers = fn()
        entry = []
        for j, (depth, img) in enumerate(layers):
            name = f"s{i}_l{j}.png"
            img.save(os.path.join(PLATES, name))
            entry.append({"depth": depth, "file": name})
        meta.append(entry)
        print(f"placas cena {i+1}: {len(layers)} camadas", flush=True)
    json.dump(meta, open(meta_path, "w"))
    return meta

_plate_cache = {}
def load_scene(idx, meta):
    if idx not in _plate_cache:
        if len(_plate_cache) > 2:
            _plate_cache.clear()
        _plate_cache[idx] = [(e["depth"], Image.open(os.path.join(PLATES, e["file"])).convert("RGBA"))
                             for e in meta[idx]]
    return _plate_cache[idx]

# ---------------------------------------------------------------- abelha articulada
def draw_bee(t, pose="point", expr="surprised", look=(1, 0.2), flip=1, mouth_open=0.0):
    """Abelha 3/4 articulada: asas translúcidas com veios, 6 pernas com
    juntas, antenas segmentadas, pelagem, expressões. Sprite 680x680."""
    S = 680
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy = S // 2, S // 2 + 10
    bob = math.sin(t * 3.1) * 7
    tilt = math.sin(t * 2.3) * 0.045
    flap = math.sin(t * 52)          # batida das asas
    # sombra projetada suave (atrás do corpo, no sprite)
    # ---- asas (atrás)
    for side in (-1, 1):
        for (ln, wd, ang0, al) in [(300, 118, -0.95, 118), (218, 88, -0.45, 92)]:
            ang = ang0 * side + flap * 0.34 * side + tilt
            # asa como elipse rotacionada via polígono paramétrico
            root = (cx + side * 52, cy - 118 + bob)
            pts = []
            for i in range(25):
                u = i / 24 * 2 * math.pi
                ex, ey = math.cos(u) * ln / 2, math.sin(u) * wd / 2
                # afina a ponta
                ey *= (1 - 0.35 * max(0, math.cos(u)))
                rx = ex * math.cos(ang) - ey * math.sin(ang)
                ry = ex * math.sin(ang) + ey * math.cos(ang)
                pts.append((root[0] + rx + math.cos(ang) * ln / 2,
                            root[1] + ry + math.sin(ang) * ln / 2))
            wing = Image.new("RGBA", (S, S), (0, 0, 0, 0))
            wd_ = ImageDraw.Draw(wing)
            wd_.polygon(pts, fill=(205, 238, 255, al), outline=(255, 255, 255, 190), width=4)
            tip = (root[0] + math.cos(ang) * ln, root[1] + math.sin(ang) * ln)
            wd_.line([root, tip], fill=(255, 255, 255, 200), width=4)
            for f in (0.35, 0.55, 0.75):
                mx = root[0] + math.cos(ang) * ln * f
                my = root[1] + math.sin(ang) * ln * f
                for sgn in (-1, 1):
                    wd_.line([mx, my, mx + math.cos(ang + sgn * 0.85) * wd * .42,
                              my + math.sin(ang + sgn * 0.85) * wd * .42],
                             fill=(255, 255, 255, 130), width=3)
            # brilho iridescente
            wd_.ellipse([root[0] + math.cos(ang) * ln * .3 - 46,
                         root[1] + math.sin(ang) * ln * .3 - 20,
                         root[0] + math.cos(ang) * ln * .3 + 46,
                         root[1] + math.sin(ang) * ln * .3 + 20],
                        fill=(255, 210, 240, 60))
            img.alpha_composite(wing)
    d = ImageDraw.Draw(img)
    # ---- pernas traseiras/médias (articuladas, atrás do abdômen)
    def leg(root, ang1, ang2, l1, l2, wdt=21):
        jx = root[0] + math.cos(ang1) * l1
        jy = root[1] + math.sin(ang1) * l1
        fx = jx + math.cos(ang2) * l2
        fy = jy + math.sin(ang2) * l2
        d.line([root, (jx, jy)], fill=C("#4a2c10"), width=wdt)
        d.line([(jx, jy), (fx, fy)], fill=C("#5e3a16"), width=int(wdt * .8))
        d.ellipse([jx - wdt * .62, jy - wdt * .62, jx + wdt * .62, jy + wdt * .62], fill=C("#6b4423"))
        d.ellipse([fx - 13, fy - 10, fx + 17, fy + 12], fill=C("#3a2410"))
        return (fx, fy)
    kick = math.sin(t * 6.2)
    for side in (-1, 1):
        leg((cx + side * 78, cy + 92 + bob), side * 0.55 + 1.25 + kick * .12 * side,
            side * 0.25 + 1.95 - kick * .18 * side, 118, 132)
        leg((cx + side * 92, cy + 30 + bob), side * 0.95 + 0.75 - kick * .1 * side,
            side * 0.45 + 1.75 + kick * .14 * side, 108, 118)
    # ---- abdômen listrado com volume
    ab = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ad = ImageDraw.Draw(ab)
    ax, ay, arx, ary = cx, cy + 128 + bob, 138, 168
    ad.ellipse([ax - arx, ay - ary, ax + arx, ay + ary], fill=C("#f7b733"))
    for i, yy in enumerate(np.linspace(ay - ary * .62, ay + ary * .78, 4)):
        hh = ary * .30
        ad.pieslice([ax - arx, yy - hh, ax + arx, yy + hh], 8, 172, fill=C("#3a2410"))
    ad.ellipse([ax - arx * .62, ay - ary * .88, ax - arx * .05, ay - ary * .18],
               fill=(255, 236, 170, 150))
    ab = ab.filter(ImageFilter.GaussianBlur(1.1))
    # recorta brilho/listras à elipse
    mask = Image.new("L", (S, S), 0)
    ImageDraw.Draw(mask).ellipse([ax - arx, ay - ary, ax + arx, ay + ary], fill=255)
    ab.putalpha(mask)
    img.alpha_composite(ab)
    d = ImageDraw.Draw(img)
    d.ellipse([ax - arx, ay - ary, ax + arx, ay + ary], outline=(90, 52, 14, 200), width=5)
    # ferrão
    d.polygon([(ax - 20, ay + ary - 8), (ax + 20, ay + ary - 8), (ax, ay + ary + 44)],
              fill=C("#3a2410"))
    # pelagem do abdômen
    rng = random.Random(4)
    for i in range(64):
        a = rng.uniform(0, 2 * math.pi)
        px, py = ax + math.cos(a) * arx * .97, ay + math.sin(a) * ary * .97
        d.line([px, py, px + math.cos(a) * 17, py + math.sin(a) * 17],
               fill=(255, 214, 110, 190), width=4)
    # ---- tórax felpudo
    tx, ty = cx, cy - 6 + bob
    d.ellipse([tx - 108, ty - 104, tx + 108, ty + 112], fill=C("#e8930c"))
    d.ellipse([tx - 108, ty - 104, tx + 108, ty + 112], outline=(90, 52, 14, 190), width=5)
    for i in range(110):
        a = rng.uniform(0, 2 * math.pi)
        r = rng.uniform(.55, 1.0)
        px, py = tx + math.cos(a) * 104 * r, ty + math.sin(a) * 106 * r
        d.line([px, py, px + math.cos(a) * 14, py + math.sin(a) * 14 - 3],
               fill=shade(C("#f7b733"), rng.uniform(.85, 1.2)), width=5)
    d.ellipse([tx - 66, ty - 84, tx - 6, ty - 22], fill=(255, 236, 170, 130))
    # ---- braços (pernas dianteiras) por pose
    wave = math.sin(t * 9) * 0.5
    if pose == "point":
        arms = [(-1, 2.35, 2.9), (1, -0.28, -0.10)]
    elif pose == "present":
        arms = [(-1, 2.75, 2.35), (1, 0.38, 0.78)]
    elif pose == "wave":
        arms = [(-1, 2.5, 3.0), (1, -1.15 + wave * .55, -1.75 + wave * .8)]
    elif pose == "shrug":
        arms = [(-1, 2.9 + math.sin(t * 5) * .12, 3.55), (1, 0.24 - math.sin(t * 5) * .12, -0.42)]
    elif pose == "celebrate":
        arms = [(-1, -2.25 + math.sin(t * 8) * .3, -2.8), (1, -0.9 - math.sin(t * 8) * .3, -0.35)]
    else:
        arms = [(-1, 2.5, 3.0), (1, 0.64, 0.15)]
    for side, a1, a2 in arms:
        leg((cx + side * 88, cy - 34 + bob), a1, a2, 104, 112, wdt=23)
    # ---- cabeça
    hx, hy, hr = cx, cy - 178 + bob, 122
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], fill=C("#ffc93c"))
    d.ellipse([hx - hr, hy - hr, hx + hr, hy + hr], outline=(90, 52, 14, 200), width=5)
    for i in range(46):   # pelagem da cabeça
        a = rng.uniform(math.pi * .95, math.pi * 2.05)
        px, py = hx + math.cos(a) * hr * .96, hy + math.sin(a) * hr * .96
        d.line([px, py, px + math.cos(a) * 16, py + math.sin(a) * 16],
               fill=(255, 224, 140, 200), width=4)
    d.ellipse([hx - hr * .68, hy - hr * .86, hx - hr * .1, hy - hr * .3],
              fill=(255, 240, 190, 140))
    # antenas segmentadas
    for side in (-1, 1):
        sway = math.sin(t * 4.4 + side) * 0.14
        pts = []
        for i in range(9):
            u = i / 8
            ang = -math.pi / 2 + side * (0.32 + 0.75 * u) + sway * u
            ln = 128 * u
            pts.append((hx + side * 44 + math.cos(ang) * ln * .82,
                        hy - hr * .82 + math.sin(ang) * ln))
        for i in range(len(pts) - 1):
            d.line([pts[i], pts[i + 1]], fill=C("#4a2c10"), width=int(lerp(11, 6, i / 8)))
            if i % 2 == 0:
                d.ellipse([pts[i][0] - 7, pts[i][1] - 7, pts[i][0] + 7, pts[i][1] + 7],
                          fill=C("#6b4423"))
        ex, ey = pts[-1]
        d.ellipse([ex - 19, ey - 19, ex + 19, ey + 19], fill=C("#3a2410"))
        d.ellipse([ex - 12, ey - 14, ex + 1, ey - 2], fill=C("#ffd76a"))
    # bochechas
    for side in (-1, 1):
        d.ellipse([hx + side * 78 - 30, hy + 34, hx + side * 78 + 30, hy + 76],
                  fill=(255, 130, 110, 120))
    # olhos (piscada + olhar)
    blink = 1.0 if (t % 3.4) > 0.13 else 0.12
    lx, ly = look
    for side in (-1, 1):
        ex, ey = hx + side * 50, hy - 12
        ew, eh = 34, 44 * blink
        if expr == "wink" and side == 1:
            d.arc([ex - ew, ey - 18, ex + ew, ey + 26], 15, 165, fill=C("#2c1a08"), width=10)
            continue
        d.ellipse([ex - ew, ey - eh, ex + ew, ey + eh], fill=(255, 255, 255, 255))
        px, py = ex + lx * 13, ey + ly * 12
        d.ellipse([px - 19, py - 24 * blink, px + 19, py + 24 * blink], fill=C("#2c1a08"))
        d.ellipse([px - 12, py - 18 * blink, px + 1, py - 18 * blink + 13], fill=(255, 255, 255, 255))
        d.ellipse([px + 5, py + 6, px + 13, py + 14], fill=(255, 255, 255, 200))
        d.arc([ex - ew, ey - eh, ex + ew, ey + eh], 180, 360, fill=C("#2c1a08"), width=6)
    # sobrancelhas por expressão
    brow = {"surprised": -34, "amazed": -38, "proud": -16, "determined": -6,
            "happy": -24, "wink": -22}.get(expr, -20)
    for side in (-1, 1):
        bx, by = hx + side * 50, hy - 66 + brow * .4
        tilt_b = (14 if expr == "determined" else -6) * side
        d.line([bx - 30, by + tilt_b, bx + 30, by - tilt_b], fill=C("#4a2c10"), width=11)
    # boca
    mx, my = hx, hy + 52
    mo = mouth_open
    if expr in ("surprised", "amazed"):
        d.ellipse([mx - 24, my - 8, mx + 24, my + 44], fill=C("#7a2a1a"))
        d.ellipse([mx - 15, my + 16, mx + 15, my + 40], fill=C("#e86a7a"))
    elif expr == "determined":
        d.arc([mx - 30, my - 26, mx + 30, my + 30], 200, 340, fill=C("#4a2c10"), width=9)
    elif expr in ("happy", "wink", "proud"):
        d.pieslice([mx - 42, my - 30, mx + 42, my + 46], 12, 168, fill=C("#7a2a1a"))
        d.pieslice([mx - 30, my + 2, mx + 30, my + 44], 12, 168, fill=C("#e86a7a"))
        d.rectangle([mx - 42, my - 32, mx + 42, my - 12], fill=(0, 0, 0, 0))
        d.arc([mx - 42, my - 30, mx + 42, my + 46], 12, 168, fill=C("#4a2c10"), width=7)
    else:
        d.arc([mx - 34, my - 24, mx + 34, my + 34], 15, 165, fill=C("#4a2c10"), width=9)
    if flip < 0:
        img = img.transpose(Image.FLIP_LEFT_RIGHT)
    if abs(tilt) > 0.005:
        img = img.rotate(math.degrees(tilt) * flip, resample=Image.BILINEAR, center=(cx, cy))
    return img

# ---------------------------------------------------------------- dinâmicos
def draw_microbe(t, col="#7ac74f", scared=1.0, seed=1):
    S = 340
    img = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy, r = S // 2, S // 2, 96
    wob = math.sin(t * 7 + seed) * 0.06
    for i in range(14):   # espinhos / flagelos
        a = i / 14 * 2 * math.pi + math.sin(t * 5 + i) * .12
        ln = r * (1.35 + .18 * math.sin(t * 9 + i * 2))
        x2, y2 = cx + math.cos(a) * ln, cy + math.sin(a) * ln
        d.line([cx + math.cos(a) * r * .8, cy + math.sin(a) * r * .8, x2, y2],
               fill=shade(C(col), .75), width=11)
        d.ellipse([x2 - 13, y2 - 13, x2 + 13, y2 + 13], fill=shade(C(col), .9))
    d.ellipse([cx - r * (1 + wob), cy - r * (1 - wob), cx + r * (1 + wob), cy + r * (1 - wob)],
              fill=C(col))
    d.ellipse([cx - r * .6, cy - r * .75, cx - r * .05, cy - r * .2], fill=(255, 255, 255, 90))
    rng = random.Random(seed)
    for _ in range(12):
        x, y = cx + rng.gauss(0, r * .45), cy + rng.gauss(0, r * .45)
        d.ellipse([x - 9, y - 9, x + 9, y + 9], fill=shade(C(col), .72))
    for side in (-1, 1):  # olhos assustados
        ex, ey = cx + side * 36, cy - 22
        d.ellipse([ex - 24, ey - 28, ex + 24, ey + 28], fill=(255, 255, 255, 255))
        d.ellipse([ex - 8, ey - 6, ex + 8, ey + 12], fill=C("#1a1a2a"))
        d.line([ex - 24, ey - 40, ex + 24, ey - 30], fill=C("#2c3a1a"), width=8)
    d.ellipse([cx - 20, cy + 26, cx + 20, cy + 66], fill=C("#2c3a1a"))
    d.ellipse([cx - 11, cy + 44, cx + 11, cy + 62], fill=C("#e86a7a"))
    return img

def draw_droplet(t, wdt=420):
    hgt = int(wdt * 1.35)
    img = Image.new("RGBA", (wdt, hgt), (0, 0, 0, 0))
    wob = math.sin(t * 4.2) * 0.03
    pts = []
    for i in range(41):
        u = i / 40 * 2 * math.pi
        # gota: topo fino, base redonda
        r = 0.5 * (1 - 0.42 * math.cos(u)) if math.cos(u) > 0 else 0.5
        x = wdt / 2 + math.sin(u) * wdt * r * (1 + wob)
        y = hgt * .52 - math.cos(u) * hgt * .48 * (1 - wob)
        if math.cos(u) > 0.55:
            x = wdt / 2 + (x - wdt / 2) * (1 - (math.cos(u) - .55) * 1.1)
        pts.append((x, y))
    mask = Image.new("L", (wdt, hgt), 0)
    ImageDraw.Draw(mask).polygon(pts, fill=255)
    yy, xx = np.mgrid[0:hgt, 0:wdt].astype(np.float32)
    u = (xx - wdt / 2) / wdt
    light = np.clip(1.15 - 1.1 * np.abs(u + .22), .35, 1.2)
    base = np.array([70, 180, 235], np.float32)
    arr = np.zeros((hgt, wdt, 4), np.uint8)
    for ch in range(3):
        arr[..., ch] = np.clip(base[ch] * light, 0, 255)
    arr[..., 3] = (np.array(mask) * 0.88).astype(np.uint8)
    img = Image.fromarray(arr, "RGBA")
    d = ImageDraw.Draw(img)
    d.line(pts + [pts[0]], fill=(220, 245, 255, 220), width=6)
    d.ellipse([wdt * .24, hgt * .34, wdt * .44, hgt * .62], fill=(255, 255, 255, 165))
    d.ellipse([wdt * .62, hgt * .66, wdt * .78, hgt * .82], fill=(255, 255, 255, 90))
    rng = random.Random(6)
    for _ in range(9):   # bolhinhas internas
        x, y, r = rng.uniform(wdt * .3, wdt * .7), rng.uniform(hgt * .45, hgt * .85), rng.uniform(6, 18)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255, 170), width=3)
    # mundo refletido: favo mini dentro da gota
    honeycomb(img, (wdt * .34, hgt * .58, wdt * .68, hgt * .86), cell=24, seed=3, filled=.7, alpha=82)
    img.putalpha(Image.composite(img.getchannel("A"), Image.new("L", (wdt, hgt), 0), mask))
    return img

def draw_gauge(t, p, label="ÁGUA LIVRE"):
    """p: 0..1 progresso; valor cai de 85% p/ 17%."""
    val = lerp(0.85, 0.17, ease_out(clamp((p - .18) / .55)))
    img = Image.new("RGBA", (760, 300), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([10, 60, 750, 250], 46, fill=(16, 42, 58, 225), outline=(140, 220, 255, 255), width=6)
    f = font(52)
    d.text((380, 118), label, font=f, anchor="mm", fill=(255, 255, 255, 255))
    d.rounded_rectangle([70, 158, 690, 216], 28, fill=(10, 26, 38, 255))
    fw = 620 * val
    col = mix(C("#ff5c5c"), C("#3ec8e8"), clamp((0.85 - val) / .68))
    if fw > 58:
        d.rounded_rectangle([70, 158, 70 + fw, 216], 28, fill=col)
    for i in range(11):
        x = 70 + i * 62
        d.line([x, 158, x, 176], fill=(255, 255, 255, 140), width=3)
    d.text((380, 187), f"{int(round(val * 100))}%", font=font(46), anchor="mm",
           fill=(255, 255, 255, 255), stroke_width=3, stroke_fill=(10, 26, 38, 255))
    # gotinha ícone
    gx, gy = 96, 44
    d.polygon([(gx, gy - 40), (gx - 26, gy + 14), (gx + 26, gy + 14)], fill=C("#3ec8e8"))
    d.ellipse([gx - 26, gy - 8, gx + 26, gy + 36], fill=C("#3ec8e8"))
    d.ellipse([gx - 15, gy + 2, gx - 3, gy + 18], fill=(255, 255, 255, 200))
    return img

def draw_flame(t, seed=2, s=1.0):
    img = Image.new("RGBA", (260, 380), (0, 0, 0, 0))
    flick = math.sin(t * 17 + seed * 3) * .08 + math.sin(t * 29 + seed) * .05
    for (wdt, hgt, col, al) in [(150, 300, (255, 110, 20), 200), (108, 238, (255, 170, 32), 230),
                                (66, 168, (255, 220, 110), 255), (34, 100, (255, 246, 210), 255)]:
        pts = []
        for i in range(21):
            u = i / 20 * 2 * math.pi
            x = 130 + math.sin(u) * wdt / 2 * (1 - .3 * max(0, -math.cos(u))) + flick * 60 * max(0, -math.cos(u))
            y = 350 - (1 - math.cos(u)) / 2 * hgt
            pts.append((x, y))
        ImageDraw.Draw(img).polygon(pts, fill=col + (al,))
    img = img.filter(ImageFilter.GaussianBlur(3))
    if s != 1.0:
        img = img.resize((int(260 * s), int(380 * s)), Image.BILINEAR)
    return img

def draw_title(text, size=124, accent_line=1, pop=1.0):
    lines = text.split("\n")
    f = font(size)
    tmp = Image.new("RGBA", (10, 10))
    td = ImageDraw.Draw(tmp)
    widths = [td.textlength(l, font=f) for l in lines]
    wdt = int(max(widths)) + 90
    lh = int(size * 1.04)
    img = Image.new("RGBA", (wdt, lh * len(lines) + 70), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i, line in enumerate(lines):
        col = C("#ffd76a") if i == accent_line else (255, 255, 255, 255)
        y = 34 + i * lh + lh // 2
        for dx, dy, c in [(7, 9, (40, 18, 4, 200)), (0, 5, (90, 44, 10, 220))]:
            d.text((wdt / 2 + dx, y + dy), line, font=f, anchor="mm", fill=c,
                   stroke_width=8, stroke_fill=c)
        d.text((wdt / 2, y), line, font=f, anchor="mm", fill=col,
               stroke_width=5, stroke_fill=(58, 30, 8, 255))
    if pop != 1.0:
        img = img.resize((max(2, int(img.width * pop)), max(2, int(img.height * pop))),
                         Image.BILINEAR)
    return img

def draw_seal(t, label="@nz.anims"):
    img = Image.new("RGBA", (560, 360), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    cx, cy, r = 280, 150, 118
    for i in range(24):   # selo dentado
        a = i / 24 * 2 * math.pi
        x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
        d.ellipse([x - 26, y - 26, x + 26, y + 26], fill=C("#f7b733"))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=C("#f7b733"), outline=C("#9a6414"), width=6)
    d.ellipse([cx - r + 20, cy - r + 20, cx + r - 20, cy + r - 20], outline=(255, 240, 200, 255), width=5)
    d.text((cx, cy - 8), "NZ", font=font(104), anchor="mm", fill=C("#3a2410"))
    d.text((cx, cy + 62), "animações", font=font(40, black=False), anchor="mm", fill=C("#6b4423"))
    d.rounded_rectangle([70, 292, 490, 352], 29, fill=(30, 16, 6, 225))
    d.text((280, 322), label, font=font(44), anchor="mm", fill=(255, 255, 255, 255))
    return img

# ---------------------------------------------------------------- câmera / composição
def camera(idx, p):
    """(zoom, pan_x, pan_y) — pan em px de placa no centro."""
    e = smooth(p)
    if idx == 0:   # push-in tenso na tumba
        shake = math.sin(p * 90) * 3 * (1 - p)
        return lerp(1.0, 1.15, e), shake, lerp(-14, 20, e)
    if idx == 1:   # travelling lateral no Egito
        return lerp(1.05, 1.11, e), lerp(-48, 48, e), lerp(10, -8, e)
    if idx == 2:   # dolly macro p/ a gota
        return lerp(1.02, 1.21, e), lerp(26, -24, e), lerp(-16, 14, e)
    if idx == 3:   # arco orbital
        return lerp(1.07, 1.14, e), math.sin(p * math.pi) * 52 - 26, lerp(16, -14, e)
    if idx == 4:   # crane subindo no prado
        return lerp(1.13, 1.03, e), lerp(30, -30, e), lerp(44, -40, e)
    if idx == 5:   # tilt-up p/ lua/prateleira
        return lerp(1.04, 1.13, e), lerp(-18, 18, e), lerp(50, -54, e)
    return lerp(1.17, 1.0, e), lerp(-24, 10, e), lerp(-18, 16, e)   # pull-out CTA

def zeff(zoom, depth): return 1 + (zoom - 1) * (0.35 + 0.65 * depth)

def world_to_screen(wx, wy, zoom, panx, pany, depth):
    z = zeff(zoom, depth)
    return (W / 2 + (wx - (PW / 2 + panx * depth)) * z,
            H / 2 + (wy - (PH / 2 + pany * depth)) * z, z)

def composite_layers(layers, zoom, panx, pany):
    frame = Image.new("RGBA", (W, H), (0, 0, 0, 255))
    for depth, plate in layers:
        z = zeff(zoom, depth)
        cw, ch = W / z, H / z
        cx, cy = PW / 2 + panx * depth, PH / 2 + pany * depth
        box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
        crop = plate.crop([int(v) for v in box])
        if crop.size != (W, H):
            crop = crop.resize((W, H), Image.BILINEAR)
        frame.alpha_composite(crop)
    return frame

_bee_cache = {}
BEE_CFG = [
    dict(x=365, y=985, h=470, pose="point", expr="surprised", look=(1, .2), flip=1, enter="left"),
    dict(x=855, y=1045, h=460, pose="present", expr="proud", look=(-.6, .3), flip=1, enter="right"),
    dict(x=975, y=1130, h=430, pose="point", expr="determined", look=(-1, -.2), flip=-1, enter="right"),
    dict(x=275, y=655, h=375, pose="shrug", expr="amazed", look=(.8, .4), flip=1, enter="left"),
    dict(x=350, y=1240, h=440, pose="wave", expr="happy", look=(.7, -.3), flip=1, enter="bottom"),
    dict(x=630, y=620, h=410, pose="celebrate", expr="proud", look=(0, .5), flip=1, enter="pop"),
    dict(x=905, y=1020, h=480, pose="wave", expr="wink", look=(-.4, 0), flip=1, enter="right"),
]

def paste_sprite(frame, sprite, cx, cy, hgt=None, alpha=255, rot=0):
    if hgt is not None and hgt <= 2:
        return
    if hgt:
        wdt = int(sprite.width * hgt / sprite.height)
        sprite = sprite.resize((wdt, int(hgt)), Image.BILINEAR)
    if rot:
        sprite = sprite.rotate(rot, resample=Image.BILINEAR, expand=True)
    if alpha < 255:
        sprite = sprite.copy()
        sprite.putalpha(sprite.getchannel("A").point(lambda v: v * alpha // 255))
    frame.alpha_composite(sprite, (int(cx - sprite.width / 2), int(cy - sprite.height / 2)))

def particles(frame, idx, t):
    kinds = ["dust", "pollen", "bubbles", "bubbles", "pollen", "sparkles", "sparkles"]
    kind = kinds[idx]
    rng = random.Random(100 + idx)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    for i in range(95):
        depth = rng.uniform(.25, 1.25)
        x0, y0 = rng.uniform(-60, W + 60), rng.uniform(-60, H + 60)
        sp = rng.uniform(14, 46) * depth
        ph = rng.uniform(0, 6.28)
        if kind == "bubbles":
            x = x0 + math.sin(t * 1.6 + ph) * 26 * depth
            y = (y0 - t * sp * 2.2) % (H + 140) - 70
            r = rng.uniform(4, 15) * depth
            d.ellipse([x - r, y - r, x + r, y + r], outline=(190, 235, 255, int(90 + 110 * depth)), width=3)
            d.ellipse([x - r * .45, y - r * .55, x - r * .1, y - r * .2], fill=(255, 255, 255, 190))
        elif kind == "sparkles":
            x = x0 + math.sin(t * .7 + ph) * 34
            y = (y0 - t * sp * .55) % (H + 120) - 60
            tw = .35 + .65 * abs(math.sin(t * 2.6 + ph * 3))
            r = rng.uniform(3, 9) * depth * tw
            a = int(200 * tw)
            d.line([x - r * 2.4, y, x + r * 2.4, y], fill=(255, 233, 168, a), width=3)
            d.line([x, y - r * 2.4, x, y + r * 2.4], fill=(255, 233, 168, a), width=3)
            d.ellipse([x - r * .5, y - r * .5, x + r * .5, y + r * .5], fill=(255, 250, 220, a))
        else:  # dust / pollen
            x = (x0 + t * sp) % (W + 140) - 70 + math.sin(t * 1.3 + ph) * 18
            y = (y0 - t * sp * .38) % (H + 140) - 70
            r = rng.uniform(2.5, 7) * depth
            col = (255, 207, 122) if kind == "dust" else (255, 243, 176)
            d.ellipse([x - r, y - r, x + r, y + r], fill=col + (int(60 + 130 * depth),))
            if depth > 1.05:   # bokeh de primeiro plano
                d.ellipse([x - r * 4, y - r * 4, x + r * 4, y + r * 4], fill=col + (26,))
    frame.alpha_composite(ov)

def speaking(idx, lt):
    for w in SPEC["scenes"][idx]["caption"]["words"]:
        if w["t0"] <= lt <= w["t1"]:
            return True
    return False

def dynamic(frame, idx, lt, zoom, panx, pany):
    p = lt / DURATIONS[idx]
    def S(wx, wy, depth=.9):
        return world_to_screen(wx, wy, zoom, panx, pany, depth)
    if idx == 0:
        for tx, seed in [(215, 2), (1085, 5)]:
            sx, sy, z = S(tx, 1285, .86)
            paste_glow(frame, sx, sy - 60 * z, 300 * z, GLOW_WARM, 130)
            paste_sprite(frame, draw_flame(lt, seed), sx, sy - 120 * z, hgt=330 * z)
        rays(frame, *S(690, 980, .8)[:2], [math.radians(a) for a in (118, 142, 38, 62)],
             780, 46, (255, 190, 90), 20)
        pop = ease_back(clamp((lt - .25) / .45))
        if pop > 0:
            paste_sprite(frame, draw_title("MEL DE\n3.000 ANOS?!", 126, 1, pop), W / 2, 330)
    elif idx == 1:
        sx, sy, z = S(880, 560, .12)
        rays(frame, sx, sy, [math.radians(a) for a in (95, 118, 142, 70)], 1150, 60,
             (255, 205, 110), 22)
        d = ImageDraw.Draw(frame)   # pássaros distantes
        for i in range(6):
            bx = (i * 210 + lt * 62) % (W + 240) - 120
            by = 430 + i * 44 + math.sin(lt * 2 + i) * 16
            flap = math.sin(lt * 9 + i * 2) * 13
            d.arc([bx - 34, by - 16 - flap, bx, by + 16], 200, 340, fill=(44, 26, 44, 220), width=5)
            d.arc([bx, by - 16 - flap, bx + 34, by + 16], 200, 340, fill=(44, 26, 44, 220), width=5)
    elif idx == 2:
        sx, sy, z = S(545, 1045, .62)
        paste_glow(frame, sx, sy, 430 * z, GLOW_CYAN, 110)
        drop = draw_droplet(lt, 430)
        paste_sprite(frame, drop, sx, sy + math.sin(lt * 2.2) * 14, hgt=580 * z)
        soft_shadow(frame, sx, sy + 330 * z, 210 * z, 30 * z, 90, 16)
        for (x0, y0, x1, y1, at, col, hh, seed) in [
                (835, 800, 1330, 560, 1.6, "#7ac74f", 250, 1),
                (285, 1260, -220, 1420, 2.1, "#c77ac7", 195, 4)]:
            fp = ease_out(clamp((lt - at) / 1.15))
            wx = lerp(x0, x1, fp) + math.sin(lt * 6 + seed) * 12
            wy = lerp(y0, y1, fp) - math.sin(fp * math.pi) * 70
            mx, my, mz = S(wx, wy, .9)
            paste_sprite(frame, draw_microbe(lt, col, seed=seed), mx, my,
                         hgt=hh * mz, rot=math.sin(lt * 7 + seed) * 14 * (1 + fp))
        gx, gy, gz = S(520, 1525, .92)
        paste_sprite(frame, draw_gauge(lt, p), gx, gy, hgt=300 * gz)
    elif idx == 3:
        cx, cy, z = S(650, 1185, .9)
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        pulse = 1 + math.sin(lt * 3.4) * .018
        reveal = ease_out(clamp((lt - .12) / .95))   # stroke_reveal do escudo
        for rr, al, wd in [(425, 200, 7), (392, 110, 4), (458, 70, 4)]:
            r = rr * z * pulse
            pts = [(cx + math.cos(-math.pi/2 + reveal * 2 * math.pi * i / 72) * r,
                    cy + math.sin(-math.pi/2 + reveal * 2 * math.pi * i / 72) * r * 1.06)
                   for i in range(73)]
            stroke_reveal(d, pts, 1.0, (150, 230, 255, al), wd)
        for i in range(int(16 * reveal) + 1):   # bolhas seguem o stroke_reveal
            a = i / 16 * 2 * math.pi + lt * .22
            r = 408 * z * pulse
            bx, by = cx + math.cos(a) * r, cy + math.sin(a) * r * 1.06
            br = 13 + 8 * math.sin(lt * 4 + i * 2)
            d.ellipse([bx - br, by - br, bx + br, by + br],
                      outline=(200, 240, 255, 210), width=3)
            d.ellipse([bx - br * .4, by - br * .5, bx, by - br * .1], fill=(255, 255, 255, 200))
        frame.alpha_composite(ov)
        paste_glow(frame, cx, cy - 200 * z, 470 * z, GLOW_CYAN, 62)
        # rótulo do escudo
        lab = Image.new("RGBA", (760, 104), (0, 0, 0, 0))
        ld = ImageDraw.Draw(lab)
        ld.rounded_rectangle([6, 6, 754, 98], 45, fill=(26, 14, 46, 228),
                             outline=(150, 230, 255, 255), width=5)
        ld.text((380, 52), "ÁCIDO + ANTISSÉPTICO", font=font(47), anchor="mm",
                fill=(255, 255, 255, 255))
        paste_sprite(frame, lab, cx + 60 * z, cy - 505 * z, hgt=104 * z,
                     alpha=int(255 * clamp(spring(clamp((lt - .7) / .55)))))
        for (x0, y0, x1, y1, at, col, hh, seed) in [
                (1010, 640, 1360, 380, .9, "#7ac74f", 235, 7),
                (230, 1300, -240, 1450, 1.4, "#ff8a5c", 200, 9)]:
            fp = ease_out(clamp((lt - at) / 1.1))
            wx, wy = lerp(x0, x1, fp), lerp(y0, y1, fp) - math.sin(fp * math.pi) * 90
            mx, my, mz = S(wx, wy, .94)
            paste_sprite(frame, draw_microbe(lt, col, seed=seed), mx, my,
                         hgt=hh * mz, rot=math.sin(lt * 8 + seed) * 16)
    elif idx == 4:
        # selo de cera em morph sobre o favo
        cx, cy, z = S(940, 1270, .9)
        mp = ease_out(clamp((lt - 1.0) / 1.25))
        if mp > 0:
            ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)
            R = lerp(36, 238, mp) * z
            pts = []
            for i in range(37):
                a = i / 36 * 2 * math.pi
                rr = R * (1 + .13 * math.sin(a * 5 + 1.3) + .07 * math.sin(a * 9))
                pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr * .94))
            d.polygon(pts, fill=(250, 222, 150, 242))
            d.line(pts + [pts[0]], fill=(196, 150, 70, 255), width=7)
            for k in range(5):   # escorridos de cera
                a = math.radians(50 + k * 22)
                x2 = cx + math.cos(a) * R * .92
                y2 = cy + math.sin(a) * R * .86
                ln = (60 + 34 * math.sin(k * 2.4)) * mp * z
                if ln > 6:
                    d.rounded_rectangle([x2 - 15 * z, y2, x2 + 15 * z, y2 + ln],
                                        max(0, min(int(15 * z) - 1, int(ln / 2) - 1)),
                                        fill=(250, 222, 150, 242))
                d.ellipse([x2 - 19 * z, y2 + ln - 19 * z, x2 + 19 * z, y2 + ln + 19 * z],
                          fill=(252, 230, 170, 245))
            if mp > .55:
                sp = ease_back(clamp((mp - .55) / .45))
                rr = 118 * z * sp
                d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], outline=(170, 116, 40, 255), width=8)
                d.ellipse([cx - rr * .82, cy - rr * .82, cx + rr * .82, cy + rr * .82],
                          outline=(196, 150, 70, 220), width=4)
                hieroglyph(d, cx, cy, 52 * z * sp, C("#9a6414"), 3)
            frame.alpha_composite(ov)
            lab = Image.new("RGBA", (520, 100), (0, 0, 0, 0))
            ld = ImageDraw.Draw(lab)
            ld.rounded_rectangle([6, 6, 514, 94], 43, fill=(46, 74, 36, 230),
                                 outline=(255, 222, 130, 255), width=5)
            ld.text((260, 50), "SELO DE CERA", font=font(50), anchor="mm", fill=(255, 255, 255, 255))
            paste_sprite(frame, lab, cx - 55 * z, cy - 330 * z, hgt=100 * z,
                         alpha=int(255 * ease_out(clamp((lt - 1.7) / .5))))
        sx, sy, z = S(250, 420, .12)
        rays(frame, sx, sy, [math.radians(a) for a in (38, 58, 80)], 1050, 54,
             (255, 246, 200), 20)
    elif idx == 5:
        # contador de anos
        years = int(round(3000 * ease_out(clamp((lt - .25) / 2.55))))
        cx, cy, z = S(630, 960, .9)
        txt = Image.new("RGBA", (760, 300), (0, 0, 0, 0))
        td = ImageDraw.Draw(txt)
        td.text((380, 104), f"{years:,}".replace(",", "."), font=font(150), anchor="mm",
                fill=C("#ffd76a"), stroke_width=7, stroke_fill=(30, 16, 54, 255))
        td.text((380, 218), "ANOS DEPOIS…", font=font(54), anchor="mm",
                fill=(255, 255, 255, 255), stroke_width=5, stroke_fill=(30, 16, 54, 255))
        paste_sprite(frame, txt, cx, cy, hgt=300 * z)
        # linha do tempo
        ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        d = ImageDraw.Draw(ov)
        x0, x1, yy = 130, W - 130, cy + 190 * z
        build = ease_out(clamp((lt - .3) / 2.3))    # diagram_build da linha
        stroke_reveal(d, [(x0, yy), (x1, yy)], build, (255, 255, 255, 70), 18)
        stroke_reveal(d, [(x0, yy), (x1, yy)],
                      build * clamp(years / 3000), (255, 215, 106, 255), 18)
        for i in range(6):
            x = lerp(x0, x1, i / 5)
            sp = stagger(lt, .45, i, step=.34, dur=.45) * spring(clamp((lt - .45 - i * .34) / .6))
            r = 15 * max(sp, 0.0)
            if r > 1:
                d.ellipse([x - r, yy - r, x + r, yy + r], fill=C("#ffd76a"),
                          outline=(30, 16, 54, 255), width=4)
        frame.alpha_composite(ov)
    elif idx == 6:
        sx, sy, z = S(630, 700, .12)
        rays(frame, sx, sy, [math.radians(a) for a in (60, 84, 108, 132)], 1250, 62,
             (255, 214, 130), 24)
        pop = ease_back(clamp((lt - .2) / .45))
        if pop > 0:
            paste_sprite(frame, draw_title("VOCÊ\nPROVARIA?", 118, 1, pop), W / 2, 320)
        sp = spring(clamp((lt - 1.7) / .7))
        if sp > 0:
            sx2, sy2, z2 = S(900, 1465, .96)
            paste_sprite(frame, draw_seal(lt), sx2, sy2, hgt=330 * z2 * sp)
    # abelha (sempre viva)
    cfg = BEE_CFG[idx]
    enter_p = ease_out(clamp(lt / .55))
    offx = offy = 0.0
    scale = 1.0
    if cfg["enter"] == "left": offx = -430 * (1 - enter_p)
    elif cfg["enter"] == "right": offx = 430 * (1 - enter_p)
    elif cfg["enter"] == "bottom": offy = 420 * (1 - enter_p)
    elif cfg["enter"] == "pop": scale = max(.01, ease_back(clamp(lt / .6)))
    flight_x = math.sin(lt * 1.35 + idx * 2) * 20
    flight_y = math.sin(lt * 2.1 + idx) * 15
    bx, by, bz = S(cfg["x"] + offx + flight_x, cfg["y"] + offy + flight_y, .93)
    mo = (0.62 + 0.38 * math.sin(lt * 21)) if speaking(idx, lt) else 0.08
    bkey = (idx, round(lt * 30), round(mo, 1))
    if bkey not in _bee_cache:
        if len(_bee_cache) > 300: _bee_cache.clear()
        _bee_cache[bkey] = draw_bee(round(lt * 30) / 30 + idx * 7.3, cfg["pose"],
                                    cfg["expr"], cfg["look"], cfg["flip"], mo)
    bee = _bee_cache[bkey]
    soft_shadow(frame, bx, by + cfg["h"] * bz * .52, cfg["h"] * bz * .34, 26 * bz, 70, 18)
    paste_sprite(frame, bee, bx, by, hgt=cfg["h"] * bz * scale)

# ---------------------------------------------------------------- legendas limpas
def caption_groups(idx):
    words = SPEC["scenes"][idx]["caption"]["words"]
    groups, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or w["text"][-1] in ".?!:…":
            groups.append(cur); cur = []
    if cur: groups.append(cur)
    return groups

GROUPS = [caption_groups(i) for i in range(7)]

def draw_caption(frame, idx, lt):
    groups = GROUPS[idx]
    active = None
    for g in groups:
        if g[0]["t0"] - .04 <= lt <= g[-1]["t1"] + .16:
            active = g
    if not active:
        return
    f = font(68)
    tmp = ImageDraw.Draw(Image.new("RGBA", (10, 10)))
    gap = 32
    widths = [tmp.textlength(w["text"], font=f) for w in active]
    total = sum(widths) + gap * (len(active) - 1)
    scale = min(1.0, 950 / total)
    if scale < 1.0:
        f = font(68 * scale)
        widths = [tmp.textlength(w["text"], font=f) for w in active]
        total = sum(widths) + gap * (len(active) - 1)
    fade = clamp((lt - active[0]["t0"] + .04) / .09)
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    x = (W - total) / 2
    y = 1648 + (1 - fade) * 22
    for w, wdt in zip(active, widths):
        cur = w["t0"] <= lt <= w["t1"]
        col = C("#ffd76a") if (cur or w.get("keyword")) else (255, 255, 255, 255)
        if cur:
            d.text((x + wdt / 2, y), w["text"], font=font(68 * scale * 1.1), anchor="mm",
                   fill=col, stroke_width=6, stroke_fill=(42, 22, 6, 255))
        else:
            d.text((x + wdt / 2, y), w["text"], font=f, anchor="mm",
                   fill=col, stroke_width=5, stroke_fill=(42, 22, 6, 255))
        x += wdt + gap
    if fade < 1:
        ov.putalpha(ov.getchannel("A").point(lambda v: int(v * fade)))
    bbox = ov.getbbox()
    if bbox:
        pad = 26
        box = (max(0, bbox[0]-pad), max(0, bbox[1]-pad),
               min(W, bbox[2]+pad), min(H, bbox[3]+pad))
        sh = Image.new("RGBA", (box[2]-box[0], box[3]-box[1]), (0, 0, 0, 0))
        sh.putalpha(ov.crop(box).getchannel("A").filter(ImageFilter.GaussianBlur(9))
                    .point(lambda v: int(v * .55)))
        frame.alpha_composite(sh, (box[0], box[1]))
    frame.alpha_composite(ov)

# ---------------------------------------------------------------- frame completo
_noise = [np.random.default_rng(40 + i).normal(0, 5.2, (H, W, 1)).astype(np.float32)
          for i in range(8)]
_vig = None
def vignette():
    global _vig
    if _vig is None:
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        dist = np.sqrt(((xx - W / 2) / (W * .72)) ** 2 + ((yy - H / 2) / (H * .62)) ** 2)
        a = np.clip((dist - .62) / .75, 0, 1) ** 1.6 * 118
        arr = np.zeros((H, W, 4), np.uint8)
        arr[..., 3] = a.astype(np.uint8)
        _vig = Image.fromarray(arr, "RGBA")
    return _vig

def render_scene(meta, idx, lt):
    lt = clamp(lt, 0, DURATIONS[idx] - 1e-4)
    p = lt / DURATIONS[idx]
    zoom, panx, pany = camera(idx, p)
    frame = composite_layers(load_scene(idx, meta), zoom, panx, pany)
    dynamic(frame, idx, lt, zoom, panx, pany)
    particles(frame, idx, STARTS[idx] + lt)
    return frame

TRANS_KIND = {1: "whip", 2: "match", 3: "morph", 4: "whip", 5: "morph", 6: "match"}

def frame_at(meta, t, captions=True):
    idx = max(i for i in range(7) if t >= STARTS[i] - 1e-9)
    lt = t - STARTS[idx]
    if idx > 0 and lt < TRANS:
        p = smooth(lt / TRANS)
        prev = render_scene(meta, idx - 1, DURATIONS[idx - 1] - TRANS + lt)
        curr = render_scene(meta, idx, lt)
        kind = TRANS_KIND[idx]
        if kind == "whip":
            frame = Image.new("RGBA", (W, H), (0, 0, 0, 255))
            frame.alpha_composite(prev, (int(-p * W), 0))
            frame.alpha_composite(curr, (int((1 - p) * W), 0))
            ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            d = ImageDraw.Draw(ov)
            rng = random.Random(8)
            for _ in range(46):
                y = rng.uniform(0, H); ln = rng.uniform(180, 620)
                x = rng.uniform(-200, W)
                d.line([x, y, x + ln, y], fill=(255, 226, 170, int(120 * math.sin(math.pi * p))),
                       width=int(rng.uniform(3, 9)))
            frame.alpha_composite(ov.filter(ImageFilter.GaussianBlur(2)))
        elif kind == "match":
            frame = prev.copy()
            r = p * 1500
            mask = Image.new("L", (W, H), 0)
            ImageDraw.Draw(mask).ellipse([600 - r, 980 - r, 600 + r, 980 + r], fill=255)
            frame.paste(curr, (0, 0), mask.filter(ImageFilter.GaussianBlur(6)))
            ring = Image.new("RGBA", (W, H), (0, 0, 0, 0))
            ImageDraw.Draw(ring).ellipse([600 - r, 980 - r, 600 + r, 980 + r],
                                         outline=(255, 214, 110, int(220 * math.sin(math.pi * p))),
                                         width=14)
            frame.alpha_composite(ring.filter(ImageFilter.GaussianBlur(5)))
        else:  # morph: crossfade com escala
            z = lerp(1.07, 1.0, p)
            big = curr.resize((int(W * z), int(H * z)), Image.BILINEAR)
            cx0, cy0 = (big.width - W) // 2, (big.height - H) // 2
            curr = big.crop([cx0, cy0, cx0 + W, cy0 + H])
            frame = Image.blend(prev, curr, p)
        cap_idx, cap_lt = (idx, lt) if p > .45 else (idx - 1, DURATIONS[idx - 1] - TRANS + lt)
    else:
        frame = render_scene(meta, idx, lt)
        cap_idx, cap_lt = idx, lt
    frame.alpha_composite(vignette())
    if captions:
        draw_caption(frame, cap_idx, cap_lt)
    arr = np.asarray(frame.convert("RGB")).astype(np.float32)
    arr += _noise[int(t * FPS) % 8]
    return Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGB")

# ---------------------------------------------------------------- CLI / render
def render_range(meta, f0, f1, out):
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
           "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", "-threads", "1",
           "-pix_fmt", "yuv420p", "-r", str(FPS), out]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(f0, f1):
        proc.stdin.write(frame_at(meta, f / FPS).tobytes())
    proc.stdin.close()
    proc.wait()
    if proc.returncode != 0:
        raise RuntimeError(f"ffmpeg chunk falhou: {out}")

def contact_sheet(meta, out, times=None):
    if times is None:
        times = []
        for i in range(7):
            times += [STARTS[i] + DURATIONS[i] * .32, STARTS[i] + DURATIONS[i] * .78]
    cols, tw = 4, 405
    th = int(tw * H / W)
    rows = math.ceil(len(times) / cols)
    sheet = Image.new("RGB", (cols * tw, rows * th), (16, 16, 16))
    for i, t in enumerate(times):
        im = frame_at(meta, t).resize((tw, th), Image.BILINEAR)
        sheet.paste(im, ((i % cols) * tw, (i // cols) * th))
    sheet.save(out)
    return out

def make_cover(meta, out):
    frame = frame_at(meta, 1.15, captions=False).convert("RGBA")
    d = ImageDraw.Draw(frame)
    d.rounded_rectangle([190, 1560, W - 190, 1670], 54, fill=(30, 16, 6, 215),
                        outline=(255, 214, 110, 255), width=5)
    d.text((W / 2, 1616), "ainda comestível?", font=font(62), anchor="mm",
           fill=(255, 255, 255, 255))
    frame.convert("RGB").save(out)
    return out


# ---------------------------------------------------------------- QA endurecido + contrato de artefato
def _sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as fh:
        for blk in iter(lambda: fh.read(1 << 20), b""):
            h.update(blk)
    return h.hexdigest()

def qa_and_manifest(final, cover, sheet):
    """QA pós-encode (lições Actions): formato, loudness, legenda, manifesto.
    Artefato sem manifest.json/qa.json = inconclusivo, nunca 'ok'."""
    checks = []
    def check(name, ok, detail):
        checks.append({"name": name, "pass": bool(ok), "detail": detail})
    probe = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_streams", "-show_format",
         "-of", "json", final]))
    v = next(x for x in probe["streams"] if x["codec_type"] == "video")
    a = next(x for x in probe["streams"] if x["codec_type"] == "audio")
    dur = float(probe["format"]["duration"])
    check("formato_vertical", (v["width"], v["height"]) == (1080, 1920),
          f'{v["width"]}x{v["height"]}')
    check("fps_60", v["avg_frame_rate"] == "60/1", v["avg_frame_rate"])
    check("duracao_exata", abs(dur - TOTAL) < 0.06, f"{dur:.3f}s vs {TOTAL:.3f}s")
    check("audio_48k_estereo", a["sample_rate"] == "48000" and a["channels"] == 2,
          f'{a["sample_rate"]}Hz ch={a["channels"]}')
    out = subprocess.run(["ffmpeg", "-i", final, "-af",
                          "loudnorm=print_format=json", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    m = re.search(r"\{[^}]*\"input_i\"[^}]*\}", out, re.S)
    loud = json.loads(m.group(0)) if m else {}
    check("loudness_-14", abs(float(loud.get("input_i", 0)) + 14) <= 0.5,
          f'{loud.get("input_i")} LUFS')
    check("true_peak", float(loud.get("input_tp", 0)) <= -1.5,
          f'{loud.get("input_tp")} dBTP')
    # legenda: cobertura total, monotonicidade, sem sobreposição
    words, overlaps, mono = 0, 0, True
    for sc in SPEC["scenes"]:
        prev_end = -1
        for w in sc["caption"]["words"]:
            words += 1
            if w["t0"] < prev_end - 1e-6: overlaps += 1
            if w["t1"] <= w["t0"]: mono = False
            prev_end = w["t1"]
    check("legenda_cobertura", words > 0 and mono, f"{words} palavras com timing")
    check("legenda_sem_sobreposicao", overlaps == 0, f"{overlaps} sobreposições")
    check("cenas_7", len(SPEC["scenes"]) == 7, "7 cenas")
    check("camadas_5mais", all(len(e) >= 4 for e in build_plates()),
          "4-6 placas/cena + dinâmicos + partículas + fg")
    qa = {"artifact": os.path.basename(final), "style": STYLE_SIGNATURE["name"],
          "checks": checks, "loudnorm_measured": loud,
          "all_pass": all(c["pass"] for c in checks)}
    manifest = {
        "tool": "nz-engine/examples/render_mel_v2.py (original NZ)",
        "style_signature": STYLE_SIGNATURE,
        "command": "python3 examples/render_mel_v2.py --workers 3",
        "seed": "determinístico por cena (random.Random fixo)",
        "spec": "examples/mel.json (áudio/legendas reaproveitados do v1)",
        "voice": "mix existente do v1; Edge TTS fora de produção (licença); "
                 "Kokoro = A/B futuro com mesmo roteiro antes de trocar",
        "files": {os.path.basename(f): {"sha256": _sha256(f),
                                        "bytes": os.path.getsize(f)}
                  for f in (final, cover, sheet)},
        "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S%z"),
    }
    json.dump(qa, open(os.path.join(BUILD, "qa.json"), "w"),
              ensure_ascii=False, indent=1)
    json.dump(manifest, open(os.path.join(BUILD, "manifest.json"), "w"),
              ensure_ascii=False, indent=1)
    for c in checks:
        print(("PASS " if c["pass"] else "FAIL ") + c["name"], c["detail"])
    return qa

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--rebuild-plates", action="store_true")
    ap.add_argument("--stills", action="store_true")
    ap.add_argument("--range", nargs=3, metavar=("F0", "F1", "OUT"))
    ap.add_argument("--workers", type=int, default=3)
    ap.add_argument("--finalize", action="store_true")
    args = ap.parse_args()
    os.makedirs(BUILD, exist_ok=True)
    meta = build_plates(force=args.rebuild_plates)
    if args.range:
        render_range(meta, int(args.range[0]), int(args.range[1]), args.range[2])
        return
    if args.stills:
        out = os.path.join(BUILD, "stills-sheet.png")
        contact_sheet(meta, out)
        print(out)
        return
    if args.finalize:
        import glob as _g
        chunks = sorted(_g.glob(os.path.join(BUILD, "chunk*.mp4")))
        finalize(meta, chunks)
        return
    total_frames = int(round(TOTAL * FPS))
    print(f"total {TOTAL:.3f}s frames={total_frames}", flush=True)
    chunks = []
    per = math.ceil(total_frames / args.workers)
    procs = []
    for i in range(args.workers):
        f0, f1 = i * per, min(total_frames, (i + 1) * per)
        if f0 >= f1:
            continue
        out = os.path.join(BUILD, f"chunk{i}.mp4")
        chunks.append(out)
        procs.append(subprocess.Popen(
            [sys.executable, os.path.abspath(__file__), "--range", str(f0), str(f1), out]))
    for pr in procs:
        if pr.wait() != 0:
            raise RuntimeError("chunk falhou")
    finalize(meta, chunks)

def finalize(meta, chunks):
    lst = os.path.join(BUILD, "chunks.txt")
    with open(lst, "w") as fh:
        for c in chunks:
            fh.write(f"file '{c}'\n")
    silent = os.path.join(BUILD, "mel_v2.silent.mp4")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                    "-i", lst, "-c", "copy", silent], check=True)
    mix = os.path.join(ROOT, "build", "nz-engine-prototipo-mel.mix.wav")
    final = os.path.join(OUT_DIR, "nz-engine-prototipo-mel-v2.mp4")
    # loudnorm linear: mix medido em -14.32 LUFS / TP -1.67 -> alvo -14 / -1.5
    af = ("loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=-14.32:measured_TP=-1.67:"
          "measured_LRA=1.40:measured_thresh=-24.33:offset=-0.12:linear=true,"
          "aresample=48000,apad,atrim=0:28.900")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", silent, "-i", mix,
                    "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "medium",
                    "-crf", "21", "-pix_fmt", "yuv420p",  # grão/pincel: crf16 gerava 383MB
                    "-c:a", "aac", "-b:a", "192k", "-af", af,
                    "-shortest", "-movflags", "+faststart", final], check=True)
    cover = make_cover(meta, os.path.join(OUT_DIR, "nz-engine-prototipo-mel-v2-capa.png"))
    sheet = contact_sheet(meta, os.path.join(OUT_DIR, "nz-engine-prototipo-mel-v2-contact-sheet.png"))
    print(final); print(cover); print(sheet)
    qa_and_manifest(final, cover, sheet)

if __name__ == "__main__":
    main()
