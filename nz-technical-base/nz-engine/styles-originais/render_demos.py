#!/usr/bin/env python3
"""Demos verticais dos estilos originais NZ — código próprio (PIL+numpy+ffmpeg).

Renderiza 4 estilos (NZ-O01..O04): 540x960, 3s, 30fps, mudo (prova de
movimento/qualidade, não é vídeo de postagem). Cada demo: ≥5 planos com
parallax, luz dirigida, atmosfera, elemento articulado, câmera em movimento.
Uso: python3 render_demos.py
"""
import math, random, subprocess, pathlib
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

W, H, FPS, DUR = 540, 960, 30, 3.0
OUT = pathlib.Path(__file__).parent / "demos"
rng = random.Random(42)

def hx(c): return tuple(int(c[i:i+2], 16) for i in (1, 3, 5))
def mix(a, b, t): return tuple(int(a[i] + (b[i]-a[i])*t) for i in range(3))

_GRAD = {}
def vgrad(top, bot):
    key = (top, bot)
    if key not in _GRAD:
        a = np.zeros((H, W, 3), np.float32)
        for i in range(3):
            a[:, :, i] = np.linspace(top[i], bot[i], H)[:, None]
        _GRAD[key] = Image.fromarray(a.astype(np.uint8))
    return _GRAD[key].copy()

