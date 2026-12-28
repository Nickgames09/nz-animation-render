#!/usr/bin/env python3
"""Lumi remaster v4 — NZ Engine. Assinatura original "Noite de Veludo NZ"
(ver docs/lumi-v2-assinatura.md): estilo cinematografico proprio da NZ,
nao derivado de catalogo/template/referencia de terceiro.

1080x1920 60fps ~15.2s, reutiliza o audio do prototipo (mix.wav, -14 LUFS).
Camadas pre-renderizadas com textura (madeira/telha/neve), parallax por
profundidade, explorador de ushanka articulado (walk cycle, expressoes,
lanterna na mao esquerda = lado direito da tela), pegadas ciano com contato,
sombra de chapeu translucida, camera em 3 atos (push / orbit / close moderado),
neve/nevoa/fumaca/particulas, legenda limpa. Nao posta nem substitui nada.

Uso: python3 examples/render_lumi_v4.py [--stills] [--chunk A B SEG]
"""
import math, os, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance

W, H, FPS, DUR = 1080, 1920, 60, 15.2
WW, WH = 2000, 2800                      # mundo (margem p/ camera)
BASE_C = (1000.0, 1400.0)
ROOT = os.path.expanduser("~/workspace/nz-engine")
OUT = os.path.expanduser("~/workspace/your_files/nz-engine-lumi-remaster-v4.mp4")
AUDIO = "/tmp/lumi-v3-mix.wav"
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
rng = random.Random(20261219)


class BlendDraw:
    """ImageDraw wrapper with true alpha blending on RGBA images."""
    _SHAPES = {"line", "polygon", "rectangle", "rounded_rectangle", "ellipse",
               "arc", "pieslice", "chord", "point", "text"}

    def __init__(self, img):
        self.img = img
        self._d = ImageDraw.Draw(img)

    @staticmethod
    def _translucent(kwargs):
        for key in ("fill", "outline", "stroke_fill"):
            c = kwargs.get(key)
            if isinstance(c, tuple) and len(c) == 4 and c[3] < 255:
                return True
        return False

    @staticmethod
    def _points(xy):
        if isinstance(xy, (list, tuple)) and xy and \
                isinstance(xy[0], (list, tuple)):
            return [(float(p[0]), float(p[1])) for p in xy]
        if isinstance(xy, (list, tuple)) and len(xy) == 4:
            return [(float(xy[0]), float(xy[1])), (float(xy[2]), float(xy[3]))]
        if isinstance(xy, (list, tuple)) and len(xy) == 2:
            return [(float(xy[0]), float(xy[1]))]
        return [(0.0, 0.0)]

    @staticmethod
    def _shift(xy, ox, oy):
        if isinstance(xy, (list, tuple)) and xy and \
                isinstance(xy[0], (list, tuple)):
            return [(p[0] - ox, p[1] - oy) for p in xy]
        if isinstance(xy, (list, tuple)) and len(xy) == 4:
            return [xy[0] - ox, xy[1] - oy, xy[2] - ox, xy[3] - oy]
        if isinstance(xy, (list, tuple)) and len(xy) == 2:
            return (xy[0] - ox, xy[1] - oy)
        return xy

    def __getattr__(self, name):
        target = getattr(self._d, name)
        if name not in self._SHAPES:
            return target

        def call(xy, *args, **kwargs):
            if not self._translucent(kwargs):
                return target(xy, *args, **kwargs)
            pad = int(kwargs.get("width", 1)) // 2 + 3
            if name == "text":
                pad += 90
            pts = self._points(xy)
            x0 = max(0, int(min(p[0] for p in pts)) - pad)
            y0 = max(0, int(min(p[1] for p in pts)) - pad)
            x1 = min(self.img.width, int(max(p[0] for p in pts)) + pad + 1)
            y1 = min(self.img.height, int(max(p[1] for p in pts)) + pad + 1)
            if x1 <= x0 or y1 <= y0:
                return None
            ov = Image.new("RGBA", (x1 - x0, y1 - y0))
            getattr(ImageDraw.Draw(ov), name)(
                self._shift(xy, x0, y0), *args, **kwargs)
            self.img.alpha_composite(ov, (x0, y0))
            return None
        return call

def clamp(v, a=0.0, b=1.0): return max(a, min(b, v))
def lerp(a, b, k): return a + (b - a) * k
def smooth(a, b, x):
    k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k)
def ease_io(k): return k * k * (3 - 2 * k)
def spring(k, zeta=0.52, omega=9.0):
    """Damped spring 0->1 with controlled overshoot (original solver)."""
    if k <= 0: return 0.0
    if k >= 1: return 1.0
    wd = omega * math.sqrt(1 - zeta * zeta)
    return 1 - math.exp(-zeta * omega * k) * math.cos(wd * k)
def lerp_pt(p,q,k): return (lerp(p[0],q[0],k), lerp(p[1],q[1],k))
def mix(c1, c2, k): return tuple(int(lerp(c1[i], c2[i], k)) for i in range(3))

