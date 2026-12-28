#!/usr/bin/env python3
"""Lumi Ep.6 v7 (NAO postar) — SOMENTE cenario melhorado sobre o prototipo.
Profundidade/textura/luz moderadas nas 7 placas (neve, pedra, madeira,
reflexo na agua, nevoa leve, luz de janela/lareira/lua, silhuetas
distantes). Roteiro, audio, legenda, HUD e personagem IDENTICOS ao
prototipo. Build separado: build/lumi-ep6-v7.

Progresso decente (critica Nicolas: mesmo lugar / sem progresso):
rua (porta trancada, sombra dentro da amarela) -> mapa/objetivo -> ponte
(lanterna 3/5 -> 2/5) -> interior casa verde (engrenagem +1) -> relogio da
vila (casas 1/3 -> 2/3) -> mecanismo (sombra sobe, lanterna 1/5) ->
decisao GIRAR x APAGAR. HUD contavel o tempo todo: casas, lanterna,
chave/engrenagem, objetivo. Legenda limpa palavra a palavra com timestamps
medidos da narracao (blocos <=4 palavras, troca <=~1,3s: anti-travamento).
1080x1920 60fps ~29s, musica ~20dB abaixo da voz, loudnorm -14 LUFS.

Uso: python3 examples/render_lumi_ep6.py [--stills] [--chunk A B SEG]
Narracao: build/lumi-ep6/narr/line1..7.mp3 (tts pt_BR speed 108).
"""
import json, math, os, random, subprocess, sys
sys.path.insert(0, os.path.join(os.path.expanduser("~/workspace/nz-engine"), "examples"))
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
import render_lumi_v4 as v4
from render_lumi_v4 import (BlendDraw, clamp, lerp, smooth, spring, mix,
    paste_glow as _paste_glow_orig, resize_premul, character, shadow_sprite,
    GLOW_WARM, GLOW_CYAN, GLOW_MOON, GLOW_FOG, SOFT_DARK)

W, H, FPS = 1080, 1920, 60
ROOT = os.path.expanduser("~/workspace/nz-engine")
BUILD = os.path.join(ROOT, "build/lumi-ep6-v7")
OUT = os.path.expanduser("~/workspace/your_files/nz-engine-lumi-ep6-v7.mp4")
FONT = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
def paste_subpixel(img, sp, x, y):
    ix, iy = math.floor(x), math.floor(y); fx, fy = x - ix, y - iy
    if fx < 0.001 and fy < 0.001:
        img.alpha_composite(sp, (ix, iy)); return
    layer = sp.transform((sp.width + 2, sp.height + 2), Image.AFFINE,
                         (1, 0, -fx, 0, 1, -fy), resample=Image.BILINEAR)
    img.alpha_composite(layer, (ix, iy))

ATEMPO = 1.06           # narracao natural; v6 1.42 ficou rapida demais
GAP, LEAD, TAIL = 0.24, 0.25, 0.85

LINES = [
    ("Lumi trancou a porta. Mas a sombra já estava dentro da casa amarela.", "trancou"),
    ("No mapa, só restava um caminho: atravessar a ponte até o relógio da vila.", "ponte"),
    ("Cada passo na ponte gastava a lanterna. Três cargas... depois, duas.", "lanterna"),
    ("Na casa verde, ela encontrou a engrenagem que faltava no relógio.", "engrenagem"),
    ("Ela encaixou a engrenagem. E a segunda casa acendeu: dois de três.", "acendeu"),
    ("Mas a sombra subiu atrás dela. E a lanterna caiu para uma carga.", "sombra"),
    ("Agora decide: girar o relógio e acordar a vila... ou apagar a lanterna e se esconder? Comenta!", "girar"),
]
OBJECTIVES = ["Sair da rua das casas", "Chegar ao relógio da vila",
              "Atravessar a ponte", "Achar a engrenagem",
              "Acender a 2ª casa", "Subir sem apagar a luz",
              "DECIDE: GIRAR x APAGAR"]

def probe_dur(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", p]))

def build_timeline():
    os.makedirs(os.path.join(BUILD, "narr"), exist_ok=True)
    scenes, t = [], LEAD
    for i, (text, kw) in enumerate(LINES, 1):
        src = os.path.join(BUILD, "narr", f"line{i}.mp3")
        fast = os.path.join(BUILD, "narr", f"line{i}_fast.wav")
        if not os.path.exists(fast):
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src, "-af",
                            f"atempo={ATEMPO},aresample=48000", fast], check=True)
        d = probe_dur(fast)
        scenes.append(dict(idx=i - 1, start=t, speech_end=t + d,
                           end=t + d + GAP, text=text, kw=kw, wav=fast))
        t += d + GAP
    total = t - GAP + TAIL
    scenes[-1]["end"] = total
    return scenes, total

SCENES, DUR = build_timeline()

# ------------------------------------------------------------ captions
# Blocos de <=4 palavras; timestamp de cada palavra proporcional ao seu
# comprimento dentro da janela MEDIDA da fala. QA anti-travamento abaixo.
def caption_blocks():
    blocks = []
    for sc in SCENES:
        words = sc["text"].split()
        weights = [len(w) + 2.2 for w in words]
        tot = sum(weights); span = sc["speech_end"] - sc["start"]
        times, acc = [], 0.0
        for wgt in weights:
            times.append(sc["start"] + span * acc / tot); acc += wgt
        i = 0
        while i < len(words):
            j = min(len(words), i + 3)
            # nao deixar bloco de 1 palavra orfa no fim
            if len(words) - j == 1 and j - i > 2: j -= 1
            blocks.append(dict(scene=sc["idx"], start=times[i],
                               end=(times[j] if j < len(words) else sc["speech_end"] + 0.10),
                               words=words[i:j], word_times=times[i:j], kw=sc["kw"]))
            i = j
    return blocks

BLOCKS = caption_blocks()

def caption_qa():
    assert all(BLOCKS[i]["start"] < BLOCKS[i + 1]["start"] for i in range(len(BLOCKS) - 1))
    max_hold = max(b["end"] - b["start"] for b in BLOCKS)
    max_words = max(len(b["words"]) for b in BLOCKS)
    assert max_words <= 4 and max_hold <= 1.95, (max_words, max_hold)
    return dict(blocks=len(BLOCKS), max_block_words=max_words,
                max_block_hold_s=round(max_hold, 3),
                timestamps=[dict(start=round(b["start"], 3), end=round(b["end"], 3),
                                 text=" ".join(b["words"])) for b in BLOCKS])

CAP_FONT = ImageFont.truetype(FONT, 58)
def draw_caption(img, t):
    for b in BLOCKS:
        if not (b["start"] <= t < b["end"]):
            continue
        shown = b["words"]
        cur = max([i for i, wt in enumerate(b["word_times"]) if t >= wt - 0.02] or [0])
        d = BlendDraw(img)
        widths = [d.textlength(w + " ", font=CAP_FONT) for w in shown]
        lines, line, cw = [], [], 0
        for wi, (w, wd) in enumerate(zip(shown, widths)):
            if cw + wd > W - 120 and line:
                lines.append(line); line, cw = [], 0
            line.append((wi, w, wd)); cw += wd
        lines.append(line)
        y = 1706 - (len(lines) - 1) * 68
        for line in lines:
            x = (W - sum(wd for _, _, wd in line)) / 2
            for wi, w, wd in line:
                # palavra atual em amarelo (move a cada palavra: anti-travamento)
                color = (255, 214, 64) if (wi == cur or w.strip(".,!?…:").lower() == b["kw"]) else (255, 255, 255)
                d.text((x, y), w, font=CAP_FONT, fill=color + (255,),
                       stroke_width=5, stroke_fill=(8, 10, 26, 255))
                x += wd
            y += 68
        return

# ------------------------------------------------------------ HUD contavel
HUD_FONT = ImageFont.truetype(FONT, 34)
HUD_SMALL = ImageFont.truetype(FONT, 30)
def hud_state(t):
    """(casas_acesas, lanterna_cargas, tem_engrenagem) — progresso contavel."""
    s5 = SCENES[4]; s3 = SCENES[2]; s6 = SCENES[5]
    houses = 2 if t >= s5["start"] + (s5["speech_end"] - s5["start"]) * 0.70 else 1
    if t >= s6["start"] + (s6["speech_end"] - s6["start"]) * 0.55: lantern = 1
    elif t >= s3["start"] + (s3["speech_end"] - s3["start"]) * 0.72: lantern = 2
    else: lantern = 3
    gear = t >= SCENES[3]["start"] + (SCENES[3]["speech_end"] - SCENES[3]["start"]) * 0.55
    return houses, lantern, gear

def draw_hud(img, t, scene_idx):
    houses, lantern, gear = hud_state(t)
    d = BlendDraw(img)
    d.rounded_rectangle([36, 34, W - 36, 196], 30, fill=(8, 12, 34, 205),
                        outline=(120, 160, 220, 160), width=3)
    d.text((62, 52), "LUMI · EP. 6", font=HUD_FONT, fill=(255, 214, 64, 255))
    # casas acesas x/3 (icones de casa)
    hx = 470
    for i in range(3):
        lit = i < houses
        c = (255, 196, 92) if lit else (70, 80, 115)
        d.polygon([(hx + i * 58, 66), (hx + 22 + i * 58, 46), (hx + 44 + i * 58, 66)],
                  fill=c + (255,))
        d.rectangle([hx + 6 + i * 58, 66, hx + 38 + i * 58, 94], fill=c + (255,))
    d.text((hx + 182, 52), f"CASAS {houses}/3", font=HUD_FONT, fill=(255, 255, 255, 255))
    # lanterna: 5 barras de carga
    d.text((62, 112), "LANTERNA", font=HUD_SMALL, fill=(190, 220, 255, 255))
    for i in range(5):
        on = i < lantern
        c = (255, 214, 64) if on else (62, 72, 105)
        d.rounded_rectangle([262 + i * 44, 114, 262 + i * 44 + 34, 144], 8, fill=c + (255,))
    d.text((492, 112), f"{lantern}/5", font=HUD_SMALL, fill=(255, 255, 255, 255))
    # inventario: chave sempre, engrenagem quando pega
    d.text((586, 112), "CHAVE ✓", font=HUD_SMALL, fill=(255, 224, 150, 255))
    gc = (255, 224, 150) if gear else (110, 120, 150)
    d.text((756, 116), "ENGREN. " + ("✓" if gear else "—"), font=ImageFont.truetype(FONT, 28), fill=gc + (255,))
    # objetivo (linha propria, legivel)
    obj = "OBJETIVO: " + OBJECTIVES[scene_idx]
    tw = d.textlength(obj, font=HUD_SMALL)
    d.rounded_rectangle([(W - tw) / 2 - 22, 208, (W + tw) / 2 + 22, 262], 24,
                        fill=(8, 12, 34, 185), outline=(255, 214, 64, 140), width=2)
    d.text(((W - tw) / 2, 218), obj, font=HUD_SMALL, fill=(255, 240, 200, 255))

