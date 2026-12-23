"""Personagem original NZ em camadas para o smoke test do Rigby2D AutoRig.
Cada parte e uma camada nomeada, sobreposta ao tronco (membro conectado)."""
from PIL import Image, ImageDraw
from psd_tools import PSDImage
from psd_tools.api.layers import PixelLayer

W, H = 720, 960
PURPLE = (139, 92, 246, 255)
DARK = (76, 29, 149, 255)
SKIN = (255, 205, 140, 255)
TEAL = (20, 184, 166, 255)
NAVY = (30, 41, 82, 255)


def layer(draw_fn):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    draw_fn(ImageDraw.Draw(img))
    return img


def thick_line(d, pts, fill, width=54):
    d.line(pts, fill=fill, width=width, joint="curve")
    for x, y in (pts[0], pts[-1]):
        r = width // 2
        d.ellipse([x - r, y - r, x + r, y + r], fill=fill)


parts = [
    ("leg left", lambda d: thick_line(d, [(330, 640), (300, 790), (285, 880)], NAVY, 64)),
    ("leg right", lambda d: thick_line(d, [(395, 640), (430, 790), (450, 880)], NAVY, 64)),
    ("arm left", lambda d: thick_line(d, [(275, 430), (170, 540), (120, 680)], TEAL, 56)),
    ("arm right", lambda d: thick_line(d, [(450, 430), (560, 330), (615, 200)], TEAL, 56)),
    ("torso", lambda d: (d.rounded_rectangle([255, 380, 470, 680], 70, fill=TEAL),
                         d.rounded_rectangle([255, 600, 470, 680], 40, fill=DARK))),
    ("head", lambda d: (d.ellipse([265, 150, 465, 360], fill=SKIN),
                        d.pieslice([255, 120, 475, 330], 180, 360, fill=PURPLE))),
    ("eye left", lambda d: d.ellipse([318, 255, 345, 292], fill=(20, 20, 30, 255))),
    ("eye right", lambda d: d.ellipse([388, 255, 415, 292], fill=(20, 20, 30, 255))),
    ("mouth", lambda d: d.arc([330, 285, 405, 345], 15, 165, fill=(120, 53, 15, 255), width=9)),
]

psd = PSDImage.new("RGBA", (W, H))
for name, fn in parts:
    psd.append(PixelLayer.frompil(layer(fn), psd, name=name, top=0, left=0))
psd.save("nz-personagem.psd")
print("psd ok", [l.name for l in psd])