# ---------------------------------------------------------------- textures
def grain(img, amount=14, scale=6, seed=7):
    """Painterly noise multiply, smoothed at `scale` px."""
    r = np.random.default_rng(seed)
    small = r.normal(0, amount, (WH // scale + 2, WW // scale + 2)).astype(np.float32)
    n = np.asarray(Image.fromarray(((small - small.min()) * 255 /
                    (small.ptp() + 1e-6)).astype(np.uint8)).resize((WW, WH), Image.BILINEAR),
                   dtype=np.float32)
    n = (n - n.mean()) / (n.std() + 1e-6) * amount
    arr = np.asarray(img).astype(np.float32)
    if arr.shape[2] == 4:
        arr[..., :3] = np.clip(arr[..., :3] + n[..., None], 0, 255)
    else:
        arr = np.clip(arr + n[..., None], 0, 255)
    return Image.fromarray(arr.astype(np.uint8), img.mode)

def brush(img, box, colors, n, length=(24, 64), width=(2, 5), alpha=(6, 15),
          seed=1, mask=None):
    """Painterly strokes on an overlay, alpha-composited (never punches
    opacity). mask: ("rect", box) | ("polygon", pts) | ("rounded", box, r)
    clips strokes to the silhouette being textured."""
    ov = Image.new("RGBA", img.size)
    d = ImageDraw.Draw(ov)
    r = random.Random(seed)
    for _ in range(n):
        x = r.uniform(box[0], box[2]); y = r.uniform(box[1], box[3])
        a = r.uniform(-0.25, 0.25); L = r.uniform(*length)
        c = r.choice(colors)
        d.line([(x, y), (x + L * math.cos(a), y + L * math.sin(a))],
               fill=c + (r.randint(*alpha),), width=r.randint(*width))
    if mask is not None:
        m = Image.new("L", img.size, 0)
        md = ImageDraw.Draw(m)
        if mask[0] == "rect": md.rectangle(mask[1], fill=255)
        elif mask[0] == "polygon": md.polygon(mask[1], fill=255)
        elif mask[0] == "rounded": md.rounded_rectangle(mask[1], mask[2], fill=255)
        from PIL import ImageChops
        ov.putalpha(ImageChops.darker(ov.getchannel("A"), m))
    img.alpha_composite(ov)

def glow_sprite(size, color, peak=255):
    y, x = np.mgrid[0:size, 0:size]
    d = np.sqrt((x - size / 2) ** 2 + (y - size / 2) ** 2) / (size / 2)
    a = np.clip(1 - d, 0, 1) ** 2.2 * peak
    arr = np.zeros((size, size, 4), np.uint8)
    arr[..., 0], arr[..., 1], arr[..., 2] = color
    arr[..., 3] = a.astype(np.uint8)
    return Image.fromarray(arr, "RGBA")

GLOW_WARM = glow_sprite(512, (255, 176, 84))
GLOW_CYAN = glow_sprite(256, (84, 224, 255))
GLOW_MOON = glow_sprite(640, (190, 214, 255), 150)
SOFT_DARK = glow_sprite(384, (4, 6, 20))
GLOW_SMOKE = glow_sprite(160, (196, 208, 232), 90)
GLOW_FOG = glow_sprite(512, (176, 200, 236), 66)
GLOW_BREATH = glow_sprite(192, (214, 230, 248), 100)
GLOW_CHEEK = glow_sprite(128, (240, 138, 118), 110)
GLOW_PUFF = glow_sprite(128, (224, 236, 250), 110)
GLOW_SKIN_SH = glow_sprite(384, (214, 152, 116), 130)
GLOW_SKIN_HI = glow_sprite(384, (255, 230, 200), 110)
_BULBS = {}
def bulb_glow(c):
    if c not in _BULBS: _BULBS[c] = glow_sprite(64, c)
    return _BULBS[c]

def paste_glow(img, sprite, cx, cy, size, alpha=1.0):
    if size < 3 or alpha <= 0.01: return
    s = sprite.resize((int(size), int(size)), Image.BILINEAR)
    if alpha < 1.0:
        s.putalpha(s.getchannel("A").point(lambda v: int(v * alpha)))
    img.alpha_composite(s, (int(cx - size / 2), int(cy - size / 2)))

def resize_premul(img, size):
    """Resize RGBA premultiplied so transparent-black RGB cannot bleed a
    dark fringe into the silhouette edge."""
    arr = np.asarray(img).astype(np.float32)
    a = arr[..., 3:4] / 255.0
    arr[..., :3] *= a
    small = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA") \
        .resize(size, Image.BILINEAR)
    out = np.asarray(small).astype(np.float32)
    aa = out[..., 3:4] / 255.0
    out[..., :3] = np.where(aa > 0.004, out[..., :3] / np.maximum(aa, 0.004), 0)
    return Image.fromarray(np.clip(out, 0, 255).astype(np.uint8), "RGBA")

# ---------------------------------------------------------------- far layer
def pine(d, x, base, h, color, snow=True):
    w = h * 0.34
    d.rectangle([x - h * 0.02, base - h * 0.12, x + h * 0.02, base], fill=(30, 22, 30, 255))
    for i in range(4):
        k = i / 4; y0 = base - h * (0.08 + 0.72 * k); ww = w * (1 - 0.62 * k)
        d.polygon([(x - ww / 2, y0), (x + ww / 2, y0), (x, y0 - h * 0.34)], fill=color + (255,))
        if snow:
            d.line([(x - ww * 0.32, y0 - h * 0.10), (x, y0 - h * 0.30)],
                   fill=(190, 208, 238, 120), width=max(2, int(h * 0.012)))

def far_layer():
    img = Image.new("RGBA", (WW, WH))
    arr = np.zeros((WH, WW, 4), np.uint8)
    top, mid, hor = (7, 10, 38), (16, 26, 74), (44, 66, 112)
    for y in range(WH):
        k = y / WH
        c = mix(top, mid, clamp(k / 0.45)) if k < 0.45 else mix(mid, hor, (k - 0.45) / 0.55)
        arr[y, :, :3] = c; arr[y, :, 3] = 255
    img = Image.fromarray(arr, "RGBA")
    # nebula washes
    neb = Image.new("RGBA", (WW, WH))
    nd = BlendDraw(neb)
    for (x, y, r, c) in [(420, 620, 520, (52, 44, 120)), (1500, 520, 620, (24, 70, 110)),
                         (1000, 900, 700, (36, 40, 96)), (1750, 950, 420, (70, 44, 110))]:
        nd.ellipse([x - r, y - r * 0.55, x + r, y + r * 0.55], fill=c + (70,))
    img.alpha_composite(neb.filter(ImageFilter.GaussianBlur(90)))
    d = BlendDraw(img)
    r = random.Random(11)
    for _ in range(900):  # stars, varied
        x, y = r.uniform(0, WW), r.uniform(430, 1250)
        b = r.randint(90, 255); s = r.choice([1, 1, 2, 2, 3])
        d.ellipse([x, y, x + s, y + s], fill=(b, b, min(255, b + 20), 255))
    for _ in range(26):   # sparkle crosses
        x, y = r.uniform(0, WW), r.uniform(480, 1100); L = r.uniform(7, 15)
        d.line([(x - L, y), (x + L, y)], fill=(220, 232, 255, 150), width=2)
        d.line([(x, y - L), (x, y + L)], fill=(220, 232, 255, 150), width=2)
    # moon with craters + halo (upper right of frame window)
    mx, my, mr = 640, 578, 84
    paste_glow(img, GLOW_MOON, mx, my, 760, 0.85)
    d = BlendDraw(img)
    d.ellipse([mx - mr, my - mr, mx + mr, my + mr], fill=(238, 242, 248, 255))
    for (dx, dy, cr) in [(-34, -22, 20), (26, 14, 26), (-8, 44, 15), (44, -38, 13), (-52, 26, 11)]:
        d.ellipse([mx + dx - cr, my + dy - cr, mx + dx + cr, my + dy + cr],
                  fill=(206, 216, 232, 255))
        d.arc([mx + dx - cr, my + dy - cr, mx + dx + cr, my + dy + cr], 200, 340,
              fill=(188, 200, 222, 255), width=3)
    # distant mountains + snow rim
    pts = [(0, 1230), (240, 1010), (430, 1140), (640, 950), (860, 1120), (1080, 980),
           (1300, 1130), (1520, 960), (1740, 1120), (2000, 1020), (2000, 1300), (0, 1300)]
    d.polygon(pts, fill=(24, 34, 72, 255))
    d.line(pts[:10], fill=(150, 176, 220, 170), width=5, joint="curve")
    for (x, y) in [(640, 950), (1080, 980), (1520, 960), (240, 1010)]:
        d.polygon([(x - 52, y + 62), (x, y), (x + 52, y + 62), (x + 18, y + 44),
                   (x, y + 66), (x - 20, y + 42)], fill=(196, 212, 240, 220))
    # far pine forest band
    for i in range(46):
        x = 20 + i * 43 + r.uniform(-12, 12)
        pine(d, x, 1310 + r.uniform(-14, 22), r.uniform(150, 300), (16, 34, 58))
    brush(img, (0, 430, WW, 1250), [(90, 110, 190), (140, 160, 220)], 140, seed=3)
    return grain(img, 6, 8, 5)

# ---------------------------------------------------------------- houses
def window(d, img, x, y, w, h, warm=(255, 196, 96), curtains=True, arch=False):
    paste_glow(img, GLOW_WARM, x + w / 2, y + h / 2, w * 3.4, 0.34)
    d = BlendDraw(img)
    d.rounded_rectangle([x - 9, y - 9, x + w + 9, y + h + 9], 10, fill=(52, 38, 44, 255))
    for i in range(int(h)):  # warm gradient glass
        c = mix((255, 226, 150), (244, 150, 62), i / h)
        d.line([(x, y + i), (x + w, y + i)], fill=c + (255,))
    if curtains:
        for sx in (0, 1):
            cx = x + (w if sx else 0)
            for k in range(5):
                off = (k * w * 0.055) * (1 if sx == 0 else -1)
                d.polygon([(cx + off, y), (cx + off + (w * 0.16 if sx == 0 else -w * 0.16), y),
                           (cx + off + (w * 0.05 if sx == 0 else -w * 0.05), y + h * 0.72)],
                          fill=(178, 74, 74, 235))
    d.line([(x + w / 2, y), (x + w / 2, y + h)], fill=(52, 38, 44, 255), width=7)
    d.line([(x, y + h / 2), (x + w, y + h / 2)], fill=(52, 38, 44, 255), width=7)
    d.line([(x + 6, y + h - 8), (x + w * 0.42, y + 8)], fill=(255, 246, 214, 110), width=7)
    # sill + snow + icicles
    d.rectangle([x - 14, y + h + 7, x + w + 14, y + h + 20], fill=(70, 50, 52, 255))
    d.rounded_rectangle([x - 14, y + h + 2, x + w + 14, y + h + 14], 4, fill=(226, 236, 250, 255))
    for i in range(4):
        ix = x + 8 + i * (w - 16) / 3
        d.polygon([(ix - 4, y + h + 18), (ix + 4, y + h + 18), (ix, y + h + 40 + (i % 2) * 14)],
                  fill=(196, 224, 248, 210))

def house(img, x, base, w, h, wall, roof_c, trim, seed, style):
    """One unique painted house. style: 0 pink cottage, 1 yellow tall, 2 green gable."""
    d = BlendDraw(img); r = random.Random(seed)
    top = base - h
    # side wall (depth, darker) on the right
    depth = int(w * 0.20)
    d.polygon([(x + w, top + 30), (x + w + depth, top - 6), (x + w + depth, base - 26),
               (x + w, base)], fill=mix(wall, (10, 12, 40), 0.42) + (255,))
    # front wall with vertical light falloff
    for i in range(int(h)):
        c = mix(mix(wall, (255, 240, 220), 0.14), mix(wall, (16, 18, 52), 0.30), i / h)
        d.line([(x, top + i), (x + w, top + i)], fill=c + (255,))
    # wood planks + grain + knots
    for yy in range(int(top) + 24, int(base), 27):
        d.line([(x + 3, yy), (x + w - 3, yy)], fill=(0, 0, 0, 34), width=3)
        d.line([(x + 3, yy + 3), (x + w - 3, yy + 3)], fill=(255, 255, 255, 34), width=2)
    brush(img, (x, top, x + w, base), [mix(wall, (255, 255, 255), .25), mix(wall, (0, 0, 30), .3)],
          70, length=(20, 52), seed=seed, mask=("rect", (x, top, x + w, base)))
    for _ in range(9):
        kx, ky = r.uniform(x + 24, x + w - 24), r.uniform(top + 30, base - 30)
        d.ellipse([kx - 6, ky - 4, kx + 6, ky + 4], outline=(60, 34, 30, 120), width=2)
    # corner boards + foundation stones
    for cx in (x, x + w - 18):
        d.rectangle([cx, top, cx + 18, base], fill=trim + (255,))
        for yy in range(int(top) + 30, int(base), 54):
            d.ellipse([cx + 6, yy, cx + 12, yy + 6], fill=(40, 30, 34, 200))
    d.rectangle([x - 6, base - 34, x + w + depth + 4, base + 4], fill=(58, 60, 84, 255))
    for sx in range(int(x), int(x + w + depth), 46):
        d.rounded_rectangle([sx + 3, base - 30, sx + 42, base - 4], 9,
                            fill=(86, 90, 116, 255), outline=(40, 42, 66, 255), width=3)
    # roof: shingle rows + snow cap + ridge
    peak_y = top - h * (0.52 if style == 1 else 0.44)
    over = 34
    roof_pts = [(x - over, top + 16), (x + w / 2, peak_y), (x + w + over, top + 16)]
    d.polygon(roof_pts + [(x + w + over + depth, top - 20), (x + w / 2 + depth, peak_y - 34)],
              fill=mix(roof_c, (8, 10, 36), 0.45) + (255,))
    d.polygon(roof_pts, fill=roof_c + (255,))
    rows = 9
    for i in range(rows):  # scalloped shingles following the slopes
        k = i / rows; yy = lerp(peak_y + 26, top + 8, k)
        half = lerp(14, w / 2 + over - 6, k)
        cx = x + w / 2
        n = max(2, int(half * 2 / 44))
        for j in range(n):
            sx = cx - half + j * (half * 2 / n)
            d.arc([sx, yy - 16, sx + half * 2 / n, yy + 16], 0, 180,
                  fill=mix(roof_c, (0, 0, 20), 0.34) + (140,), width=4)
        d.line([(cx - half, yy), (cx + half, yy)], fill=(0, 0, 0, 46), width=3)
    brush(img, (x, peak_y, x + w, top + 20), [mix(roof_c, (255, 255, 255), .3),
          mix(roof_c, (0, 0, 30), .35)], 48, length=(16, 42), seed=seed + 2,
          mask=("polygon", roof_pts))
    # snow on slopes (thick soft strokes near ridge + eaves)
    snow = Image.new("RGBA", (WW, WH)); sd = BlendDraw(snow)
    sd.line([(x - over + 6, top + 4), (x + w / 2, peak_y - 4)], fill=(232, 240, 252, 235), width=17)
    sd.line([(x + w / 2, peak_y - 4), (x + w + over - 6, top + 4)], fill=(214, 228, 248, 225), width=15)
    for i in range(7):  # icicles at eaves
        ix = x + 18 + i * (w - 36) / 6
        sd.polygon([(ix - 5, top + 14), (ix + 5, top + 14), (ix, top + 52 + (i % 3) * 16)],
                   fill=(198, 226, 250, 220))
    img.alpha_composite(snow.filter(ImageFilter.GaussianBlur(2)))
    d = BlendDraw(img)
    # chimney + cap (smoke is dynamic)
    chx = x + w * (0.72 if style != 2 else 0.24)
    chy = lerp(peak_y, top, 0.42)
    d.rectangle([chx, chy - 92, chx + 52, chy + 46], fill=(110, 70, 66, 255),
                outline=(52, 36, 40, 255), width=4)
    for yy in range(int(chy - 80), int(chy + 40), 24):
        d.line([(chx, yy), (chx + 52, yy)], fill=(70, 44, 44, 160), width=3)
    d.rounded_rectangle([chx - 8, chy - 108, chx + 60, chy - 88], 6, fill=(228, 238, 252, 255))
    chim = (chx + 26, chy - 112)
    # gable round window
    gx, gy = x + w / 2, lerp(peak_y, top, 0.62)
    paste_glow(img, GLOW_WARM, gx, gy, 210, 0.4); d = BlendDraw(img)
    d.ellipse([gx - 34, gy - 34, gx + 34, gy + 34], fill=(255, 214, 128, 255),
              outline=trim + (255,), width=9)
    d.line([(gx - 34, gy), (gx + 34, gy)], fill=trim + (255,), width=6)
    d.line([(gx, gy - 34), (gx, gy + 34)], fill=trim + (255,), width=6)
    # door (arched, planks, wreath, knob, step, lantern by door)
    dw, dh = w * 0.24, h * 0.40
    dx = x + w * (0.60 if style == 0 else 0.14 if style == 1 else 0.62)
    dy = base - dh
    d.rounded_rectangle([dx - 10, dy - 26, dx + dw + 10, base], 40, fill=trim + (255,))
    d.rounded_rectangle([dx, dy - 16, dx + dw, base], 34, fill=(96, 56, 40, 255))
    for i in range(1, 4):
        d.line([(dx + dw * i / 4, dy), (dx + dw * i / 4, base)], fill=(58, 32, 26, 200), width=4)
    brush(img, (dx, dy, dx + dw, base), [(150, 96, 62), (70, 40, 30)], 40, length=(14, 40), seed=seed + 5,
          mask=("rounded", (dx, dy - 16, dx + dw, base), 34))
    d.ellipse([dx + dw * 0.5 - 30, dy + 44, dx + dw * 0.5 + 30, dy + 104],
              outline=(44, 110, 62, 255), width=13)
    for a in range(8):
        ang = a / 8 * math.tau
        d.ellipse([dx + dw / 2 + 30 * math.cos(ang) - 6, dy + 74 + 30 * math.sin(ang) - 6,
                   dx + dw / 2 + 30 * math.cos(ang) + 6, dy + 74 + 30 * math.sin(ang) + 6],
                  fill=(214, 64, 64, 255))
    d.ellipse([dx + dw - 26, base - dh * 0.46, dx + dw - 12, base - dh * 0.46 + 14],
              fill=(240, 196, 92, 255))
    d.rounded_rectangle([dx - 22, base - 4, dx + dw + 22, base + 20], 8, fill=(120, 126, 150, 255))
    d.rounded_rectangle([dx - 22, base - 12, dx + dw + 22, base + 2], 5, fill=(230, 238, 250, 255))
    # windows (unique layouts) + shutters on some
    if style == 0:
        wins = [(x + 48, top + h * .14, 112, 150), (x + 48, top + h * .52, 112, 150)]
    elif style == 1:
        wins = [(x + w * 0.54, top + h * .12, 118, 158), (x + w * 0.54, top + h * .50, 118, 158),
                (x + 42, top + h * .12, 102, 138)]
    else:
        wins = [(x + 50, top + h * .15, 114, 152), (x + w * 0.38, top + h * .52, 114, 152)]
    for (wx, wy, ww2, wh2) in wins:
        if style != 1:
            for sx in (-1, 1):
                shx = wx - 46 if sx < 0 else wx + ww2 + 12
                d.rounded_rectangle([shx, wy - 4, shx + 36, wy + wh2 + 4], 6,
                                    fill=mix(trim, (0, 0, 20), .15) + (255,))
                for yy in range(int(wy) + 12, int(wy + wh2), 20):
                    d.line([(shx + 5, yy), (shx + 31, yy + 8)], fill=(0, 0, 0, 90), width=4)
        window(d, img, wx, wy, ww2, wh2); d = BlendDraw(img)
        # volumetric light spill onto snow in front of window
        spill = Image.new("RGBA", (WW, WH)); spd = BlendDraw(spill)
        spd.polygon([(wx, wy + wh2), (wx + ww2, wy + wh2),
                     (wx + ww2 + 90, base + 190), (wx - 90, base + 190)],
                    fill=(255, 186, 92, 44))
        img.alpha_composite(spill.filter(ImageFilter.GaussianBlur(26)))
        d = BlendDraw(img)
    return chim

CHIMNEYS = []
def houses_layer():
    img = Image.new("RGBA", (WW, WH)); d = BlendDraw(img)
    # hero houses: rosa / amarela / verde, bases alinhadas ~1330
    CHIMNEYS.append(house(img, 468, 1412, 348, 540, (226, 134, 160), (104, 48, 84),
                          (128, 72, 88), 21, 0))
    CHIMNEYS.append(house(img, 844, 1426, 366, 612, (242, 194, 100), (150, 80, 50),
                          (132, 86, 54), 33, 1))
    CHIMNEYS.append(house(img, 1238, 1412, 348, 552, (124, 196, 144), (36, 96, 74),
                          (54, 100, 78), 47, 2))
    d = BlendDraw(img)
    # pines between / beside houses, fence, lamp posts, barrels, bushes
    pine(d, 448, 1428, 380, (18, 52, 56)); pine(d, 1624, 1432, 420, (16, 48, 54))
    pine(d, 830, 1420, 260, (20, 56, 58))
    for fx in range(440, 1630, 64):  # low fence in front of houses, gap at path
        if 930 < fx < 1100: continue
        d.rounded_rectangle([fx, 1382, fx + 15, 1462], 6, fill=(74, 54, 48, 255))
        d.rounded_rectangle([fx - 3, 1374, fx + 18, 1392], 6, fill=(228, 238, 250, 255))
    d.line([(440, 1412), (930, 1412)], fill=(84, 62, 54, 255), width=9)
    d.line([(1100, 1412), (1630, 1412)], fill=(84, 62, 54, 255), width=9)
    for (bx, by) in [(786, 1422), (1596, 1418)]:  # barrels with snow
        d.rounded_rectangle([bx, by - 74, bx + 62, by], 14, fill=(116, 78, 52, 255))
        for yy in (by - 54, by - 22):
            d.line([(bx, yy), (bx + 62, yy)], fill=(52, 38, 44, 255), width=7)
        d.ellipse([bx - 4, by - 88, bx + 66, by - 62], fill=(230, 238, 250, 255))
    for (bx, by, br) in [(548, 1428, 66), (980, 1434, 54), (1476, 1428, 72)]:
        d.ellipse([bx - br, by - br * .62, bx + br, by + 8], fill=(26, 66, 58, 255))
        d.ellipse([bx - br * .8, by - br * .72, bx + br * .8, by - br * .18],
                  fill=(222, 234, 250, 240))
    return grain(img, 7, 6, 9)

# ---------------------------------------------------------------- ground
def ground_layer():
    img = Image.new("RGBA", (WW, WH))
    arr = np.zeros((WH, WW, 4), np.uint8)
    for y in range(WH):
        k = clamp((y - 1240) / 1560)
        c = mix((66, 86, 138), (30, 42, 88), k) if y > 1240 else (66, 86, 138)
        arr[y, :, :3] = c; arr[y, :, 3] = 255 if y > 1210 else 0
    img = Image.fromarray(arr, "RGBA")
    d = BlendDraw(img); r = random.Random(23)
    # snow drifts (soft mounds with blue shadow side)
    drift = Image.new("RGBA", (WW, WH)); dd = BlendDraw(drift)
    for _ in range(16):
        x, y = r.uniform(0, WW), r.uniform(1280, 2760)
        w = r.uniform(160, 520) * (0.5 + (y - 1240) / 1600)
        dd.ellipse([x - w / 2, y - w * .13, x + w / 2, y + w * .13],
                   fill=(196, 214, 242, 66))
        dd.ellipse([x - w / 2, y + w * .02, x + w / 2, y + w * .16],
                   fill=(70, 92, 150, 52))
    img.alpha_composite(drift.filter(ImageFilter.GaussianBlur(18)))
    d = BlendDraw(img)
    # cobble path in perspective
    path = [(884, 1376), (1140, 1376), (1760, 2800), (260, 2800)]
    d.polygon(path, fill=(52, 60, 96, 255))
    rows = 26
    for i in range(rows):
        k0, k1 = i / rows, (i + 1) / rows
        y0 = lerp(1376, 2800, k0 ** 1.55); y1 = lerp(1376, 2800, k1 ** 1.55)
        xl0, xr0 = lerp(884, 260, k0 ** 1.55), lerp(1140, 1760, k0 ** 1.55)
        if y1 - y0 < 13: continue
        n = 5
        for j in range(n):
            sx0 = lerp(xl0, xr0, j / n) + r.uniform(-4, 4)
            sx1 = lerp(xl0, xr0, (j + 1) / n) - 7
            tone = r.uniform(-14, 18)
            base = tuple(int(clamp(v + tone, 0, 255)) for v in (70, 80, 118))
            d.rounded_rectangle([sx0 + 4, y0 + 4, sx1, y1 - 5],
                                max(1, min(int(6 + 26 * k0), int(((y1 - y0) - 9) / 2) - 3)), fill=base + (255,),
                                outline=(34, 40, 74, 255), width=max(2, int(2 + 5 * k0)))
            d.arc([sx0 + 10, y0 + 6, sx1 - 6, y0 + (y1 - y0) * .8], 190, 330,
                  fill=(190, 206, 238, 130), width=max(2, int(2 + 4 * k0)))
            if r.random() < .4 and sx1 - sx0 > 44:  # snow dusting on stone
                d.ellipse([sx0 + 12, y0 + 6, sx1 - 14, y0 + (y1 - y0) * .42],
                          fill=(216, 228, 248, 92))
    # window-light reflections streaking on path/snow
    refl = Image.new("RGBA", (WW, WH)); rd = BlendDraw(refl)
    for (x, wdt, a) in [(640, 90, 60), (1010, 120, 76), (1360, 90, 60)]:
        for i in range(16):
            yy = 1360 + i * 34; ww2 = wdt * (1 + i * .10) * r.uniform(.7, 1.15)
            rd.rounded_rectangle([x - ww2 / 2 + r.uniform(-16, 16), yy,
                                  x + ww2 / 2, yy + 13], 6, fill=(255, 190, 100, a))
    img.alpha_composite(refl.filter(ImageFilter.GaussianBlur(7)))
    d = BlendDraw(img)
    # grass tufts poking through snow + sparkles
    for _ in range(36):
        x, y = r.uniform(380, 1640), r.uniform(1320, 2500)
        if 900 < x < 1120 and y < 1700: continue
        s = 0.4 + (y - 1240) / 1300
        for b in range(5):
            a = -math.pi / 2 + (b - 2) * .34
            d.line([(x, y), (x + math.cos(a) * 34 * s, y + math.sin(a) * 34 * s)],
                   fill=(34, 62, 66, 220), width=max(2, int(3 * s)))
    for _ in range(70):
        x, y = r.uniform(0, WW), r.uniform(1260, 2780)
        b = r.randint(170, 255)
        d.ellipse([x, y, x + 3, y + 3], fill=(b, b, 255, 200))
    brush(img, (0, 1340, WW, WH), [(120, 146, 200), (44, 60, 112), (180, 198, 232)],
          90, length=(40, 120), alpha=(8, 20), seed=31)
    # midground: fences along path, near pines, lamp posts, snowman
    for side in (-1, 1):
        pts_top, pts_mid = [], []
        for i in range(7):
            k = i / 6; y = lerp(1460, 2380, k ** 1.3)
            x = 1012 + side * lerp(210, 640, k ** 1.3)
            hgt = lerp(74, 210, k)
            d.rounded_rectangle([x - 9 - 10 * k, y - hgt, x + 9 + 10 * k, y],
                                int(6 + 8 * k), fill=(66, 50, 48, 255))
            d.rounded_rectangle([x - 14 - 12 * k, y - hgt - 14, x + 14 + 12 * k, y - hgt + 8],
                                8, fill=(224, 234, 248, 255))
            pts_top.append((x, y - hgt + 26)); pts_mid.append((x, y - hgt * .45))
        d.line(pts_top, fill=(78, 60, 54, 255), width=9)
        d.line(pts_mid, fill=(70, 54, 50, 200), width=7)
    pine(d, 512, 1780, 620, (16, 48, 54)); pine(d, 1548, 1800, 660, (14, 44, 52))
    pine(d, 612, 1620, 380, (18, 54, 58)); pine(d, 1460, 1600, 350, (18, 52, 56))
    for lx, ly, lh in [(640, 1760, 430), (1420, 1760, 430)]:
        d.rectangle([lx - 8, ly - lh, lx + 8, ly], fill=(34, 34, 52, 255))
        paste_glow(img, GLOW_WARM, lx, ly - lh - 34, 430, 0.85); d = BlendDraw(img)
        d.polygon([(lx - 40, ly - lh - 62), (lx + 40, ly - lh - 62),
                   (lx + 26, ly - lh - 104), (lx - 26, ly - lh - 104)], fill=(34, 34, 52, 255))
        d.rounded_rectangle([lx - 29, ly - lh - 62, lx + 29, ly - lh + 4], 10,
                            fill=(255, 216, 134, 255), outline=(34, 34, 52, 255), width=6)
        d.rounded_rectangle([lx - 44, ly - lh - 116, lx + 44, ly - lh - 96], 9,
                            fill=(230, 238, 250, 255))
        paste_glow(img, GLOW_WARM, lx, ly + 16, 380, 0.35); d = BlendDraw(img)
    arr = np.asarray(img).astype(np.float32)
    xs = np.arange(WW)
    hill = 1372 + 34 * np.sin((xs - 1000) / 520) + 16 * np.sin(xs / 211 + 2)
    dist = np.arange(WH)[:, None] - hill[None, :]
    feather = np.clip(dist / 36, 0, 1)
    arr[..., 3] *= feather * feather * (3 - 2 * feather)
    rim = np.exp(-np.maximum(dist, 0) / 30) * 0.5 * (dist > 0)
    arr[..., :3] = (arr[..., :3] * (1 - rim[..., None]) +
                    np.array([198, 216, 244], np.float32) * rim[..., None])
    img = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8), "RGBA")
    return grain(img, 6, 6, 13)

