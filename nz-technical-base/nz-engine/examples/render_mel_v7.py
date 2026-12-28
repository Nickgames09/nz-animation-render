#!/usr/bin/env python3
"""NZ mel v7 — 9 microcenas, 9 cenários distintos, abelha protagonista deadpan,
progresso contável (segredos 0/3->3/3 + contador de anos), legenda grande
frase a frase com timestamps derivados da energia da voz (QA anti-travamento:
blocos monotônicos, sem repetição, duração máx. limitada), cortes secos no
ritmo da narração, callback do pote/bordão em cenário novo (museu), CTA
PROVO x PASSO. Equilibrada: rica mas limpa, sem exuberância.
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

def paste_subpixel(img, sp, x, y):
    """Composite RGBA at fractional coordinates (no 1px stepping/stutter)."""
    ix, iy = math.floor(x), math.floor(y); fx, fy = x - ix, y - iy
    if fx < 0.001 and fy < 0.001:
        img.alpha_composite(sp, (ix, iy)); return
    layer = sp.transform((sp.width + 2, sp.height + 2), Image.AFFINE,
                         (1, 0, -fx, 0, 1, -fy), resample=Image.BILINEAR)
    img.alpha_composite(layer, (ix, iy))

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
        'crossed': [(-1, (cx-210, 640), (cx+95, 700)), (1, (cx+210, 640), (cx-95, 735))],
        'hold':    [(-1, (cx-285, 620), (cx-330, 730)), (1, (cx+300, 545), (cx+400, 470))],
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
    blink = 0.12 if ((t + 1.7) % 3.6) < 0.11 else 1.0  # olhos abertos no frame 0 (capa)
    look = {'wow': (0, -6), 'determined': (10, 0), 'deadpan': (14, 4), 'smug': (-12, 2)}.get(expr, (0, 2))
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
    if expr in ('deadpan', 'smug'):
        for sg in (-1, 1):
            ex, ey = cx + sg * 82, 300
            lid = 30 if expr == 'deadpan' else 20
            d.pieslice([ex-46, ey-56, ex+46, ey+56], 180, 360, fill=C('#f2b83a'))
            d.rectangle([ex-46, ey-56, ex+46, ey-56+lid], fill=C('#f2b83a'))
            d.line([(ex-44, ey-56+lid), (ex+44, ey-56+lid)], fill=dark, width=10)
    # sobrancelhas
    for sg in (-1, 1):
        if expr == 'determined':
            d.line([(cx+sg*128, 218), (cx+sg*42, 248)], fill=dark, width=15)
        elif expr == 'wow':
            d.arc([cx+sg*82-46, 205, cx+sg*82+46, 262], 200, 340, fill=dark, width=13)
        elif expr == 'deadpan':
            yy = 232 if sg < 0 else 218
            d.line([(cx+sg*128, yy), (cx+sg*40, yy+4)], fill=dark, width=14)
        elif expr == 'smug':
            yy = 222 if sg < 0 else 240
            d.line([(cx+sg*128, yy+8), (cx+sg*42, yy)], fill=dark, width=14)
        else:
            d.arc([cx+sg*82-44, 218, cx+sg*82+44, 270], 205, 335, fill=dark, width=12)
    # boca
    if expr == 'deadpan':
        d.line([(cx-42, 424), (cx+46, 420)], fill=C('#7a3b1e'), width=15)
    elif expr == 'smug':
        d.arc([cx-52, 378, cx+58, 452], 25, 130, fill=C('#7a3b1e'), width=15)
    elif expr == 'wow':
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
    key = (expr, pose, flip, round(t*60), h)
    sp = _bee_cache.get(key)
    if sp is None:
        if len(_bee_cache) > 2: _bee_cache.clear()
        sp = bee_sprite(round(t*60)/30, expr, pose)
        if flip: sp = sp.transpose(Image.FLIP_LEFT_RIGHT)
        w = int(h * sp.width / sp.height)
        sp = sp.resize((w, h), Image.LANCZOS)
        _bee_cache[key] = sp
    w = sp.width
    bob = math.sin(t * 2.3) * 9 * s
    paste_subpixel(img, sp, x - w/2, y - h/2 + bob)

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
    paste_subpixel(img, sp, x - w/2, base_y - h * 0.955)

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
                # profundidade da célula: sombra interna embaixo + brilho no topo
                d.polygon(hexpts(x, y+5, r-3), fill=mix(colr, (90, 48, 8), 0.45)+(alpha,))
                d.polygon(hexpts(x, y, r-3), fill=colr+(alpha,), outline=(140, 82, 18, alpha), width=5)
                d.polygon(hexpts(x, y-3, (r-3)*0.62), fill=mix(colr, (255, 226, 150), 0.35)+(alpha,))
                top = hexpts(x, y, r-7)
                d.line([top[4], top[5], top[0]], fill=(255, 240, 190, int(alpha*0.55)), width=4)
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
    paste_subpixel(img, sp, x-h/2, y-h/2)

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

# ------------------------------------------------- textura/luz do cenário (v6)
def soft_ellipse(img, box, color, blur=30):
    overlay(img, lambda od: od.ellipse(bx(box), fill=color), blur=blur)

def speckle(img, seed, n, y0, y1, colors, rmax=4):
    """Textura fina determinística (pedra/areia/terra) — baixa opacidade."""
    rng = random.Random(seed)
    ov = Image.new('RGBA', (PW, PH), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
    for _ in range(n):
        x, y = rng.uniform(-OX, W+OX), rng.uniform(y0, y1)
        r = rng.uniform(1.2, rmax); c = rng.choice(colors)
        od.ellipse([x+OX-r, y+OY-r*0.6, x+OX+r, y+OY+r*0.6], fill=c)
    img.alpha_composite(ov)

def light_wash(img, color=(255, 226, 170, 34), from_left=True):
    """Luz direcional suave: gradiente horizontal que some p/ o lado oposto."""
    a = np.linspace(1, 0, PW, dtype=np.float32)
    if not from_left: a = a[::-1]
    arr = np.zeros((PH, PW, 4), np.uint8)
    arr[..., 0], arr[..., 1], arr[..., 2] = color[:3]
    arr[..., 3] = (a[None, :] * color[3]).astype(np.uint8)
    img.alpha_composite(Image.fromarray(arr))

def vignette(img, strength=52):
    yy, xx = np.mgrid[0:PH, 0:PW]
    d = np.sqrt(((xx-PW/2)/(PW*0.72))**2 + ((yy-PH*0.46)/(PH*0.62))**2)
    arr = np.zeros((PH, PW, 4), np.uint8)
    arr[..., 3] = (np.clip(d-0.55, 0, 1)**1.6 * strength).astype(np.uint8)
    img.alpha_composite(Image.fromarray(arr))

def ripples(img, seed, y0, y1, color, n=16, amp=7):
    """Ondulações de areia/água: curvas senoidais finas e espaçadas."""
    rng = random.Random(seed)
    d = ImageDraw.Draw(img, 'RGBA')
    for k in range(n):
        y = y0 + (y1-y0) * (k + rng.uniform(0.1, 0.9)) / n
        x_start = rng.uniform(-80, 260); length = rng.uniform(420, 900)
        ph = rng.uniform(0, 6.28)
        ps = [(x, y + amp*math.sin(x/150.0+ph)) for x in range(int(x_start), int(x_start+length), 36)]
        d.line(pts(ps), fill=color, width=4)

def contact_shadow(img, cx, cy, w, alpha=96, blur=16):
    soft_ellipse(img, [cx-w/2, cy-26, cx+w/2, cy+26], (12, 6, 2, alpha), blur)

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
        [(0, (122, 74, 22)), (0.55, (92, 54, 18)), (1, (58, 34, 14))],
        [(0, (26, 44, 54)), (0.6, (20, 34, 44)), (1, (13, 22, 30))],
    ][i]
    img.alpha_composite(vgrad(PW, PH, pals))
    d = ImageDraw.Draw(img)
    if i == 0:  # parede de pedra da tumba: blocos com tom variado + bisel
        rng = random.Random(10)
        for row in range(9):
            y = 60 + row*175
            for col in range(-1, 4):
                x = col*320 + (160 if row % 2 else 0)
                tone = rng.randint(-9, 11)
                d.rectangle([x+3, y+3, x+317, y+172],
                            fill=(58+tone, 40+int(tone*0.7), 52+int(tone*0.8), 90))
                d.line([(x+4, y+5), (x+316, y+5)], fill=(255, 220, 180, 26), width=4)
                d.line([(x+4, y+170), (x+316, y+170)], fill=(0, 0, 0, 46), width=5)
            d.line([(0, y), (PW, y)], fill=(10, 6, 10, 90), width=5)
            for col in range(4):
                x = col*320 + (160 if row % 2 else 0)
                d.line([(x, y), (x, y+175)], fill=(10, 6, 10, 70), width=5)
        speckle(img, 11, 420, -40, 1440, [(255, 220, 180, 20), (0, 0, 0, 34)], 3.4)
        # poças de luz quente das tochas na parede (laterais)
        soft_ellipse(img, [-190, 760, 330, 1420], (255, 166, 70, 44), 70)
        soft_ellipse(img, [750, 760, 1270, 1420], (255, 166, 70, 44), 70)
        d = ImageDraw.Draw(img)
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
        # névoa quente no horizonte + sombra suave sob as nuvens
        soft_ellipse(img, [-160, 980, W+160, 1330], (255, 196, 120, 40), 64)
        d = ImageDraw.Draw(img)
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
        # faixa suave da Via Láctea + brilho do horizonte
        overlay(img, lambda od: od.polygon(pts([(-80, 760), (520, -60), (760, -60), (180, 820)]),
                                           fill=(190, 200, 255, 20)), blur=52)
        soft_ellipse(img, [-140, 1180, W+140, 1460], (150, 130, 220, 30), 60)
        d = ImageDraw.Draw(img)
    if i == 8:  # museu: painéis da parede + feixe de luz do teto
        for x in (60, 360, 660):
            d.rounded_rectangle(bx([x, 150, x+250, 1120]), 18,
                                outline=(255, 236, 190, 14), width=5)
        d.rectangle(bx([-OX, 1300, W+OX, 1440]), fill=(10, 18, 24, 120))
        d.line(pts([(-OX, 1300), (W+OX, 1300)]), fill=(201, 164, 92, 70), width=6)
        overlay(img, lambda od: od.polygon(pts([(430, -OY), (650, -OY), (880, 1250), (200, 1250)]),
                                           fill=(255, 236, 190, 34)), blur=30)
        overlay(img, lambda od: od.polygon(pts([(485, -OY), (595, -OY), (760, 1250), (320, 1250)]),
                                           fill=(255, 244, 210, 26)), blur=36)
        d = ImageDraw.Draw(img)
    if i == 4:
        d.ellipse(bx([96, 150, 256, 310]), fill=C('#fff3c4'))
        overlay(img, lambda od: od.ellipse(bx([40, 95, 315, 365]), fill=(255, 240, 180, 70)), blur=40)
        for (x, y, s, a) in ((640, 240, 1.0, 215), (300, 420, 0.75, 180), (930, 430, 0.7, 170)):
            tmp = Image.new('RGBA', (W, H), (0, 0, 0, 0)); soft_cloud(tmp, x, y, s, a)
            img.alpha_composite(tmp, (OX, OY))
        # colinas distantes azuladas (plano de fundo) + sombra de nuvem
        dune(d, 1010, 46, '#7fb08a', 640)
        soft_ellipse(img, [430, 1060, 900, 1230], (30, 70, 44, 34), 46)
        d = ImageDraw.Draw(img)
    if i == 2:  # água: raios de luz diagonais + bolhas de fundo discretas
        for x0 in (120, 420, 720):
            overlay(img, lambda od, x0=x0: od.polygon(
                pts([(x0, -OY), (x0+150, -OY), (x0+430, 1500), (x0+250, 1500)]),
                fill=(170, 226, 255, 22)), blur=34)
        rng = random.Random(23); ov = Image.new('RGBA', (PW, PH), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for _ in range(26):
            x, y, r = rng.uniform(30, W-30), rng.uniform(560, 1420), rng.uniform(5, 15)
            od.ellipse([x+OX-r, y+OY-r, x+OX+r, y+OY+r], outline=(191, 234, 255, 66), width=3)
        img.alpha_composite(ov); d = ImageDraw.Draw(img)
    if i == 3:  # ácido: halo radial atrás do pote + hexágonos-fantasma ao fundo
        soft_ellipse(img, [90, 480, 990, 1400], (150, 120, 255, 40), 80)
        honeycomb(img, OX+60, OY+330, 6, 2, 78, alpha=17, seed=33, filled=False)
        d = ImageDraw.Draw(img)
    if i == 7:  # favo: brilho central quente + laterais em sombra (profundidade)
        soft_ellipse(img, [140, 300, 940, 1250], (255, 196, 90, 46), 84)
        light_wash(img, (40, 18, 2, 70), from_left=True)
        light_wash(img, (40, 18, 2, 70), from_left=False)
        d = ImageDraw.Draw(img)
    vignette(img, 46 if i in (0, 2, 3, 5, 7, 8) else 30)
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
        # v6: profundidade do nicho (laterais sombreadas), degrau e chão
        overlay(img, lambda od: od.polygon(pts([(300, 660), (392, 720), (392, 1440), (300, 1440)]),
                                           fill=(0, 0, 0, 74)), blur=10)
        overlay(img, lambda od: od.polygon(pts([(880, 660), (788, 720), (788, 1440), (880, 1440)]),
                                           fill=(0, 0, 0, 74)), blur=10)
        d = ImageDraw.Draw(img)
        d.polygon(pts([(268, 1478), (912, 1478), (880, 1435), (300, 1435)]), fill=C('#453029'))
        d.line(pts([(268, 1478), (912, 1478)]), fill=(255, 214, 160, 60), width=5)
        speckle(img, 12, 300, 1445, 1900, [(255, 220, 180, 16), (0, 0, 0, 40)], 3.6)
        soft_ellipse(img, [-120, 1400, 380, 1620], (255, 166, 70, 36), 46)
        soft_ellipse(img, [700, 1400, 1200, 1620], (255, 166, 70, 36), 46)
        contact_shadow(img, 650, 1484, 560, 110)
        contact_shadow(img, 285, 1470, 340, 70)
        d = ImageDraw.Draw(img)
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
        # v6: aresta iluminada das pirâmides, ondulação e textura da areia
        d.line(pts([(380, 700), (30, 1240)]), fill=(255, 230, 180, 110), width=6)
        d.line(pts([(900, 880), (640, 1260)]), fill=(255, 230, 180, 90), width=5)
        ripples(img, 14, 1330, 1490, (120, 76, 34, 66), n=9, amp=6)
        ripples(img, 15, 1520, 1860, (70, 42, 16, 44), n=12, amp=8)
        speckle(img, 16, 380, 1280, 1900, [(255, 236, 190, 26), (90, 56, 24, 40)], 3.2)
        # sombra longa da palmeira + contato do pote
        overlay(img, lambda od: od.polygon(pts([(1045, 1500), (760, 1585), (800, 1615), (1065, 1525)]),
                                           fill=(60, 34, 12, 62)), blur=12)
        contact_shadow(img, 330, 1512, 430, 100)
        d = ImageDraw.Draw(img)
    elif i == 2:
        # sombra do favo projetada + brilho úmido nas células
        soft_ellipse(img, [150, 250, 950, 760], (0, 10, 18, 88), 40)
        honeycomb(img, OX+150, OY+215, 5, 3, 88, alpha=215, seed=4)
        d = ImageDraw.Draw(img)
        d.rectangle(bx([-OX, 1460, W+OX, H+OY]), fill=C('#0a2a3a'))
        d.line(pts([(-OX, 1460), (W+OX, 1460)]), fill=(120, 220, 255, 60), width=6)
        # v6: cáusticas suaves no chão + reflexo da gota
        ripples(img, 24, 1490, 1880, (120, 220, 255, 40), n=13, amp=9)
        soft_ellipse(img, [190, 1440, 700, 1600], (84, 185, 232, 42), 42)
        contact_shadow(img, 835, 1468, 320, 56)
        d = ImageDraw.Draw(img)
    elif i == 3:
        honeycomb(img, OX+185, OY+1255, 4, 2, 82, alpha=120, seed=12, filled=False)
        d = ImageDraw.Draw(img)
        d.rectangle(bx([-OX, 1450, W+OX, H+OY]), fill=C('#241640'))
        d.line(pts([(-OX, 1450), (W+OX, 1450)]), fill=(180, 160, 255, 55), width=6)
        # v6: reflexo polido do pote no chão + sombra de contato
        soft_ellipse(img, [300, 1440, 800, 1620], (246, 184, 62, 34), 44)
        ripples(img, 34, 1500, 1860, (180, 160, 255, 30), n=10, amp=7)
        contact_shadow(img, 545, 1470, 500, 104)
        d = ImageDraw.Draw(img)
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
        # v6: árvores distantes, textura de grama e sombras de contato
        for (tx, ty, ts) in ((120, 1245, 0.9), (905, 1205, 1.1), (1010, 1280, 0.75)):
            d.rectangle(bx([tx-9*ts, ty, tx+9*ts, ty+95*ts]), fill=C('#5d3d20'))
            for dx, dy, r in ((0, -52, 62), (-46, -18, 44), (46, -18, 44)):
                d.ellipse(bx([tx+dx*ts-r*ts, ty+dy*ts-r*ts, tx+dx*ts+r*ts, ty+dy*ts+r*ts]),
                          fill=C('#35734a'))
            d.ellipse(bx([tx-38*ts, ty-105*ts, tx+6*ts, ty-58*ts]), fill=(120, 200, 130, 90))
        rng = random.Random(44); ov = Image.new('RGBA', (PW, PH), (0, 0, 0, 0))
        od = ImageDraw.Draw(ov)
        for _ in range(240):
            x, y = rng.uniform(-30, W+30), rng.uniform(1400, 1565)
            h = rng.uniform(16, 38); lean = rng.uniform(-7, 7)
            col = rng.choice([(24, 84, 40, 150), (64, 160, 84, 140), (110, 196, 110, 110)])
            od.line([x+OX, y+OY, x+lean+OX, y-h+OY], fill=col, width=4)
        img.alpha_composite(ov)
        speckle(img, 45, 220, 1470, 1900, [(20, 70, 34, 36), (150, 220, 150, 22)], 3.4)
        contact_shadow(img, 272, 1468, 360, 72)
        contact_shadow(img, 800, 1472, 380, 64)
        d = ImageDraw.Draw(img)
    elif i == 5:
        d.polygon(pts([(-60, 1330), (300, 1010), (660, 1330)]), fill=C('#38255e'))
        d.polygon(pts([(520, 1345), (820, 1080), (1120, 1345)]), fill=C('#2e1e4e'))
        d.rectangle(bx([-OX, 1420, W+OX, H+OY]), fill=C('#1d1236'))
        d.line(pts([(-OX, 1420), (W+OX, 1420)]), fill=(255, 217, 120, 60), width=6)
        # v6: rim light do luar nas montanhas, pinheiros distantes, chão
        d.line(pts([(300, 1010), (660, 1330)]), fill=(220, 225, 255, 90), width=6)
        d.line(pts([(820, 1080), (1120, 1345)]), fill=(220, 225, 255, 70), width=5)
        for (tx, ty, ts) in ((95, 1335, 1.0), (175, 1365, 0.75), (945, 1345, 0.95), (1020, 1375, 0.7)):
            for k in range(3):
                w_ = (52-k*13)*ts; yy = ty-k*44*ts
                d.polygon(pts([(tx-w_, yy), (tx+w_, yy), (tx, yy-66*ts)]), fill=C('#160d2c'))
            d.rectangle(bx([tx-6*ts, ty, tx+6*ts, ty+34*ts]), fill=C('#160d2c'))
        speckle(img, 54, 260, 1430, 1900, [(200, 190, 255, 20), (0, 0, 0, 44)], 3.2)
        for jx in (150, 410, 670, 930):
            contact_shadow(img, jx, 1536, 300, 78)
        d = ImageDraw.Draw(img)
    elif i == 7:
        # interior do favo: hexágonos grandes nas bordas, centro limpo p/ abelha
        # sombra projetada das fileiras de favo (profundidade)
        soft_ellipse(img, [-60, 300, W+60, 470], (30, 14, 2, 92), 34)
        honeycomb(img, OX-40, OY+90, 7, 2, 92, alpha=200, seed=41)
        honeycomb(img, OX-40, OY+1210, 7, 2, 92, alpha=200, seed=42)
        d = ImageDraw.Draw(img)
        d.rectangle(bx([-OX, 1470, W+OX, H+OY]), fill=C('#4a2c10'))
        d.line(pts([(-OX, 1470), (W+OX, 1470)]), fill=(255, 217, 120, 70), width=6)
        # v6: brilho de mel escorrendo + reflexo no chão + contato da abelha
        for dx, ln in ((180, 190), (540, 260), (900, 170)):
            overlay(img, lambda od, dx=dx, ln=ln: od.rounded_rectangle(
                bx([dx-13, 330, dx+13, 330+ln]), 13, fill=(255, 190, 70, 58)), blur=7)
        soft_ellipse(img, [230, 1460, 850, 1610], (255, 190, 70, 36), 42)
        contact_shadow(img, 540, 1478, 460, 86)
        d = ImageDraw.Draw(img)
    elif i == 8:
        # museu: parede com quadros simples + chão polido + pedestal
        for (x, y, w, h) in ((90, 300, 210, 270), (780, 300, 210, 270)):
            d.rounded_rectangle(bx([x, y, x+w, y+h]), 14, fill=(16, 28, 36, 255),
                                outline=(201, 164, 92, 255), width=8)
            d.polygon(pts([(x+28, y+h-34), (x+w//2, y+70), (x+w-28, y+h-34)]), fill=C('#8a6a34'))
            d.ellipse(bx([x+w-78, y+36, x+w-36, y+78]), fill=C('#e8d9a8'))
        d.rectangle(bx([-OX, 1440, W+OX, H+OY]), fill=C('#16242e'))
        d.line(pts([(-OX, 1440), (W+OX, 1440)]), fill=(255, 236, 190, 80), width=6)
        for k in range(5):
            x = 80 + k*230
            d.line(pts([(x, 1440), (x-60, H+OY)]), fill=(255, 255, 255, 22), width=5)
        # pedestal central
        d.polygon(pts([(330, 1440), (750, 1440), (712, 1180), (368, 1180)]), fill=C('#24343f'))
        d.rectangle(bx([340, 1148, 740, 1186]), fill=C('#31454f'))
        d.line(pts([(340, 1148), (740, 1148)]), fill=(255, 217, 120, 130), width=6)
        # v6: lateral sombreada do pedestal, poça de luz e reflexo no piso
        d.polygon(pts([(540, 1186), (712, 1180), (750, 1440), (540, 1440)]), fill=(8, 16, 22, 92))
        d.line(pts([(368, 1180), (330, 1440)]), fill=(255, 236, 190, 70), width=6)
        soft_ellipse(img, [170, 1400, 910, 1580], (255, 236, 190, 40), 44)
        for rx in (430, 540, 650):
            overlay(img, lambda od, rx=rx: od.polygon(
                pts([(rx-26, 1450), (rx+26, 1450), (rx+52, 1760), (rx-52, 1760)]),
                fill=(255, 236, 190, 20)), blur=16)
        contact_shadow(img, 540, 1452, 560, 104)
        contact_shadow(img, 255, 1448, 330, 66)
        # colunas laterais com sombra (enquadram sem competir)
        for cx_ in (-18, 1062):
            d.rectangle(bx([cx_, 120, cx_+72, 1440]), fill=(12, 22, 30, 150))
            d.line(pts([(cx_+72 if cx_ < 0 else cx_, 120), (cx_+72 if cx_ < 0 else cx_, 1440)]),
                   fill=(255, 236, 190, 46), width=5)
        d = ImageDraw.Draw(img)
    elif i == 6:
        d = ImageDraw.Draw(img)
        dune(d, 1225, 36, '#c47a44', 80)   # plano distante mais claro (névoa)
        dune(d, 1310, 40, '#a85f33', 300)
        # crista iluminada da duna
        crest = [(x, 1310 + 40*math.sin((x+300)/330.0) + 16*math.sin((x+300)/140.0))
                 for x in range(-OX, W+OX+40, 40)]
        d.line(pts(crest), fill=(255, 220, 170, 110), width=6)
        d.rectangle(bx([-OX, 1445, W+OX, H+OY]), fill=C('#7c4522'))
        d.line(pts([(-OX, 1445), (W+OX, 1445)]), fill=(255, 220, 170, 60), width=6)
        # v6: ondulação/textura da areia, sombras longas e contato
        ripples(img, 64, 1340, 1440, (80, 44, 20, 60), n=7, amp=6)
        ripples(img, 65, 1500, 1870, (48, 26, 10, 46), n=12, amp=8)
        speckle(img, 66, 340, 1260, 1900, [(255, 226, 180, 24), (70, 38, 16, 40)], 3.2)
        overlay(img, lambda od: od.polygon(pts([(345, 1458), (90, 1545), (130, 1572), (390, 1478)]),
                                           fill=(50, 26, 10, 66)), blur=12)
        contact_shadow(img, 345, 1466, 440, 100)
        contact_shadow(img, 775, 1458, 360, 70)
        # três pássaros distantes, discretos nas laterais
        d = ImageDraw.Draw(img)
        for (px, py, ps) in ((150, 640, 1.0), (225, 700, 0.75), (945, 610, 0.85)):
            d.arc(bx([px-30*ps, py-16*ps, px, py+16*ps]), 200, 340, fill=(70, 34, 40, 170), width=6)
            d.arc(bx([px, py-16*ps, px+30*ps, py+16*ps]), 200, 340, fill=(70, 34, 40, 170), width=6)
    return img

_BG = [plate_bg(i) for i in range(9)]
_MID = [plate_mid(i) for i in range(9)]
PLATE = [0, 7, 1, 2, 3, 4, 5, 8, 6]  # 9 microcenas, 9 cenários distintos

def crop_plate(plate, zoom, panx, pany, depth):
    """Subpixel camera: affine sampling every frame; no quantized cache
    (the v6 4px/0.0025 cache made the background hold then jump)."""
    z = 1 + (zoom - 1) * depth
    cw, ch = W / z, H / z
    cx, cy = PW/2 + panx * depth, PH/2 + pany * depth
    return plate.transform((W, H), Image.AFFINE,
        (cw / W, 0, cx - cw / 2, 0, ch / H, cy - ch / 2),
        resample=Image.BILINEAR)

# ---------------------------------------------------------------- cenas fg
CAM = [  # zoom0,zoom1,panx0,panx1,pany0,pany1 (punch-in por microcena)
    (1.06, 1.10, 0, 0, 4, -6),      # 1 gancho tumba (close)
    (1.10, 1.10, 0, 0, 0, 0),       # 2 pausa deadpan favo (quase parado)
    (1.045, 1.00, -26, 26, 0, 0),   # 3 egito
    (1.00, 1.05, 0, -14, 8, -6),    # 4 água
    (1.02, 1.06, 18, -18, 0, -8),   # 5 ácido
    (1.05, 1.00, 24, -24, -4, 4),   # 6 cera
    (1.00, 1.045, 0, 0, 14, -10),   # 7 milênios
    (1.08, 1.03, 14, -10, -4, 4),   # 8 museu callback
    (1.055, 1.005, -16, 16, -6, 4), # 9 CTA pôr do sol
]

def chip(img, cx, cy, text, scale=1.0, fg='#ffd147'):
    """Prop/contador legível: plaquinha limpa com pop de entrada."""
    f = font(int(52*scale)); d = ImageDraw.Draw(img)
    tw = d.textlength(text, font=f); w, h = tw + 64*scale, 92*scale
    overlay(img, lambda od: od.rounded_rectangle(
        [cx-w/2, cy-h/2+6, cx+w/2, cy+h/2+6], h/2, fill=(20, 12, 4, 110)), blur=6)
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([cx-w/2, cy-h/2, cx+w/2, cy+h/2], h/2,
                        fill=(38, 24, 14, 238), outline=C(fg), width=5)
    d.text((cx, cy+2), text, font=f, fill=C(fg), anchor='mm')


def scene_fg(i, t, lt, p, panx, pany, zoom, img=None):
    if img is None: img = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    def X(x): return x + panx
    def Y(y): return y + pany
    pop = 0.7 + 0.3*smooth(lt/0.22)   # pop do prop na entrada da microcena
    if i == 0:  # GANCHO imediato: pote gigante + abelha wow + contador
        title(img, [('MEL DE', '#ffffff'), ('3.000 ANOS?!', '#ffd147')], 138, 122)
        torch(img, X(128), 1470, t, 0); torch(img, X(952), 1470, t, 3)
        paste_jar(img, X(650), 1472, 1.30*zoom, '3000')
        paste_bee(img, X(285), Y(850), 1.22*zoom, t, 'wow', 'point')
        chip(img, X(540), Y(1512), 'AINDA DÁ PRA COMER?', 1.02)
        particles(img, t, 21, 14, (255, 207, 122), 1450, 4, 10)
    elif i == 1:  # PAUSA/REAÇÃO deadpan no favo: quase parado, braços cruzados
        paste_bee(img, X(540), Y(830), 1.34*zoom, t, 'deadpan', 'crossed')
        chip(img, X(540), Y(1408), 'CALMA. EU EXPLICO.', pop, fg='#ffffff')
        particles(img, t, 28, 8, (255, 217, 120), 1300, 4, 6)
    elif i == 2:  # EGITO
        paste_jar(img, X(330), 1505, 0.95*zoom, 'EGITO')
        enter = smooth(lt/0.6)
        paste_bee(img, X(lerp(1010, 672, enter)), Y(880), 1.14*zoom, t, 'proud', 'present')
        chip(img, X(540), Y(196), 'TUMBA SELADA', pop)
        particles(img, t, 22, 14, (255, 233, 168), 1400, 4, 12)
    elif i == 3:  # SEGREDO 1 água livre (medidor cai)
        gx, gy = X(425), Y(850)
        drop = Image.new('RGBA', (560, 700), (0, 0, 0, 0))
        mask = Image.new('L', (560, 700), 0); md = ImageDraw.Draw(mask)
        md.polygon([(280, 18), (478, 380), (82, 380)], fill=255)
        md.ellipse([72, 270, 488, 686], fill=255)
        grad = vgrad(560, 700, [(0, (140, 216, 248)), (0.55, (62, 164, 226)), (1, (34, 118, 196))])
        drop.paste(grad, (0, 0), mask)
        overlay(drop, lambda od: od.ellipse([150, 330, 235, 545], fill=(255, 255, 255, 130)), blur=16)
        paste_subpixel(img, drop, gx-280, gy-350)
        d = ImageDraw.Draw(img)
        d.text((X(470), Y(1238)), 'ÁGUA LIVRE', font=font(56), fill=(255, 255, 255, 255),
               anchor='ma', stroke_width=5, stroke_fill=(10, 40, 58, 255))
        bx0, bx1, by = X(190), X(750), Y(1322)
        d.rounded_rectangle([bx0, by, bx1, by+58], 29, fill=(255, 255, 255, 52))
        frac = lerp(0.85, 0.17, smooth((lt-0.7)/2.2))
        d.rounded_rectangle([bx0, by, bx0+(bx1-bx0)*frac, by+58], 29, fill=C('#54b9e8'))
        d.text((bx1+26, by+29), f'{int(frac*100)}%', font=font(52), fill=C('#bfeaff'), anchor='lm',
               stroke_width=5, stroke_fill=(10, 40, 58, 255))
        for (sx, sy, dx, dy, at, col, sc) in ((700, 680, 470, -260, 1.9, '#7ac74f', 0.85),
                                              (215, 1080, -430, 130, 2.4, '#c77ac7', 0.66)):
            fp = smooth((lt-at)/1.0)
            microbe(img, X(sx+dx*fp), Y(sy+dy*fp), sc*zoom, t, col)
        paste_bee(img, X(835), Y(990), 1.02*zoom, t, 'determined', 'point', flip=True)
        chip(img, X(540), Y(196), 'SEGREDO 1 DE 3', pop)
        particles(img, t, 23, 12, (191, 234, 255), 1400, 5, 20)
    elif i == 4:  # SEGREDO 2 ácido/antisséptico
        paste_jar(img, X(545), 1462, 1.08*zoom, 'pH 4')
        cx, cy = X(545), Y(1015)
        pulse = 1 + 0.018*math.sin(t*2.6)
        od = ImageDraw.Draw(img, 'RGBA')
        for r, a, wd in ((392, 165, 7), (342, 95, 5)):
            od.ellipse([cx-r*pulse, cy-r*pulse, cx+r*pulse, cy+r*pulse],
                       outline=(150, 220, 255, a), width=wd)
        rng = random.Random(31)
        for k in range(12):
            ang = rng.uniform(0, math.tau); rr = rng.uniform(300, 385)
            bxx = cx + rr*math.cos(ang); byy = cy + rr*math.sin(ang) - (t*36+k*53) % 130
            r = rng.uniform(7, 17)
            od.ellipse([bxx-r, byy-r, bxx+r, byy+r], outline=(190, 235, 255, 190), width=4)
        for (sx, sy, dx, dy, at, col, sc) in ((905, 600, 420, -300, 2.2, '#7ac74f', 0.8),
                                              (180, 1210, -420, 90, 2.7, '#ff8a5c', 0.64)):
            fp = smooth((lt-at)/1.0)
            microbe(img, X(sx+dx*fp), Y(sy+dy*fp), sc*zoom, t, col)
        paste_bee(img, X(235), Y(520), 0.80*zoom, t, 'smug', 'shrug')
        chip(img, X(540), Y(196), 'SEGREDO 2 DE 3 · pH 4', pop)
        particles(img, t, 24, 11, (191, 234, 255), 1400, 5, 18)
    elif i == 5:  # SEGREDO 3 selo de cera
        sway = math.sin(t*1.4)*7
        hx, hy = X(585+sway), Y(760)
        d.line([(hx, Y(408)), (hx, hy-255)], fill=C('#7a4a26'), width=14)
        hive = Image.new('RGBA', (520, 640), (0, 0, 0, 0))
        prof = [(30, 60), (110, 165), (230, 222), (360, 232), (480, 192), (575, 105), (618, 30)]
        def half(y):
            for (y0, w0), (y1, w1) in zip(prof, prof[1:]):
                if y0 <= y <= y1: return lerp(w0, w1, smooth((y-y0)/(y1-y0)))
            return prof[-1][1]
        ys = list(range(30, 619, 8)); hw = [half(y) for y in ys]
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
        honeycomb(img, X(700), Y(1150), 3, 2, 74, alpha=235, seed=8)
        sp_ = smooth((lt-0.9)/0.8)
        if sp_ > 0:
            seal = Image.new('RGBA', (360, 360), (0, 0, 0, 0)); sdd = ImageDraw.Draw(seal)
            blob = [(180+(138+20*math.sin(k*math.tau/36*5+1.2))*math.cos(k*math.tau/36),
                     180+(138+20*math.sin(k*math.tau/36*5+1.2))*math.sin(k*math.tau/36)) for k in range(36)]
            sdd.polygon(blob, fill=C('#f7e3b8'), outline=C('#d9b878'), width=7)
            sdd.ellipse([105, 105, 255, 255], outline=C('#c9a45c'), width=7)
            sdd.polygon(hexpts(180, 180, 46), outline=C('#c9a45c'), width=8)
            sz = int(300*zoom*(0.6+0.4*sp_))
            img.alpha_composite(seal.resize((sz, sz), Image.LANCZOS),
                                (int(X(790)-sz/2), int(Y(1235)-sz/2)))
        chip(img, X(540), Y(196), 'SEGREDO 3 DE 3 · CERA', pop)
        paste_bee(img, X(272), Y(1035), 1.08*zoom, t, 'happy', 'wave')
        particles(img, t, 25, 12, (255, 243, 176), 1350, 4, 12)
    elif i == 6:  # ESCALADA contador 0 -> 3.000 + linha do tempo
        paste_bee(img, X(540), Y(500), 0.92*zoom, t, 'proud', 'celebrate')
        n = int(3000*smooth(clamp((lt-0.5)/2.4)))
        d = ImageDraw.Draw(img)
        d.text((W/2, Y(770)), f'{n:,}'.replace(',', '.'), font=font(150), fill=C('#ffd147'),
               anchor='ma', stroke_width=7, stroke_fill=(30, 18, 58, 255))
        d.text((W/2, Y(940)), 'ANOS DEPOIS...', font=font(60), fill=(255, 255, 255, 255),
               anchor='ma', stroke_width=5, stroke_fill=(30, 18, 58, 255))
        lx0, lx1, ly = X(150), X(930), Y(1145)
        d.line([(lx0, ly), (lx1, ly)], fill=(255, 255, 255, 80), width=8)
        d.line([(lx0, ly), (lerp(lx0, lx1, smooth(clamp((lt-0.5)/2.4))), ly)], fill=C('#ffd147'), width=10)
        for k, lab in enumerate(('hoje', '100', '1000', '3000')):
            x = lerp(lx0, lx1, k/3)
            appear = smooth((clamp((lt-0.5)/2.4)*1.18 - k/3)/0.12)
            if appear > 0:
                paste_jar(img, x, 1528, (0.56+0.12*k)*zoom*(0.7+0.3*appear), lab)
                d = ImageDraw.Draw(img)
                d.ellipse([x-13, ly-13, x+13, ly+13], fill=C('#ffd147'))
        particles(img, t, 26, 14, (255, 233, 168), 1300, 4, 8)
    elif i == 7:  # CALLBACK no museu: mesmo pote, cenário novo, smug
        paste_jar(img, X(540), 1152, 1.02*zoom, '3000')
        # cúpula de vidro (overlay translúcido + brilho)
        overlay(img, lambda od: od.pieslice([X(540)-300, Y(560), X(540)+300, Y(1160)], 180, 360,
                                           fill=(200, 230, 255, 36)), blur=2)
        d = ImageDraw.Draw(img)
        d.arc([X(540)-300, Y(560), X(540)+300, Y(1160)], 180, 360, fill=(210, 238, 255, 190), width=7)
        d.line([(X(540)-300, Y(860)), (X(540)-300, Y(1152))], fill=(210, 238, 255, 160), width=7)
        d.line([(X(540)+300, Y(860)), (X(540)+300, Y(1152))], fill=(210, 238, 255, 160), width=7)
        overlay(img, lambda od: od.ellipse([X(350), Y(640), X(430), Y(980)], fill=(255, 255, 255, 60)), blur=18)
        # plaquinha do museu no pedestal
        chip(img, X(540), Y(1318), 'MEL · 3.000 ANOS · INTACTO', pop*0.92)
        paste_bee(img, X(255), Y(930), 1.06*zoom, t, 'smug', 'crossed')
        particles(img, t, 29, 10, (255, 236, 190), 1300, 4, 7)
    else:  # CTA pergunta + opções legíveis
        title(img, [('VOCÊ', '#ffffff'), ('PROVARIA?', '#ffd147')], 222, 106)
        paste_jar(img, X(345), 1458, 1.06*zoom, 'PROVA?')
        paste_bee(img, X(775), Y(930), 1.12*zoom, t, 'wink', 'wave')
        chip(img, X(540), Y(548), 'COMENTA 1 PALAVRA', pop*0.92, fg='#ffffff')
        chip(img, X(300), Y(1522), 'PROVO', pop, fg='#8be26a')
        chip(img, X(780), Y(1522), 'PASSO', pop, fg='#ff9a7a')
        particles(img, t, 27, 13, (255, 233, 168), 1400, 4, 10)
    return img

def progress_pill(img, i):
    """Progresso contável: segredos revelados + microcenas (limpo, topo)."""
    secrets = [0, 0, 0, 1, 2, 3, 3, 3, 3][i]
    d = ImageDraw.Draw(img)
    # barra de microcenas 9 segmentos
    bw, gap, x0, y0 = 86, 12, (W-(9*86+8*12))/2, 52
    for k in range(9):
        col = C('#ffd147') if k <= i else (255, 255, 255, 70)
        d.rounded_rectangle([x0+k*(bw+gap), y0, x0+k*(bw+gap)+bw, y0+14], 7, fill=col)
    if i == 0:
        return
    txt = f'SEGREDOS {secrets}/3'
    f = font(38); tw = d.textlength(txt, font=f)
    d.text((W/2, y0+34), txt, font=f, fill=(255, 255, 255, 235), anchor='ma',
           stroke_width=5, stroke_fill=(30, 18, 10, 220))
    for k in range(3):
        cx = W/2 + tw/2 + 34 + k*44; cy = y0+58
        if k < secrets:
            d.ellipse([cx-15, cy-15, cx+15, cy+15], fill=C('#ffd147'))
        else:
            d.ellipse([cx-15, cy-15, cx+15, cy+15], outline=(255, 255, 255, 200), width=5)


# ---------------------------------------------------------------- legenda
LINES = [
    ("Este mel tem três mil anos. Ainda dá pra comer?", ["três", "mil", "anos", "comer"]),
    ("Calma. Eu explico.", ["Calma", "explico"]),
    ("Foi achado selado numa tumba do Egito antigo.", ["selado", "tumba", "Egito"]),
    ("Segredo um: quase nada de água livre. Micróbio não vive.", ["água", "livre", "Micróbio"]),
    ("Segredo dois: ácido e antisséptico natural. Eles fogem!", ["ácido", "antisséptico", "fogem"]),
    ("E selamos o favo com cera: tampa perfeita.", ["selamos", "cera", "tampa", "perfeita"]),
    ("Fechado e seco, atravessa séculos... e milênios!", ["Fechado", "seco", "séculos", "milênios"]),
    ("Três mil anos depois: intacto. Calma, eu expliquei.", ["intacto", "Calma", "expliquei"]),
    ("Você provaria? Comenta uma palavra: PROVO ou PASSO!",
     ["provaria", "palavra", "PROVO", "PASSO"]),
]
LEAD = 0.12                      # voz natural (sem aceleração forte), respiro após corte
NARR = [os.path.expanduser(f'~/workspace/nz-engine/build/mel_v7/narr/line{i+1}_final.wav')
        for i in range(9)]

def _wav_dur(path):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                                   'format=duration', '-of', 'csv=p=0', path])
    return float(out)

AUDIO_DURS = [_wav_dur(p) for p in NARR]
DURS = [d + 0.24 for d in AUDIO_DURS]
DURS[-1] += 0.40                 # respiro final do CTA
STARTS = np.cumsum([0] + DURS[:-1]).tolist(); TOTAL = sum(DURS)

def _voiced_times(path):
    """Tempos (s) em que a voz está ativa: RMS 20ms acima do limiar.
    A legenda avança só durante voz ativa -> troca no ritmo da fala."""
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1',
                                   '-ar', '16000', '-f', 'f32le', '-'])
    a = np.frombuffer(raw, dtype=np.float32)
    hop = 320                                # 20ms @16k
    n = len(a) // hop
    rms = np.sqrt(np.mean(a[:n*hop].reshape(n, hop)**2, axis=1) + 1e-12)
    thr = max(0.012, np.percentile(rms, 90) * 0.14)
    voiced = rms > thr
    # fecha buracos curtos (<120ms) p/ não picotar palavras
    for k in range(1, n-6):
        if not voiced[k] and voiced[k-1] and voiced[k+6]:
            voiced[k] = True
    times = np.where(voiced)[0] * 0.02
    return times if len(times) else np.array([0.0])

def caption_chunks():
    """Blocos frase a frase (3-5 palavras) com timestamp por energia da voz.
    Anti-travamento: cada bloco tem início/fim próprios, monotônicos,
    sem texto repetido em sequência e duração limitada (ver qa_captions)."""
    chunks = []
    for si, ((text, keys), st) in enumerate(zip(LINES, STARTS)):
        words = text.split()
        vt = _voiced_times(NARR[si])
        weights = np.array([len(w.strip('.,!?:…')) + 1.6 for w in words], float)
        frac = np.cumsum(weights) / weights.sum()
        starts = []
        for k in range(len(words)):
            f0 = 0.0 if k == 0 else frac[k-1]
            idx = min(int(f0 * len(vt)), len(vt) - 1)
            starts.append(float(vt[idx]))
        # agrupa 3-5 palavras, respeitando pontuação
        groups, cur = [], []
        for k, w in enumerate(words):
            cur.append(k)
            dangling = w.strip('.,!?:…').lower() in ('com', 'de', 'e', 'a', 'o', 'em', 'um', 'uma', 'do', 'da', 'que', 'ou')
            if (len(cur) >= 3 and not dangling) or w[-1] in '.!?…:' or len(cur) >= 5:
                if not (len(cur) >= 5 and dangling):
                    groups.append(cur); cur = []
        if cur:
            if groups and len(cur) <= 2: groups[-1] += cur
            else: groups.append(cur)
        for g in groups:
            ws = [{'text': words[k], 'keyword': words[k].strip('.,!?:…') in keys} for k in g]
            chunks.append((st + LEAD + starts[g[0]], ws, si))
    # fim de cada bloco = início do próximo (teto: +1.25s, nunca preso)
    out = []
    for k, (s0, ws, si) in enumerate(chunks):
        nxt = chunks[k+1][0] if k+1 < len(chunks) else TOTAL
        out.append((s0, min(nxt, s0 + 1.45, STARTS[si] + DURS[si]), ws, si))  # nunca cruza o corte
    return out
CHUNKS = caption_chunks()

def qa_captions():
    print(f'legenda: {len(CHUNKS)} blocos, total {TOTAL:.2f}s')
    prev_txt, prev_s = None, -1
    for s0, e0, ws, si in CHUNKS:
        txt = ' '.join(w['text'] for w in ws)
        assert s0 > prev_s, f'bloco fora de ordem: {txt}'
        assert txt != prev_txt, f'bloco repetido: {txt}'
        assert 0.18 <= e0 - s0 <= 1.46, f'duração presa/curta {e0-s0:.2f}s: {txt}'
        assert STARTS[si] <= s0 and e0 <= STARTS[si] + DURS[si] + 0.001, f'legenda cruza corte: {txt}'
        print(f'  cena{si+1} {s0:5.2f}-{e0:5.2f} ({e0-s0:.2f}s) {txt}')
        prev_txt, prev_s = txt, s0
    print('QA legenda OK: monotônica, sem repetição, nenhum bloco preso')

def draw_caption(img, t):
    cur = None
    for s0, e0, ws, si in CHUNKS:
        if s0 <= t < e0:
            cur = (s0, ws); break
    if not cur: return
    s0, ws = cur
    size = 78
    layer = Image.new('RGBA', (W, 240), (0, 0, 0, 0)); d = ImageDraw.Draw(layer)
    while size > 52:
        f = font(size)
        widths = [d.textlength(w['text'] + ' ', font=f) for w in ws]
        if sum(widths) <= 980: break
        size -= 4
    x = (W - sum(widths)) / 2
    for w, wd in zip(ws, widths):
        col = C('#ffd147') if w.get('keyword') else (255, 255, 255, 255)
        d.text((x, 78), w['text'], font=f, fill=col,
               stroke_width=8, stroke_fill=(34, 20, 10, 255))
        x += wd
    prog = smooth((t-s0)/0.08)
    if prog < 1:
        layer.putalpha(layer.split()[3].point(lambda a: int(a*prog)))
    img.alpha_composite(layer, (0, int(1608 + (1-prog)*12)))


# ---------------------------------------------------------------- frame
def frame(t):
    i = max(j for j, st in enumerate(STARTS) if t >= st)
    lt = t - STARTS[i]; p = clamp(lt / DURS[i])
    z0, z1, px0, px1, py0, py1 = CAM[i]
    e = smooth(p)
    zoom, panx, pany = lerp(z0, z1, e), lerp(px0, px1, e), lerp(py0, py1, e)
    pl = PLATE[i]
    img = crop_plate(_BG[pl], zoom, panx, pany, 0.35)
    img.alpha_composite(crop_plate(_MID[pl], zoom, panx, pany, 0.65))
    scene_fg(i, t, lt, p, panx, pany, zoom, img)
    progress_pill(img, i)
    draw_caption(img, t)   # corte seco entre microcenas (sem crossfade)
    return img.convert('RGB')

# ---------------------------------------------------------------- áudio
def load_audio(path):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', path, '-ac', '1',
                                   '-ar', str(SR), '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype=np.float32).copy()

def build_audio(total, placements, seed=7):
    """Voz na frente; música ~20dB abaixo com ducking forte."""
    narr = np.zeros(int(total*SR), np.float32)
    for path, at in placements:
        a = load_audio(path); a = a / max(np.max(np.abs(a)), 1e-6) * 0.82
        st = int(at*SR); en = min(len(narr), st+len(a)); narr[st:en] += a[:en-st]
    music = synth_music(total, seed=seed).astype(np.float32)
    music /= max(np.max(np.abs(music)), 1e-6)
    pad = (480 - len(narr) % 480) % 480
    env = np.pad(np.abs(narr), (0, pad)).reshape(-1, 480).max(1)
    env = np.convolve(env, np.ones(31)/31, 'same')
    duck = 1 - 0.84*np.clip(env*2.2, 0, 1)
    duck = np.repeat(duck, 480)[:len(music)]
    if len(duck) < len(music): duck = np.pad(duck, (0, len(music)-len(duck)), constant_values=1)
    music = music * duck[:, None] * 0.075
    mix = np.tanh((np.stack([narr, narr], 1) + music) * 1.02) * 0.94
    vm = np.sqrt(np.mean(narr[narr != 0]**2))
    mm = np.sqrt(np.mean(music[np.abs(narr) > 0.05]**2))
    print('voz RMS', round(float(vm), 4), 'musica RMS sob voz', round(float(mm), 4),
          'diff dB', round(float(20*np.log10(vm/max(mm, 1e-9))), 1), flush=True)
    out = '/tmp/mel-v7-mix.wav'; write_wav(out, mix); return out

def _frame_bytes(i):
    return frame(i/FPS).tobytes()

def render():
    """Render por microcena (processo único, memória baixa) + concat + áudio."""
    pl = [(os.path.expanduser(f'~/workspace/nz-engine/build/mel_v7/narr/line{i+1}_final.wav'),
           STARTS[i] + LEAD) for i in range(9)]
    audio = build_audio(TOTAL, pl)
    out = os.path.expanduser('~/workspace/your_files/nz-engine-prototipo-mel-v7.mp4')
    segdir = os.path.expanduser('~/workspace/nz-engine/build/mel_v7/segs')
    os.makedirs(segdir, exist_ok=True)
    segs = [f'{segdir}/seg{i}.mp4' for i in range(9)]
    only = os.environ.get('NZ_SEG')
    if only is None:
        # 4 workers: subpixel/60fps render is CPU-heavy; segments independent.
        import concurrent.futures
        def run_seg(i):
            env = dict(os.environ, NZ_SEG=str(i))
            r = subprocess.run([sys.executable, __file__], env=env)
            assert r.returncode == 0, (i, r.returncode)
        with concurrent.futures.ThreadPoolExecutor(4) as ex:
            list(ex.map(run_seg, [i for i in range(9) if not (os.environ.get('NZ_REUSE_SEGS') and os.path.exists(segs[i]) and os.path.getsize(segs[i])>200000)]))
    for i in range(9):
        seg = segs[i]
        if only is not None and i != int(only): continue
        if only is None: continue
        f0 = int(round(STARTS[i]*FPS))
        f1 = int(round((STARTS[i]+DURS[i])*FPS)) if i < 8 else int(round(TOTAL*FPS))
        cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24',
               '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
               '-c:v', 'libx264', '-profile:v', 'high', '-pix_fmt', 'yuv420p',
               '-preset', 'fast', '-tune', 'animation', '-threads', '1', '-crf', '15',
               '-maxrate', '12M', '-bufsize', '24M', '-g', '60', '-bf', '2', '-refs', '3', seg]
        pr = subprocess.Popen(cmd, stdin=subprocess.PIPE)
        for fr in range(f0, f1):
            pr.stdin.write(frame(fr/FPS).tobytes())
        pr.stdin.close(); pr.wait()
        print('seg', i+1, f1-f0, 'frames rc', pr.returncode, flush=True)
        assert pr.returncode == 0
        return
    lst = f'{segdir}/segs.txt'
    open(lst, 'w').write(chr(10).join("file '" + x + "'" for x in segs))
    cmd = ['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', lst,
           '-i', audio, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
           '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11', '-c:a', 'aac', '-b:a', '192k',
           '-ar', '48000', '-shortest', '-movflags', '+faststart', out]
    subprocess.run(cmd, check=True)
    print('OK', out)
    frame(0.0).save(out.replace('.mp4', '-capa.png'))  # capa = 1º frame
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', out, '-vf',
                    'fps=2,scale=216:384,tile=8x8:margin=4:padding=4', '-frames:v', '1',
                    out.replace('.mp4', '-contact-sheet.png')], check=False)

if __name__ == '__main__':
    if '--qa' in sys.argv:
        os.makedirs('/tmp/mel-v7-qa', exist_ok=True)
        for i, st in enumerate(STARTS):
            for frac in (0.45, 0.85):
                t = st + DURS[i]*frac
                frame(t).save(f'/tmp/mel-v7-qa/cena{i+1}-{frac}.png')
        print('qa stills ok')
        qa_captions()
    else:
        render()