def glow(img, cx, cy, r, color, alpha=120):
    # recorte local (blur em tela cheia era o gargalo)
    s = int(r*2.6)
    lay = Image.new("RGBA", (s, s), (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([s/2-r*0.62, s/2-r*0.62, s/2+r*0.62, s/2+r*0.62],
                                fill=color+(alpha,))
    small = lay.resize((s//3, s//3)).filter(ImageFilter.GaussianBlur(r*0.12))
    img.alpha_composite(small.resize((s, s), Image.BICUBIC),
                        (int(cx-s/2), int(cy-s/2)))

_VIGMASK = _BLACK = _GRAINS = None
def post(img, seed):
    global _VIGMASK, _BLACK, _GRAINS
    if _VIGMASK is None:
        y, x = np.mgrid[0:H, 0:W]
        d = np.sqrt(((x-W/2)/(W*0.72))**2 + ((y-H/2)/(H*0.62))**2)
        vig = np.clip(0.42*np.clip(d-0.55, 0, 1)**1.6, 0, 1)
        _VIGMASK = Image.fromarray((vig*255).astype(np.uint8))
        _BLACK = Image.new("RGBA", (W, H), (0, 0, 0, 255))
        _GRAINS = []
        for s in range(8):  # grão de filme pré-gerado, ciclado por frame
            n = np.random.default_rng(s).integers(90, 170, (H//2, W//2), dtype=np.uint8)
            g = Image.fromarray(n).resize((W, H), Image.NEAREST).convert("RGBA")
            g.putalpha(16)
            _GRAINS.append(g)
    out = img.convert("RGBA")
    out.paste(_BLACK, (0, 0), _VIGMASK)
    out.alpha_composite(_GRAINS[seed % 8])
    return out.convert("RGB")

# ---------- NZ-O01 Papel-Maré ----------
def papel(t):
    img = vgrad(hx("#f7e8c9"), hx("#f2a65a")).convert("RGBA")
    d = ImageDraw.Draw(img)
    sx, sy = 150 + 40*t, 300 - 70*t
    glow(img, sx, sy, 190, (255, 214, 140), 150)
    d = ImageDraw.Draw(img)
    d.ellipse([sx-62, sy-62, sx+62, sy+62], fill=hx("#fff3d6"))
    d.ellipse([sx-52, sy-52, sx+52, sy+52], fill=hx("#ffd98a"))
    layers = [("#e8906f", 430, 16, 0.20), ("#d1495b", 520, 22, 0.38),
              ("#9c4a6e", 615, 26, 0.58), ("#30638e", 705, 30, 0.80),
              ("#173f5f", 800, 34, 1.05), ("#0d2733", 890, 38, 1.40)]
    for li, (col, base, amp, par) in enumerate(layers):
        pan = -70*par*t
        pts = []
        for x in range(-40, W+41, 8):
            y = base + amp*math.sin((x+pan*2.2)*0.011 + li*1.7 + t*2.2*(0.4+par)) \
                + 5*math.sin(x*0.11 + li*9)  # borda rasgada
            pts.append((x, y))
        shadow = [(x+7, y+11) for x, y in pts] + [(W+40, H), (-40, H)]
        d.polygon(shadow, fill=(60, 25, 30, 95))
        d.polygon(pts + [(W+40, H), (-40, H)], fill=hx(col))
        d.line(pts, fill=mix(hx(col), (255, 255, 255), 0.55), width=3)
        if li >= 2:  # árvores de papel recortado
            for k in range(7):
                tx = (k*97 + li*53 + pan) % (W+80) - 40
                ty = base + amp*math.sin((tx+pan*2.2)*0.011 + li*1.7 + t*2.2*(0.4+par)) - 4
                s = 12 + li*7
                d.rectangle([tx-2, ty-s, tx+2, ty], fill=hx(col))
                d.ellipse([tx-s*0.62, ty-s*2.1, tx+s*0.62, ty-s*0.75], fill=hx(col))
    # pássaro articulado atravessando planos
    bx, by = -60 + (W+160)*t, 330 - 90*math.sin(t*math.pi) + 12*math.sin(t*22)
    flap = math.sin(t*math.pi*10)
    d.polygon([(bx, by), (bx-46, by-16-30*flap), (bx-12, by+8)], fill=hx("#173f5f"))
    d.polygon([(bx+8, by), (bx+52, by-20-32*flap), (bx+16, by+9)], fill=hx("#30638e"))
    d.ellipse([bx-17, by-10, bx+25, by+13], fill=hx("#0d2733"))
    d.polygon([(bx+23, by-3), (bx+42, by+2), (bx+23, by+7)], fill=hx("#f2a65a"))
    d.ellipse([bx+9, by-7, bx+16, by], fill=(255, 255, 255))
    d.line([W+10, 700, 400, 790], fill=hx("#0d2733"), width=17)
    d.line([455, 755, 405, 700], fill=hx("#0d2733"), width=10)
    for k in range(9):
        lx, ly = 520-k*17, 712+k*11+8*math.sin(k*2.1+t*3)
        d.ellipse([lx-20, ly-11, lx+20, ly+11], fill=hx("#173f5f"))
    for k in range(26):  # partículas de papel
        px = (k*83 + t*140*(0.5+k % 3*0.4)) % W
        py = (k*149 + 60*math.sin(t*4+k)) % H
        d.rectangle([px, py, px+5, py+3], fill=(255, 244, 214, 150))
    return img

# ---------- NZ-O02 Vitral Respirante ----------
def vitral(t):
    img = vgrad(hx("#1a1230"), hx("#070a18")).convert("RGBA")
    breathe = 0.82 + 0.18*math.sin(t*math.pi*1.5)
    glow(img, W/2, 400, 330, (150, 80, 220), int(110*breathe))
    d = ImageDraw.Draw(img)
    # feixes volumétricos
    for k, (x0, col) in enumerate([(150, (255, 183, 3)), (270, (255, 143, 163)), (390, (33, 158, 188))]):
        sway = 26*math.sin(t*2+k*2)
        d.polygon([(x0, 560), (x0+70, 560), (x0+150+sway, H), (x0-30+sway, H)],
                  fill=col+(int(52*breathe),))
    # arco ogival quebrado (máscara)
    mask = Image.new("L", (W, H), 0); md = ImageDraw.Draw(mask)
    md.polygon([(95, 880), (95, 330), (170, 150), (270, 78), (370, 150), (445, 330), (445, 880)], fill=255)
    glass = Image.new("RGBA", (W, H), (0, 0, 0, 0)); gd = ImageDraw.Draw(glass)
    cols = ["#7b2d8b", "#c9184a", "#ff8fa3", "#ffb703", "#219ebc", "#4361ee", "#80ffdb", "#f72585"]
    r2 = random.Random(7)
    pts = {}
    for gy in range(9):
        for gx in range(7):
            pts[(gx, gy)] = (70+gx*68 + r2.uniform(-13, 13), 60+gy*105 + r2.uniform(-15, 15))
    for gy in range(8):
        for gx in range(6):
            quad = [pts[(gx, gy)], pts[(gx+1, gy)], pts[(gx+1, gy+1)], pts[(gx, gy+1)]]
            cx, cy = sum(p[0] for p in quad)/4, sum(p[1] for p in quad)/4
            dist = math.hypot(cx-W/2, cy-420)/380
            base = hx(cols[(gx*3+gy*5) % len(cols)])
            shimmer = 0.82 + 0.30*math.sin(t*5 + gx*1.3 + gy*2.1)
            c = tuple(min(255, int(v*shimmer*breathe)) for v in mix(base, hx("#ffd98a"), max(0, 0.55-dist)))
            gd.polygon(quad, fill=c+(255,), outline=(16, 14, 26, 255), width=7)
    # flor central girando
    cx, cy = W/2, 420
    for k in range(8):
        ang = t*0.9 + k*math.pi/4
        px, py = cx+88*math.cos(ang), cy+88*math.sin(ang)
        petal = Image.new("RGBA", (110, 64), (0, 0, 0, 0))
        ImageDraw.Draw(petal).ellipse([4, 8, 106, 56], fill=hx(cols[k % 8])+(235,),
                                       outline=(16, 14, 26, 255), width=6)
        petal = petal.rotate(-math.degrees(ang), expand=True, resample=Image.BICUBIC)
        glass.alpha_composite(petal, (int(px-petal.width/2), int(py-petal.height/2)))
    gd = ImageDraw.Draw(glass)
    gd.ellipse([cx-46, cy-46, cx+46, cy+46], fill=hx("#ffb703"), outline=(16, 14, 26), width=7)
    gd.ellipse([cx-20, cy-20, cx+20, cy+20], fill=hx("#fff3d6"))
    img.paste(glass, (0, 0), Image.composite(mask, Image.new("L", (W, H), 0), mask))
    d = ImageDraw.Draw(img)
    d.line([(95, 880), (95, 330), (170, 150), (270, 78), (370, 150), (445, 330), (445, 880)],
           fill=hx("#3a3550"), width=22, joint="curve")
    d.line([(95, 880), (95, 330), (170, 150), (270, 78), (370, 150), (445, 330), (445, 880)],
           fill=hx("#5a5478"), width=5, joint="curve")
    # cáusticas no chão + poeira dourada
    for k in range(14):
        px = 60 + (k*71 + 40*math.sin(t*3+k)) % 420
        py = 892 + (k*37) % 56
        d.ellipse([px, py, px+52, py+13], fill=hx(cols[k % 8])+(int(80*breathe),))
    for k in range(40):
        px = (k*67 + 18*math.sin(t*2+k*1.7)) % W
        py = (k*113 - t*120) % H
        d.ellipse([px, py, px+3, py+3], fill=(255, 222, 150, 170))
    return img

# ---------- NZ-O03 Argila Cinematográfica ----------
def argila(t):
    tq = math.floor(t*36)/36.0  # 12fps stop-motion dentro de 30fps
    jx, jy = random.Random(int(tq*36)).uniform(-1.6, 1.6), random.Random(int(tq*36)+9).uniform(-1.2, 1.2)
    img = vgrad(hx("#ffe8d6"), hx("#ffb4a2")).convert("RGBA")
    d = ImageDraw.Draw(img)
    glow(img, 430, 190, 170, (255, 220, 170), 130)
    d = ImageDraw.Draw(img)
    sx, sy = 430+jx, 190+jy
    for k in range(12):  # raios de argila amassada
        a = k*math.pi/6 + tq*0.4
        d.line([sx+58*math.cos(a), sy+58*math.sin(a), sx+86*math.cos(a), sy+86*math.sin(a)],
               fill=hx("#e9c46a"), width=13)
    d.ellipse([sx-56, sy-56, sx+56, sy+56], fill=hx("#f4d35e"))
    for cx, cy, s in [(120, 210, 1.0), (330, 130, 0.7)]:  # nuvens-blob
        cx += -46*tq + jx
        for dx, dy, r in [(-52, 8, 34), (0, -12, 46), (54, 8, 36), (0, 14, 42)]:
            d.ellipse([cx+dx*s-r*s, cy+dy*s-r*s, cx+dx*s+r*s, cy+dy*s+r*s], fill=(255, 250, 244))
    hills = [("#84a98c", 560, 0.35), ("#52796f", 680, 0.65), ("#354f52", 820, 1.1)]
    for col, base, par in hills:
        pan = -90*par*tq
        pts = [(x, base + 46*math.sin((x+pan)*0.008 + base)) for x in range(-20, W+21, 10)]
        d.polygon(pts + [(W+20, H), (-20, H)], fill=hx(col))
        for k in range(60):  # grão/impressão digital
            gx = (k*89 + pan) % W; gy = base + 30 + (k*53) % 130
            d.arc([gx, gy, gx+16, gy+10], 0, 180, fill=mix(hx(col), (255, 255, 255), 0.22), width=2)
    tx = 78 - 30*tq
    d.polygon([(tx-17, 800), (tx-7, 640), (tx+9, 640), (tx+19, 800)], fill=hx("#8a5a44"))
    for dx, dy, r in [(-58, 596, 52), (0, 548, 66), (58, 596, 52), (0, 612, 58)]:
        d.ellipse([tx+dx-r, dy-r, tx+dx+r, dy+r], fill=hx("#52796f"))
        d.arc([tx+dx-r+12, dy-8, tx+dx+r-12, dy+22], 0, 180, fill=hx("#84a98c"), width=4)
    for k in range(8):
        ax, ay = tx-62+(k*37) % 124, 552+(k*43) % 96
        d.ellipse([ax-9, ay-9, ax+9, ay+9], fill=hx("#e76f51"))
    for k in range(5):
        mx, my = 400+k*31-40*tq, 862+(k % 2)*22
        d.rectangle([mx-6, my, mx+6, my+24], fill=hx("#ffe8d6"))
        d.pieslice([mx-24, my-24, mx+24, my+14], 180, 360, fill=hx("#c1666b"))
        d.ellipse([mx-13, my-16, mx-4, my-8], fill=(255, 250, 244))
    for k in range(7):
        stx, sty = 60+k*72-60*tq, 884+(k % 3)*24
        d.ellipse([stx-24, sty-8, stx+24, sty+9], fill=hx("#9a8f98"))
    # personagem articulado caminhando (contato com o chão)
    px = 90 + 340*tq
    ground = 820 + 46*math.sin((px-99*tq)*0.008 + 820) - 6
    step = math.sin(tq*math.pi*8)
    bob = abs(math.cos(tq*math.pi*8))*7
    py = ground - 118 - bob + jy
    d.ellipse([px-52, ground-12, px+52, ground+12], fill=(20, 40, 40, 110))  # sombra de contato
    for sgn, ph in [(-1, step), (1, -step)]:  # pernas/pés
        fx, fy = px + sgn*24 + ph*22, ground - max(0, ph)*16
        d.line([px+sgn*18, py+62, fx, fy-8], fill=hx("#6d6875"), width=17)
        d.ellipse([fx-19, fy-13, fx+21, fy+7], fill=hx("#e5989b"))
    for sgn, ph in [(-1, -step), (1, step)]:  # braços
        hx2, hy2 = px + sgn*66, py+38 + ph*20
        d.line([px+sgn*34, py+8, hx2, hy2], fill=hx("#e5989b"), width=16)
        d.ellipse([hx2-13, hy2-13, hx2+13, hy2+13], fill=hx("#ffb4a2"))
    d.ellipse([px-46, py-16, px+46, py+76], fill=hx("#e5989b"))  # corpo
    d.ellipse([px-46, py+34, px+46, py+76], fill=hx("#c97b84"))   # barriga/sombra
    d.ellipse([px-40, py-84, px+40, py-8], fill=hx("#ffb4a2"))    # cabeça
    d.ellipse([px-40, py-84, px+40, py-52], fill=hx("#6d6875"))   # cabelo de argila
    blink = 2 if (tq*3 % 1) > 0.92 else 7
    for ex in (-16, 16):
        d.ellipse([px+ex-7, py-48-blink, px+ex+7, py-48+blink], fill=(40, 32, 40))
    d.arc([px-15, py-42, px+15, py-18], 15, 165, fill=(120, 60, 70), width=5)
    for k in range(16):  # flores em primeiro plano
        fx = (k*79 - 130*tq) % (W+40) - 20; fy = 905 + (k*29) % 44
        d.line([fx, fy+26, fx, fy], fill=hx("#52796f"), width=5)
        for a in range(5):
            ang = a*math.pi*2/5
            d.ellipse([fx+11*math.cos(ang)-8, fy+11*math.sin(ang)-8,
                       fx+11*math.cos(ang)+8, fy+11*math.sin(ang)+8], fill=hx("#ffd166"))
        d.ellipse([fx-6, fy-6, fx+6, fy+6], fill=hx("#e76f51"))
    return img

# ---------- NZ-O04 Neon de Chuva ----------
def neon(t):
    img = vgrad(hx("#0b1026"), hx("#1b2a4a")).convert("RGBA")
    d = ImageDraw.Draw(img)
    signs = []
    for side in (-1, 1):  # prédios em perspectiva
        for k in range(4):
            depth = k/4
            x_edge = W/2 + side*(70 + depth*330) + side*26*t
            bw, top = 118-depth*30, 90 + depth*230
            col = mix(hx("#131c38"), hx("#05070f"), depth)
            x0 = x_edge if side > 0 else x_edge-bw
            d.rectangle([x0, top, x0+bw, 700-depth*60], fill=col)
            for wy in range(7):
                for wx in range(3):
                    if (k*7+wy*3+wx) % 3:
                        lit = hx("#ffd98a") if (wy+wx) % 3 else hx("#9adcff")
                        wxp = x0+12+wx*(bw-24)/2
                        d.rectangle([wxp, top+18+wy*62, wxp+17, top+44+wy*62], fill=lit+(210,))
            signs.append((x0+bw/2, top+150+k*38, ["#ff2e88", "#00e5ff", "#ffe74c", "#7b2ff7"][(k+(side>0)) % 4], k))
    for cx, cy, col, k in signs:  # letreiros geométricos (sem marca/texto)
        glow(img, cx, cy, 74, hx(col), 105)
    d = ImageDraw.Draw(img)
    for cx, cy, col, k in signs:
        flick = 0.75 + 0.25*math.sin(t*26+k*7) if k == 1 else 1.0
        c = tuple(int(v*flick) for v in hx(col))
        if k % 2:
            d.ellipse([cx-27, cy-27, cx+27, cy+27], outline=c, width=7)
            d.ellipse([cx-8, cy-8, cx+8, cy+8], fill=c)
        else:
            d.rounded_rectangle([cx-15, cy-58, cx+15, cy+58], 14, outline=c, width=7)
            d.line([cx, cy-38, cx, cy+38], fill=c, width=6)
    # rua molhada + reflexos
    d.polygon([(30, H), (150, 648), (390, 648), (510, H)], fill=hx("#0d1730"))
    refl = Image.new("RGBA", (W, H), (0, 0, 0, 0)); rd = ImageDraw.Draw(refl)
    for cx, cy, col, k in signs:
        rx = W/2 + (cx-W/2)*0.72
        for s in range(16):
            yy = 665 + s*18
            wob = 7*math.sin(t*9+s*1.4+k)
            rd.line([rx-20+wob, yy, rx+20+wob, yy], fill=hx(col)+(150-s*7,), width=7)
    img.alpha_composite(refl.filter(ImageFilter.GaussianBlur(4)))
    d = ImageDraw.Draw(img)
    for k in range(9):  # poças com ondulação
        px, py = 70+(k*113) % 400, 730+(k*67) % 200
        for rr in range(3):
            rad = ((t*46 + k*19 + rr*15) % 45)
            d.ellipse([px-rad, py-rad*0.3, px+rad, py+rad*0.3],
                      outline=(160, 220, 255, max(0, 130-int(rad*2.6))), width=2)
    # silhueta com guarda-chuva, rim light
    px, ground = W/2 + 24*math.sin(t*2), 838
    step = math.sin(t*math.pi*6); bob = abs(math.cos(t*math.pi*6))*6
    py = ground-150-bob
    d.ellipse([px-58, ground-11, px+58, ground+13], fill=(0, 0, 0, 130))
    for sgn, ph in [(-1, step), (1, -step)]:
        fx, fy = px+sgn*20+ph*24, ground-max(0, ph)*15
        d.line([px+sgn*14, py+92, fx, fy], fill=(8, 10, 22), width=19)
        d.line([px+sgn*14+4, py+92, fx+4, fy], fill=hx("#00e5ff")+(120,), width=3)
    d.polygon([(px-34, py+98), (px-26, py+6), (px+26, py+6), (px+34, py+98)], fill=(8, 10, 22))
    d.line([px+27, py+10, px+33, py+96], fill=hx("#ff2e88"), width=4)
    d.ellipse([px-21, py-40, px+21, py+4], fill=(8, 10, 22))
    d.arc([px-21, py-40, px+21, py+4], -70, 60, fill=hx("#ff2e88"), width=4)
    d.line([px+30, py+40, px+44, py-58], fill=(30, 34, 54), width=6)  # cabo
    d.pieslice([px-128, py-138, px+148, py+8], 180, 360, fill=(12, 14, 34))
    d.arc([px-128, py-138, px+148, py+8], 180, 360, fill=hx("#00e5ff"), width=5)
    for k in range(-2, 3):
        d.line([px+10, py-136, px+10+k*56, py-66], fill=(40, 60, 110), width=3)
    for k in range(110):  # chuva
        rx = (k*61 + t*260) % (W+80) - 40
        ry = (k*97 + t*900) % H
        d.line([rx, ry, rx-7, ry+26], fill=(180, 225, 255, 105), width=2)
    for k in range(12):  # bokeh primeiro plano
        bx, by = (k*131) % W, (k*197 + 30*math.sin(t*2+k)) % H
        r = 14 + (k % 4)*10
        d.ellipse([bx-r, by-r, bx+r, by+r], outline=hx(["#ff2e88", "#00e5ff", "#ffe74c"][k % 3])+(38,), width=3)
    return img

STYLES = [("NZ-O01-papel-mare", papel), ("NZ-O02-vitral-respirante", vitral),
          ("NZ-O03-argila-cinematografica", argila), ("NZ-O04-neon-chuva", neon)]

def main():
    OUT.mkdir(exist_ok=True)
    posters = []
    for name, fn in STYLES:
        poster = post(fn(0.45), 1)
        poster.save(OUT / f"{name}.png"); posters.append((name, poster))
        proc = subprocess.Popen(
            ["ffmpeg", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
             "-r", str(FPS), "-i", "-", "-an", "-c:v", "libx264", "-pix_fmt", "yuv420p",
             "-crf", "18", "-preset", "medium", "-movflags", "+faststart",
             str(OUT / f"{name}.mp4")], stdin=subprocess.PIPE, stderr=subprocess.DEVNULL)
        for f in range(int(FPS*DUR)):
            proc.stdin.write(post(fn(f/(FPS*DUR-1)), f).tobytes())
        proc.stdin.close(); proc.wait()
        print(name, "ok")
    # contact sheet 4 demos + rótulos
    cw, ch, lab = 360, 640, 54
    sheet = Image.new("RGB", (cw*4, ch+lab), (16, 16, 22))
    sd = ImageDraw.Draw(sheet)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 21)
        small = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 16)
    except Exception:
        font = small = ImageFont.load_default()
    titles = ["NZ-O01 Papel-Maré", "NZ-O02 Vitral Respirante",
              "NZ-O03 Argila Cine.", "NZ-O04 Neon de Chuva"]
    for i, ((name, poster), title) in enumerate(zip(posters, titles)):
        sheet.paste(poster.resize((cw, ch)), (i*cw, 0))
        sd.text((i*cw+14, ch+8), title, fill=(255, 255, 255), font=font)
        sd.text((i*cw+14, ch+33), "demo 540x960 · 3s · 30fps", fill=(170, 175, 190), font=small)
    sheet.save(OUT / "contact-sheet.png")
    print("contact-sheet ok")

if __name__ == "__main__":
    main()
