#!/usr/bin/env python3
"""NZ mel v4 — equilibrada entre v2 (rica/exuberante) e v3 (limpa/simples).
Rica mas limpa: 3 planos com parallax, gradientes, favo/pedra/dunas/colmeia
moderados, poucas partículas, câmera suave, fade curto, abelha articulada
(listras clipadas, asas translúcidas em overlay), pote cerâmico com volume.
Legenda limpa SEM caixa/faixa: stroke + keyword amarela, zona inferior
reservada (elementos terminam ~1540, legenda ~1610-1760 sobre o chão).
Transparências sempre via overlay + alpha_composite (ImageDraw RGBA fura).
Não postar."""
import json, math, os, random, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
sys.path.insert(0, os.path.expanduser("~/workspace/nz-engine"))
from nzengine.audio import synth_music, write_wav, SR

W, H, FPS = 1080, 1920, 60
PW, PH, OX, OY = 1200, 2080, 60, 80          # placas maiores p/ câmera
FB = "/usr/share/fonts/truetype/noto/NotoSans-Black.ttf"
FBo = "/usr/share/fonts/truetype/noto/NotoSans-Bold.ttf"
def font(s, b=True): return ImageFont.truetype(FB if b else FBo, int(s))
def C(h, a=255):
    h = h.lstrip('#'); return tuple(int(h[i:i+2], 16) for i in (0, 2, 4)) + (a,)
def lerp(a, b, t): return a + (b - a) * t
def clamp(x, a=0, b=1): return max(a, min(b, x))
def smooth(t): t = clamp(t); return t * t * (3 - 2 * t)
def mix(c1, c2, t): return tuple(int(lerp(c1[i], c2[i], t)) for i in range(3))

def vgrad(w, h, stops):
    """stops: [(pos0..1,(r,g,b)),...] -> RGBA image w x h"""
    ys = np.linspace(0, 1, h); a = np.zeros((h, 3), np.float32)
    for (p0, c0), (p1, c1) in zip(stops, stops[1:]):
        m = (ys >= p0) & (ys <= p1); tt = np.clip((ys[m] - p0) / max(p1 - p0, 1e-6), 0, 1)
        for i in range(3): a[m, i] = c0[i] + (c1[i] - c0[i]) * tt
    a[ys < stops[0][0]] = stops[0][1]; a[ys > stops[-1][0]] = stops[-1][1]
    return Image.fromarray(np.repeat(a[:, None, :], w, 1).astype(np.uint8)).convert('RGBA')

def hgrad(w, h, stops):
    return vgrad(h, w, stops).rotate(-90, expand=True).resize((w, h))

def overlay(base, draw_fn, blur=0, box=None):
    if box is None:
        ov = Image.new('RGBA', base.size, (0, 0, 0, 0))
        draw_fn(ImageDraw.Draw(ov))
        if blur: ov = ov.filter(ImageFilter.GaussianBlur(blur))
        base.alpha_composite(ov)
    else:
        x0, y0, x1, y1 = [int(v) for v in box]
        ov = Image.new('RGBA', (x1-x0, y1-y0), (0, 0, 0, 0))
        draw_fn(ImageDraw.Draw(ov), x0, y0)
        if blur: ov = ov.filter(ImageFilter.GaussianBlur(blur))
        base.alpha_composite(ov, (x0, y0))

# helpers p/ placas (coords da cena 1080x1920 -> placa)
def bx(b): return [b[0]+OX, b[1]+OY, b[2]+OX, b[3]+OY]
def pt(p): return (p[0]+OX, p[1]+OY)
def pts(ps): return [pt(p) for p in ps]

_BEE_BODY_GRAD = hgrad(880, 980, [(0.24, (196, 128, 14)), (0.42, (250, 190, 32)),
                                   (0.58, (246, 172, 24)), (0.76, (178, 108, 10))])
_BEE_HEAD_GRAD = hgrad(880, 980, [(0.26, (238, 176, 40)), (0.45, (255, 217, 77)),
                                   (0.62, (250, 196, 52)), (0.75, (226, 158, 30))])