# ------------------------------------------------------------ plates
PW, PH, OX, OY = 1200, 2133, 60, 106
def sky_canvas(top=(7, 10, 38), mid=(18, 28, 78), hor=(46, 68, 114)):
    arr = np.zeros((PH, PW, 4), np.uint8)
    for y in range(PH):
        k = y / PH
        c = mix(top, mid, clamp(k / 0.45)) if k < 0.45 else mix(mid, hor, (k - 0.45) / 0.55)
        arr[y, :, :3] = c; arr[y, :, 3] = 255
    img = Image.fromarray(arr, "RGBA")
    d = BlendDraw(img); r = random.Random(42)
    for _ in range(420):
        x, y = r.uniform(0, PW), r.uniform(0, 1050)
        b = r.randint(90, 255); s = r.choice([1, 2, 2, 3])
        d.ellipse([x, y, x + s, y + s], fill=(b, b, min(255, b + 20), 255))
    paste_glow(img, GLOW_MOON, OX + 880, OY + 330, 620, 0.8)
    d = BlendDraw(img)
    d.ellipse([OX + 812, OY + 262, OX + 948, OY + 398], fill=(238, 242, 248, 255))
    for (dx, dy, cr) in [(-30, -18, 17), (24, 16, 22), (-6, 40, 13)]:
        d.ellipse([OX + 880 + dx - cr, OY + 330 + dy - cr,
                   OX + 880 + dx + cr, OY + 330 + dy + cr], fill=(206, 216, 232, 255))
    # v6: halo frio no horizonte + nevoa distante (profundidade, sem exagero)
    paste_glow(img, GLOW_FOG, PW / 2, Y(1060), 1500, 0.10)
    soft_ellipse(img, 300, 1010, 420, 60, (150, 180, 230, 26))
    return img

_GLOW_CACHE = {}
def paste_glow(img, sprite, cx, cy, size, alpha=1.0):
    if size < 3 or alpha <= 0.01: return
    key = (id(sprite), int(size), round(alpha, 2))
    spr = _GLOW_CACHE.get(key)
    if spr is None:
        if len(_GLOW_CACHE) > 220: _GLOW_CACHE.clear()
        spr = sprite.resize((int(size), int(size)), Image.BILINEAR)
        if alpha < 1.0:
            spr.putalpha(spr.getchannel("A").point(lambda v: int(v * alpha)))
        _GLOW_CACHE[key] = spr
    paste_subpixel(img, spr, cx - size / 2, cy - size / 2)

def X(x): return x + OX
def Y(y): return y + OY


# ------------------------------------------------------------ cenario v6
# Helpers moderados de textura/profundidade/luz, usados SO nas placas.
def soft_ellipse(img, cx, cy, rx, ry, color):
    """Elipse desfocada (luz/nevoa/sombra suave) em coords nominais."""
    lay = Image.new("RGBA", (int(rx * 2) + 8, int(ry * 2) + 8), (0, 0, 0, 0))
    ImageDraw.Draw(lay).ellipse([4, 4, rx * 2 + 4, ry * 2 + 4], fill=color)
    lay = lay.filter(ImageFilter.GaussianBlur(max(6, ry * 0.45)))
    img.alpha_composite(lay, (int(X(cx) - rx - 4), int(Y(cy) - ry - 4)))

def fog_band(img, cy, alpha=28, ry=44):
    soft_ellipse(img, 540, cy, 620, ry, (188, 208, 240, alpha))

def pine(d, cx, base, h, color=(16, 40, 52)):
    """Pinheiro silhueta (profundidade) com neve leve nos galhos."""
    w = h * 0.42
    d.rectangle([X(cx - h * .035), Y(base - h * .16), X(cx + h * .035), Y(base)],
                fill=(40, 30, 34, 255))
    for i, (fy, fw) in enumerate([(0.10, 1.0), (0.38, 0.76), (0.64, 0.5)]):
        yb = base - h * fy; yt = base - h * (fy + 0.42)
        d.polygon([(X(cx - w * fw / 2), Y(yb)), (X(cx), Y(yt)),
                   (X(cx + w * fw / 2), Y(yb))], fill=color + (255,))
        d.line([(X(cx - w * fw * .30), Y(yb - h * .10)), (X(cx), Y(yt + h * .05)),
                (X(cx + w * fw * .30), Y(yb - h * .10))],
               fill=(210, 228, 248, 130), width=max(3, int(h * .018)), joint="curve")

def speckle(d, box, n, seed, colors, rmax=3):
    r = random.Random(seed)
    for _ in range(n):
        x = r.uniform(box[0], box[2]); y = r.uniform(box[1], box[3])
        rad = r.uniform(1, rmax)
        d.ellipse([X(x - rad), Y(y - rad), X(x + rad), Y(y + rad)],
                  fill=r.choice(colors))

def wood_grain(d, x0, y0, x1, y1, seed, n=12, color=(0, 0, 0, 34)):
    r = random.Random(seed)
    for _ in range(n):
        y = r.uniform(y0, y1); amp = r.uniform(2, 7); ph = r.uniform(0, 6)
        pts = [(X(x), Y(y + math.sin(ph + (x - x0) / 90.0) * amp))
               for x in range(int(x0), int(x1), 60)]
        d.line(pts, fill=color, width=3, joint="curve")