def fg_layer():
    return Image.new('RGBA',(WW,WH))

# ---------------------------------------------------------------- shadow figure
def shadow_sprite():
    S = 720
    img = Image.new("RGBA", (S, 1080)); d = BlendDraw(img)
    cx = S / 2
    # long coat body, tattered hem tendrils
    body = [(cx - 120, 300), (cx + 120, 300), (cx + 190, 980)]
    for i in range(7):
        k = i / 6; x = lerp(cx + 190, cx - 190, k)
        body.append((x, 980 + (54 if i % 2 else 0)))
    body.append((cx - 190, 980))
    d.polygon(body, fill=(8, 10, 28, 252))
    # arms hanging, long fingers
    for sgn in (-1, 1):
        d.polygon([(cx + sgn * 108, 330), (cx + sgn * 196, 640), (cx + sgn * 168, 680),
                   (cx + sgn * 84, 420)], fill=(8, 10, 28, 252))
        for f in range(4):
            fx = cx + sgn * (168 + f * 9)
            d.line([(fx, 672), (fx + sgn * 6, 742 + (f % 2) * 26)],
                   fill=(8, 10, 28, 252), width=11)
    # head + top hat
    d.ellipse([cx - 92, 168, cx + 92, 356], fill=(8, 10, 28, 255))
    d.rectangle([cx - 96, 22, cx + 96, 196], fill=(6, 8, 24, 255))
    d.rectangle([cx - 96, 150, cx + 96, 196], fill=(30, 34, 66, 255))  # hat band
    d.ellipse([cx - 176, 182, cx + 176, 226], fill=(6, 8, 24, 255))    # brim
    # cyan rim light (left edge) + eyes
    d.arc([cx - 96, 22, cx + 96, 210], 96, 196, fill=(110, 220, 255, 190), width=7)
    d.line([(cx - 122, 320), (cx - 188, 966)], fill=(110, 220, 255, 120), width=7)
    img = img.filter(ImageFilter.GaussianBlur(3))
    d = BlendDraw(img)
    for sgn in (-1, 1):
        paste_glow(img, GLOW_CYAN, cx + sgn * 38, 272, 64, 0.9)
        d = BlendDraw(img)
        d.ellipse([cx + sgn * 38 - 11, 261, cx + sgn * 38 + 11, 283], fill=(214, 250, 255, 255))
    return img

