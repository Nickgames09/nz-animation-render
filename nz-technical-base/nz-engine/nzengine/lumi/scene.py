"""Night village layers (Lumi-only world). Pre-rendered wide layers are
composited with depth parallax each frame; living details (stars twinkle,
smoke, window flicker, fireflies) are drawn per frame in render.py."""
import math, random
from PIL import Image, ImageDraw, ImageFilter

WORLD_W, WORLD_H = 1440, 1920
GROUND_Y = 1560                      # character feet contact line (world)
HOUSES = [  # (x, w, h, wall, roof) left->right: pink, yellow, green
    (90, 340, 430, (216, 130, 160), (90, 50, 90)),
    (520, 400, 510, (232, 196, 110), (110, 70, 60)),
    (1010, 350, 450, (130, 190, 140), (50, 90, 80)),
]

def _grad(w, h, top, bot):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        k = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(top[i] + (bot[i] - top[i]) * k) for i in range(3)))
    return img

class Village:
    def __init__(self, seed=7):
        rng = random.Random(seed)
        self.stars = [(rng.uniform(0, WORLD_W), rng.uniform(0, 900),
                       rng.uniform(1, 3.2), rng.uniform(0, 6.28)) for _ in range(220)]
        self.fireflies = [(rng.uniform(0, WORLD_W), rng.uniform(1050, 1600),
                           rng.uniform(0, 6.28)) for _ in range(26)]
        self.sky = self._sky(); self.far = self._far()
        self.houses = self._houses(); self.ground = self._ground()
        self.fore = self._fore()
    def _sky(self):
        img = _grad(WORLD_W, WORLD_H, (8, 12, 44), (38, 48, 96))
        glow = Image.new("RGBA", (WORLD_W, WORLD_H), (0, 0, 0, 0))
        d = ImageDraw.Draw(glow)
        d.ellipse([820, 60, 1160, 400], fill=(240, 240, 210, 90))
        img.paste(Image.alpha_composite(img.convert("RGBA"),
                  glow.filter(ImageFilter.GaussianBlur(60))).convert("RGB"), (0, 0))
        d = ImageDraw.Draw(img)
        d.ellipse([895, 135, 1085, 325], fill=(245, 242, 220))
        d.ellipse([930, 180, 975, 225], fill=(225, 222, 200))
        d.ellipse([1000, 250, 1035, 285], fill=(228, 225, 205))
        return img
    def _far(self):
        img = Image.new("RGBA", (WORLD_W, WORLD_H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
        d.polygon([(0, 1080), (300, 860), (620, 1040), (950, 820), (1440, 1060),
                   (1440, 1920), (0, 1920)], fill=(24, 34, 72, 255))
        rng = random.Random(3)
        for x in range(-40, WORLD_W, 90):  # pine silhouettes
            h = rng.uniform(150, 300); y = 1120 + rng.uniform(-30, 40)
            for i in range(3):
                w = 90 - i * 24
                d.polygon([(x - w/2, y - i*h/3), (x + w/2, y - i*h/3),
                           (x, y - (i+1)*h/3 - 30)], fill=(16, 40, 52, 255))
            d.rectangle([x-6, y, x+6, y+40], fill=(30, 22, 30, 255))
        return img
    def _house(self, d, x, w, h, wall, roof):
        base = 1330; top = base - h
        d.rectangle([x, top, x + w, base], fill=wall + (255,))
        d.rectangle([x, top, x + w, base], outline=(30, 26, 60, 255), width=6)
        for i in range(5):  # wall planks shading
            d.line([(x, top + i*h/5), (x + w, top + i*h/5)], fill=(0, 0, 0, 40), width=3)
        d.polygon([(x - 45, top + 10), (x + w + 45, top + 10), (x + w/2, top - 190)],
                  fill=roof + (255,), outline=(24, 20, 50, 255))
        d.polygon([(x - 45, top + 10), (x + w/2, top - 190), (x + w/2, top + 10)],
                  fill=(255, 255, 255, 36))  # moonlit roof face
        d.rectangle([x + w - 95, top - 170, x + w - 45, top - 60], fill=(120, 90, 90, 255))
        # door + windows (warm light)
        d.rounded_rectangle([x + w/2 - 42, base - 190, x + w/2 + 42, base], 18,
                            fill=(96, 58, 44, 255), outline=(40, 26, 40, 255), width=5)
        d.ellipse([x + w/2 + 18, base - 105, x + w/2 + 34, base - 89], fill=(255, 210, 90, 255))
        for wx in (x + 45, x + w - 125):
            d.rounded_rectangle([wx, top + 90, wx + 80, top + 200], 10,
                                fill=(255, 196, 92, 255), outline=(50, 36, 60, 255), width=6)
            d.line([(wx + 40, top + 90), (wx + 40, top + 200)], fill=(50, 36, 60, 255), width=5)
            d.line([(wx, top + 145), (wx + 80, top + 145)], fill=(50, 36, 60, 255), width=5)
        d.ellipse([x + w/2 - 34, top + 40, x + w/2 + 34, top + 108],
                  fill=(255, 214, 120, 255), outline=(50, 36, 60, 255), width=6)
    def _houses(self):
        img = Image.new("RGBA", (WORLD_W, WORLD_H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
        for spec in HOUSES:
            self._house(d, *spec)
        for x in range(0, WORLD_W, 120):  # fence
            if 640 < x < 860: continue
            d.rectangle([x, 1360, x + 16, 1460], fill=(70, 52, 60, 255))
        d.rectangle([0, 1395, WORLD_W, 1412], fill=(84, 62, 70, 255))
        return img
    def _ground(self):
        img = Image.new("RGBA", (WORLD_W, WORLD_H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
        d.rectangle([0, 1330, WORLD_W, WORLD_H], fill=(44, 58, 104, 255))
        d.polygon([(560, 1330), (880, 1330), (1150, 1920), (290, 1920)], fill=(96, 96, 128, 255))
        rng = random.Random(11)
        for i in range(26):  # path stones, perspective rows
            k = i / 26; y = 1360 + k * 540; cx = 720 + math.sin(i * 1.7) * 60 * k
            w = 40 + k * 130
            d.ellipse([cx - w/2, y, cx + w/2, y + 14 + k * 34], fill=(128, 130, 158, 255))
        for _ in range(300):  # snow sparkle / texture
            x, y = rng.uniform(0, WORLD_W), rng.uniform(1340, 1920)
            d.ellipse([x, y, x + 4, y + 3], fill=(200, 215, 255, 120))
        return img
    def _fore(self):
        img = Image.new("RGBA", (WORLD_W, WORLD_H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
        rng = random.Random(5)
        for _ in range(90):  # foreground grass silhouettes (near parallax)
            x = rng.uniform(-60, WORLD_W + 60); h = rng.uniform(90, 260)
            d.polygon([(x, 1920), (x + 26, 1920), (x + rng.uniform(-40, 60), 1920 - h)],
                      fill=(10, 18, 40, 235))
        return img.filter(ImageFilter.GaussianBlur(3))