def stone_joints(d, x0, y0, x1, y1, row=74, col=118, color=(0, 0, 0, 40)):
    yy = y0 + row; ri = 0
    while yy < y1:
        d.line([(X(x0), Y(yy)), (X(x1), Y(yy))], fill=color, width=4)
        xx = x0 + (col // 2 if ri % 2 else 0)
        while xx < x1:
            d.line([(X(xx), Y(yy - row)), (X(xx), Y(yy))], fill=color, width=4)
            xx += col
        yy += row; ri += 1

def icicles(d, pts, seed, lmax=46):
    r = random.Random(seed)
    for (x, y) in pts:
        ln = r.uniform(lmax * .45, lmax); wd = r.uniform(5, 9)
        d.polygon([(X(x - wd), Y(y)), (X(x + wd), Y(y)), (X(x), Y(y + ln))],
                  fill=(205, 232, 252, 165))

def mini_house(d, img, x, base, w, h, wall, roof, lit=True, shadow_eyes=False):
    top = base - h
    d.rectangle([X(x), Y(top), X(x + w), Y(base)], fill=wall + (255,))
    d.polygon([(X(x - 18), Y(top)), (X(x + w / 2), Y(top - h * 0.42)), (X(x + w + 18), Y(top))],
              fill=roof + (255,))
    d.rectangle([X(x - 18), Y(top - 6), X(x + w + 18), Y(top + 8)], fill=(226, 236, 250, 255))
    # v6 textura: lado em sombra, tabuas verticais, fileiras de telha, fundacao
    d.rectangle([X(x + w * .80), Y(top), X(x + w), Y(base)], fill=(10, 14, 40, 52))
    for i in range(1, 6):
        d.line([(X(x + w * i / 6), Y(top + 8)), (X(x + w * i / 6), Y(base - 14))],
               fill=(0, 0, 0, 26), width=4)
    for kk in (0.30, 0.55, 0.78):
        yy = top - h * 0.42 * kk; half = (w / 2 + 18) * (1 - kk)
        d.line([(X(x + w / 2 - half), Y(yy)), (X(x + w / 2 + half), Y(yy))],
               fill=(0, 0, 0, 44), width=5)
    d.rectangle([X(x - 4), Y(base - 18), X(x + w + 4), Y(base)], fill=(74, 80, 108, 255))
    stone_joints(d, x, base - 18, x + w, base, row=18, col=max(40, int(w / 5)),
                 color=(0, 0, 0, 60))
    for (wx, wy) in [(x + w * .16, top + h * .22), (x + w * .58, top + h * .22),
                     (x + w * .16, top + h * .58)]:
        ww, wh = w * .26, h * .24
        if lit:
            paste_glow(img, GLOW_WARM, X(wx + ww / 2), Y(wy + wh / 2), ww * 3.2, 0.4)
            d = BlendDraw(img)
            d.rectangle([X(wx), Y(wy), X(wx + ww), Y(wy + wh)], fill=(255, 205, 110, 255))
        else:
            d.rectangle([X(wx), Y(wy), X(wx + ww), Y(wy + wh)], fill=(26, 34, 64, 255))
        # v6: brilho alto da janela + peitoril com neve
        d.rectangle([X(wx + 4), Y(wy + 4), X(wx + ww - 4), Y(wy + wh * .38)],
                    fill=(255, 255, 255, 52 if lit else 26))
        d.rectangle([X(wx - 6), Y(wy + wh), X(wx + ww + 6), Y(wy + wh + 10)],
                    fill=(226, 236, 250, 255))
        d.rectangle([X(wx), Y(wy), X(wx + ww), Y(wy + wh)], outline=(52, 38, 44, 255), width=6)
        d.line([(X(wx + ww / 2), Y(wy)), (X(wx + ww / 2), Y(wy + wh))], fill=(52, 38, 44, 255), width=5)
    # porta
    dx, dw, dh = x + w * .58, w * .27, h * .42
    d.rounded_rectangle([X(dx), Y(base - dh), X(dx + dw), Y(base)], 26, fill=(96, 56, 40, 255))
    for i in (1, 2):  # v6: tabuas da porta
        d.line([(X(dx + dw * i / 3), Y(base - dh + 22)), (X(dx + dw * i / 3), Y(base - 6))],
               fill=(0, 0, 0, 52), width=4)
    d.ellipse([X(dx + dw - 26), Y(base - dh * .5), X(dx + dw - 12), Y(base - dh * .5 + 14)],
              fill=(240, 196, 92, 255))
    if shadow_eyes:
        ex, ey = x + w * .29, top + h * .34
        for sgn in (-1, 1):
            paste_glow(img, GLOW_CYAN, X(ex + sgn * 22), Y(ey), 70, 0.9)
        d = BlendDraw(img)
        for sgn in (-1, 1):
            d.ellipse([X(ex + sgn * 22 - 8), Y(ey - 8), X(ex + sgn * 22 + 8), Y(ey + 8)],
                      fill=(220, 252, 255, 255))
    return d

def ground_snow(img, y0=1180):
    d = BlendDraw(img)
    d.rectangle([0, Y(y0), PW, PH], fill=(52, 70, 122, 255))
    r = random.Random(7)
    for _ in range(26):
        x, y = r.uniform(0, PW), r.uniform(Y(y0), PH)
        w = r.uniform(140, 420)
        d.ellipse([x - w / 2, y - 18, x + w / 2, y + 18], fill=(150, 172, 218, 70))
    # v6: escurece p/ baixo, sombra sob os montes, faiscas na neve
    for i in range(6):
        yy = Y(y0) + (PH - Y(y0)) * i / 6
        d.rectangle([0, yy, PW, PH], fill=(8, 12, 36, 13))
    r2 = random.Random(11)
    for _ in range(16):
        x, y = r2.uniform(0, PW), r2.uniform(Y(y0) + 30, PH)
        w = r2.uniform(120, 340)
        d.ellipse([x - w / 2, y + 8, x + w / 2, y + 34], fill=(24, 34, 72, 58))
    speckle(d, (-40, y0 + 20, 1120, 1900), 90, 13,
            [(235, 244, 255, 150), (190, 214, 250, 110)], rmax=2.6)
    return d

def plate_street():
    img = sky_canvas(); d = BlendDraw(img)
    # casas ao fundo: rosa apagada, verde apagada; amarela grande a direita
    d = mini_house(d, img, 40, 1180, 270, 430, (196, 116, 144), (104, 48, 84), lit=False)
    d = mini_house(d, img, 330, 1180, 250, 400, (104, 170, 126), (36, 96, 74), lit=False)
    d = ground_snow(img, 1180)
    # caminho de pedras saindo da rua (diagonal p/ baixo-esquerda = progresso)
    d.polygon([(X(120), Y(1920)), (X(560), Y(1180)), (X(860), Y(1180)), (X(760), Y(1920))],
              fill=(58, 66, 104, 255))
    r = random.Random(3)
    for i in range(9):
        k = i / 8; y = lerp(1240, 1880, k ** 1.3); wdt = lerp(120, 340, k)
        cx = lerp(710, 440, k)
        for j in range(3):
            sx = cx - wdt / 2 + j * wdt / 3
            d.rounded_rectangle([X(sx + 5), Y(y), X(sx + wdt / 3 - 5), Y(y + 34 + 40 * k)],
                                14, fill=(76, 86, 126, 255), outline=(36, 42, 78, 255), width=4)
    # casa amarela hero (sombra dentro: olhos na janela, porta trancada)
    d = mini_house(d, img, 610, 1240, 430, 660, (232, 188, 96), (150, 80, 50),
                   lit=True, shadow_eyes=True)
    # cadeado grande na porta amarela
    lx, ly = 610 + 430 * .58 + 58, 1240 - 660 * .42 + 150
    d.arc([X(lx - 34), Y(ly - 58), X(lx + 34), Y(ly + 18)], 180, 360,
          fill=(210, 216, 228, 255), width=16)
    d.rounded_rectangle([X(lx - 52), Y(ly), X(lx + 52), Y(ly + 96)], 16,
                        fill=(240, 196, 92, 255), outline=(140, 100, 40, 255), width=6)
    d.ellipse([X(lx - 13), Y(ly + 30), X(lx + 13), Y(ly + 56)], fill=(90, 62, 28, 255))
    d.rectangle([X(lx - 6), Y(ly + 48), X(lx + 6), Y(ly + 76)], fill=(90, 62, 28, 255))
    # v6 rua: luz quente da amarela no chao, luar frio no caminho, pinheiros
    # de moldura nas bordas, bordas nevadas do caminho, nevoa baixa leve
    soft_ellipse(img, 830, 1345, 330, 82, (255, 190, 96, 40))
    soft_ellipse(img, 430, 1580, 300, 90, (160, 196, 255, 24))
    fog_band(img, 1152, alpha=24, ry=40)
    d = BlendDraw(img)
    d.line([(X(560), Y(1186)), (X(150), Y(1900))], fill=(220, 234, 252, 52), width=6)
    d.line([(X(858), Y(1186)), (X(752), Y(1900))], fill=(220, 234, 252, 44), width=6)
    pine(d, 4, 1330, 370); pine(d, 1096, 1296, 262)
    soft_ellipse(img, 90, 1905, 300, 90, (170, 196, 238, 60))
    soft_ellipse(img, 1010, 1915, 320, 95, (170, 196, 238, 52))
    return img

def plate_map():
    img = Image.new("RGBA", (PW, PH), (58, 42, 34, 255))
    d = BlendDraw(img)
    # pergaminho
    d.rounded_rectangle([X(56), Y(300), X(1024), Y(1500)], 36, fill=(238, 220, 178, 255),
                        outline=(160, 124, 80, 255), width=8)
    r = random.Random(9)
    for _ in range(60):
        x, y = r.uniform(90, 990), r.uniform(340, 1460)
        d.ellipse([X(x), Y(y), X(x + r.uniform(8, 40)), Y(y + 6)], fill=(210, 186, 140, 90))
    d.text((X(540), Y(392)), "MAPA DA VILA", font=ImageFont.truetype(FONT, 54),
           fill=(110, 76, 44, 255), anchor="mm")
    # rio + ponte no mapa
    d.line([(X(120), Y(1050)), (X(420), Y(980)), (X(700), Y(1060)), (X(980), Y(990))],
           fill=(96, 160, 210, 255), width=54, joint="curve")
    # casas no mapa (1 acesa)
    for i, (hx, lit) in enumerate([(150, False), (300, True), (450, False)]):
        c = (255, 196, 92) if lit else (150, 140, 130)
        d.polygon([(X(hx), Y(560)), (X(hx + 55), Y(505)), (X(hx + 110), Y(560))], fill=(150, 90, 70, 255))
        d.rectangle([X(hx + 12), Y(560), X(hx + 98), Y(650)], fill=c + (255,))
    d.text((X(355), Y(700)), "rua das casas · 1/3", font=HUD_SMALL, fill=(110, 76, 44, 255), anchor="mm")
    # torre do relogio no mapa
    d.rectangle([X(800), Y(560), X(920), Y(980)], fill=(120, 104, 140, 255))
    d.polygon([(X(790), Y(560)), (X(860), Y(440)), (X(930), Y(560))], fill=(70, 60, 110, 255))
    d.ellipse([X(818), Y(600), X(902), Y(684)], fill=(250, 244, 220, 255),
              outline=(90, 76, 60, 255), width=6)
    d.line([(X(860), Y(642)), (X(860), Y(612))], fill=(60, 50, 44, 255), width=7)
    d.line([(X(860), Y(642)), (X(884), Y(654))], fill=(60, 50, 44, 255), width=7)
    d.text((X(860), Y(1030)), "relógio", font=HUD_SMALL, fill=(110, 76, 44, 255), anchor="mm")
    # bussola
    cx, cy = 190, 1320
    d.ellipse([X(cx - 74), Y(cy - 74), X(cx + 74), Y(cy + 74)], outline=(150, 110, 70, 255), width=6)
    d.polygon([(X(cx), Y(cy - 66)), (X(cx + 18), Y(cy)), (X(cx), Y(cy + 66)), (X(cx - 18), Y(cy))],
              fill=(196, 84, 70, 255))
    d.text((X(cx), Y(cy - 104)), "N", font=HUD_FONT, fill=(110, 76, 44, 255), anchor="mm")
    # mesa embaixo
    d.rectangle([0, Y(1500), PW, PH], fill=(74, 52, 40, 255))
    for yy in range(1540, 1920, 90):
        d.line([(0, Y(yy)), (PW, Y(yy))], fill=(56, 38, 30, 255), width=5)
    # v6 mapa: sombra do pergaminho na mesa, veio da madeira, borda dupla,
    # ponte desenhada sobre o rio, pinheiros/contornos, ticks da bussola
    soft_ellipse(img, 540, 1522, 540, 40, (0, 0, 0, 88))
    d = BlendDraw(img)
    wood_grain(d, -40, 1560, 1120, 1880, 21, n=16, color=(30, 18, 12, 60))
    for (kx, ky) in [(180, 1700), (940, 1620)]:
        d.ellipse([X(kx - 26), Y(ky - 13), X(kx + 26), Y(ky + 13)],
                  outline=(40, 24, 16, 90), width=5)
    d.rounded_rectangle([X(84), Y(328), X(996), Y(1472)], 28,
                        outline=(170, 134, 88, 150), width=4)
    speckle(d, (90, 340, 990, 1460), 70, 23, [(206, 180, 134, 70)], rmax=4)
    d.line([(X(120), Y(1036)), (X(420), Y(966)), (X(700), Y(1046)), (X(980), Y(976))],
           fill=(220, 242, 255, 130), width=8, joint="curve")
    # pontezinha do mapa onde a rota cruza o rio
    d.rounded_rectangle([X(556), Y(1004), X(726), Y(1044)], 12, fill=(150, 104, 66, 255),
                        outline=(104, 70, 44, 255), width=5)
    for bx in range(576, 726, 26):
        d.line([(X(bx), Y(1006)), (X(bx), Y(1042))], fill=(104, 70, 44, 255), width=5)
    d.line([(X(556), Y(992)), (X(726), Y(992))], fill=(104, 70, 44, 255), width=7)
    for (px, py, ph) in [(168, 884, 92), (238, 922, 72), (928, 1206, 84)]:
        pine(d, px, py, ph, color=(96, 128, 92))
    for i in range(8):
        a = i * math.tau / 8
        d.line([(X(cx + math.cos(a) * 60), Y(cy + math.sin(a) * 60)),
                (X(cx + math.cos(a) * 72), Y(cy + math.sin(a) * 72))],
               fill=(150, 110, 70, 255), width=5)
    return img

ROUTE = [(355, 660), (430, 800), (520, 930), (610, 1010), (700, 960), (800, 900), (855, 800)]

def plate_bridge():
    img = sky_canvas(); d = BlendDraw(img)
    # montanhas + casas minusculas longe (esquerda) + torre longe (direita)
    d.polygon([(0, Y(980)), (X(240), Y(760)), (X(480), Y(980)), (X(720), Y(780)),
               (X(960), Y(980)), (PW, Y(860)), (PW, Y(1120)), (0, Y(1120))],
              fill=(24, 34, 72, 255))
    d = mini_house(d, img, 60, 1060, 130, 190, (196, 116, 144), (104, 48, 84), lit=False)
    d = mini_house(d, img, 200, 1060, 130, 200, (232, 188, 96), (150, 80, 50), lit=True)
    # torre do relogio ao fundo
    d.rectangle([X(880), Y(620), X(1000), Y(1080)], fill=(88, 78, 124, 255))
    d.polygon([(X(866), Y(620)), (X(940), Y(470)), (X(1014), Y(620))], fill=(52, 46, 92, 255))
    d.ellipse([X(902), Y(660), X(978), Y(736)], fill=(240, 232, 205, 255))
    # rio
    d.rectangle([0, Y(1240), PW, PH], fill=(18, 44, 84, 255))
    r = random.Random(5)
    for _ in range(46):
        x, y = r.uniform(0, PW), r.uniform(Y(1280), PH)
        w = r.uniform(40, 150)
        d.line([(x, y), (x + w, y)], fill=(120, 190, 240, 90), width=5)
    paste_glow(img, GLOW_MOON, X(880), Y(1500), 420, 0.35)
    d = BlendDraw(img)
    # margens nevadas
    d.polygon([(0, Y(1120)), (X(300), Y(1180)), (X(240), Y(1400)), (0, Y(1460))], fill=(96, 118, 168, 255))
    d.polygon([(PW, Y(1120)), (X(800), Y(1180)), (X(860), Y(1400)), (PW, Y(1460))], fill=(96, 118, 168, 255))
    # ponte arqueada de madeira (deck em arco)
    deck = []
    for i in range(21):
        k = i / 20; x = lerp(90, 990, k); y = 1330 - math.sin(k * math.pi) * 190
        deck.append((X(x), Y(y)))
    d.line([(x, y + 90) for x, y in deck], fill=(74, 50, 38, 255), width=110, joint="curve")
    d.line(deck, fill=(140, 98, 64, 255), width=34, joint="curve")
    for i in range(0, 21, 2):  # pranchas
        x, y = deck[i]
        d.line([(x, y - 8), (x, y + 62)], fill=(96, 66, 44, 255), width=10)
    for i in range(0, 21, 4):  # postes + corda
        x, y = deck[i]
        d.line([(x, y), (x, y - 150)], fill=(96, 66, 44, 255), width=16)
    rope = [(deck[i][0], deck[i][1] - 150 + (18 if i % 4 == 2 else 0)) for i in range(21)]
    d.line(rope, fill=(190, 160, 110, 255), width=8, joint="curve")
    for px in (300, 540, 780):  # pilares na agua
        py = 1330 - math.sin((px - 90) / 900 * math.pi) * 190
        d.rectangle([X(px - 26), Y(py + 60), X(px + 26), Y(1620)], fill=(66, 46, 36, 255))
    # v6 ponte: reflexo da lua em faixas quebradas, reflexo quente das casas,
    # neve no corrimao/postes, pingentes sob o deck, apoios de pedra nas
    # margens, pinheiros de moldura, nevoa sobre a agua
    r3 = random.Random(31)
    for i in range(15):
        yy = 1452 + i * 30; ww = r3.uniform(46, 118) * (0.7 + i * 0.045)
        xx = 880 + r3.uniform(-26, 26)
        d.line([(X(xx - ww / 2), Y(yy)), (X(xx + ww / 2), Y(yy))],
               fill=(196, 226, 255, max(38, 128 - i * 6)), width=7)
    for i in range(7):
        yy = 1406 + i * 34; ww = r3.uniform(30, 76)
        d.line([(X(268 - ww / 2), Y(yy)), (X(268 + ww / 2), Y(yy))],
               fill=(255, 196, 110, max(24, 74 - i * 8)), width=6)
    for i in range(5):
        yy = 1560 + i * 80
        d.rectangle([0, Y(yy), PW, PH], fill=(4, 10, 30, 16))
    fog_band(img, 1216, alpha=26, ry=42); fog_band(img, 1520, alpha=15, ry=56)
    d = BlendDraw(img)
    for (ax0, ax1) in [(36, 196), (884, 1044)]:  # apoios de pedra
        d.rounded_rectangle([X(ax0), Y(1284), X(ax1), Y(1472)], 22,
                            fill=(84, 92, 124, 255), outline=(48, 56, 88, 255), width=6)
        stone_joints(d, ax0 + 8, 1292, ax1 - 8, 1464, row=52, col=56,
                     color=(30, 38, 68, 90))
        d.rectangle([X(ax0 - 4), Y(1272), X(ax1 + 4), Y(1292)],
                    fill=(226, 236, 250, 255))
    icicles(d, [(x, bridge_deck_y(x) + 84) for x in range(210, 900, 86)], 33)
    rope_snow = [(deck[i][0], deck[i][1] - 158 + (18 if i % 4 == 2 else 0))
                 for i in range(21)]
    d.line(rope_snow, fill=(232, 242, 254, 150), width=6, joint="curve")
    for i in range(0, 21, 4):
        x, y = deck[i]
        d.ellipse([x - 17, y - 166, x + 17, y - 146], fill=(232, 242, 254, 255))
    d.polygon([(X(672), Y(824)), (X(720), Y(780)), (X(770), Y(826)),
               (X(738), Y(812)), (X(716), Y(830)), (X(694), Y(810))],
              fill=(216, 232, 250, 190))  # neve no pico distante
    pine(d, 22, 1252, 310); pine(d, 1060, 1236, 268)
    return img

def bridge_deck_y(x):
    k = clamp((x - 90) / 900)
    return 1330 - math.sin(k * math.pi) * 190

def plate_interior():
    img = Image.new("RGBA", (PW, PH), (52, 66, 54, 255))
    d = BlendDraw(img)
    for yy in range(0, PH, 120):  # parede de madeira verde
        d.line([(0, yy), (PW, yy)], fill=(40, 54, 44, 255), width=5)
    d.rectangle([0, Y(1380), PW, PH], fill=(104, 72, 48, 255))  # assoalho
    for xx in range(0, PW, 150):
        d.line([(xx, Y(1380)), (xx - 90, PH)], fill=(82, 56, 38, 255), width=6)
    # janela com noite/lua (esquerda)
    paste_glow(img, GLOW_MOON, X(215), Y(640), 380, 0.5); d = BlendDraw(img)
    d.rounded_rectangle([X(96), Y(470), X(334), Y(820)], 24, fill=(16, 26, 66, 255),
                        outline=(70, 50, 40, 255), width=16)
    d.ellipse([X(238), Y(520), X(306), Y(588)], fill=(238, 242, 248, 255))
    d.line([(X(215), Y(470)), (X(215), Y(820))], fill=(70, 50, 40, 255), width=12)
    d.line([(X(96), Y(645)), (X(334), Y(645))], fill=(70, 50, 40, 255), width=12)
    # lareira (direita)
    d.rectangle([X(760), Y(760), X(1020), Y(1380)], fill=(128, 84, 76, 255))
    for yy in range(800, 1380, 72):
        d.line([(X(760), Y(yy)), (X(1020), Y(yy))], fill=(96, 60, 56, 255), width=6)
    d.rounded_rectangle([X(820), Y(1020), X(960), Y(1380)], 60, fill=(40, 24, 22, 255))
    d.rectangle([X(736), Y(726), X(1044), Y(772)], fill=(96, 64, 44, 255))
    # escada ao fundo (centro-esquerda subindo)
    for i in range(6):
        sx, sy = 360 + i * 52, 1380 - i * 86
        d.rectangle([X(sx), Y(sy - 40), X(sx + 150), Y(sy)], fill=(122, 88, 60, 255),
                    outline=(84, 58, 40, 255), width=5)
    # tapete + mesa com engrenagem (centro-direita)
    d.ellipse([X(250), Y(1420), X(860), Y(1660)], fill=(156, 70, 76, 255))
    d.ellipse([X(310), Y(1452), X(800), Y(1628)], fill=(196, 110, 96, 255))
    d.rectangle([X(620), Y(1180), X(900), Y(1226)], fill=(110, 76, 50, 255))
    for lx in (648, 848):
        d.rectangle([X(lx), Y(1226), X(lx + 28), Y(1420)], fill=(88, 60, 40, 255))
    # quadros / prateleira
    d.rounded_rectangle([X(430), Y(520), X(650), Y(720)], 14, fill=(238, 220, 178, 255),
                        outline=(96, 64, 44, 255), width=10)
    d.ellipse([X(500), Y(560), X(580), Y(640)], fill=(255, 196, 92, 255))
    d.polygon([(X(470), Y(690)), (X(540), Y(620)), (X(610), Y(690))], fill=(90, 140, 100, 255))
    # v6 interior: tabuas da parede, cortinas + geada + pinheiro na janela,
    # tijolos da lareira, vela/livros no mantel, luz fria/quente no assoalho,
    # borda do tapete, sombra da mesa/escada
    for xx in range(60, 1080, 92):
        d.line([(X(xx), Y(286)), (X(xx), Y(452))], fill=(0, 0, 0, 30), width=4)
    for xx in (392, 700):
        d.line([(X(xx), Y(470)), (X(xx), Y(1372))], fill=(0, 0, 0, 28), width=4)
    d.polygon([(X(80), Y(452)), (X(122), Y(452)), (X(112), Y(838)), (X(84), Y(838))],
              fill=(128, 52, 60, 255))
    d.polygon([(X(308), Y(452)), (X(350), Y(452)), (X(346), Y(838)), (X(318), Y(838))],
              fill=(128, 52, 60, 255))
    pine(d, 158, 816, 128, color=(12, 26, 52))
    for (fx0, fy0) in [(104, 478), (300, 478), (104, 786), (300, 786)]:
        d.ellipse([X(fx0), Y(fy0), X(fx0 + 34), Y(fy0 + 26)],
                  fill=(220, 238, 255, 74))
    stone_joints(d, 768, 780, 1012, 1014, row=58, col=72, color=(52, 30, 28, 80))
    stone_joints(d, 768, 1030, 814, 1372, row=58, col=46, color=(52, 30, 28, 80))
    stone_joints(d, 966, 1030, 1012, 1372, row=58, col=46, color=(52, 30, 28, 80))
    speckle(d, (766, 780, 1014, 1370), 46, 41,
            [(160, 110, 100, 70), (90, 54, 50, 70)], rmax=5)
    d.rectangle([X(786), Y(684), X(806), Y(726)], fill=(244, 236, 216, 255))
    soft_ellipse(img, 796, 672, 44, 34, (255, 196, 110, 90))
    d = BlendDraw(img)
    d.ellipse([X(790), Y(658), X(802), Y(686)], fill=(255, 214, 120, 255))
    for i, bc in enumerate([(150, 70, 76), (70, 110, 140), (196, 150, 80)]):
        d.rectangle([X(948), Y(726 - 18 - i * 20), X(1012), Y(726 - i * 20)],
                    fill=bc + (255,), outline=(40, 30, 30, 255), width=3)
    d.rectangle([X(736), Y(1378), X(1046), Y(1434)], fill=(96, 92, 100, 255))
    stone_joints(d, 744, 1384, 1038, 1428, row=22, col=74, color=(40, 40, 48, 90))
    soft_ellipse(img, 890, 1486, 300, 76, (255, 170, 84, 42))
    soft_ellipse(img, 222, 1466, 240, 66, (150, 196, 255, 30))
    soft_ellipse(img, 762, 1448, 210, 44, (0, 0, 0, 66))
    d = BlendDraw(img)
    wood_grain(d, 628, 1186, 892, 1220, 43, n=5, color=(40, 24, 14, 70))
    for i in range(28):
        a = i * math.tau / 28
        px, py = 555 + math.cos(a) * 278, 1540 + math.sin(a) * 102
        d.ellipse([X(px - 7), Y(py - 5), X(px + 7), Y(py + 5)],
                  fill=(240, 214, 170, 150))
    for i in range(6):  # friso claro nos degraus
        sx, sy = 360 + i * 52, 1380 - i * 86
        d.line([(X(sx + 4), Y(sy - 38)), (X(sx + 146), Y(sy - 38))],
               fill=(232, 200, 150, 110), width=5)
    return img

def draw_gear(img, cx, cy, r, angle, color=(240, 196, 92), outline=(140, 100, 40)):
    d = BlendDraw(img)
    for i in range(8):
        a = angle + i * math.tau / 8
        x0, y0 = cx + math.cos(a) * r * .78, cy + math.sin(a) * r * .78
        x1, y1 = cx + math.cos(a) * r * 1.12, cy + math.sin(a) * r * 1.12
        d.line([(x0, y0), (x1, y1)], fill=color + (255,), width=int(r * .34))
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=color + (255,),
              outline=outline + (255,), width=6)
    d.arc([cx - r * .86, cy - r * .86, cx + r * .86, cy + r * .86], 150, 300,
          fill=(255, 255, 255, 84), width=max(3, int(r * .09)))  # v6 brilho
    d.ellipse([cx - r * .38, cy - r * .38, cx + r * .38, cy + r * .38], fill=(52, 44, 40, 255))
    for i in range(4):
        a = angle + i * math.tau / 4 + .4
        hx, hy = cx + math.cos(a) * r * .62, cy + math.sin(a) * r * .62
        d.ellipse([hx - r * .13, hy - r * .13, hx + r * .13, hy + r * .13], fill=(120, 88, 44, 255))