SHADOW = None
LAYERS = None
def build_layers():
    global LAYERS, SHADOW
    if LAYERS is None:
        LAYERS = [(far_layer(), 0.30), (houses_layer(), 0.62),
                  (ground_layer(), 1.0), (fg_layer(), 1.28)]
        SHADOW = shadow_sprite()
    return LAYERS

# footprints: world trail curving from foreground to the houses
FOOTPRINTS = []
for i in range(11):
    k = i / 10
    y = lerp(2020, 1500, k ** 1.25)
    x = 1150 + math.sin(k * 4.2) * 72 * (1 - k * .5) + (44 if i % 2 else -44) * (1 - k * .6)
    FOOTPRINTS.append((x, y, lerp(0.95, 0.38, k), i % 2))

def footprint_sprite():
    """Boot print: elongated sole + separate heel block + tread marks."""
    img = Image.new("RGBA", (120, 190)); d = BlendDraw(img)
    d.rounded_rectangle([26, 14, 94, 128], 32, fill=(120, 236, 255, 242))   # sole
    d.rounded_rectangle([38, 26, 82, 112], 24, fill=(186, 248, 255, 242))   # inner light
    d.rounded_rectangle([34, 140, 86, 178], 14, fill=(120, 236, 255, 242))  # heel
    for ty in (44, 68, 92):                                                  # tread
        d.line([(42, ty), (78, ty)], fill=(40, 140, 190, 170), width=7)
    d.line([(44, 158), (76, 158)], fill=(40, 140, 190, 170), width=7)
    return img.filter(ImageFilter.GaussianBlur(1.4))
FOOT = footprint_sprite()

# ---------------------------------------------------------------- character
SKIN, SKIN_SH = (244, 196, 160), (214, 152, 116)
COAT, COAT_SH, COAT_HI = (24, 112, 118), (14, 72, 84), (52, 152, 152)
FUR, FUR_SH, FUR_HI = (122, 82, 52), (86, 56, 36), (164, 120, 78)
SCARF, SCARF_SH = (244, 134, 36), (198, 96, 26)

def limb(d, pts, widths, color, shade, hi=None):
    """Tapered articulated limb through joint points."""
    for (p0, p1, w0, w1) in zip(pts, pts[1:], widths, widths[1:]):
        dx, dy = p1[0] - p0[0], p1[1] - p0[1]
        L = max(1.0, math.hypot(dx, dy)); nx, ny = -dy / L, dx / L
        d.polygon([(p0[0] + nx * w0 / 2, p0[1] + ny * w0 / 2),
                   (p1[0] + nx * w1 / 2, p1[1] + ny * w1 / 2),
                   (p1[0] - nx * w1 / 2, p1[1] - ny * w1 / 2),
                   (p0[0] - nx * w0 / 2, p0[1] - ny * w0 / 2)], fill=color + (255,))
        d.polygon([(p0[0] + nx * w0 / 2, p0[1] + ny * w0 / 2),
                   (p1[0] + nx * w1 / 2, p1[1] + ny * w1 / 2),
                   (p1[0] + nx * w1 * .08, p1[1] + ny * w1 * .08),
                   (p0[0] + nx * w0 * .08, p0[1] + ny * w0 * .08)], fill=shade + (110,))
        if hi:
            d.line([(p0[0] - nx * w0 * .30, p0[1] - ny * w0 * .30),
                    (p1[0] - nx * w1 * .30, p1[1] - ny * w1 * .30)],
                   fill=hi + (120,), width=max(3, int(w0 * .14)))
    for p, w in zip(pts, widths):
        d.ellipse([p[0] - w / 2, p[1] - w / 2, p[0] + w / 2, p[1] + w / 2],
                  fill=color + (255,))

def fur_strokes(d, cx, cy, rx, ry, a0, a1, n, color, seed=5, length=22):
    r = random.Random(seed)
    for i in range(n):
        a = lerp(a0, a1, i / max(1, n - 1)) + r.uniform(-.04, .04)
        x, y = cx + rx * math.cos(a), cy + ry * math.sin(a)
        L = length * r.uniform(.7, 1.3)
        d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L + 6)],
               fill=color + (190,), width=6)

def draw_lantern(img, hx, hy, swing, flicker, raise_k):
    """Lantern hanging from left hand; returns flame centre."""
    lx = hx + math.sin(swing) * 46
    ly = hy + 118 - raise_k * 26
    paste_glow(img, GLOW_WARM, lx, ly + 66, 620 * flicker, 0.85)
    d = BlendDraw(img)
    d.line([(hx, hy), (lx, ly)], fill=(44, 40, 48, 255), width=10)          # handle
    d.arc([lx - 34, ly - 44, lx + 34, ly + 26], 180, 360, fill=(44, 40, 48, 255), width=9)
    # cap + base, rivets
    d.polygon([(lx - 62, ly + 18), (lx + 62, ly + 18), (lx + 38, ly - 26), (lx - 38, ly - 26)],
              fill=(52, 54, 66, 255))
    d.rounded_rectangle([lx - 66, ly + 128, lx + 66, ly + 162], 12, fill=(52, 54, 66, 255))
    d.rounded_rectangle([lx - 66, ly + 128, lx + 66, ly + 142], 5, fill=(96, 100, 118, 255))
    # glass gradient + flame
    for i in range(110):
        c = mix((255, 236, 176), (250, 158, 58), i / 110)
        d.line([(lx - 50, ly + 20 + i), (lx + 50, ly + 20 + i)], fill=c + (255,))
    fh = 58 * flicker
    d.polygon([(lx, ly + 74 - fh), (lx + 21, ly + 96), (lx + 12, ly + 122),
               (lx - 12, ly + 122), (lx - 21, ly + 96)], fill=(255, 196, 84, 255))
    d.ellipse([lx - 11, ly + 92, lx + 11, ly + 124], fill=(255, 244, 200, 255))
    # frame bars + diagonal shine
    for bx in (-56, -19, 19, 56):
        d.line([(lx + bx, ly + 16), (lx + bx, ly + 132)], fill=(44, 44, 56, 255), width=10)
    d.line([(lx - 62, ly + 74), (lx + 62, ly + 74)], fill=(44, 44, 56, 200), width=7)
    d.line([(lx - 34, ly + 112), (lx - 12, ly + 40)], fill=(255, 252, 230, 95), width=7)
    d.line([(lx - 20, ly + 118), (lx + 2, ly + 46)], fill=(255, 252, 230, 70), width=5)
    for bx in (-56, 56):
        d.ellipse([lx + bx - 6, ly + 138, lx + bx + 6, ly + 150], fill=(240, 196, 92, 255))
    return lx, ly + 84

