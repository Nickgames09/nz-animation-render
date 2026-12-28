"""Primitivas de desenho 2D com luz/sombra (código original NZ)."""
import math, random
from PIL import Image, ImageDraw, ImageFilter, ImageFont

FONT_BOLD = "/usr/share/fonts/truetype/noto/NotoSans-ExtraBold.ttf"
FONT_BLACK = "/usr/share/fonts/truetype/noto/NotoSans-Black.ttf"
_font_cache = {}

def font(size, black=False):
    size = max(8, int(size))
    key = (size, black)
    if key not in _font_cache:
        _font_cache[key] = ImageFont.truetype(FONT_BLACK if black else FONT_BOLD, size)
    return _font_cache[key]

def hex2rgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i+2], 16) for i in (0, 2, 4))

def mix(c1, c2, t):
    return tuple(round(a + (b - a) * t) for a, b in zip(c1, c2))

def shade(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in c)

_gradient_cache = {}
def vertical_gradient(w, h, top, bottom, mid=None):
    key = (w, h, top, bottom, mid)
    if key in _gradient_cache: return _gradient_cache[key]
    img = Image.new("RGB", (1, h))
    px = img.load()
    ct, cb = hex2rgb(top), hex2rgb(bottom)
    cm = hex2rgb(mid) if mid else None
    for y in range(h):
        t = y / max(h - 1, 1)
        if cm and t < 0.55: col = mix(ct, cm, t / 0.55)
        elif cm: col = mix(cm, cb, (t - 0.55) / 0.45)
        else: col = mix(ct, cb, t)
        px[0, y] = col
    img = img.resize((w, h))
    _gradient_cache[key] = img
    return img

_glow_cache = {}
def glow(img, cx, cy, radius, color, alpha=120):
    """Halo radial suave (cacheado por tamanho/cor), composto em coordenadas float."""
    # quantiza raio/alfa: cache limitado (raio contínuo estourava a RAM)
    r = max(16, int(round(radius / 24.0)) * 24)
    alpha = int(round(alpha / 16.0)) * 16
    if len(_glow_cache) > 96:
        _glow_cache.clear()
    key = (r, color, alpha)
    if key not in _glow_cache:
        g = Image.new("L", (r * 2, r * 2), 0)
        d = ImageDraw.Draw(g)
        steps = 24
        for i in range(steps, 0, -1):
            rr = r * i / steps
            d.ellipse([r - rr, r - rr, r + rr, r + rr], fill=int(alpha * (1 - i / steps) ** 1.6))
        _glow_cache[key] = g.filter(ImageFilter.GaussianBlur(r * 0.08))
    mask = _glow_cache[key]
    skey = ("solid", key)
    if skey not in _glow_cache:
        _glow_cache[skey] = Image.new("RGB", mask.size, hex2rgb(color) if isinstance(color, str) else color)
    img.paste(_glow_cache[skey], (int(cx - r), int(cy - r)), mask)

def contact_shadow(d, cx, cy, w, alpha=110, squash=0.22):
    """Sombra de contato elíptica suave sob objeto/personagem (contato físico)."""
    h = w * squash
    for i, f in enumerate((1.0, 0.78, 0.55)):
        a = int(alpha * (0.35 + 0.3 * i))
        d.ellipse([cx - w/2*f, cy - h/2*f, cx + w/2*f, cy + h/2*f], fill=(20, 12, 4, a))

def hex_points(cx, cy, r, rot=math.pi / 6):
    return [(cx + r * math.cos(rot + i * math.pi / 3), cy + r * math.sin(rot + i * math.pi / 3))
            for i in range(6)]

def sparkle(d, cx, cy, r, color=(255, 240, 180, 255), rot=0.0):
    pts = []
    for i in range(8):
        ang = rot + i * math.pi / 4
        rr = r if i % 2 == 0 else r * 0.28
        pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
    d.polygon(pts, fill=color)

def seeded_rng(seed):
    return random.Random(seed)

def text_size(d, text, fnt):
    b = d.textbbox((0, 0), text, font=fnt)
    return b[2] - b[0], b[3] - b[1]

def outlined_text(d, xy, text, fnt, fill, stroke=(30, 18, 6), stroke_w=3, anchor="mm"):
    d.text(xy, text, font=fnt, fill=fill, anchor=anchor,
           stroke_width=stroke_w, stroke_fill=stroke)

def rrect(d, box, radius, **kw):
    """rounded_rectangle seguro: raio sempre < metade do menor lado."""
    w = box[2] - box[0]; h = box[3] - box[1]
    r = max(1, int(min(radius, w / 2 - 1, h / 2 - 1)))
    d.rounded_rectangle(box, radius=r, **kw)