def plate_clock():
    img = sky_canvas(); d = BlendDraw(img)
    d = ground_snow(img, 1300)
    # praca: pedras
    d.ellipse([X(140), Y(1380), X(940), Y(1720)], fill=(70, 80, 120, 255))
    # casa verde esquerda (acende na cena) e amarela direita acesa
    d = mini_house(d, img, 16, 1300, 250, 400, (104, 170, 126), (36, 96, 74), lit=False)
    d = mini_house(d, img, 820, 1300, 250, 400, (232, 188, 96), (150, 80, 50), lit=True)
    # torre do relogio centro
    d.rectangle([X(400), Y(560), X(680), Y(1360)], fill=(112, 98, 140, 255))
    for yy in range(620, 1360, 84):
        d.line([(X(400), Y(yy)), (X(680), Y(yy))], fill=(88, 76, 116, 255), width=6)
    d.polygon([(X(372), Y(560)), (X(540), Y(330)), (X(708), Y(560))], fill=(58, 50, 104, 255))
    d.line([(X(372), Y(560)), (X(540), Y(330)), (X(708), Y(560))],
           fill=(226, 236, 250, 255), width=14, joint="curve")
    d.rectangle([X(532), Y(268), X(548), Y(340)], fill=(240, 196, 92, 255))
    d.ellipse([X(522), Y(238), X(558), Y(274)], fill=(240, 196, 92, 255))
    # mostrador
    paste_glow(img, GLOW_WARM, X(540), Y(720), 520, 0.4); d = BlendDraw(img)
    d.ellipse([X(420), Y(600), X(660), Y(840)], fill=(250, 244, 220, 255),
              outline=(70, 58, 92, 255), width=16)
    for i in range(12):
        a = i * math.tau / 12
        x0, y0 = 540 + math.cos(a) * 92, 720 + math.sin(a) * 92
        x1, y1 = 540 + math.cos(a) * 108, 720 + math.sin(a) * 108
        d.line([(X(x0), Y(y0)), (X(x1), Y(y1))], fill=(70, 58, 92, 255), width=8)
    # porta da torre + encaixe da engrenagem (aberto, vazio)
    d.rounded_rectangle([X(478), Y(1080), X(602), Y(1360)], 70, fill=(70, 48, 40, 255))
    d.ellipse([X(472), Y(884), X(608), Y(1020)], fill=(34, 30, 52, 255),
              outline=(240, 196, 92, 255), width=8)
    # v6 praca: juntas de pedra da torre, telhas, anel/brilho do mostrador,
    # arcos de calcamento, postes de luz nos vao, pinheiros de moldura, nevoa
    stone_joints(d, 406, 1036, 466, 1352, row=64, col=60, color=(44, 38, 70, 80))
    stone_joints(d, 614, 1036, 674, 1352, row=64, col=60, color=(44, 38, 70, 80))
    speckle(d, (406, 580, 674, 1350), 60, 51,
            [(140, 128, 170, 60), (70, 60, 100, 60)], rmax=4)
    for yy, half in [(392, 44), (442, 84), (492, 124), (536, 156)]:
        d.line([(X(540 - half), Y(yy)), (X(540 + half), Y(yy))],
               fill=(0, 0, 0, 52), width=6)
    d.ellipse([X(446), Y(626), X(634), Y(814)], outline=(150, 132, 96, 130), width=5)
    d.polygon([(X(462), Y(640)), (X(540), Y(612)), (X(486), Y(826)), (X(438), Y(760))],
              fill=(255, 255, 255, 34))
    for (rx, ry) in [(190, 74), (268, 104), (348, 136), (424, 168)]:
        d.arc([X(540 - rx), Y(1546 - ry), X(540 + rx), Y(1546 + ry)], 8, 172,
              fill=(196, 214, 244, 34), width=6)
    for lx in (300, 788):  # postes de luz da praca
        soft_ellipse(img, lx, 1046, 120, 96, (255, 196, 110, 66))
        soft_ellipse(img, lx, 1396, 150, 44, (255, 196, 110, 36))
    d = BlendDraw(img)
    for lx in (300, 788):
        d.line([(X(lx), Y(1082)), (X(lx), Y(1364))], fill=(34, 38, 60, 255), width=13)
        d.rectangle([X(lx - 30), Y(1364), X(lx + 30), Y(1382)], fill=(34, 38, 60, 255))
        d.rounded_rectangle([X(lx - 25), Y(1012), X(lx + 25), Y(1082)], 10,
                            fill=(255, 214, 130, 255), outline=(34, 38, 60, 255), width=7)
        d.polygon([(X(lx - 34), Y(1012)), (X(lx), Y(978)), (X(lx + 34), Y(1012))],
                  fill=(34, 38, 60, 255))
        d.line([(X(lx - 34), Y(1006)), (X(lx + 34), Y(1006))],
               fill=(232, 242, 254, 255), width=7)
    fog_band(img, 1296, alpha=22, ry=40)
    d = BlendDraw(img)
    pine(d, 6, 1396, 350); pine(d, 1076, 1376, 306)
    soft_ellipse(img, 110, 1908, 310, 92, (170, 196, 238, 56))
    soft_ellipse(img, 990, 1918, 330, 96, (170, 196, 238, 50))
    return img