# ---------------------------------------------------------------- abelha
def bee_sprite(t, expr='happy', pose='present'):
    S = 880, 980
    img = Image.new('RGBA', S, (0, 0, 0, 0))
    cx = 440
    # asas translúcidas (overlay, atrás do corpo) — batem rápido
    flap = math.sin(t * 26)
    for sg in (-1, 1):
        wing = Image.new('RGBA', (460, 300), (0, 0, 0, 0))
        wd = ImageDraw.Draw(wing)
        wd.ellipse([30, 60, 430, 240], fill=(215, 238, 255, 82), outline=(255, 255, 255, 150), width=6)
        wd.line([60, 150, 400, 130], fill=(255, 255, 255, 90), width=5)
        wd.line([90, 185, 360, 195], fill=(255, 255, 255, 60), width=4)
        wing = wing.rotate(sg * (40 + 15 * flap), resample=Image.BILINEAR, expand=True)
        img.alpha_composite(wing, (int(cx + sg * 40 - wing.width/2 + sg*150), 205))
    d = ImageDraw.Draw(img)
    dark = C('#3a281a')
    # pernas articuladas (3 pares, 2 segmentos) atrás/abaixo do corpo
    for sg in (-1, 1):
        for k, yy in enumerate((640, 730, 805)):
            sway = math.sin(t * 3.2 + k * 1.3 + (0 if sg < 0 else 2.0)) * 14
            hip = (cx + sg * 158, yy); knee = (cx + sg * 226, yy + 48 + sway * 0.4)
            foot = (cx + sg * 212 + sway, yy + 118)
            d.line([hip, knee, foot], fill=dark, width=24, joint='curve')
            d.ellipse([knee[0]-15, knee[1]-15, knee[0]+15, knee[1]+15], fill=dark)
            d.ellipse([foot[0]-17, foot[1]-13, foot[0]+17, foot[1]+13], fill=dark)
    # ferrão
    d.polygon([(cx-42, 845), (cx+42, 845), (cx, 945)], fill=dark)
    # corpo com gradiente horizontal clipado na elipse
    body_box = [cx-205, 430, cx+205, 880]
    mask = Image.new('L', S, 0); ImageDraw.Draw(mask).ellipse(body_box, fill=255)
    grad = _BEE_BODY_GRAD
    img.paste(grad, (0, 0), mask)
    # listras CLIPADAS ao corpo (overlay mascarado)
    stripes = Image.new('RGBA', S, (0, 0, 0, 0)); sd = ImageDraw.Draw(stripes)
    for yy, hh in ((585, 62), (695, 66), (800, 60)):
        sd.rounded_rectangle([cx-215, yy, cx+215, yy+hh], 30, fill=(52, 36, 22, 255))
    stripes.putalpha(Image.composite(stripes.split()[3], Image.new('L', S, 0), mask))
    img.alpha_composite(stripes)
    # brilho suave do corpo
    overlay(img, lambda od, x0, y0: od.ellipse([cx-150-x0, 470-y0, cx-40-x0, 760-y0], fill=(255, 240, 190, 66)), blur=26, box=(cx-190, 430, cx, 800))
    d = ImageDraw.Draw(img)
    # braços por pose (articulados: ombro-cotovelo-mão)
    wave = math.sin(t * 7) * 26
    arms = {
        'present': [(-1, (cx-300, 600), (cx-385, 520)), (1, (cx+300, 600), (cx+385, 520))],
        'point':   [(-1, (cx-295, 640), (cx-370, 600)), (1, (cx+310, 545), (cx+415, 500))],
        'wave':    [(-1, (cx-295, 640), (cx-370, 600)), (1, (cx+285, 480), (cx+360+wave, 350))],
        'celebrate': [(-1, (cx-290, 470), (cx-375+wave*0.5, 330)), (1, (cx+290, 470), (cx+375-wave*0.5, 330))],
        'shrug':   [(-1, (cx-300, 560), (cx-390, 470)), (1, (cx+300, 560), (cx+390, 470))],
    }[pose]
    for sg, elbow, hand in arms:
        shoulder = (cx + sg * 175, 565)
        d.line([shoulder, elbow, hand], fill=dark, width=30, joint='curve')
        d.ellipse([elbow[0]-17, elbow[1]-17, elbow[0]+17, elbow[1]+17], fill=dark)
        d.ellipse([hand[0]-30, hand[1]-30, hand[0]+30, hand[1]+30], fill=C('#f6b81e'))
    # cabeça com volume
    head_box = [cx-185, 130, cx+185, 500]
    hmask = Image.new('L', S, 0); ImageDraw.Draw(hmask).ellipse(head_box, fill=255)
    hgrad_img = _BEE_HEAD_GRAD
    img.paste(hgrad_img, (0, 0), hmask)
    overlay(img, lambda od, x0, y0: od.ellipse([cx-140-x0, 165-y0, cx-20-x0, 330-y0], fill=(255, 250, 215, 80)), blur=24, box=(cx-180, 125, cx+20, 370))
    # bochechas (overlay)
    for sg in (-1, 1):
        overlay(img, lambda od, x0, y0, sg=sg: od.ellipse(
            [cx+sg*118-42-x0, 345-y0, cx+sg*118+42-x0, 400-y0], fill=(255, 138, 105, 105)),
            blur=8, box=(cx+sg*118-58, 330, cx+sg*118+58, 415))
    d = ImageDraw.Draw(img)
    # antenas curvas + pontas
    for sg in (-1, 1):
        sway = math.sin(t * 3.6 + sg) * 10
        p0 = (cx + sg * 70, 155); p1 = (cx + sg * 120, 70); p2 = (cx + sg * 175 + sway, 55)
        d.line([p0, p1, p2], fill=dark, width=17, joint='curve')
        d.ellipse([p2[0]-27, p2[1]-27, p2[0]+27, p2[1]+27], fill=dark)
        d.ellipse([p2[0]-10, p2[1]-14, p2[0]+4, p2[1]-2], fill=(255, 230, 170, 255))
    # tufo
    for dx, lean in ((-38, -22), (0, 0), (38, 22)):
        d.line([(cx+dx, 142), (cx+dx+lean, 92)], fill=dark, width=15)
    # olhos
    blink = 0.12 if (t % 3.6) < 0.11 else 1.0
    look = {'wow': (0, -6), 'determined': (10, 0)}.get(expr, (0, 2))
    for sg in (-1, 1):
        ex, ey = cx + sg * 82, 300
        if expr == 'wink' and sg > 0:
            d.arc([ex-42, ey-30, ex+42, ey+34], 15, 165, fill=dark, width=13); continue
        eh = (58 if expr == 'wow' else 52) * blink
        d.ellipse([ex-44, ey-eh, ex+44, ey+eh], fill=(255, 255, 255, 255))
        if blink > 0.5:
            d.ellipse([ex-27+look[0], ey-34+look[1], ex+27+look[0], ey+34+look[1]], fill=C('#4a2c14'))
            d.ellipse([ex-16+look[0], ey-24+look[1], ex+16+look[0], ey+24+look[1]], fill=C('#1d1208'))
            d.ellipse([ex-4+look[0], ey-26+look[1], ex+14+look[0], ey-8+look[1]], fill=(255, 255, 255, 255))
            d.ellipse([ex-18+look[0], ey+8+look[1], ex-6+look[0], ey+20+look[1]], fill=(255, 255, 255, 200))
    # sobrancelhas
    for sg in (-1, 1):
        if expr == 'determined':
            d.line([(cx+sg*128, 218), (cx+sg*42, 248)], fill=dark, width=15)
        elif expr == 'wow':
            d.arc([cx+sg*82-46, 205, cx+sg*82+46, 262], 200, 340, fill=dark, width=13)
        else:
            d.arc([cx+sg*82-44, 218, cx+sg*82+44, 270], 205, 335, fill=dark, width=12)
    # boca
    if expr == 'wow':
        d.ellipse([cx-30, 392, cx+30, 462], fill=C('#7a3b1e'))
        d.ellipse([cx-19, 428, cx+19, 458], fill=C('#e87a6a'))
    elif expr in ('happy', 'wink', 'proud'):
        mouth = [(cx+58*math.cos(math.radians(a)), 398+52*math.sin(math.radians(a)))
                 for a in range(8, 173, 8)]
        d.polygon(mouth, fill=C('#7a3b1e'))
        tongue = [(cx+34*math.cos(math.radians(a)), 424+26*math.sin(math.radians(a)))
                  for a in range(10, 171, 10)]
        d.polygon(tongue, fill=C('#e87a6a'))
    else:
        d.arc([cx-46, 372, cx+46, 448], 18, 162, fill=C('#7a3b1e'), width=14)
    return img

_bee_cache = {}
def paste_bee(img, x, y, s, t, expr='happy', pose='present', flip=False):
    """(x,y)=centro; s=1 -> ~500px de altura. Bob suave."""
    h = int(500 * s)
    key = (expr, pose, flip, round(t*30), h)
    sp = _bee_cache.get(key)
    if sp is None:
        if len(_bee_cache) > 4: _bee_cache.clear()
        sp = bee_sprite(round(t*30)/30, expr, pose)
        if flip: sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
        w = int(h * sp.width / sp.height)
        sp = sp.resize((w, h), Image.LANCZOS)
        _bee_cache[key] = sp
    w = sp.width
    bob = math.sin(t * 2.3) * 9 * s
    img.alpha_composite(sp, (int(x - w/2), int(y - h/2 + bob)))