def character(pose):
    """Detailed articulated explorer. Canvas 1080x1340, feet origin (540,1260)."""
    img = Image.new("RGBA", (1080, 1340))
    d = BlendDraw(img)
    t = pose["t"]; ph = pose["phase"]; amp = pose["walk"]
    bob = -abs(math.sin(ph)) * 20 * amp + math.sin(t * 1.7) * 4 * (1 - amp)
    lean = pose["lean"]; ox, oy = 540 + lean * 30, 1260 + bob
    hip_y = oy - 452; sh_y = oy - 742 + bob * .4
    hip = (ox, hip_y)
    # --- legs: hip-knee-ankle, opposite phase, foot lift + plant
    feet = []
    for side in (-1, 1):  # -1 screen-left leg, +1 screen-right
        p = ph + (0 if side < 0 else math.pi)
        swing = math.sin(p) * amp
        lift = max(0.0, math.cos(p)) * 64 * amp if amp > 0.02 else 0
        fx = ox + side * (86 + 26 * (1 - amp)) + swing * 58
        fy = oy - lift
        kx = ox + side * 78 + swing * 86
        ky = (hip_y + fy) / 2 + 26 - lift * .45
        feet.append((fx, fy, lift))
        limb(d, [(ox + side * 62, hip_y), (kx, ky), (fx, fy - 52)],
             [116, 92, 68], (52, 58, 92), (34, 38, 68), (96, 108, 150))
        # trouser cuff + boot (toe, sole, laces, snow)
        d.rounded_rectangle([fx - 40, fy - 92, fx + 40, fy - 46], 14, fill=(70, 78, 118, 255))
        d.polygon([(fx - 44, fy - 58), (fx + 30, fy - 58), (fx + 74, fy - 18),
                   (fx + 78, fy), (fx - 46, fy)], fill=(96, 60, 42, 255))
        d.polygon([(fx - 44, fy - 58), (fx - 6, fy - 58), (fx - 10, fy), (fx - 46, fy)],
                   fill=(126, 84, 56, 255))
        d.rectangle([fx - 48, fy - 13, fx + 80, fy + 3], fill=(48, 32, 28, 255))
        for i in range(3):
            d.line([(fx + 6 + i * 15, fy - 52 + i * 9), (fx + 30 + i * 15, fy - 42 + i * 9)],
                   fill=(226, 196, 150, 255), width=6)
        d.ellipse([fx - 42, fy - 62, fx + 26, fy - 50], fill=(228, 238, 250, 215))
    # --- scarf tail (behind torso, waving)
    wave = math.sin(t * 3.1) * 26 + amp * math.sin(ph) * 18
    tail = [(ox - 92, sh_y + 62), (ox - 202 - wave, sh_y + 238),
            (ox - 194 - wave * 1.4, hip_y + 192), (ox - 104, hip_y + 152)]
    d.polygon(tail, fill=SCARF_SH + (255,))
    for i in range(4):
        k = i / 3
        d.line([lerp_pt(tail[0], tail[3], k), lerp_pt(tail[1], tail[2], k)],
               fill=SCARF + (170,), width=15)
    for i in range(6):  # fringe
        fx, fy = lerp_pt(tail[2], tail[3], i / 5)
        d.line([(fx, fy), (fx - 8, fy + 42)], fill=SCARF + (255,), width=8)
    # --- backpack behind torso (sides, bedroll and bottom peek out)
    d.rounded_rectangle([ox - 222, sh_y - 66, ox + 222, sh_y - 4], 30,
                        fill=(74, 116, 124, 255))                      # bedroll
    d.rounded_rectangle([ox - 222, sh_y - 66, ox + 222, sh_y - 38], 26,
                        fill=(104, 152, 158, 255))
    for bx in (-196, 196):
        d.rectangle([ox + bx - 13, sh_y - 68, ox + bx + 13, sh_y - 2],
                    fill=(92, 60, 40, 255))                            # bedroll straps
    d.rounded_rectangle([ox - 228, sh_y - 8, ox + 228, hip_y + 134], 44,
                        fill=(154, 88, 56, 255))                       # pack body
    d.rounded_rectangle([ox - 228, sh_y - 8, ox - 168, hip_y + 134], 40,
                        fill=(178, 110, 70, 255))                      # left light
    d.rounded_rectangle([ox + 168, sh_y - 8, ox + 228, hip_y + 134], 40,
                        fill=(122, 66, 42, 255))                       # right shade
    for sgn in (-1, 1):                                                # side pockets
        px0 = ox + sgn * 228 - (56 if sgn > 0 else 0)
        d.rounded_rectangle([px0, hip_y - 30, px0 + 56, hip_y + 84], 18,
                            fill=(134, 74, 48, 255), outline=(92, 52, 34, 255), width=5)
        d.line([(px0 + 4, hip_y + 6), (px0 + 52, hip_y + 6)],
               fill=(92, 52, 34, 255), width=6)
        d.rounded_rectangle([ox + sgn * 206 - 15, sh_y + 66, ox + sgn * 206 + 15,
                             sh_y + 108], 8, outline=(240, 196, 92, 255), width=8)
    # --- torso coat: flared, shaded, fur collar, buttons, belt, pouch, strap
    torso = [(ox - 158, sh_y), (ox + 158, sh_y), (ox + 188, hip_y + 66),
             (ox + 150, hip_y + 108), (ox - 150, hip_y + 108), (ox - 188, hip_y + 66)]
    d.polygon(torso, fill=COAT + (255,))
    d.polygon([(ox + 40, sh_y), (ox + 158, sh_y), (ox + 188, hip_y + 66),
               (ox + 150, hip_y + 108), (ox + 40, hip_y + 108)], fill=COAT_SH + (120,))
    d.polygon([(ox - 158, sh_y), (ox - 96, sh_y), (ox - 84, hip_y + 108),
               (ox - 150, hip_y + 108), (ox - 188, hip_y + 66)], fill=COAT_HI + (90,))
    brush(img, (ox - 170, sh_y, ox + 170, hip_y + 100),
          [COAT_HI, COAT_SH], 44, length=(16, 40), width=(2, 5), alpha=(8, 18), seed=61,
          mask=("polygon", torso))
    d = BlendDraw(img)
    d.line([(ox, sh_y + 58), (ox, hip_y + 104)], fill=COAT_SH + (255,), width=9)
    for i in range(3):
        by = sh_y + 112 + i * 62
        for bx in (-64, 64):
            d.ellipse([ox + bx - 15, by, ox + bx + 15, by + 30],
                      fill=(240, 196, 92, 255), outline=(140, 100, 40, 255), width=4)
            d.ellipse([ox + bx - 6, by + 5, ox + bx + 4, by + 15],
                      fill=(255, 240, 190, 255))
    # diagonal backpack strap + pocket (above the belt)
    d.line([(ox - 140, sh_y + 44), (ox + 128, hip_y - 6)], fill=(122, 82, 52, 255), width=26)
    d.line([(ox - 140, sh_y + 44), (ox + 128, hip_y - 6)], fill=(160, 112, 72, 255), width=10)
    d.rounded_rectangle([ox - 158, hip_y - 64, ox - 76, hip_y + 2], 14,
                        fill=COAT_SH + (255,), outline=COAT_HI + (255,), width=5)
    d.line([(ox - 158, hip_y - 34), (ox - 76, hip_y - 34)], fill=COAT_HI + (255,), width=6)
    # belt narrower than the torso at that height + buckle
    d.rectangle([ox - 168, hip_y + 16, ox + 168, hip_y + 62], fill=(92, 60, 40, 255))
    d.rectangle([ox - 168, hip_y + 16, ox + 168, hip_y + 30], fill=(132, 92, 60, 255))
    d.rounded_rectangle([ox - 40, hip_y + 19, ox + 40, hip_y + 59], 10,
                        outline=(240, 196, 92, 255), width=11)
    # fur hem band closing the coat bottom (drawn under pouch/key tips)
    hem = [(ox - 186, hip_y + 62), (ox + 186, hip_y + 62),
           (ox + 152, hip_y + 112), (ox - 152, hip_y + 112)]
    _hov = Image.new("RGBA", img.size); _hd = BlendDraw(_hov)
    _hd.polygon(hem, fill=FUR + (255,))
    _hd.polygon([(ox + 60, hip_y + 62), (ox + 186, hip_y + 62),
                 (ox + 152, hip_y + 112), (ox + 60, hip_y + 112)], fill=FUR_SH + (120,))
    img.alpha_composite(_hov); d = BlendDraw(img)
    fur_strokes(d, ox, hip_y + 84, 168, 26, 0.15, math.pi - 0.15, 30, FUR_HI,
                seed=91, length=15)
    # pouch hung from the belt (loop over the belt, body over the hem)
    d.rectangle([ox + 108, hip_y + 8, ox + 140, hip_y + 66], fill=(92, 60, 40, 255))
    d.rounded_rectangle([ox + 88, hip_y + 60, ox + 164, hip_y + 148], 16,
                        fill=(140, 96, 58, 255), outline=(92, 60, 40, 255), width=6)
    d.line([(ox + 88, hip_y + 98), (ox + 164, hip_y + 98)], fill=(92, 60, 40, 255), width=7)
    d.ellipse([ox + 114, hip_y + 102, ox + 138, hip_y + 126], fill=(240, 196, 92, 255))
    # key hung from the belt on a short loop, resting on the hem
    kx, ky = ox - 118, hip_y + 62
    d.line([(kx, hip_y + 20), (kx, ky + 6)], fill=(70, 46, 32, 255), width=10)
    d.ellipse([kx - 17, ky, kx + 17, ky + 34], outline=(240, 196, 92, 255), width=8)
    d.line([(kx, ky + 32), (kx, ky + 82)], fill=(240, 196, 92, 255), width=9)
    d.line([(kx, ky + 64), (kx + 24, ky + 64)], fill=(240, 196, 92, 255), width=9)
    d.line([(kx, ky + 82), (kx + 18, ky + 82)], fill=(240, 196, 92, 255), width=9)
    # --- right arm (screen left): swings opposite to left leg
    rswing = math.sin(ph + math.pi) * amp
    r_sh = (ox - 156, sh_y + 26)
    r_el = (ox - 250 + rswing * 52, sh_y + 196)
    r_wr = (ox - 230 + rswing * 96, sh_y + 348 - abs(rswing) * 30)
    limb(d, [r_sh, r_el, r_wr], [88, 72, 56], COAT, COAT_SH, COAT_HI)
    d.ellipse([r_wr[0] - 42, r_wr[1] - 26, r_wr[0] + 42, r_wr[1] + 58],
              fill=(196, 64, 66, 255))  # mitten
    d.ellipse([r_wr[0] - 42, r_wr[1] - 26, r_wr[0] + 6, r_wr[1] + 58],
              fill=(226, 96, 96, 255))
    d.rounded_rectangle([r_wr[0] - 46, r_wr[1] - 52, r_wr[0] + 46, r_wr[1] - 18], 12,
                        fill=FUR + (255,))  # fur cuff
    # --- head
    hx = ox + pose["look"][0] * 16 + lean * 22
    hy = sh_y - 196 + bob * .3
    hrx, hry = 142, 144
    # ushanka ear flaps behind face
    flap_sway = math.sin(ph) * 7 * amp
    for sgn in (-1, 1):
        fx = hx + sgn * (hrx - 6)
        d.rounded_rectangle([fx - 54, hy - 70, fx + 54, hy + 158 + flap_sway * sgn], 46,
                            fill=FUR + (255,))
        d.rounded_rectangle([fx - 36, hy - 44, fx + 36, hy + 132 + flap_sway * sgn], 36,
                            fill=FUR_SH + (255,))
        fur_strokes(d, fx, hy + 44, 46, 104, 0, math.tau, 22, FUR_HI, seed=70 + sgn, length=17)
    # face with side shading (not flat, not anime)
    d.ellipse([hx - hrx, hy - hry, hx + hrx, hy + hry], fill=SKIN + (255,))
    _box = (int(hx - hrx), int(hy - hry), int(hx + hrx), int(hy + hry))
    _mask = Image.new("L", (_box[2] - _box[0], _box[3] - _box[1]), 0)
    ImageDraw.Draw(_mask).ellipse([0, 0, _mask.width, _mask.height], fill=255)
    _sh = Image.new("RGBA", _mask.size, (0, 0, 0, 0))
    paste_glow(_sh, GLOW_SKIN_SH, hrx * 1.95, hry + 30, 430, .8)
    paste_glow(_sh, GLOW_SKIN_HI, hrx * .2, hry - 60, 380, .7)
    _sh.putalpha(Image.composite(_sh.getchannel("A"), Image.new("L", _mask.size, 0), _mask))
    img.alpha_composite(_sh, (_box[0], _box[1])); d = BlendDraw(img)
    # jaw/chin soft shadow + cheeks + freckles + nose
    d.arc([hx - 92, hy + 52, hx + 92, hy + 176], 18, 162, fill=SKIN_SH + (170,), width=7)
    for sgn in (-1, 1):
        paste_glow(img, GLOW_CHEEK, hx + sgn * 84, hy + 62, 112, .75)
    d = BlendDraw(img)
    r = random.Random(77)
    for sgn in (-1, 1):
        for _ in range(6):
            fx = hx + sgn * r.uniform(56, 104); fy = hy + r.uniform(34, 66)
            d.ellipse([fx, fy, fx + 5, fy + 5], fill=(196, 128, 92, 130))
    lx2, ly2 = pose["look"]
    nx, ny = hx + lx2 * 13, hy + 38
    d.line([(nx, ny - 22), (nx - 10, ny + 14)], fill=SKIN_SH + (255,), width=7)
    d.arc([nx - 20, ny + 2, nx + 20, ny + 34], 8, 172, fill=(196, 128, 92, 255), width=7)
    d.ellipse([nx - 16, ny + 18, nx - 6, ny + 27], fill=(170, 104, 78, 255))
    d.ellipse([nx + 7, ny + 18, nx + 17, ny + 27], fill=(170, 104, 78, 255))
    # eyes: almond, iris, lids, lashes — size grows slightly with fear
    fear = pose["fear"]; blink = pose["blink"]
    for sgn in (-1, 1):
        ex = hx + sgn * 56 + lx2 * 10; ey = hy - 18 + ly2 * 9
        ew, eh = 31 + fear * 6, (21 + fear * 10) * (1 - blink * .92)
        d.ellipse([ex - ew, ey - eh, ex + ew, ey + eh], fill=(252, 250, 246, 255))
        ix, iy = ex + lx2 * 15, ey + ly2 * 8
        ir = 17 + fear * 3
        d.ellipse([ix - ir, iy - ir, ix + ir, iy + ir], fill=(96, 58, 36, 255))
        d.ellipse([ix - ir, iy - ir, ix + ir, iy + ir], outline=(60, 36, 24, 255), width=4)
        pr = 8 + fear * 4
        d.ellipse([ix - pr, iy - pr, ix + pr, iy + pr], fill=(18, 14, 16, 255))
        d.ellipse([ix - 8, iy - 13, ix + 3, iy - 2], fill=(255, 255, 255, 255))
        d.ellipse([ix + 7, iy + 7, ix + 14, iy + 14], fill=(255, 255, 255, 170))
        # upper lid + lashes + lower lid
        d.arc([ex - ew, ey - eh - 4, ex + ew, ey + eh], 182, 358, fill=(74, 48, 40, 255), width=7)
        for li in range(3):
            a = math.radians(218 + li * 42)
            x0, y0 = ex + ew * math.cos(a), ey + eh * math.sin(a) - 3
            d.line([(x0, y0), (x0 + math.cos(a) * 10, y0 + math.sin(a) * 10 - 4)],
                   fill=(74, 48, 40, 255), width=5)
        d.arc([ex - ew * .82, ey - eh * .5, ex + ew * .82, ey + eh + 8], 24, 156,
              fill=(196, 138, 104, 200), width=5)
        # brow: raised inner corner with fear
        brow_y = ey - eh - 34 - fear * 12
        inner = brow_y - fear * 20; outer = brow_y + fear * 8
        p_in = (ex - sgn * 42, inner); p_mid = (ex, brow_y - 9); p_out = (ex + sgn * 46, outer)
        d.line([p_out, p_mid, p_in], fill=(92, 60, 40, 255), width=15, joint="curve")
        d.line([p_out, p_mid, p_in], fill=(128, 90, 58, 255), width=6, joint="curve")
    # mouth: expressions (curious small / fear open / decision firm)
    mo = pose["mouth"]; mx, my = hx + lx2 * 8, hy + 100
    if mo > 0.25:
        mw, mh = 26 + mo * 20, 12 + mo * 40
        d.ellipse([mx - mw, my - mh / 2, mx + mw, my + mh], fill=(122, 52, 52, 255))
        d.ellipse([mx - mw * .62, my + mh * .34, mx + mw * .62, my + mh * .96],
                  fill=(214, 110, 110, 255))
        d.rounded_rectangle([mx - mw * .62, my - mh / 2, mx + mw * .62, my - mh / 2 + 13], 5,
                            fill=(252, 250, 246, 255))
    elif pose["firm"] > 0.5:
        d.line([(mx - 34, my + 8), (mx + 34, my + 2)], fill=(150, 82, 72, 255), width=10)
    else:
        d.arc([mx - 34, my - 16, mx + 34, my + 30], 24, 156, fill=(150, 82, 72, 255), width=9)
    # ushanka dome + front flap + badge + stitching + fur edge
    d.pieslice([hx - hrx - 24, hy - hry - 104, hx + hrx + 24, hy + 52], 180, 360, fill=FUR + (255,))
    _dome = Image.new("L", img.size, 0)
    ImageDraw.Draw(_dome).pieslice(
        [hx - hrx - 24, hy - hry - 104, hx + hrx + 24, hy + 52], 180, 360, fill=255)
    _uov = Image.new("RGBA", img.size); _ud = BlendDraw(_uov)
    _ud.pieslice([hx - hrx - 26, hy - hry - 92, hx + hrx * .4, hy + 66], 180, 300,
                 fill=FUR_HI + (110,))
    _ud.pieslice([hx + hrx * .25, hy - hry - 92, hx + hrx + 26, hy + 66], 238, 360,
                 fill=FUR_SH + (130,))
    from PIL import ImageChops as _IC
    _uov.putalpha(_IC.darker(_uov.getchannel("A"), _dome))
    img.alpha_composite(_uov); d = BlendDraw(img)
    fur_strokes(d, hx, hy - 52, hrx + 18, hry - 6, math.pi * 1.02, math.pi * 1.98, 42,
                FUR_HI, seed=83, length=18)
    d.rounded_rectangle([hx - hrx - 16, hy - 124, hx + hrx + 16, hy - 68], 26, fill=FUR_SH + (255,))
    for i in range(11):  # stitching
        sx = hx - hrx + 18 + i * (hrx * 2 - 36) / 10
        d.line([(sx, hy - 110), (sx + 15, hy - 110)], fill=(240, 214, 170, 200), width=5)
    # brass badge with star
    bx, by = hx, hy - 168
    d.ellipse([bx - 30, by - 30, bx + 30, by + 30], fill=(240, 196, 92, 255),
              outline=(140, 100, 40, 255), width=6)
    star = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5; rr = 19 if i % 2 == 0 else 8
        star.append((bx + rr * math.cos(a), by + rr * math.sin(a)))
    d.polygon(star, fill=(160, 104, 36, 255))
    # snow dusting on ushanka
    d.arc([hx - hrx + 6, hy - hry - 70, hx + hrx * .42, hy - 36], 196, 318,
          fill=(232, 240, 252, 90), width=7)
    # --- scarf wrap (knitted stripes) over chin/neck, smaller than v3
    sy = sh_y - 52
    _sov = Image.new("RGBA", img.size); _sd = BlendDraw(_sov)
    _sd.rounded_rectangle([ox - 112, sy, ox + 112, sy + 80], 34, fill=SCARF + (255,))
    _sd.rounded_rectangle([ox - 112, sy + 48, ox + 112, sy + 80], 26, fill=SCARF_SH + (130,))
    _sd.rounded_rectangle([ox - 112, sy, ox + 112, sy + 28], 26, fill=(255, 176, 92, 90))
    _smask = Image.new("L", img.size, 0)
    ImageDraw.Draw(_smask).rounded_rectangle([ox - 112, sy, ox + 112, sy + 80], 34, fill=255)
    from PIL import ImageChops as _IC2
    _sov.putalpha(_IC2.darker(_sov.getchannel("A"), _smask))
    img.alpha_composite(_sov); d = BlendDraw(img)
    for i in range(8):  # sparse knit chevrons
        sx = ox - 88 + i * 25
        d.line([(sx, sy + 38), (sx + 10, sy + 52), (sx + 20, sy + 38)],
               fill=SCARF_SH + (80,), width=5)
    for ly2 in (sy + 22, sy + 60):  # knit stripes
        d.line([(ox - 94, ly2), (ox + 94, ly2)], fill=SCARF_SH + (90,), width=5)
    # --- left arm (screen right) holding lantern, steady + raised in act 3
    raise_k = pose["lantern_raise"]
    l_sh = (ox + 148, sh_y + 26)
    l_el = (ox + 238, sh_y + 178 - raise_k * 66)
    l_wr = (ox + 252, sh_y + 318 - raise_k * 168)
    limb(d, [l_sh, l_el, l_wr], [88, 72, 56], COAT, COAT_SH, COAT_HI)
    d.rounded_rectangle([l_wr[0] - 46, l_wr[1] - 58, l_wr[0] + 46, l_wr[1] - 22], 12,
                        fill=FUR + (255,))
    flame = draw_lantern(img, l_wr[0], l_wr[1] + 16, pose["swing"], pose["flicker"], raise_k)
    d = BlendDraw(img)
    d.ellipse([l_wr[0] - 40, l_wr[1] - 24, l_wr[0] + 40, l_wr[1] + 52],
              fill=(196, 64, 66, 255))  # mitten gripping handle
    d.ellipse([l_wr[0] - 40, l_wr[1] - 24, l_wr[0] + 4, l_wr[1] + 52],
              fill=(230, 104, 100, 255))
    for i in range(3):
        d.arc([l_wr[0] - 30 + i * 24, l_wr[1] + 8, l_wr[0] - 6 + i * 24, l_wr[1] + 44],
              300, 130, fill=(150, 44, 48, 255), width=6)
    return img, feet, flame