def plate_mechanism():
    img = Image.new("RGBA", (PW, PH), (30, 30, 54, 255))
    d = BlendDraw(img)
    for yy in range(0, PH, 140):
        d.line([(0, yy), (PW, yy)], fill=(24, 24, 44, 255), width=6)
    # janela alta com luar
    paste_glow(img, GLOW_MOON, X(860), Y(560), 460, 0.55); d = BlendDraw(img)
    d.rounded_rectangle([X(760), Y(400), X(960), Y(730)], 90, fill=(18, 30, 72, 255),
                        outline=(80, 70, 100, 255), width=14)
    d.ellipse([X(836), Y(452), X(914), Y(530)], fill=(238, 242, 248, 255))
    # escada de madeira subindo da esquerda p/ direita
    for i in range(7):
        sx, sy = 90 + i * 118, 1560 - i * 104
        d.rectangle([X(sx), Y(sy), X(sx + 210), Y(sy + 44)], fill=(122, 88, 60, 255),
                    outline=(80, 56, 40, 255), width=5)
        d.line([(X(sx + 20), Y(sy + 44)), (X(sx + 20), Y(sy + 150))], fill=(80, 56, 40, 255), width=14)
    d.line([(X(90), Y(1420)), (X(900), Y(700))], fill=(150, 112, 76, 255), width=16)
    # v6 mecanismo: tijolos da parede, viga + correntes, feixe de luar da
    # janela ate a escada, geada, piso de madeira embaixo, poeira no feixe
    stone_joints(d, 6, 360, 736, 780, row=92, col=136, color=(8, 8, 24, 90))
    stone_joints(d, 6, 1520, 330, 1900, row=92, col=136, color=(8, 8, 24, 90))
    stone_joints(d, 906, 1120, 1074, 1900, row=92, col=120, color=(8, 8, 24, 90))
    d.rectangle([0, Y(1812), PW, PH], fill=(42, 31, 29, 255))
    wood_grain(d, -40, 1840, 1120, 1900, 61, n=8, color=(20, 12, 10, 80))
    d.rectangle([X(700), Y(300), X(738), Y(1520)], fill=(74, 52, 40, 255))
    d.rectangle([-10, Y(300), PW, Y(340)], fill=(84, 60, 44, 255))
    wood_grain(d, -40, 306, 1120, 334, 63, n=4, color=(30, 18, 12, 80))
    for bx in (140, 420, 719, 980):
        d.ellipse([X(bx - 9), Y(311), X(bx + 9), Y(329)], fill=(40, 30, 28, 255))
    for chx, chy in [(182, 640), (622, 540)]:  # correntes penduradas
        yy = 344
        while yy < chy:
            d.ellipse([X(chx - 10), Y(yy), X(chx + 10), Y(yy + 26)],
                      outline=(150, 156, 180, 170), width=5)
            yy += 30
    d.polygon([(X(792), Y(712)), (X(944), Y(712)), (X(640), Y(1520)),
               (X(396), Y(1520))], fill=(178, 206, 255, 27))  # feixe de luar
    speckle(d, (470, 760, 880, 1460), 60, 67,
            [(220, 236, 255, 66)], rmax=2.4)
    pine(d, 806, 724, 116, color=(12, 26, 52))
    for (fx0, fy0) in [(776, 424), (916, 424), (776, 684), (916, 684)]:
        d.ellipse([X(fx0), Y(fy0), X(fx0 + 32), Y(fy0 + 24)],
                  fill=(220, 238, 255, 66))
    d.rectangle([X(748), Y(728), X(972), Y(750)], fill=(226, 236, 250, 255))
    for i in range(7):  # friso + veio nos degraus
        sx, sy = 90 + i * 118, 1560 - i * 104
        d.line([(X(sx + 5), Y(sy + 5)), (X(sx + 205), Y(sy + 5))],
               fill=(236, 204, 154, 120), width=5)
        wood_grain(d, sx + 10, sy + 14, sx + 200, sy + 38, 70 + i, n=2,
                   color=(40, 24, 14, 70))
    fog_band(img, 1700, alpha=14, ry=60)
    return img

def plate_top():
    img = sky_canvas(); d = BlendDraw(img)
    # mostrador gigante atras
    paste_glow(img, GLOW_WARM, X(540), Y(860), 980, 0.5); d = BlendDraw(img)
    d.ellipse([X(140), Y(460), X(940), Y(1260)], fill=(250, 244, 220, 255),
              outline=(70, 58, 92, 255), width=26)
    for i in range(12):
        a = i * math.tau / 12
        x0, y0 = 540 + math.cos(a) * 318, 860 + math.sin(a) * 318
        x1, y1 = 540 + math.cos(a) * 364, 860 + math.sin(a) * 364
        d.line([(X(x0), Y(y0)), (X(x1), Y(y1))], fill=(70, 58, 92, 255), width=16)
    d.text((X(540), Y(560)), "XII", font=ImageFont.truetype(FONT, 64),
           fill=(70, 58, 92, 255), anchor="mm")
    # telhado/plataforma embaixo do mostrador
    d.polygon([(X(60), Y(1500)), (X(540), Y(1280)), (X(1020), Y(1500)),
               (X(1020), Y(1920)), (X(60), Y(1920))], fill=(58, 50, 104, 255))
    d.line([(X(60), Y(1500)), (X(540), Y(1280)), (X(1020), Y(1500))],
           fill=(226, 236, 250, 255), width=16, joint="curve")
    # v6 topo: brilho de vidro + anel interno do mostrador, telhas e neve na
    # plataforma, luzinhas da vila ao longe, pinheiros de moldura, nevoa leve
    d.polygon([(X(306), Y(528)), (X(512), Y(468)), (X(392), Y(1236)),
               (X(218), Y(1096))], fill=(255, 255, 255, 32))
    d.ellipse([X(178), Y(498), X(902), Y(1222)], outline=(150, 132, 96, 110), width=6)
    d.ellipse([X(140), Y(460), X(940), Y(1260)], outline=(70, 58, 92, 255), width=26)
    r7 = random.Random(71)
    for _ in range(16):  # janelinhas da vila la embaixo, dos dois lados
        side = r7.choice([(70, 230), (850, 1010)])
        x = r7.uniform(*side); y = r7.uniform(1306, 1386)
        d.rectangle([X(x), Y(y), X(x + 13), Y(y + 17)],
                    fill=(255, 204, 116, r7.randint(110, 190)))
    for yy, x0, x1 in [(1420, 210, 870), (1540, 120, 960), (1660, 84, 996),
                       (1780, 70, 1010)]:
        d.line([(X(x0), Y(yy)), (X(x1), Y(yy))], fill=(0, 0, 0, 54), width=7)
        for xx in range(int(x0) + 60, int(x1), 120):
            d.line([(X(xx), Y(yy)), (X(xx - 26), Y(yy + 112))],
                   fill=(0, 0, 0, 40), width=5)
    soft_ellipse(img, 268, 1506, 210, 52, (196, 218, 246, 62))
    soft_ellipse(img, 824, 1506, 210, 52, (196, 218, 246, 56))
    fog_band(img, 1396, alpha=20, ry=42)
    d = BlendDraw(img)
    pine(d, 30, 1576, 308); pine(d, 1052, 1556, 266)
    return img