# ---------------------------------------------------------------- pote
_jar_cache = {}
_jar_resize = {}
def jar_sprite(label=''):
    if label in _jar_cache: return _jar_cache[label]
    S = (760, 920); cx = 380
    img = Image.new('RGBA', S, (0, 0, 0, 0))
    # sombra de contato (overlay borrado)
    overlay(img, lambda od: od.ellipse([cx-300, 822, cx+300, 892], fill=(20, 10, 4, 120)), blur=18)
    # perfil do corpo (meia-largura por y)
    prof = [(215, 168), (260, 205), (340, 262), (460, 302), (600, 298), (720, 258), (810, 205), (845, 190)]
    def half(y):
        for (y0, w0), (y1, w1) in zip(prof, prof[1:]):
            if y0 <= y <= y1: return lerp(w0, w1, smooth((y-y0)/(y1-y0)))
        return prof[-1][1]
    ys = list(range(215, 846, 14))
    shape = [(cx-half(y), y) for y in ys] + [(cx+half(y), y) for y in reversed(ys)]
    mask = Image.new('L', S, 0); ImageDraw.Draw(mask).polygon(shape, fill=255)
    grad = hgrad(S[0], S[1], [(0.08, (96, 54, 24)), (0.30, (168, 102, 48)),
                               (0.47, (196, 128, 64)), (0.66, (150, 88, 40)), (0.92, (84, 46, 20))])
    img.paste(grad, (0, 0), mask)
    # bandas + faixa decorativa clipadas
    deco = Image.new('RGBA', S, (0, 0, 0, 0)); dd = ImageDraw.Draw(deco)
    for yy in (330, 640, 668):
        dd.line([(cx-half(yy), yy), (cx+half(yy), yy)], fill=(255, 214, 150, 90), width=6)
    for k in range(-4, 5):
        dx = cx + k * 62
        dd.polygon([(dx, 478), (dx+17, 500), (dx, 522), (dx-17, 500)], outline=(255, 217, 120, 165), width=5)
    dd.line([(cx-half(452), 452), (cx+half(452), 452)], fill=(255, 217, 120, 120), width=5)
    dd.line([(cx-half(548), 548), (cx+half(548), 548)], fill=(255, 217, 120, 120), width=5)
    # rachadura sutil
    dd.line([(cx+150, 560), (cx+128, 625), (cx+152, 685)], fill=(60, 34, 16, 110), width=5)
    deco.putalpha(Image.composite(deco.split()[3], Image.new('L', S, 0), mask))
    img.alpha_composite(deco)
    # brilho lateral (overlay borrado, clipado)
    shine = Image.new('RGBA', S, (0, 0, 0, 0))
    ImageDraw.Draw(shine).rounded_rectangle([cx-205, 300, cx-120, 760], 42, fill=(255, 226, 175, 74))
    shine = shine.filter(ImageFilter.GaussianBlur(20))
    shine.putalpha(Image.composite(shine.split()[3], Image.new('L', S, 0), mask))
    img.alpha_composite(shine)
    d = ImageDraw.Draw(img)
    # boca / aro + mel
    d.ellipse([cx-192, 168, cx+192, 258], fill=C('#6e3f1c'))
    d.ellipse([cx-192, 168, cx+192, 258], outline=C('#4c2a10'), width=7)
    honey = vgrad(340, 74, [(0, (255, 196, 64)), (1, (232, 148, 22))])
    hmask = Image.new('L', (340, 74), 0); ImageDraw.Draw(hmask).ellipse([0, 0, 340, 74], fill=255)
    img.paste(honey, (cx-170, 182), hmask)
    overlay(img, lambda od: od.ellipse([cx-120, 192, cx-30, 216], fill=(255, 244, 200, 150)), blur=7)
    d = ImageDraw.Draw(img)
    # mel escorrendo (3 fios, comprimentos variados)
    for dx, ln, wd in ((-108, 150, 34), (-8, 215, 40), (102, 118, 32)):
        d.rounded_rectangle([cx+dx-wd//2, 228, cx+dx+wd//2, 228+ln], wd//2, fill=C('#f2a81c'))
        d.ellipse([cx+dx-wd//2-4, 228+ln-16, cx+dx+wd//2+4, 228+ln+22], fill=C('#f2a81c'))
        d.line([(cx+dx-wd//4, 245), (cx+dx-wd//4, 228+ln-24)], fill=(255, 224, 150, 255), width=7)
    # rótulo limpo
    if label:
        f = font(64); tw = d.textlength(label, font=f)
        box = [cx-tw/2-42, 700, cx+tw/2+42, 796]
        overlay(img, lambda od: od.rounded_rectangle(
            [box[0]+4, box[1]+7, box[2]+4, box[3]+7], 46, fill=(30, 16, 6, 90)), blur=6)
        d = ImageDraw.Draw(img)
        d.rounded_rectangle(box, 46, fill=C('#f7e3b8'), outline=C('#8a5426'), width=6)
        d.text((cx, 748), label, font=f, fill=C('#5a3410'), anchor='mm')
    _jar_cache[label] = img
    return img

def paste_jar(img, x, base_y, s, label=''):
    """base_y = chão onde o pote apoia; s=1 -> ~560px de altura."""
    h = int(560 * s)
    key = (label, h)
    sp = _jar_resize.get(key)
    if sp is None:
        if len(_jar_resize) > 10: _jar_resize.clear()
        base = jar_sprite(label)
        w = int(h * base.width / base.height)
        sp = base.resize((w, h), Image.LANCZOS)
        _jar_resize[key] = sp
    w = sp.width
    img.alpha_composite(sp, (int(x - w/2), int(base_y - h * 0.955)))

# ---------------------------------------------------------------- elementos
def hexpts(x, y, r):
    return [(x + r*math.cos(math.radians(60*k-30)), y + r*math.sin(math.radians(60*k-30))) for k in range(6)]

def honeycomb(img, x0, y0, cols, rows, r, alpha=255, seed=3, filled=True):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img, 'RGBA')
    ambers = [(232, 152, 34), (246, 184, 30), (214, 128, 26), (250, 200, 70), (198, 112, 22)]
    for row in range(rows):
        for col in range(cols):
            x = x0 + col * r * 1.74 + (r * 0.87 if row % 2 else 0)
            y = y0 + row * r * 1.52
            colr = rng.choice(ambers)
            if filled:
                d.polygon(hexpts(x, y, r-3), fill=colr+(alpha,), outline=(140, 82, 18, alpha), width=5)
                d.polygon(hexpts(x, y, (r-3)*0.62), fill=mix(colr, (255, 226, 150), 0.35)+(alpha,))
            else:
                d.polygon(hexpts(x, y, r-3), outline=colr+(alpha,), width=6)

def microbe(img, x, y, s, t, color, scared=1.0):
    sp = Image.new('RGBA', (320, 320), (0, 0, 0, 0)); d = ImageDraw.Draw(sp)
    cx = cy = 160
    spikes = []
    for k in range(28):
        ang = k * math.pi / 14; rr = 128 if k % 2 == 0 else 96
        spikes.append((cx + rr*math.cos(ang), cy + rr*math.sin(ang)))
    d.polygon(spikes, fill=C(color))
    d.ellipse([cx-92, cy-92, cx+92, cy+92], fill=C(color))
    overlay(sp, lambda od, x0, y0: od.ellipse([cx-70-x0, cy-78-y0, cx+5-x0, cy-15-y0], fill=(255, 255, 255, 70)), blur=12, box=(cx-95, cy-100, cx+30, cy+10))
    d = ImageDraw.Draw(sp)
    for dx, dy in ((-48, 38), (52, 30), (8, 66)):
        d.ellipse([cx+dx-13, cy+dy-13, cx+dx+13, cy+dy+13], fill=(0, 0, 0, 46))
    for sg in (-1, 1):
        ex = cx + sg * 38
        d.ellipse([ex-27, cy-52, ex+27, cy+2], fill=(255, 255, 255, 255))
        d.ellipse([ex-11, cy-40, ex+11, cy-18], fill=C('#221608'))
        d.line([(ex-26, cy-66), (ex+24, cy-52)], fill=C('#221608'), width=9)
    d.arc([cx-30, cy+18, cx+30, cy+62], 200, 340, fill=C('#221608'), width=9)  # boca preocupada
    sp = sp.rotate(math.sin(t*5)*7*scared, resample=Image.BILINEAR, expand=False)
    h = int(230*s); sp = sp.resize((h, h), Image.LANCZOS)
    img.alpha_composite(sp, (int(x-h/2), int(y-h/2)))

def torch(img, x, base_y, t, seed=0):
    d = ImageDraw.Draw(img)
    d.polygon([(x-16, base_y), (x+16, base_y), (x+9, base_y-250), (x-9, base_y-250)], fill=C('#4a2e18'))
    d.polygon([(x-44, base_y-245), (x+44, base_y-245), (x+26, base_y-330), (x-26, base_y-330)], fill=C('#6e4520'))
    flick = math.sin(t*11+seed)*7 + math.sin(t*23+seed*2)*4
    overlay(img, lambda od, x0, y0: od.ellipse([x-150-x0, base_y-560-y0, x+150-x0, base_y-260-y0],
                                       fill=(255, 170, 60, 62)), blur=42, box=(x-190, base_y-600, x+190, base_y-220))
    d = ImageDraw.Draw(img)
    for rr, col in ((74, '#f27d16'), (52, '#f7a81c'), (30, '#ffd94d')):
        top = base_y - 330 - rr*2.5 + flick*(rr/74)
        d.polygon([(x-rr*0.72, base_y-320), (x+rr*0.72, base_y-320),
                   (x+flick*0.7, top)], fill=C(col))
        d.ellipse([x-rr*0.72, base_y-320-rr*0.55, x+rr*0.72, base_y-320+rr*0.55], fill=C(col))

def particles(img, t, seed, n, color, ymax=1500, size=5, rise=14):
    rng = random.Random(seed)
    d = ImageDraw.Draw(img, 'RGBA')
    for k in range(n):
        x0, y0 = rng.uniform(40, W-40), rng.uniform(120, ymax)
        ph = rng.uniform(0, 6.28); sp = rng.uniform(0.5, 1.0)
        x = x0 + math.sin(t*0.7*sp+ph)*22
        y = y0 - ((t*rise*sp + ph*40) % 260)
        a = int(90 + 90*abs(math.sin(t*1.6+ph)))
        r = size*rng.uniform(0.6, 1.3)
        d.ellipse([x-r, y-r, x+r, y+r], fill=color+(a,))

def title(img, lines, y, size=104):
    d = ImageDraw.Draw(img)
    for i, (txt, col) in enumerate(lines):
        d.text((W/2, y + i*(size+16)), txt, font=font(size), fill=C(col), anchor='ma',
               stroke_width=7, stroke_fill=(38, 22, 12, 255))

def soft_cloud(img, x, y, s, alpha=200):
    overlay(img, lambda od: [od.ellipse([x+dx*s, y+dy*s, x+(dx+dw)*s, y+(dy+dh)*s],
                                        fill=(255, 244, 230, alpha))
                             for dx, dy, dw, dh in ((-150, 0, 300, 74), (-90, -42, 190, 84), (30, -30, 170, 76))],
            blur=int(10*s))

# ---------------------------------------------------------------- placas
def plate_bg(i):
    img = Image.new('RGBA', (PW, PH), (0, 0, 0, 255))
    pals = [
        [(0, (58, 40, 52)), (0.55, (43, 30, 44)), (1, (24, 17, 28))],
        [(0, (74, 48, 102)), (0.42, (198, 93, 59)), (0.72, (247, 183, 51)), (1, (122, 74, 36))],
        [(0, (18, 58, 77)), (0.6, (13, 42, 58)), (1, (9, 30, 42))],
        [(0, (44, 32, 80)), (0.6, (36, 24, 66)), (1, (22, 15, 44))],
        [(0, (94, 168, 216)), (0.55, (168, 216, 232)), (1, (223, 243, 228))],
        [(0, (20, 12, 48)), (0.6, (36, 24, 72)), (1, (26, 17, 54))],
        [(0, (122, 52, 92)), (0.45, (232, 106, 59)), (0.75, (255, 201, 60)), (1, (140, 84, 40))],
    ][i]
    img.alpha_composite(vgrad(PW, PH, pals))
    d = ImageDraw.Draw(img)
    if i == 0:  # parede de pedra da tumba
        for row in range(9):
            y = 60 + row*175
            d.line([(0, y), (PW, y)], fill=(255, 220, 180, 15), width=4)
            for col in range(4):
                x = col*320 + (160 if row % 2 else 0)
                d.line([(x, y), (x, y+175)], fill=(255, 220, 180, 12), width=4)
    if i in (1, 6):  # sol com halo
        sx, sy = (790, 430) if i == 1 else (540, 650)
        overlay(img, lambda od: od.ellipse(bx([sx-300, sy-300, sx+300, sy+300]),
                                           fill=(255, 214, 120, 80)), blur=60)
        d = ImageDraw.Draw(img)
        d.ellipse(bx([sx-104, sy-104, sx+104, sy+104]), fill=C('#ffe9b0'))
        d.ellipse(bx([sx-104, sy-104, sx+104, sy+104]), outline=(255, 255, 255, 120), width=5)
        for (x, y, s, a) in ((250, 300, 1.0, 150), (880, 210, 0.8, 130), (560, 150, 0.65, 110)):
            tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0)); soft_cloud(tmp, x, y, s, a)
            img.alpha_composite(tmp, (OX, OY))
    if i == 5:  # estrelas + lua
        rng = random.Random(5)
        ov = Image.new('RGBA', (PW, PH), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        for k in range(90):
            x, y = rng.uniform(0, PW), rng.uniform(0, 1250); r = rng.uniform(1.5, 4)
            od.ellipse([x-r, y-r, x+r, y+r], fill=(255, 255, 255, rng.randint(90, 220)))
        img.alpha_composite(ov); d = ImageDraw.Draw(img)
        overlay(img, lambda od: od.ellipse(bx([700, 130, 1010, 440]), fill=(220, 225, 255, 70)), blur=46)
        d = ImageDraw.Draw(img)
        d.ellipse(bx([782, 205, 942, 365]), fill=C('#f4f0ff'))
        for (x, y, r) in ((830, 255, 20), (885, 310, 14), (855, 335, 10)):
            d.ellipse(bx([x-r, y-r, x+r, y+r]), fill=(214, 208, 236, 255))
    if i == 4:
        d.ellipse(bx([96, 150, 256, 310]), fill=C('#fff3c4'))
        overlay(img, lambda od: od.ellipse(bx([40, 95, 315, 365]), fill=(255, 240, 180, 70)), blur=40)
        for (x, y, s, a) in ((640, 240, 1.0, 215), (300, 420, 0.75, 180), (930, 430, 0.7, 170)):
            tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0)); soft_cloud(tmp, x, y, s, a)
            img.alpha_composite(tmp, (OX, OY))
    return img

def dune(d, y, amp, color, phase=0):
    ps = []
    for x in range(-OX, W+OX+40, 40):
        ps.append((x, y + amp*math.sin((x+phase)/330.0) + amp*0.4*math.sin((x+phase)/140.0)))
    d.polygon(pts(ps + [(W+OX, H+OY), (-OX, H+OY)]), fill=C(color))

def plate_mid(i):
    img = Image.new('RGBA', (PW, PH), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if i == 0:
        # nicho em arco (fundo do pote) + chão de pedra
        d.rectangle(bx([300, 660, 880, 1440]), fill=(30, 20, 34, 255))
        d.pieslice(bx([300, 380, 880, 940]), 180, 360, fill=(30, 20, 34, 255))
        d.arc(bx([300, 380, 880, 940]), 180, 360, fill=(255, 214, 160, 110), width=9)
        d.line(pts([(300, 660), (300, 1440)]), fill=(255, 214, 160, 110), width=9)
        d.line(pts([(880, 660), (880, 1440)]), fill=(255, 214, 160, 110), width=9)
        d.arc(bx([348, 428, 832, 900]), 180, 360, fill=(255, 214, 160, 45), width=6)
        d.line(pts([(348, 664), (348, 1440)]), fill=(255, 214, 160, 45), width=6)
        d.line(pts([(832, 664), (832, 1440)]), fill=(255, 214, 160, 45), width=6)
        overlay(img, lambda od: od.ellipse(bx([390, 480, 790, 1150]), fill=(255, 190, 100, 42)), blur=55)
        d = ImageDraw.Draw(img)
        d.rectangle(bx([-OX, 1435, W+OX, H+OY]), fill=C('#33241f'))
        for k in range(7):
            x = 60 + k*165
            d.line(pts([(x, 1435), (x-90+k*28, H+OY)]), fill=(0, 0, 0, 70), width=6)
        for yy in (1560, 1720):
            d.line(pts([(-OX, yy), (W+OX, yy)]), fill=(0, 0, 0, 55), width=6)
        d.line(pts([(-OX, 1435), (W+OX, 1435)]), fill=(255, 214, 160, 70), width=6)
    elif i == 1:
        # pirâmides distantes + dunas em 2 camadas + chão
        d.polygon(pts([(30, 1240), (380, 700), (730, 1240)]), fill=C('#c98d4e'))
        d.polygon(pts([(380, 700), (730, 1240), (380, 1240)]), fill=C('#a8743a'))
        for k in range(1, 6):
            yy = 700 + k*90; half = (yy-700)*0.648
            d.line(pts([(380-half, yy), (380+half, yy)]), fill=(90, 58, 28, 60), width=5)
        d.polygon(pts([(640, 1260), (900, 880), (1160, 1260)]), fill=C('#bd8143'))
        d.polygon(pts([(900, 880), (1160, 1260), (900, 1260)]), fill=C('#9c6832'))
        dune(d, 1300, 42, '#d9a05b', 120)
        dune(d, 1420, 34, '#b97e38', 420)
        d.rectangle(bx([-OX, 1500, W+OX, H+OY]), fill=C('#a06a2e'))
        overlay(img, lambda od: od.rectangle(bx([-OX, 1500, W+OX, H+OY]), fill=(60, 32, 10, 60)))
        # palmeira única, moderada (direita)
        d = ImageDraw.Draw(img)
        d.line(pts([(1045, 1500), (1025, 1180), (990, 955)]), fill=C('#7a4a26'), width=28, joint='curve')
        for ang in (-160, -115, -70, -25, 15):
            ex = 990 + 175*math.cos(math.radians(ang)); ey = 955 + 125*math.sin(math.radians(ang)) + 48
            mid = (990 + 100*math.cos(math.radians(ang)), 955 + 80*math.sin(math.radians(ang)) - 32)
            d.line(pts([(990, 955), mid, (ex, ey)]), fill=C('#3e7d44'), width=16, joint='curve')
        for dx in (-26, 22):
            d.ellipse(bx([990+dx-24, 955, 990+dx+24, 1003]), fill=C('#8a5426'))
    elif i == 2:
        honeycomb(img, OX+150, OY+215, 5, 3, 88, alpha=215, seed=4)
        d = ImageDraw.Draw(img)
        d.rectangle(bx([-OX, 1460, W+OX, H+OY]), fill=C('#0a2a3a'))
        d.line(pts([(-OX, 1460), (W+OX, 1460)]), fill=(120, 220, 255, 60), width=6)
    elif i == 3:
        honeycomb(img, OX+185, OY+1255, 4, 2, 82, alpha=120, seed=12, filled=False)
        d = ImageDraw.Draw(img)
        d.rectangle(bx([-OX, 1450, W+OX, H+OY]), fill=C('#241640'))
        d.line(pts([(-OX, 1450), (W+OX, 1450)]), fill=(180, 160, 255, 55), width=6)
    elif i == 4:
        dune(d, 1170, 62, '#5da864', 200)
        dune(d, 1340, 44, '#3f8a4c', 560)
        dune(d, 1468, 24, '#2e6b3a', 900)
        d = ImageDraw.Draw(img)
        # galho com folhas moderadas
        d.line(pts([(-OX, 470), (420, 415), (W+OX, 350)]), fill=C('#7a4a26'), width=36, joint='curve')
        d.line(pts([(300, 430), (430, 320)]), fill=C('#7a4a26'), width=20)
        rng = random.Random(8)
        ov = Image.new('RGBA', (PW, PH), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
        for cx_ in range(-30, W+60, 145):
            for k in range(4):
                x = cx_ + rng.uniform(-52, 52)
                y = 455 - x*0.105 + rng.uniform(-46, 26); r = rng.uniform(24, 42)
                col = rng.choice([(74, 158, 92), (58, 138, 78), (96, 178, 104)])
                od.ellipse([x+OX-r, y+OY-r*0.72, x+OX+r, y+OY+r*0.72], fill=col+(228,))
        img.alpha_composite(ov)
        # poucas flores no chão (5), longe da legenda
        d = ImageDraw.Draw(img)
        for (x, col, y) in ((120, '#ff8fb0', 1506), (262, '#ffffff', 1532), (880, '#ffd94d', 1514), (988, '#ff8fb0', 1540), (748, '#ffffff', 1498)):
            d.line(pts([(x, y+34), (x, y)]), fill=C('#2e6b3a'), width=7)
            for k in range(5):
                a = k*math.tau/5
                d.ellipse(bx([x+17*math.cos(a)-14, y+17*math.sin(a)-14,
                              x+17*math.cos(a)+14, y+17*math.sin(a)+14]), fill=C(col))
            d.ellipse(bx([x-10, y-10, x+10, y+10]), fill=C('#f2a81c'))
    elif i == 5:
        d.polygon(pts([(-60, 1330), (300, 1010), (660, 1330)]), fill=C('#2c1c46'))
        d.polygon(pts([(520, 1345), (820, 1080), (1120, 1345)]), fill=C('#241640'))
        d.rectangle(bx([-OX, 1420, W+OX, H+OY]), fill=C('#1d1236'))
        d.line(pts([(-OX, 1420), (W+OX, 1420)]), fill=(255, 217, 120, 60), width=6)
    elif i == 6:
        d = ImageDraw.Draw(img)
        dune(d, 1310, 40, '#a85f33', 300)
        d.rectangle(bx([-OX, 1445, W+OX, H+OY]), fill=C('#7c4522'))
        d.line(pts([(-OX, 1445), (W+OX, 1445)]), fill=(255, 220, 170, 60), width=6)
    return img

_BG = [plate_bg(i) for i in range(7)]
_MID = [plate_mid(i) for i in range(7)]

_plate_cache = {}
def crop_plate(plate, zoom, panx, pany, depth):
    key = (id(plate), round(zoom/0.0025), round(panx/4), round(pany/4), depth)
    hit = _plate_cache.get(key)
    if hit is not None: return hit.copy()
    z = 1 + (zoom - 1) * depth
    cw, ch = W / z, H / z
    cx, cy = PW/2 + panx * depth, PH/2 + pany * depth
    box = (cx - cw/2, cy - ch/2, cx + cw/2, cy + ch/2)
    out = plate.crop(box).resize((W, H), Image.BILINEAR)
    if len(_plate_cache) > 6: _plate_cache.clear()
    _plate_cache[key] = out
    return out.copy()

# ---------------------------------------------------------------- cenas fg
CAM = [  # zoom0,zoom1,panx0,panx1,pany0,pany1
    (1.00, 1.055, 0, 0, 6, -8),
    (1.045, 1.00, -26, 26, 0, 0),
    (1.00, 1.05, 0, -14, 8, -6),
    (1.02, 1.06, 18, -18, 0, -8),
    (1.05, 1.00, 24, -24, -4, 4),
    (1.00, 1.045, 0, 0, 14, -10),
    (1.055, 1.005, -16, 16, -6, 4),
]

def scene_fg(i, t, lt, p, panx, pany, zoom, img=None):
    if img is None: img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    def X(x): return x + panx
    def Y(y): return y + pany
    if i == 0:
        title(img, [('MEL DE', '#ffffff'), ('3.000 ANOS?!', '#ffd147')], 118, 108)
        torch(img, X(128), 1470, t, 0); torch(img, X(952), 1470, t, 3)
        paste_jar(img, X(625), 1472, 1.18*zoom, '3000')
        enter = smooth(lt/0.7)
        paste_bee(img, X(lerp(90, 300, enter)), Y(845), 1.12*zoom, t, 'wow', 'point')
        particles(img, t, 21, 18, (255, 207, 122), 1450, 4, 10)
    elif i == 1:
        paste_jar(img, X(330), 1505, 0.95*zoom, 'EGITO')
        enter = smooth(lt/0.7)
        paste_bee(img, X(lerp(1010, 672, enter)), Y(880), 1.14*zoom, t, 'proud', 'present')
        particles(img, t, 22, 16, (255, 233, 168), 1400, 4, 12)
    elif i == 2:
        # gota grande com volume
        gx, gy = X(425), Y(885)
        drop = Image.new('RGBA', (560, 700), (0, 0, 0, 0))
        mask = Image.new('L', (560, 700), 0); md = ImageDraw.Draw(mask)
        md.polygon([(280, 18), (478, 380), (82, 380)], fill=255)
        md.ellipse([72, 270, 488, 686], fill=255)
        grad = vgrad(560, 700, [(0, (140, 216, 248)), (0.55, (62, 164, 226)), (1, (34, 118, 196))])
        drop.paste(grad, (0, 0), mask)
        overlay(drop, lambda od: od.ellipse([150, 330, 235, 545], fill=(255, 255, 255, 130)), blur=16)
        overlay(drop, lambda od: od.ellipse([330, 560, 440, 650], fill=(190, 235, 255, 80)), blur=18)
        img.alpha_composite(drop, (int(gx-280), int(gy-350)))
        d = ImageDraw.Draw(img)
        # medidor limpo
        d.text((X(470), Y(1288)), 'ÁGUA LIVRE', font=font(56), fill=(255, 255, 255, 255),
               anchor='ma', stroke_width=5, stroke_fill=(10, 40, 58, 255))
        bx0, bx1, by = X(190), X(750), Y(1372)
        d.rounded_rectangle([bx0, by, bx1, by+58], 29, fill=(255, 255, 255, 52))
        frac = lerp(0.85, 0.17, smooth((lt-0.8)/2.6))
        d.rounded_rectangle([bx0, by, bx0+(bx1-bx0)*frac, by+58], 29, fill=C('#54b9e8'))
        d.text((bx1+26, by+29), f'{int(frac*100)}%', font=font(52), fill=C('#bfeaff'), anchor='lm',
               stroke_width=5, stroke_fill=(10, 40, 58, 255))
        # micróbios fugindo
        for (sx, sy, dx, dy, at, col, s) in ((700, 700, 470, -260, 1.7, '#7ac74f', 0.85),
                                             (215, 1120, -430, 130, 2.3, '#c77ac7', 0.66)):
            fp = smooth((lt-at)/1.1)
            microbe(img, X(sx+dx*fp), Y(sy+dy*fp), s*zoom, t, col)
        paste_bee(img, X(830), Y(1010), 1.02*zoom, t, 'determined', 'point', flip=True)
        particles(img, t, 23, 15, (191, 234, 255), 1400, 5, 20)
    elif i == 3:
        d.text((W/2, 205), 'ÁCIDO + ANTISSÉPTICO', font=font(62), fill=(255, 255, 255, 255),
               anchor='ma', stroke_width=6, stroke_fill=(30, 18, 58, 255))
        paste_jar(img, X(545), 1462, 1.08*zoom, 'pH 4')
        # escudo: 2 anéis + bolhas subindo (overlay)
        cx, cy = X(545), Y(1015)
        pulse = 1 + 0.018*math.sin(t*2.6)
        od = ImageDraw.Draw(img, 'RGBA')
        for r, a, wd in ((392, 165, 7), (342, 95, 5)):
            od.ellipse([cx-r*pulse, cy-r*pulse, cx+r*pulse, cy+r*pulse],
                       outline=(150, 220, 255, a), width=wd)
        rng = random.Random(31)
        for k in range(14):
            ang = rng.uniform(0, math.tau); rr = rng.uniform(300, 385)
            bx_ = cx + rr*math.cos(ang); by_ = cy + rr*math.sin(ang) - (t*36+k*53) % 130
            r = rng.uniform(7, 17)
            od.ellipse([bx_-r, by_-r, bx_+r, by_+r], outline=(190, 235, 255, 190), width=4)
            od.ellipse([bx_-r*0.4, by_-r*0.5, bx_-r*0.05, by_-r*0.15], fill=(255, 255, 255, 190))
        for (sx, sy, dx, dy, at, col, s) in ((905, 600, 420, -300, 1.0, '#7ac74f', 0.8),
                                             (180, 1210, -420, 90, 1.6, '#ff8a5c', 0.64)):
            fp = smooth((lt-at)/1.0)
            microbe(img, X(sx+dx*fp), Y(sy+dy*fp), s*zoom, t, col)
        paste_bee(img, X(235), Y(520), 0.78*zoom, t, 'wow', 'shrug')
        particles(img, t, 24, 13, (191, 234, 255), 1400, 5, 18)
    elif i == 4:
        # colmeia pendurada (balança leve)
        sway = math.sin(t*1.4)*7
        hx, hy = X(585+sway), Y(760)
        d.line([(hx, Y(408)), (hx, hy-255)], fill=C('#7a4a26'), width=14)
        hive = Image.new('RGBA', (520, 640), (0, 0, 0, 0))
        prof = [(30, 60), (110, 165), (230, 222), (360, 232), (480, 192), (575, 105), (618, 30)]
        def half(y):
            for (y0, w0), (y1, w1) in zip(prof, prof[1:]):
                if y0 <= y <= y1: return lerp(w0, w1, smooth((y-y0)/(y1-y0)))
            return prof[-1][1]
        ys = list(range(30, 619, 8))
        hw = [half(y) for y in ys]
        hw = [sum(hw[max(0,k-2):k+3])/len(hw[max(0,k-2):k+3]) for k in range(len(hw))]
        shape = [(260-h, y) for h, y in zip(hw, ys)] + [(260+h, y) for h, y in zip(reversed(hw), reversed(ys))]
        mask = Image.new('L', (520, 640), 0); ImageDraw.Draw(mask).polygon(shape, fill=255)
        grad = hgrad(520, 640, [(0.05, (196, 128, 34)), (0.38, (246, 184, 62)),
                                 (0.62, (232, 168, 50)), (0.95, (176, 108, 28))])
        hive.paste(grad, (0, 0), mask)
        bands = Image.new('RGBA', (520, 640), (0, 0, 0, 0)); bd = ImageDraw.Draw(bands)
        for yy in (150, 245, 340, 435, 520):
            bd.line([(260-half(yy), yy), (260+half(yy), yy)], fill=(150, 92, 26, 150), width=11)
        bands.putalpha(Image.composite(bands.split()[3], Image.new('L', (520, 640), 0), mask))
        hive.alpha_composite(bands)
        overlay(hive, lambda od: od.ellipse([120, 90, 215, 430], fill=(255, 240, 190, 66)), blur=22)
        hd = ImageDraw.Draw(hive)
        hd.ellipse([205, 468, 315, 578], fill=C('#6e3f1c'))
        hd.ellipse([222, 485, 298, 561], fill=C('#3f240e'))
        img.alpha_composite(hive.resize((int(470*zoom), int(578*zoom)), Image.LANCZOS),
                            (int(hx-235*zoom), int(hy-289*zoom)))
        d = ImageDraw.Draw(img)
        # favo + selo de cera que fecha (escala)
        honeycomb(img, X(700), Y(1150), 3, 2, 74, alpha=235, seed=8)
        sp_ = smooth((lt-1.0)/0.9)
        if sp_ > 0:
            seal = Image.new('RGBA', (360, 360), (0, 0, 0, 0)); sdd = ImageDraw.Draw(seal)
            blob = []
            for k in range(36):
                a = k*math.tau/36; rr = 138 + 20*math.sin(a*5+1.2)
                blob.append((180+rr*math.cos(a), 180+rr*math.sin(a)))
            sdd.polygon(blob, fill=C('#f7e3b8'), outline=C('#d9b878'), width=7)
            sdd.ellipse([105, 105, 255, 255], outline=C('#c9a45c'), width=7)
            sdd.polygon(hexpts(180, 180, 46), outline=C('#c9a45c'), width=8)
            sz = int(300*zoom*(0.6+0.4*sp_))
            img.alpha_composite(seal.resize((sz, sz), Image.LANCZOS),
                                (int(X(790)-sz/2), int(Y(1235)-sz/2)))
            d = ImageDraw.Draw(img)
        d.text((X(790), Y(1408)), 'SELO DE CERA', font=font(54), fill=(255, 255, 255, 255),
               anchor='ma', stroke_width=6, stroke_fill=(30, 80, 44, 255))
        paste_bee(img, X(272), Y(1035), 1.08*zoom, t, 'happy', 'wave')
        particles(img, t, 25, 14, (255, 243, 176), 1350, 4, 12)
    elif i == 5:
        paste_bee(img, X(540), Y(520), 0.92*zoom, t, 'proud', 'celebrate')
        n = int(3000*smooth(p*1.15))
        d.text((W/2, Y(792)), f'{n:,}'.replace(',', '.'), font=font(148), fill=C('#ffd147'),
               anchor='ma', stroke_width=7, stroke_fill=(30, 18, 58, 255))
        d.text((W/2, Y(962)), 'ANOS DEPOIS...', font=font(60), fill=(255, 255, 255, 255),
               anchor='ma', stroke_width=5, stroke_fill=(30, 18, 58, 255))
        # linha do tempo com 4 potes
        lx0, lx1, ly = X(150), X(930), Y(1165)
        d.line([(lx0, ly), (lx1, ly)], fill=(255, 255, 255, 80), width=8)
        d.line([(lx0, ly), (lerp(lx0, lx1, smooth(p*1.15)), ly)], fill=C('#ffd147'), width=10)
        for k, lab in enumerate(('hoje', '100', '1000', '3000')):
            x = lerp(lx0, lx1, k/3)
            appear = smooth((p*1.15 - k/3)/0.12)
            if appear > 0:
                paste_jar(img, x, 1528, (0.56+0.12*k)*zoom*(0.7+0.3*appear), lab)
                d = ImageDraw.Draw(img)
                d.ellipse([x-13, ly-13, x+13, ly+13], fill=C('#ffd147'))
        particles(img, t, 26, 16, (255, 233, 168), 1300, 4, 8)
    else:
        title(img, [('VOCÊ', '#ffffff'), ('PROVARIA?', '#ffd147')], 272, 106)
        paste_jar(img, X(360), 1458, 1.08*zoom, 'PROVA?')
        paste_bee(img, X(770), Y(985), 1.12*zoom, t, 'wink', 'wave')
        # selo NZ discreto
        ap = smooth((lt-1.5)/0.6)
        if ap > 0:
            sx, sy, r = X(845), Y(1400), int(86*(0.7+0.3*ap))
            ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
            od.ellipse([sx-r, sy-r, sx+r, sy+r], fill=(58, 36, 18, int(235*ap)),
                       outline=(255, 209, 71, int(255*ap)), width=7)
            img.alpha_composite(ov); d = ImageDraw.Draw(img)
            d.text((sx, sy-34), 'NZ', font=font(64), fill=C('#ffd147'), anchor='mm')
            d.text((sx, sy+30), 'animações', font=font(30, b=False), fill=(255, 255, 255, 255), anchor='mm')
            d.text((sx, sy+r+34), '@nz.anims', font=font(36), fill=(255, 255, 255, 255), anchor='mm',
                   stroke_width=5, stroke_fill=(70, 36, 16, 255))
        particles(img, t, 27, 15, (255, 233, 168), 1400, 4, 10)
    return img

# ---------------------------------------------------------------- legenda
SPEC = json.load(open(os.path.expanduser('~/workspace/nz-engine/examples/mel.json')))
DURS = [s['duration'] for s in SPEC['scenes']]
STARTS = np.cumsum([0] + DURS[:-1]).tolist(); TOTAL = sum(DURS)

def caption_chunks():
    chunks = []
    for s, st in zip(SPEC['scenes'], STARTS):
        ws = s['caption']['words']; cur = []
        for w in ws:
            cur.append(w)
            dangling = w['text'].strip('.,!?…').lower() in ('com','de','e','a','o','em','um','uma','do','da','que')
            if (len(cur) >= 4 and not dangling) or w['text'][-1] in '.!?…':
                chunks.append((st+cur[0]['t0'], st+cur[-1]['t1'], list(cur))); cur = []
        if cur: chunks.append((st+cur[0]['t0'], st+cur[-1]['t1'], list(cur)))
    return chunks
CHUNKS = caption_chunks()

def draw_caption(img, t):
    cur = None
    for k, (s, e, ws) in enumerate(CHUNKS):
        nxt = CHUNKS[k+1][0] if k+1 < len(CHUNKS) else e + 0.4
        if s <= t < min(nxt, e + 0.45):
            cur = (s, ws); break
    if not cur: return
    s, ws = cur
    f = font(68)
    layer = Image.new('RGBA', (W, 230), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    widths = [d.textlength(w['text'] + ' ', font=f) for w in ws]
    x = (W - sum(widths)) / 2
    for w, wd in zip(ws, widths):
        col = C('#ffd147') if w.get('keyword') else (255, 255, 255, 255)
        d.text((x, 70), w['text'], font=f, fill=col,
               stroke_width=7, stroke_fill=(34, 20, 10, 255))
        x += wd
    prog = smooth((t-s)/0.14)
    if prog < 1:
        layer.putalpha(layer.split()[3].point(lambda a: int(a*prog)))
    img.alpha_composite(layer, (0, int(1595 + (1-prog)*14)))

# ---------------------------------------------------------------- frame
def frame(t):
    i = max(j for j, st in enumerate(STARTS) if t >= st)
    lt = t - STARTS[i]; p = clamp(lt / DURS[i])
    z0, z1, px0, px1, py0, py1 = CAM[i]
    e = smooth(p)
    zoom, panx, pany = lerp(z0, z1, e), lerp(px0, px1, e), lerp(py0, py1, e)
    img = crop_plate(_BG[i], zoom, panx, pany, 0.35)
    img.alpha_composite(crop_plate(_MID[i], zoom, panx, pany, 0.65))
    scene_fg(i, t, lt, p, panx, pany, zoom, img)
    # fade curto de entrada de cena (crossfade com a anterior)
    if i > 0 and lt < 0.28:
        prev = frame_no_caption(STARTS[i] - 1/FPS)
        img = Image.blend(prev, img, smooth(lt/0.28))
    draw_caption(img, t)
    return img.convert('RGB')

def frame_no_caption(t):
    i = max(j for j, st in enumerate(STARTS) if t >= st)
    lt = t - STARTS[i]; p = clamp(lt / DURS[i])
    z0, z1, px0, px1, py0, py1 = CAM[i]; e = smooth(p)
    zoom, panx, pany = lerp(z0, z1, e), lerp(px0, px1, e), lerp(py0, py1, e)
    img = crop_plate(_BG[i], zoom, panx, pany, 0.35)
    img.alpha_composite(crop_plate(_MID[i], zoom, panx, pany, 0.65))
    scene_fg(i, t, lt, p, panx, pany, zoom, img)
    return img

# ---------------------------------------------------------------- áudio
def load_audio(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1',
                                   '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype=np.float32).copy()

def build_audio(total, placements, seed=7):
    """Voz na frente; música bem abaixo (~-19dB) com ducking forte."""
    narr = np.zeros(int(total*SR), np.float32)
    for path, at in placements:
        a = load_audio(path); a = a / max(np.max(np.abs(a)), 1e-6) * 0.82
        st = int(at*SR); en = min(len(narr), st+len(a)); narr[st:en] += a[:en-st]
    music = synth_music(total, seed=seed).astype(np.float32)
    music /= max(np.max(np.abs(music)), 1e-6)
    pad = (480 - len(narr) % 480) % 480
    env = np.pad(np.abs(narr), (0, pad)).reshape(-1, 480).max(1)
    env = np.convolve(env, np.ones(31)/31, 'same')
    duck = 1 - 0.78*np.clip(env*2.2, 0, 1)
    duck = np.repeat(duck, 480)[:len(music)]
    if len(duck) < len(music): duck = np.pad(duck, (0, len(music)-len(duck)), constant_values=1)
    music = music * duck[:, None] * 0.075
    mix = np.tanh((np.stack([narr, narr], 1) + music) * 1.02) * 0.94
    vm = np.sqrt(np.mean(narr[narr != 0]**2))
    mm = np.sqrt(np.mean(music[np.abs(narr) > 0.05]**2))
    print('voz RMS', round(float(vm), 4), 'musica RMS sob voz', round(float(mm), 4),
          'diff dB', round(float(20*np.log10(vm/max(mm, 1e-9))), 1), flush=True)
    out = '/tmp/mel-v4-mix.wav'; write_wav(out, mix); return out

def _frame_bytes(i):
    return frame(i/FPS).tobytes()

def render():
    pl = [(os.path.expanduser(f'~/workspace/nz-engine/build/narr/line{i+1}_fast.mp3'),
           STARTS[i] + 0.14) for i in range(7)]
    audio = build_audio(TOTAL, pl)
    out = os.path.expanduser('~/workspace/your_files/nz-engine-prototipo-mel-v4.mp4')
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
           '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-i', audio,
           '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-preset', 'veryfast', '-threads', '1',
           '-crf', '16', '-maxrate', '16M', '-bufsize', '16M', '-g', '120',
           '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k',
           '-ar', '48000', '-shortest', '-movflags', '+faststart', out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(TOTAL * FPS)
    import multiprocessing as mp
    with mp.Pool(2) as pool:
        for i, raw in enumerate(pool.imap(_frame_bytes, range(n), chunksize=2)):
            p.stdin.write(raw)
            if i % 300 == 0: print(i, '/', n, flush=True)
    p.stdin.close(); p.wait(); print('OK', out, p.returncode)
    frame(1.15).save(out.replace('.mp4', '-capa.png'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-vf',
                    'fps=2,scale=216:384,tile=8x8:margin=4:padding=4', '-frames:v', '1',
                    out.replace('.mp4', '-contact-sheet.png')], check=False)

if __name__ == '__main__':
    if '--qa' in sys.argv:
        os.makedirs('/tmp/mel-v4-qa', exist_ok=True)
        for i, st in enumerate(STARTS):
            for frac in (0.45, 0.85):
                t = st + DURS[i]*frac
                frame(t).save(f'/tmp/mel-v4-qa/cena{i+1}-{frac}.png')
        print('qa stills ok')
    else:
        render()