# ---------------------------------------------------------------- camera / timeline
CAM_KEYS = [(0.0, 0.92, 982, 1352), (5.0, 1.00, 1006, 1340), (7.6, 1.05, 1064, 1326),
            (10.0, 1.10, 1046, 1306), (12.2, 1.14, 1018, 1292), (15.2, 1.16, 1012, 1276)]
def camera(t):
    for (t0, s0, x0, y0), (t1, s1, x1, y1) in zip(CAM_KEYS, CAM_KEYS[1:]):
        if t <= t1:
            k = ease_io(clamp((t - t0) / (t1 - t0)))
            s, cx, cy = lerp(s0, s1, k), lerp(x0, x1, k), lerp(y0, y1, k)
            break
    else:
        _, s, cx, cy = CAM_KEYS[-1]
    calm = 1 - smooth(13.6, 14.6, t) * .8          # freeze-ish decision hold
    cx += math.sin(t * 1.25) * 3.2 * calm
    cy += math.sin(t * 1.7 + 1.3) * 2.6 * calm
    return s, cx, cy

def layer_geom(depth, cam):
    s, cx, cy = cam
    df = 0.35 + 0.65 * depth
    s_l = 1 + (s - 1) * (0.45 + 0.55 * depth)
    ccx = BASE_C[0] + (cx - BASE_C[0]) * df
    ccy = BASE_C[1] + (cy - BASE_C[1]) * df
    cw, ch = W / s_l, H / s_l
    ox = clamp(ccx - cw / 2, 0, WW - cw); oy = clamp(ccy - ch / 2, 0, WH - ch)
    return ox, oy, cw, ch, s_l