PLATES = None
SHADOW = None
def build_plates():
    global PLATES, SHADOW
    if PLATES is None:
        PLATES = [plate_street(), plate_map(), plate_bridge(), plate_interior(),
                  plate_clock(), plate_mechanism(), plate_top()]
        SHADOW = shadow_sprite()
    return PLATES

# ------------------------------------------------------------ character cache
_CHAR_CACHE = {}
def char_sprite(t, walk, fear, mouth, firm, look, raise_k):
    phase = (t * 4.6) % math.tau
    blink = 0.0
    for bt in (1.8, 5.2, 9.4, 13.7, 17.9, 22.3, 26.1, 30.4, 34.2):
        if abs(t - bt) < 0.09: blink = max(blink, 1 - abs(t - bt) / 0.09)
    # Continuous 60fps pose. v6 quantized t to 0.2s and most fields coarsely,
    # so the character held poses then jumped (perceived travadinhas).
    pose = dict(t=t, phase=phase, walk=walk, look=look, fear=fear,
                mouth=mouth, firm=firm, blink=blink,
                lantern_raise=raise_k, lean=walk * 0.25,
                swing=math.sin(t * 2.3) * 0.4,
                flicker=1 + 0.06 * math.sin(t * 21))
    key = tuple(sorted(pose.items())) if not isinstance(pose["look"], tuple) else \
        (pose["t"], pose["phase"], pose["walk"], pose["look"], pose["fear"],
         pose["mouth"], pose["firm"], pose["blink"], pose["lantern_raise"],
         pose["lean"], pose["swing"], pose["flicker"])
    if key not in _CHAR_CACHE:
        if len(_CHAR_CACHE) > 24: _CHAR_CACHE.clear()
        _CHAR_CACHE[key] = character(pose)[0].crop((180, 60, 900, 1290))
    return _CHAR_CACHE[key]

def place_char(frame, t, cx, feet_y, scale, walk=0.0, fear=0.2, mouth=0.1,
               firm=0.0, look=(0.2, 0.2), raise_k=0.3):
    spr = char_sprite(t, walk, fear, mouth, firm, look, raise_k)
    w2, h2 = int(720 * scale), int(1230 * scale)
    spr2 = resize_premul(spr, (w2, h2))
    paste_glow(frame, SOFT_DARK, cx + 18, feet_y + 12, 520 * scale / 0.7, 0.85)
    paste_subpixel(frame, spr2, cx - 360 * scale, feet_y - 1200 * scale)

def place_shadow(frame, cx, feet_y, hgt, alpha):
    if alpha <= 0.02: return
    wid = int(hgt * 720 / 1080)
    spr = resize_premul(SHADOW, (wid, int(hgt)))
    spr.putalpha(spr.getchannel("A").point(lambda v: int(v * alpha)))
    paste_glow(frame, SOFT_DARK, cx, feet_y + 8, wid * 1.2, 0.7 * alpha)
    paste_subpixel(frame, spr, cx - wid / 2, feet_y - hgt)

_snow_r = random.Random(99)
SNOW = [(_snow_r.uniform(-40, W + 40), _snow_r.uniform(0, H), _snow_r.uniform(2, 6),
         _snow_r.uniform(50, 140), _snow_r.uniform(0, math.tau)) for _ in range(70)]
_vig = None
def vignette():
    global _vig
    if _vig is None:
        y, x = np.mgrid[0:H, 0:W]
        dd = np.sqrt(((x - W / 2) / (W * .74)) ** 2 + ((y - H / 2) / (H * .64)) ** 2)
        a = np.clip(dd - .66, 0, 1) ** 1.6 * 130
        arr = np.zeros((H, W, 4), np.uint8); arr[..., 3] = a.astype(np.uint8); arr[..., 2] = 24
        _vig = Image.fromarray(arr, "RGBA")
    return _vig

def scene_at(t):
    for sc in SCENES:
        if t < sc["end"]: return sc
    return SCENES[-1]

def render_frame(t):
    plates = build_plates()
    sc = scene_at(t); idx = sc["idx"]
    k = clamp((t - sc["start"]) / max(0.01, (sc["speech_end"] - sc["start"])))
    # camera: push-in suave por cena (crop subpixel via resize bilinear)
    zoom = lerp(1.0, 1.07, smooth(0, 1, k))
    cw, ch = PW / zoom, PH / zoom
    pan_x = math.sin(k * math.pi) * 14 * (1 if idx % 2 == 0 else -1)
    ox = clamp((PW - cw) / 2 + pan_x, 0, PW - cw)
    oy = clamp((PH - ch) / 2 - k * 18, 0, PH - ch)
    plate = plates[idx]
    # crossfade curto na entrada da cena (cena anterior em movimento nao congela:
    # usa a placa anterior com o mesmo crop; 0,16s)
    # True subpixel camera (v6 int crop held then jumped 1px).
    affine = (cw / W, 0, ox, 0, ch / H, oy)
    frame = plate.transform((W, H), Image.AFFINE, affine, resample=Image.BILINEAR)
    if idx > 0 and t - sc["start"] < 0.16:
        prev = plates[idx - 1].transform((W, H), Image.AFFINE, affine,
                                         resample=Image.BILINEAR)
        frame = Image.blend(prev, frame, clamp((t - sc["start"]) / 0.16))
    d = BlendDraw(frame)
    # transform nominal(1080x1920) -> tela
    def S(x, y):
        return ((x + OX - ox) * W / cw, (y + OY - oy) * H / ch)
    sc_ = W / cw  # escala nominal->tela (~0,9)

    if idx == 0:  # rua: sai andando, sombra olha da janela amarela
        cx = lerp(430, 360, smooth(0, 1, k)); fy = lerp(1560, 1610, k)
        # pegadas ciano atras (progresso de saida)
        for i in range(6):
            fk = i / 5
            if k * 1.15 < fk: continue
            px, py = S(lerp(640, cx + 60, fk), lerp(1400, fy - 10, fk))
            paste_glow(frame, GLOW_CYAN, px, py, 90 * sc_, 0.5)
            d = BlendDraw(frame)
            d.ellipse([px - 16 * sc_, py - 8 * sc_, px + 16 * sc_, py + 8 * sc_],
                      fill=(140, 236, 255, 220))
        place_char(frame, t, *S(cx, fy), 0.68 * sc_, walk=1.0, fear=0.55,
                   mouth=0.35, look=(-0.5, 0.1), raise_k=0.35)
    elif idx == 1:  # mapa: rota desenha ate o relogio
        pts = [S(x, y) for x, y in ROUTE]
        # rota tracejada progressiva
        total_seg = len(pts) - 1
        prog = smooth(0.08, 0.92, k) * total_seg
        for i in range(total_seg):
            if prog <= i: break
            a, b = pts[i], pts[i + 1]
            kk = clamp(prog - i)
            ex, ey = lerp(a[0], b[0], kk), lerp(a[1], b[1], kk)
            steps = 7
            for s_i in range(steps):
                if s_i % 2: continue
                x0 = lerp(a[0], ex, s_i / steps); y0 = lerp(a[1], ey, s_i / steps)
                x1 = lerp(a[0], ex, (s_i + 1) / steps); y1 = lerp(a[1], ey, (s_i + 1) / steps)
                d.line([(x0, y0), (x1, y1)], fill=(196, 84, 70, 255), width=9)
        # marcador pulsante na posicao atual da rota
        i0 = min(total_seg - 1, int(prog)); kk = clamp(prog - i0)
        mx = lerp(pts[i0][0], pts[i0 + 1][0], kk); my = lerp(pts[i0][1], pts[i0 + 1][1], kk)
        pulse = 1 + 0.18 * math.sin(t * 6)
        d.ellipse([mx - 20 * pulse, my - 20 * pulse, mx + 20 * pulse, my + 20 * pulse],
                  fill=(196, 84, 70, 255), outline=(255, 255, 255, 255), width=6)
        place_char(frame, t, *S(760, 1740), 0.52 * sc_, walk=0.0, fear=0.25,
                   mouth=0.15, look=(-0.7, -0.4), raise_k=0.8)
    elif idx == 2:  # ponte: atravessa, lanterna gasta
        cx = lerp(240, 820, smooth(0, 1, k))
        fy = bridge_deck_y(cx) + 58
        for i in range(8):  # pegadas na ponte atras dela
            pxw = cx - 70 - i * 64
            if pxw < 110: continue
            px, py = S(pxw, bridge_deck_y(pxw) + 52)
            paste_glow(frame, GLOW_CYAN, px, py, 80 * sc_, 0.45)
            d = BlendDraw(frame)
            d.ellipse([px - 15 * sc_, py - 7 * sc_, px + 15 * sc_, py + 7 * sc_],
                      fill=(140, 236, 255, 210))
        place_char(frame, t, *S(cx, fy), 0.62 * sc_, walk=1.0, fear=0.45,
                   mouth=0.3, look=(0.7, 0.35), raise_k=0.55)
        # reflexo da lanterna na agua
        rx, ry = S(cx + 150, 1560)
        paste_glow(frame, GLOW_WARM, rx, ry, 340, 0.35 + 0.1 * math.sin(t * 5))
        d = BlendDraw(frame)  # v6: faixas do reflexo tremulando na agua
        for i in range(6):
            yy = ry + 60 + i * 52; ww = 120 - i * 11
            xx = rx + math.sin(t * 2.2 + i * 1.6) * 22
            d.line([(xx - ww / 2, yy), (xx + ww / 2, yy)],
                   fill=(255, 206, 120, max(30, 104 - i * 13)), width=6)
    elif idx == 3:  # interior casa verde: pega a engrenagem
        # fogo da lareira
        fx, fy2 = S(890, 1300)
        for i in range(5):
            fh = (90 + 36 * math.sin(t * 9 + i * 1.7)) * sc_
            d.polygon([(fx - 52 * sc_ + i * 26 * sc_, fy2), (fx - 40 * sc_ + i * 26 * sc_, fy2 - fh),
                       (fx - 28 * sc_ + i * 26 * sc_, fy2)],
                      fill=(255, 150 + i * 14, 60, 235))
        paste_glow(frame, GLOW_WARM, fx, fy2 - 70, 460, 0.44 + 0.09 * math.sin(t * 11))  # v6 tremula
        d = BlendDraw(frame)
        d.rectangle([fx - 70 * sc_, fy2 - 6, fx + 70 * sc_, fy2 + 16], fill=(70, 44, 34, 255))
        # engrenagem na mesa -> voa p/ inventario (canto sup. direito HUD)
        pick = smooth(0.55, 0.85, k)
        gx0, gy0 = S(760, 1130)
        gx = lerp(gx0, 880, pick); gy = lerp(gy0, 128, pick) - math.sin(pick * math.pi) * 130
        gr = lerp(74, 30, pick) * sc_
        if pick < 1:
            paste_glow(frame, GLOW_WARM, gx, gy, gr * 4.4, 0.55)
            draw_gear(frame, gx, gy, gr, t * (0.6 + pick * 3))
            d = BlendDraw(frame)
        place_char(frame, t, *S(430, 1620), 0.66 * sc_, walk=0.25 * (1 - k),
                   fear=0.2, mouth=0.45 * smooth(0.4, 0.7, k), look=(0.8, 0.0), raise_k=0.6)
    elif idx == 4:  # relogio: encaixa engrenagem, casa verde acende (2/3)
        fit = smooth(0.12, 0.5, k)
        gx0, gy0 = S(660, 1240); gx1, gy1 = S(540, 952)
        gx, gy = lerp(gx0, gx1, fit), lerp(gy0, gy1, fit)
        draw_gear(frame, gx, gy, 62 * sc_, fit * 2.4 + max(0, k - 0.5) * 3.2)
        d = BlendDraw(frame)
        # ponteiros giram apos encaixar
        ang_h = -math.pi / 2 + smooth(0.5, 1, k) * 0.9
        ang_m = -math.pi / 2 + smooth(0.5, 1, k) * 5.2
        ccx, ccy = S(540, 720)
        d.line([(ccx, ccy), (ccx + math.cos(ang_h) * 62 * sc_, ccy + math.sin(ang_h) * 62 * sc_)],
               fill=(50, 42, 72, 255), width=13)
        d.line([(ccx, ccy), (ccx + math.cos(ang_m) * 92 * sc_, ccy + math.sin(ang_m) * 92 * sc_)],
               fill=(50, 42, 72, 255), width=9)
        d.ellipse([ccx - 13, ccy - 13, ccx + 13, ccy + 13], fill=(240, 196, 92, 255))
        # casa verde acende
        lit = smooth(0.55, 0.72, k)
        if lit > 0:
            for (wx, wy) in [(56, 988), (151, 988), (56, 1132)]:
                px, py = S(wx + 32, wy + 48)
                paste_glow(frame, GLOW_WARM, px, py, 300 * sc_, 0.75 * lit)
                d = BlendDraw(frame)
                c = mix((26, 34, 64), (255, 205, 110), lit)
                x0, y0 = S(wx, wy); x1, y1 = S(wx + 65, wy + 96)
                d.rectangle([x0, y0, x1, y1], fill=c + (255,),
                            outline=(52, 38, 44, 255), width=5)
            # selo 2/3 pulando
            pop = max(0.05, spring(smooth(0.62, 0.95, k)))
            if pop < 0.3: pop = 0.3
            sx, sy = S(141, 820)
            d.rounded_rectangle([sx - 86 * pop, sy - 40 * pop, sx + 86 * pop, sy + 40 * pop], min(22, 36 * pop),
                                fill=(255, 214, 64, 255), outline=(140, 100, 40, 255), width=5)
            d.text((sx, sy), "2/3 ✓", font=ImageFont.truetype(FONT, int(46 * pop) + 8),
                   fill=(70, 50, 20, 255), anchor="mm")
        place_char(frame, t, *S(360, 1640), 0.64 * sc_, walk=0.0, fear=0.3,
                   mouth=0.5 * smooth(0.55, 0.8, k), look=(0.0, -0.6), raise_k=0.9)
        draw_gear(frame, gx, gy, 62 * sc_, fit * 2.4 + max(0, k - 0.5) * 3.2)
        d = BlendDraw(frame)
    elif idx == 5:  # mecanismo: sobe escada, sombra atras, lanterna 1/5
        # engrenagens grandes girando ao fundo
        for (gxw, gyw, gr, sp) in [(250, 620, 190, 0.35), (560, 480, 140, -0.5),
                                   (820, 900, 160, 0.42), (330, 1020, 120, -0.6)]:
            gx, gy = S(gxw, gyw)
            draw_gear(frame, gx + 16, gy + 18, gr * sc_, t * sp,
                      color=(20, 20, 38), outline=(20, 20, 38))  # v6 sombra
            draw_gear(frame, gx, gy, gr * sc_, t * sp, color=(150, 128, 84))
        d = BlendDraw(frame)
        cx = lerp(300, 700, smooth(0, 1, k))
        fy = lerp(1560, 940, smooth(0, 1, k))
        # sombra subindo atras (menor, mais abaixo)
        shx = lerp(190, 470, smooth(0.1, 1, k)); shy = lerp(1740, 1240, smooth(0.1, 1, k))
        place_shadow(frame, *S(shx, shy), 640 * sc_, smooth(0.05, 0.4, k) * 0.96)
        flick = 0.75 + 0.25 * math.sin(t * 17) * smooth(0.5, 1, k)
        place_char(frame, t, *S(cx, fy), 0.60 * sc_, walk=0.8, fear=0.75,
                   mouth=0.55, look=(-0.6, 0.3), raise_k=0.7)
        lx, ly = S(cx + 170, fy - 420)
        paste_glow(frame, GLOW_WARM, lx, ly, 420 * flick, 0.4)
    else:  # topo: decisao GIRAR x APAGAR
        # ponteiros tremendo perto da meia-noite
        tremble = math.sin(t * 26) * 0.012
        ccx, ccy = S(540, 860)
        for ang, ln, wd in [(-math.pi / 2 - 0.16 + tremble, 210, 22),
                            (-math.pi / 2 + 0.05 + tremble * 2, 300, 15)]:
            d.line([(ccx, ccy), (ccx + math.cos(ang) * ln * sc_, ccy + math.sin(ang) * ln * sc_)],
                   fill=(50, 42, 72, 255), width=wd)
        d.ellipse([ccx - 24, ccy - 24, ccx + 24, ccy + 24], fill=(240, 196, 92, 255),
                  outline=(140, 100, 40, 255), width=6)
        place_shadow(frame, *S(150, 1620), 720 * sc_, 0.92)
        place_char(frame, t, *S(560, 1572), 0.66 * sc_, walk=0.0, fear=0.55,
                   mouth=0.15, firm=smooth(0.3, 0.6, k), look=(0.05, -0.05), raise_k=0.85)
        # chips da decisao (pulsam alternados)
        d.text((540, 1586), "Comenta só 1 palavra:", font=ImageFont.truetype(FONT, 40),
               fill=(255, 255, 255, 255), anchor="mm",
               stroke_width=4, stroke_fill=(8, 10, 26, 255))
        for i, (label, col) in enumerate([("GIRAR", (255, 214, 64)),
                                          ("APAGAR", (120, 224, 255))]):
            pulse = 0.5 + 0.5 * math.sin(t * 3.6 + i * math.pi)
            cx = 278 + i * 524; cy = 1648
            d.rounded_rectangle([cx - 252, cy - 46, cx + 252, cy + 46], 28,
                                fill=(8, 12, 34, int(205 + 40 * pulse)),
                                outline=col + (255,), width=int(4 + 4 * pulse))
            d.text((cx, cy), label, font=ImageFont.truetype(FONT, 52),
                   fill=col + (255,), anchor="mm")

    # neve / nevoa (fora dos interiores)
    if idx in (0, 2, 4, 6):
        d = BlendDraw(frame)
        for (x0, y0, size, speed, ph0) in SNOW:
            y = (y0 + t * speed) % (H + 40) - 20
            x = x0 + math.sin(t * 0.9 + ph0) * 30
            d.ellipse([x, y, x + size, y + size], fill=(240, 246, 255, 170))
        paste_glow(frame, GLOW_FOG, W / 2 + math.sin(t * .3) * 160, 1330, 1500, 0.13)
    frame.alpha_composite(vignette())
    draw_hud(frame, t, idx)
    draw_caption(frame, t)
    if t < 1.15:
        # CAPA NO PRIMEIRO FRAME (feed): titulo + gancho legiveis ja em t=0,
        # somem ate 1,15s sem tapar o rosto da Lumi
        fade = 1 - smooth(0.75, 1.15, t)
        d = BlendDraw(frame)
        d.text((540, 356), "LUMI · EP. 6", font=ImageFont.truetype(FONT, 104),
               fill=(255, 255, 255, int(255 * fade)), anchor="mm",
               stroke_width=7, stroke_fill=(10, 12, 40, int(255 * fade)))
        hook = "A SOMBRA ESTAVA DENTRO!"
        tw = d.textlength(hook, font=ImageFont.truetype(FONT, 52))
        d.rounded_rectangle([(W - tw) / 2 - 30, 424, (W + tw) / 2 + 30, 508], 30,
                            fill=(196, 64, 66, int(235 * fade)),
                            outline=(255, 214, 64, int(255 * fade)), width=4)
        d.text((540, 466), hook, font=ImageFont.truetype(FONT, 52),
               fill=(255, 255, 255, int(255 * fade)), anchor="mm")
    return frame.convert("RGB")