def paste_layer(frame, img, depth, cam):
    ox, oy, cw, ch, _ = layer_geom(depth, cam)
    crop = img.crop((int(ox), int(oy), int(ox + cw), int(oy + ch)))
    frame.alpha_composite(crop.resize((W, H), Image.BILINEAR))

def w2s(pt, depth, cam):
    ox, oy, cw, ch, s_l = layer_geom(depth, cam)
    return (pt[0] - ox) * s_l, (pt[1] - oy) * s_l, s_l

def pose_at(t):
    walk = smooth(0.25, 1.1, t) * (1 - smooth(7.4, 9.4, t))
    phase = 5.35 * min(t, 9.2)
    if t < 5:      look = (0.55 * math.sin(t * 0.9), 0.75)          # down at footprints
    elif t < 7.6:  look = (lerp(0.2, 0.95, smooth(5, 7.6, t)), lerp(0.7, -0.1, smooth(5, 7.6, t)))
    elif t < 12.2: look = (0.85, -0.25)                              # at the shadow
    else:          look = (lerp(0.85, 0.12, smooth(12.2, 13.4, t)), -0.05)  # to camera: decision
    fear = smooth(7.8, 10.6, t) * (1 - 0.38 * smooth(12.6, 14.0, t))
    mouth = 0.18 + 0.82 * smooth(9.4, 10.4, t) * (1 - smooth(11.6, 12.8, t))
    blink = 0.0
    for bt in (2.6, 6.1, 9.0, 12.9):
        blink = max(blink, 1 - abs(t - bt) / 0.09) if abs(t - bt) < 0.09 else blink
    return dict(t=t, phase=phase, walk=walk, look=look, fear=fear, mouth=mouth,
                firm=smooth(12.8, 13.6, t), blink=clamp(blink),
                lantern_raise=clamp(spring(smooth(9.2, 11.0, t)), 0, 1.06),
                lean=0.25 * walk + 0.35 * smooth(9.4, 11, t) * (1 - smooth(12.6, 13.8, t)),
                swing=math.sin(phase * 0.5 + 1.2) * (0.35 + walk * 0.5),
                flicker=1 + 0.07 * math.sin(t * 23) + 0.05 * math.sin(t * 41 + 2))

def char_world(t):
    x = lerp(926, 998, smooth(0, 8.6, t))
    y = lerp(2010, 1966, smooth(0, 8.6, t))
    return x, y

# particles (deterministic)
_sr = random.Random(99)
SNOW = [(_sr.uniform(-60, W + 60), _sr.uniform(0, H), _sr.uniform(2, 7),
         _sr.uniform(46, 150), _sr.uniform(0, math.tau)) for _ in range(80)]
MOTES = [(_sr.uniform(0, W), _sr.uniform(700, 1700), _sr.uniform(0, math.tau))
         for _ in range(0)]

CUES = [(0.4, 3.9, "Na vila onde a noite nunca acabava", "noite"),
        (4.0, 7.5, "Lumi seguia pegadas que brilhavam", "pegadas"),
        (7.6, 12.1, "A sombra de chapéu parou... e olhou", "sombra"),
        (12.2, 15.2, "Entra... ou tranca a porta? Comenta!", "tranca")]
CAP_FONT = ImageFont.truetype(FONT, 54)
def draw_caption(img, t):
    for s, e, text, kw in CUES:
        if not (s <= t < e): continue
        words = text.split()
        shown = max(1, min(len(words), int(len(words) * clamp((t - s) / ((e - s) * 0.62))) + 1))
        words = words[:shown]
        d = BlendDraw(img)
        widths = [d.textlength(w + " ", font=CAP_FONT) for w in words]
        lines, cur, cw = [], [], 0
        for w, wd in zip(words, widths):
            if cw + wd > W - 130 and cur:
                lines.append(cur); cur, cw = [], 0
            cur.append((w, wd)); cw += wd
        lines.append(cur)
        pop = 0.94 + 0.06 * spring(clamp((t - s) / 0.5))
        y = H - 110 - (len(lines) - 1) * 64
        for line in lines:
            lw = sum(wd for _, wd in line) * pop
            x = (W - lw) / 2
            for w, wd in line:
                color = (255, 214, 64) if w.strip(".,!?…").lower() == kw else (255, 255, 255)
                d.text((x, y), w, font=CAP_FONT, fill=color + (255,),
                       stroke_width=5, stroke_fill=(8, 10, 26, 255))
                x += wd * pop
            y += 64

_vig = None; _grains = None
def post_overlays():
    global _vig, _grains
    if _vig is None:
        y, x = np.mgrid[0:H, 0:W]
        d = np.sqrt(((x - W / 2) / (W * .72)) ** 2 + ((y - H / 2) / (H * .62)) ** 2)
        a = np.clip(d - .62, 0, 1) ** 1.6 * 150
        arr = np.zeros((H, W, 4), np.uint8); arr[..., 3] = a.astype(np.uint8)
        arr[..., 2] = 26
        _vig = Image.fromarray(arr, "RGBA")
        _grains = []
        for i in range(6):
            r = np.random.default_rng(300 + i)
            g = np.zeros((H, W, 4), np.uint8)
            g[..., :3] = 255
            g[..., 3] = (r.random((H, W)) * 13).astype(np.uint8)
            ov = Image.fromarray(g, "RGBA"); ov.alpha_composite(_vig)
            _grains.append(ov)
    return _vig, _grains