# ------------------------------------------------------------ audio
def synth_audio(path):
    sr = 48000; n = int(DUR * sr)
    music = np.zeros((n, 2), np.float32); sfx = np.zeros((n, 2), np.float32)
    voice = np.zeros((n, 2), np.float32)
    rng = np.random.default_rng(20261219)
    tt = np.arange(n) / sr
    # vento suave estereo decorrelacionado
    for ch in range(2):
        noise = rng.normal(0, 1, n).astype(np.float32)
        ker = np.ones(2400, np.float32) / 2400
        wind = np.convolve(noise, ker, mode="same") * 2.6
        music[:, ch] += wind * (0.05 + 0.02 * np.sin(2 * np.pi * 0.07 * tt + ch * 2))
    # piano baixo minimalista (Am - F - C - E), notas esparsas
    chords = [[110.0, 164.8, 220.0], [87.3, 130.8, 174.6],
              [98.0, 146.8, 196.0], [82.4, 123.5, 164.8]]
    for bar in range(int(DUR // 3.6) + 1):
        chord = chords[bar % 4]
        for j, f in enumerate(chord):
            start = bar * 3.6 + j * 0.9
            if start >= DUR: break
            i0 = int(start * sr); ln = min(int(2.4 * sr), n - i0)
            env = np.exp(-np.arange(ln) / (0.85 * sr)) * (1 - np.exp(-np.arange(ln) / (0.012 * sr)))
            tone = (np.sin(2 * np.pi * f * np.arange(ln) / sr) * 0.75 +
                    np.sin(2 * np.pi * f * 2 * np.arange(ln) / sr) * 0.22 +
                    np.sin(2 * np.pi * f * 3 * np.arange(ln) / sr) * 0.07) * env
            pan = 0.35 + 0.3 * j / 2
            music[i0:i0 + ln, 0] += tone * (1 - pan) * 0.16
            music[i0:i0 + ln, 1] += tone * pan * 0.16
    def add_tone(buf, start, freq, dur, amp, pan=0.5, decay=6.0):
        i0 = int(start * sr); ln = min(int(dur * sr), n - i0)
        if ln <= 0: return
        env = np.exp(-np.arange(ln) / (dur * sr / decay))
        tone = np.sin(2 * np.pi * freq * np.arange(ln) / sr) * env * amp
        buf[i0:i0 + ln, 0] += tone * (1 - pan); buf[i0:i0 + ln, 1] += tone * pan
    def add_click(start, amp=0.20, pan=0.5):
        i0 = int(start * sr); ln = int(0.05 * sr)
        env = np.exp(-np.arange(ln) / (0.008 * sr))
        tone = rng.normal(0, 1, ln).astype(np.float32) * env * amp
        sfx[i0:i0 + ln, 0] += tone * (1 - pan); sfx[i0:i0 + ln, 1] += tone * pan
    # SFX por cena: cadeado, passos ponte, engrenagem, casa acende, tique-taque
    add_click(SCENES[0]["start"] + 0.25, 0.30, 0.72); add_tone(sfx, SCENES[0]["start"] + 0.25, 190, 0.35, 0.14, 0.72)
    for i in range(7):
        add_click(SCENES[2]["start"] + 0.35 + i * 0.48, 0.10, 0.3 + i * 0.07)
    add_tone(sfx, SCENES[3]["start"] + 2.1, 1320, 0.5, 0.10, 0.65)
    add_tone(sfx, SCENES[4]["start"] + 1.7, 880, 0.7, 0.11, 0.4)
    add_tone(sfx, SCENES[4]["start"] + 2.5, 1174, 0.9, 0.11, 0.3)
    add_tone(sfx, SCENES[4]["start"] + 2.5, 1568, 0.9, 0.07, 0.3)
    for i in range(10):  # tique-taque cenas 6-7
        st = SCENES[5]["start"] + 0.4 + i * 0.85
        if st < DUR - 0.2: add_click(st, 0.13, 0.5)
    add_tone(sfx, SCENES[6]["start"] + 0.1, 65, 2.6, 0.16, 0.5, decay=2.2)  # drone decisao
    # voz nos timestamps da timeline
    for sc in SCENES:
        raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", sc["wav"],
                                       "-f", "f32le", "-ac", "1", "-ar", str(sr), "-"])
        v = np.frombuffer(raw, np.float32)
        i0 = int(sc["start"] * sr); ln = min(len(v), n - i0)
        voice[i0:i0 + ln, 0] += v[:ln]; voice[i0:i0 + ln, 1] += v[:ln]
    # ducking: musica ~20dB abaixo da voz quando ha fala
    env = np.abs(voice[:, 0])
    ker = np.ones(4800, np.float32) / 4800
    env = np.convolve(env, ker, mode="same")
    duck = 1.0 - 0.90 * np.clip(env * 6, 0, 1)
    mixdown = voice * 0.92 + music * duck[:, None] * 0.28 + sfx
    # fade out final
    fade = np.ones(n, np.float32); fl = int(0.5 * sr)
    fade[-fl:] = np.linspace(1, 0, fl)
    mixdown *= fade[:, None]
    peak = np.max(np.abs(mixdown)) or 1
    mixdown *= 0.89 / peak
    raw = (np.clip(mixdown, -1, 1) * 32767).astype(np.int16).tobytes()
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "s16le", "-ar", str(sr),
                          "-ac", "2", "-i", "-", path], stdin=subprocess.PIPE)
    p.communicate(raw)

# ------------------------------------------------------------ render/QA
def render_chunk(a, b, seg):
    cmd = ["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
           "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
           "-c:v", "libx264", "-profile:v", "high", "-preset", "fast",
           "-tune", "animation", "-crf", "16", "-maxrate", "12M",
           "-bufsize", "24M", "-g", "60", "-bf", "2", "-refs", "3",
           "-pix_fmt", "yuv420p", seg]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(a, b):
        p.stdin.write(render_frame(f / FPS).tobytes())
    p.stdin.close(); p.wait()
    print(f"CHUNK {a}-{b} ok cache={len(_CHAR_CACHE)}", flush=True)

def qa_final(path):
    probe = json.loads(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries",
         "format=duration:stream=codec_type,width,height,avg_frame_rate,sample_rate,channels",
         "-of", "json", path]))
    v = [s for s in probe["streams"] if s["codec_type"] == "video"][0]
    dur = float(probe["format"]["duration"])
    assert (v["width"], v["height"]) == (W, H), v
    assert abs(eval(v["avg_frame_rate"]) - FPS) < 0.5, v
    assert abs(dur - DUR) < 0.4, (dur, DUR)
    loud = subprocess.run(["ffmpeg", "-i", path, "-vn", "-af",
                           "loudnorm=print_format=json", "-f", "null", "-"],
                          capture_output=True, text=True).stderr
    stats = json.loads(loud[loud.rindex("{"):loud.rindex("}") + 1])
    print(f"QA FINAL: {W}x{H} {FPS}fps {dur:.2f}s LUFS={stats['input_i']} TP={stats['input_tp']}")
    assert abs(float(stats["input_i"]) + 14) < 0.8, stats
    assert float(stats["input_tp"]) <= -1.2, stats
    a = [s for s in probe["streams"] if s["codec_type"] == "audio"][0]
    assert int(a["sample_rate"]) == 48000 and int(a["channels"]) == 2, a
    # freeze detect: nenhum trecho congelado >0,6s (legenda/animacao travada)
    fr = subprocess.run(["ffmpeg", "-i", path, "-vf", "freezedetect=n=-55dB:d=0.6",
                         "-f", "null", "-"], capture_output=True, text=True).stderr
    freezes = [ln for ln in fr.splitlines() if "freeze_start" in ln]
    print("QA FREEZE(>0.6s):", freezes if freezes else "nenhum")
    return stats, freezes

def main():
    os.makedirs(BUILD, exist_ok=True)
    cq = caption_qa()
    print(f"TIMELINE dur={DUR:.2f}s cenas={len(SCENES)} legenda={cq['blocks']} blocos "
          f"max_hold={cq['max_block_hold_s']}s")
    for sc in SCENES:
        print(f"  cena{sc['idx']+1} {sc['start']:.2f}-{sc['speech_end']:.2f}s {sc['text']}")
    if "--chunk" in sys.argv:
        i = sys.argv.index("--chunk")
        render_chunk(int(sys.argv[i + 1]), int(sys.argv[i + 2]), sys.argv[i + 3]); return
    marks = [sc["start"] + (sc["speech_end"] - sc["start"]) * f
             for sc in SCENES for f in (0.35, 0.85)]
    if "--stills" in sys.argv:
        for m in marks:
            render_frame(m).save(os.path.join(BUILD, f"still-{m:.1f}.png"))
        sheet = Image.new("RGB", (1080, 1920), (10, 12, 32))
        for i, m in enumerate(marks[:8]):
            sheet.paste(Image.open(os.path.join(BUILD, f"still-{m:.1f}.png")).resize((270, 480)),
                        ((i % 4) * 270, (i // 4) * 480))
        for i, m in enumerate(marks[8:]):
            sheet.paste(Image.open(os.path.join(BUILD, f"still-{m:.1f}.png")).resize((270, 480)),
                        ((i % 4) * 270, 960 + (i // 4) * 480))
        sheet.save(os.path.join(BUILD, "stills-sheet.png"))
        print("STILLS ok"); return
    audio = os.path.join(BUILD, "mix.wav"); synth_audio(audio)
    total = int(DUR * FPS); n = 4
    bounds = [(round(total * i / n), round(total * (i + 1) / n)) for i in range(n)]
    procs, segs = [], []
    for i, (a, b) in enumerate(bounds):
        seg = os.path.join(BUILD, f"seg{i}.mp4"); segs.append(seg)
        procs.append(subprocess.Popen([sys.executable, __file__, "--chunk",
                                       str(a), str(b), seg]))
    for p in procs:
        if p.wait() != 0: raise SystemExit("chunk failed")
    lst = os.path.join(BUILD, "segs.txt")
    open(lst, "w").write("".join(f"file '{s}'\n" for s in segs))
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                    "-i", lst, "-i", audio, "-c:v", "copy", "-c:a", "aac",
                    "-b:a", "192k", "-ar", "48000", "-ac", "2",
                    "-af", f"loudnorm=I=-14:TP=-1.8:LRA=11,aresample=48000,apad,atrim=0:{DUR:.3f}",
                    "-shortest", "-movflags", "+faststart", OUT], check=True)
    base = OUT.rsplit(".", 1)[0]
    thumbs = []
    for m in marks:
        p = os.path.join(BUILD, f"qa-{m:.1f}.png")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(m), "-i", OUT,
                        "-frames:v", "1", p], check=True)
        thumbs.append(Image.open(p))
    sheet = Image.new("RGB", (1080, 1920), (10, 12, 32))
    for i, th in enumerate(thumbs):
        sheet.paste(th.resize((270, 480)), ((i % 4) * 270, (i // 4) * 480))
    sheet.save(base + "-contact-sheet.png")
    # capa do feed = PRIMEIRO FRAME do video (sem arte separada)
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", OUT,
                    "-frames:v", "1", base + "-capa.png"], check=True)
    stats, freezes = qa_final(OUT)
    import hashlib, time
    def sha(path):
        h = hashlib.sha256()
        with open(path, "rb") as fh:
            for blk in iter(lambda: fh.read(1 << 20), b""): h.update(blk)
        return h.hexdigest()
    qa = dict(spec=f"{W}x{H} {FPS}fps {DUR:.2f}s", scenes=len(SCENES),
              progress="rua->mapa->ponte(lanterna 3->2)->casa verde(engrenagem)->"
                       "relogio(casas 1/3->2/3)->mecanismo(lanterna 1/5)->GIRAR x APAGAR",
              caption=cq, loudness_lufs=stats["input_i"], true_peak=stats["input_tp"],
              freeze_over_0_6s=freezes,
              first_frame_is_feed_cover=True,
              decision_one_word=dict(options=["GIRAR", "APAGAR"],
                  comment_prompt="Comenta só 1 palavra: GIRAR ou APAGAR",
                  tie_break="definir com Nicolas antes de postar"),
              related_videos_plan=dict(
                  previous="Ep. 5 (trancar a porta) — linkar como video relacionado/"
                           "anterior na serie/playlist e no comentario fixado",
                  next="Ep. 7 (resultado GIRAR x APAGAR) — agendar como seguinte "
                       "da serie; no YouTube usar video relacionado/tela final, "
                       "no Instagram/TikTok/Facebook manter na mesma serie/playlist",
                  post_caption="Lumi Ep. 6 — a sombra estava dentro! Casas 2/3, "
                               "lanterna 1/5. Comenta só 1 palavra: GIRAR ou APAGAR. "
                               "Me segue e curte para a parte 7."),
              timeline=[dict(scene=sc["idx"] + 1, start=round(sc["start"], 3),
                             speech_end=round(sc["speech_end"], 3), text=sc["text"])
                        for sc in SCENES],
              files={os.path.basename(f): sha(f) for f in
                     (OUT, base + "-capa.png", base + "-contact-sheet.png")},
              generated_at=time.strftime("%Y-%m-%dT%H:%M:%S%z"))
    with open(os.path.join(BUILD, "qa.json"), "w") as fh:
        json.dump(qa, fh, indent=2, ensure_ascii=False)
    print("OUT:", OUT)

if __name__ == "__main__":
    main()