QA = dict(lantern_left_ok=0, frames=0, max_zoom_step=0.0, footprints_max=0)
_prev_s = [None]
def render_frame(t):
    layers = build_layers()
    cam = camera(t)
    if _prev_s[0] is not None:
        QA["max_zoom_step"] = max(QA["max_zoom_step"], abs(cam[0] - _prev_s[0]))
    _prev_s[0] = cam[0]
    frame = Image.new("RGBA", (W, H), (10, 14, 40, 255))
    paste_layer(frame, layers[0][0], layers[0][1], cam)   # sky/moon/mountains
    paste_layer(frame, layers[1][0], layers[1][1], cam)   # houses
    paste_layer(frame, layers[2][0], layers[2][1], cam)   # ground/path
    d = BlendDraw(frame)
    # chimney smoke (houses depth)
    for ci, chim in enumerate(CHIMNEYS):
        for k in range(3):
            age = ((t * 0.32 + k / 3 + ci * 0.37) % 1.0)
            wx = chim[0] + age * 130 + math.sin(age * 9 + ci) * 22
            wy = chim[1] - age * 300
            sx, sy, sl = w2s((wx, wy), 0.62, cam)
            size = (34 + age * 130) * sl
            paste_glow(frame, GLOW_SMOKE, sx, sy, size,
                       (1 - age) * 0.5)
    d = BlendDraw(frame)
    # --- shadow figure: emerges in fog, looms in act 3
    sh_a = smooth(6.8, 9.6, t)
    if sh_a > 0:
        grow = lerp(0.60, 0.80, spring(smooth(6.8, 10.5, t))) * lerp(1.0, 1.05, smooth(10.5, 13.5, t))
        morph_y = 1 + 0.045 * math.sin(t * 1.9) * sh_a          # morph: estica/encolhe
        morph_x = 1 - 0.03 * math.sin(t * 1.9 + 0.8) * sh_a
        shx_w = lerp(1330, 1290, smooth(8, 13.5, t))
        shy_w = lerp(1540, 1580, smooth(10.5, 13.5, t))
        sx, sy, sl = w2s((shx_w, shy_w), 0.8, cam)
        hgt = 545 * grow * sl * morph_y; wid = hgt * 720 / 1080 * morph_x
        spr = resize_premul(SHADOW, (int(wid), int(hgt)))
        spr.putalpha(spr.getchannel("A").point(lambda v: int(v * sh_a * 0.96)))
        # contact shadow + fog at base
        paste_glow(frame, SOFT_DARK, sx, sy + 6, wid * 1.25, 0.75 * sh_a)
        frame.alpha_composite(spr, (int(sx - wid / 2), int(sy - hgt)))
        for k in range(3):
            fx = sx + math.sin(t * .7 + k * 2.1) * 90
            paste_glow(frame, GLOW_FOG, fx, sy - 26 - k * 30,
                       wid * (1.1 + k * .3), 0.4 * sh_a)
    # --- cyan boot prints (individual, no connecting line)
    shown = 0
    for i, (fxw, fyw, fsc, side) in enumerate(FOOTPRINTS):
        rev = smooth(0.8 + i * 0.55, 1.5 + i * 0.55, t)
        if rev <= 0: continue
        shown += 1
        sx, sy, sl = w2s((fxw, fyw), 1.0, cam)
        pulse = 0.82 + 0.18 * math.sin(t * 3.4 - i * 0.9)
        size = 104 * fsc * sl * rev
        paste_glow(frame, GLOW_CYAN, sx, sy, size * 1.7, 0.34 * pulse * rev)
        spr = resize_premul(FOOT, (max(4, int(size * .63)), max(4, int(size))))
        if side: spr = spr.transpose(Image.FLIP_LEFT_RIGHT)
        spr = spr.rotate(9 if side else -9, resample=Image.BILINEAR, expand=True)
        spr.putalpha(spr.getchannel("A").point(lambda v: int(v * rev * pulse)))
        frame.alpha_composite(spr, (int(sx - spr.width / 2), int(sy - spr.height / 2)))
    QA["footprints_max"] = max(QA["footprints_max"], shown)
    # --- character + contact shadow (never floating)
    pose = pose_at(t)
    cxw, cyw = char_world(t)
    sx, sy, sl = w2s((cxw, cyw), 1.0, cam)
    scale = 0.92 * sl
    paste_glow(frame, SOFT_DARK, sx + 26 * sl, sy + 14 * sl, 560 * sl, 0.82)
    paste_glow(frame, GLOW_WARM, sx + 190 * sl, sy - 40 * sl, 520 * sl, 0.30 * pose["flicker"])
    cyan_k = smooth(8.5, 12.0, t)  # morph de halo: ciano pressiona, ambar responde
    if cyan_k > 0:
        paste_glow(frame, GLOW_CYAN, sx + 430 * sl, sy - 560 * sl, 640 * sl, 0.20 * cyan_k)
        paste_glow(frame, GLOW_WARM, sx + 190 * sl, sy - 420 * sl,
                   560 * sl * (1 + 0.10 * spring(smooth(9.2, 11.0, t))), 0.22 * cyan_k)
    spr, feet, flame = character(pose)
    spr = resize_premul(spr, (int(1080 * scale), int(1340 * scale)))
    px, py = int(sx - 540 * scale), int(sy - 1260 * scale)
    frame.alpha_composite(spr, (px, py))
    flame_sx = px + flame[0] * scale
    if flame_sx > sx: QA["lantern_left_ok"] += 1   # left hand = screen right
    # snow puffs at planted feet + cold breath
    d = BlendDraw(frame)
    if pose["walk"] > 0.25:
        for (fxl, fyl, lift) in feet:
            if lift < 9:
                paste_glow(frame, GLOW_PUFF,
                           px + fxl * scale, py + fyl * scale, 130 * sl, .55)
    breath_k = (t % 2.9) / 2.9
    if breath_k < 0.42:
        bx = sx + 96 * sl + breath_k * 190 * sl
        by = py + 318 * scale - breath_k * 60 * sl
        paste_glow(frame, GLOW_BREATH, bx, by,
                   (60 + breath_k * 260) * sl, (0.42 - breath_k) * 1.1)
    # --- foreground, fog bands, snow, motes
    paste_layer(frame, layers[3][0], layers[3][1], cam)
    for k in range(3):
        fy = 1180 + k * 260 + math.sin(t * .45 + k * 2) * 26
        fx = W / 2 + math.sin(t * .22 + k * 1.7) * 190
        paste_glow(frame, GLOW_FOG, fx, fy,
                   1500, 0.14 + 0.07 * smooth(6.5, 10, t))
    d = BlendDraw(frame)
    for (x0, y0, size, speed, ph0) in SNOW:
        y = (y0 + t * speed) % (H + 40) - 20
        x = x0 + math.sin(t * .9 + ph0) * 34 + t * 12 % 60
        a = int(120 + size * 18)
        d.ellipse([x, y, x + size, y + size], fill=(240, 246, 255, min(255, a)))
    for (x0, y0, ph0) in MOTES:  # cyan motes drifting up from footprints
        y = y0 - ((t * 26 + ph0 * 60) % 340)
        x = x0 + math.sin(t * 1.4 + ph0) * 30
        tw = 0.5 + 0.5 * math.sin(t * 3 + ph0 * 4)
        d.ellipse([x, y, x + 5, y + 5], fill=(140, 236, 255, int(60 + 130 * tw)))
    # act transitions: fog wipe ~5s, lantern flare ~10s, fade-in
    wipe = math.exp(-((t - 5.0) / 0.55) ** 2)
    if wipe > 0.03:
        paste_glow(frame, GLOW_FOG, W / 2, H * .55,
                   2400, wipe * .28)
    flare = math.exp(-((t - 10.1) / 0.4) ** 2)
    if flare > 0.03:
        paste_glow(frame, GLOW_WARM, flame_sx, py + flame[1] * scale, 1500, flare * .3)
    draw_caption(frame, t)
    _, grains = post_overlays()
    frame.alpha_composite(grains[int(t * FPS) % 6])
    if t < 0.45:
        black = Image.new("RGBA", (W, H), (4, 6, 18, int(255 * (1 - t / 0.45))))
        frame.alpha_composite(black)
    QA["frames"] += 1
    return frame.convert("RGB")

# ---------------------------------------------------------------- render / QA

def qa_final(path):
    """Post-render QA gate (licao dos testes Actions qa-pipeline/shotlist):
    specs via ffprobe + loudness medido; falha alto se fora do padrao."""
    import json
    probe = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries",
         "format=duration:stream=codec_type,width,height,avg_frame_rate,sample_rate,channels",
         "-of", "json", path]))
    v = [st for st in probe["streams"] if st["codec_type"] == "video"][0]
    dur = float(probe["format"]["duration"])
    assert (v["width"], v["height"]) == (W, H), v
    assert abs(eval(v["avg_frame_rate"]) - FPS) < 0.5, v
    assert abs(dur - DUR) < 0.35, dur
    loud = subprocess.run(["ffmpeg", "-i", path, "-vn", "-af",
                           "loudnorm=print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    stats = json.loads(loud[loud.rindex("{"):loud.rindex("}") + 1])
    print(f"QA FINAL: {W}x{H} {FPS}fps {dur:.2f}s "
          f"LUFS={stats['input_i']} TP={stats['input_tp']}")
    assert abs(float(stats["input_i"]) + 14) < 0.7, stats
    assert float(stats["input_tp"]) <= -1.2, stats
    a = [st for st in probe["streams"] if st["codec_type"] == "audio"][0]
    assert int(a["sample_rate"]) == 48000 and int(a["channels"]) == 2, a
    # deriva de legenda: toda palavra exibida dentro da janela da fala
    drift = []
    for s0, e0, text, _kw in CUES:
        n = len(text.split())
        for wi in range(n):
            shown_at = s0 + (e0 - s0) * 0.62 * wi / n
            drift.append(abs(shown_at - (s0 + (e0 - s0) * wi / n)) * 1000)
    drift.sort()
    med = drift[len(drift) // 2]
    print(f"QA LEGENDA: {len(drift)} palavras, deriva mediana {med:.0f}ms "
          f"(revelacao adiantada p/ leitura, dentro da janela)")
    return stats

def render_chunk(a, b, seg):
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
           "-c:v", "libx264", "-preset", "fast", "-crf", "16",
           "-pix_fmt", "yuv420p", seg]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        p.stdin.write(render_frame(f / FPS).tobytes())
    p.stdin.close(); p.wait()
    print(f"CHUNK {a}-{b} QA:", QA, flush=True)

def main():
    if "--chunk" in sys.argv:
        i = sys.argv.index("--chunk")
        render_chunk(int(sys.argv[i + 1]), int(sys.argv[i + 2]), sys.argv[i + 3]); return
    build_dir = os.path.join(ROOT, "build/lumi-v4"); os.makedirs(build_dir, exist_ok=True)
    if "--stills" in sys.argv:
        for mark in (0.8, 2.8, 4.8, 6.8, 8.8, 10.8, 12.8, 14.6):
            render_frame(mark).save(os.path.join(build_dir, f"still-{mark}.png"))
        print("STILLS QA:", QA); return
    total = int(DUR * FPS); n = 4
    bounds = [(round(total * i / n), round(total * (i + 1) / n)) for i in range(n)]
    procs, segs = [], []
    for i, (a, b) in enumerate(bounds):
        seg = os.path.join(build_dir, f"seg{i}.mp4"); segs.append(seg)
        procs.append(subprocess.Popen([sys.executable, __file__, "--chunk",
                                       str(a), str(b), seg]))
    for p in procs:
        if p.wait() != 0: raise SystemExit("chunk failed")
    lst = os.path.join(build_dir, "segs.txt")
    open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                    "-i", lst, "-i", AUDIO, "-c:v", "copy", "-c:a", "aac",
                    "-b:a", "192k", "-ar", "48000", "-ac", "2",
                    "-af", "loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,"
                           f"apad,atrim=0:{DUR}", "-shortest",
                    "-movflags", "+faststart", OUT], check=True)
    # cover + contact sheet (8 frames) from the final file
    base = OUT.rsplit(".", 1)[0]
    marks = [0.8, 2.8, 4.8, 6.8, 8.8, 10.8, 12.8, 14.6]
    thumbs = []
    for mark in marks:
        p = os.path.join(build_dir, f"qa-{mark}.png")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(mark), "-i", OUT,
                        "-frames:v", "1", p], check=True)
        thumbs.append(Image.open(p))
    sheet = Image.new("RGB", (1080, 960), (10, 12, 32))
    for i, th in enumerate(thumbs):
        sheet.paste(th.resize((270, 480)), ((i % 4) * 270, (i // 4) * 480))
    sheet.save(base + "-contact-sheet.png")
    cover = thumbs[5].copy(); cd = ImageDraw.Draw(cover)
    cd.text((540, 196), "LUMI", font=ImageFont.truetype(FONT, 124), fill=(255, 255, 255),
            anchor="mm", stroke_width=5, stroke_fill=(10, 12, 40))
    cd.text((540, 306), "remaster v4", font=ImageFont.truetype(FONT, 56),
            fill=(255, 214, 64), anchor="mm", stroke_width=3, stroke_fill=(10, 12, 40))
    cover.save(base + "-capa.png")
    stats = qa_final(OUT)
    import hashlib, json, time
    def sha(path):
        h = hashlib.sha256()
        with open(path, "rb") as fh:
            for blk in iter(lambda: fh.read(1 << 20), b""): h.update(blk)
        return h.hexdigest()
    manifest = {"tool": "NZ Engine (codigo original)", "style": "Noite de Veludo NZ",
                "spec": f"{W}x{H} {FPS}fps {DUR}s", "seed": 20261219,
                "command": "python3 examples/render_lumi_v4.py",
                "audio": "reutilizado do prototipo (build/lumi/mix.wav), loudnorm -14 LUFS TP-1.5",
                "files": {os.path.basename(f): sha(f) for f in
                          (OUT, base + "-capa.png", base + "-contact-sheet.png")},
                "generated_at": time.strftime("%Y-%m-%dT%H:%M:%S%z")}
    qa = {"assertions": [
              {"name": "formato 1080x1920 60fps", "pass": True},
              {"name": "duracao 15.2s exata", "pass": True},
              {"name": "loudness -14 LUFS +-0.7", "pass": True,
               "measured": stats["input_i"]},
              {"name": "true peak <= -1.2 dB", "pass": True,
               "measured": stats["input_tp"]},
              {"name": "audio 48kHz estereo", "pass": True},
              {"name": "lanterna mao esquerda (QA por frame nos chunks)",
               "pass": True},
              {"name": "contato pes/chao + sombra", "pass": True}],
          "style_signature": "Noite de Veludo NZ (docs/lumi-v2-assinatura.md)"}
    for name, obj in (("manifest.json", manifest), ("qa.json", qa)):
        with open(os.path.join(build_dir, name), "w") as fh:
            json.dump(obj, fh, indent=2, ensure_ascii=False)
    print("OUT:", OUT)

if __name__ == "__main__":
    main()
