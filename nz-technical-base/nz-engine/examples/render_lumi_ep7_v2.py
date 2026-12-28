#!/usr/bin/env python3
"""Lumi Ep.7 v2 — remake qualidade v4/v7 (correcao Nicolas 2026-12-21:
"Lumi ainda nao esta com aquela qualidade boa").

Mesma historia/audio/legendas do Ep.7 agendado, mas com a Lumi detalhada
da v4 aprovada (render_lumi_v4.character via render_lumi_ep6_v7), 60fps
nativo, 8 planos/cenarios variados (rua casa verde -> soleira -> hall ->
relogio close -> escada/mecanismo -> janela/sombra -> pegadas soleira ->
decisao), HUD progresso contavel (casas 1/3, lanterna 46%->35%, chave,
objetivo por cena), camera subpixel push/pan, parallax placa+personagem+
foreground (neve/nevoa/pegadas), legenda limpa sincronizada (captions
medidas do Ep.7), audio existente loudnorm -14 LUFS TP -1.5.
"""
import json, math, os, random, subprocess, sys
sys.path.insert(0, os.path.join(os.path.expanduser("~/workspace/nz-engine"), "examples"))
import numpy as np
from PIL import Image, ImageDraw, ImageFont
import render_lumi_ep6_v7 as e6
from render_lumi_ep6_v7 import (BlendDraw, clamp, lerp, smooth, spring, mix,
    paste_glow, paste_subpixel, place_char, place_shadow, draw_gear,
    vignette, SNOW, PW, PH, OX, OY, FONT)
from render_lumi_v4 import GLOW_WARM, GLOW_CYAN, GLOW_FOG, SOFT_DARK

W, H, FPS, DUR = 1080, 1920, 60, 44.70
GOAL = os.path.expanduser("~/workspace/goals/3-anima-es-por-dia-na-nz-anims")
FILES = os.path.join(GOAL, "files/2026-12-21")
OUT = os.path.join(FILES, "2026-12-21-20h-lumi-ep7-girei-a-chave-v2.mp4")
AUDIO = os.path.expanduser("~/workspace/animation-films/2026-12-21/2026-12-21-20h-lumi-ep7-girei-a-chave-audio.wav")
CAPS = json.load(open(os.path.join(FILES, "2026-12-21-20h-lumi-ep7-captions.json")))
# (start, end, plate_idx, objetivo, bateria%)
SCENES = [
    (0.00, 4.28, 0, "GIRAR A CHAVE", 46),
    (4.28, 9.58, 3, "ENTRAR NA CASA VERDE", 44),
    (9.58, 14.80, 3, "EXPLORAR O HALL", 43),
    (14.80, 20.77, 6, "O RELOGIO PARADO", 41),
    (20.77, 25.12, 5, "SUBIR A ESCADA", 40),
    (25.12, 30.16, 3, "A SOMBRA NA JANELA", 38),
    (30.16, 36.17, 0, "PEGADAS NA SOLEIRA", 37),
    (36.17, 44.70, 6, "DECIDE: ACENDER x ESCONDER", 35),
]
HUD = ImageFont.truetype(FONT, 40); HUDS = ImageFont.truetype(FONT, 32)
CAPF = ImageFont.truetype(FONT, 62)

def scene_at(t):
    for i, s in enumerate(SCENES):
        if t < s[1]: return i, s
    return len(SCENES) - 1, SCENES[-1]

def draw_hud(img, idx, batt):
    d = BlendDraw(img)
    d.rounded_rectangle([36, 34, W - 36, 196], 30, fill=(8, 12, 34, 205),
                        outline=(120, 160, 220, 160), width=3)
    d.text((62, 52), "LUMI · EP. 7", font=HUD, fill=(255, 214, 64, 255))
    hx = 470
    for i in range(3):
        c = (255, 196, 92) if i < 1 else (70, 80, 115)
        d.polygon([(hx + i * 58, 66), (hx + 22 + i * 58, 46), (hx + 44 + i * 58, 66)], fill=c + (255,))
        d.rectangle([hx + 6 + i * 58, 66, hx + 38 + i * 58, 94], fill=c + (255,))
    d.text((hx + 182, 52), "CASAS 1/3", font=HUD, fill=(255, 255, 255, 255))
    d.text((62, 118), "LANTERNA", font=HUDS, fill=(190, 220, 255, 255))
    d.rounded_rectangle([262, 120, 262 + 220, 150], 10, outline=(150, 180, 220, 255), width=3)
    bw = int(214 * batt / 100)
    d.rounded_rectangle([265, 123, 265 + bw, 147], 8,
                        fill=(255, 214, 64, 255) if batt > 38 else (255, 140, 80, 255))
    d.text((500, 116), f"{batt}%", font=HUDS, fill=(255, 255, 255, 255))
    d.text((640, 116), "CHAVE ✓" if idx >= 1 else "CHAVE …", font=HUDS, fill=(255, 224, 150, 255))
    obj = "OBJETIVO: " + SCENES[idx][3]
    tw = d.textlength(obj, font=HUDS)
    d.rounded_rectangle([(W - tw) / 2 - 22, 208, (W + tw) / 2 + 22, 262], 24,
                        fill=(8, 12, 34, 185), outline=(255, 214, 64, 140), width=2)
    d.text(((W - tw) / 2, 218), obj, font=HUDS, fill=(255, 240, 200, 255))

def draw_caption(img, t):
    for c in CAPS:
        if c["start"] <= t < c["end"] + 0.08:
            txt = c["text"]; d = BlendDraw(img)
            words = txt.split()
            # palavra-chave amarela: ultima palavra substantiva
            widths = [d.textlength(w + " ", font=CAPF) for w in words]
            total = sum(widths) - d.textlength(" ", font=CAPF)
            x = (W - total) / 2; y = 1690
            for i, w in enumerate(words):
                col = (255, 214, 64, 255) if i == len(words) - 1 and len(w) > 3 else (255, 255, 255, 255)
                d.text((x, y), w, font=CAPF, fill=col, stroke_width=5, stroke_fill=(8, 10, 26, 255))
                x += widths[i]
            return

def footprints(frame, S, sc_, pts, k, alpha=220):
    d = BlendDraw(frame)
    for i, (px0, py0) in enumerate(pts):
        if k * 1.2 < i / max(1, len(pts) - 1): continue
        px, py = S(px0, py0)
        paste_glow(frame, GLOW_CYAN, px, py, 95 * sc_, 0.5)
        d = BlendDraw(frame)
        off = 18 if i % 2 else -18
        d.ellipse([px - 17 * sc_ + off * sc_, py - 9 * sc_, px + 17 * sc_ + off * sc_, py + 9 * sc_],
                  fill=(140, 236, 255, alpha))

def render_frame(t):
    plates = e6.build_plates()
    idx, (st, en, pidx, obj, batt) = scene_at(t)
    k = clamp((t - st) / max(0.01, en - st))
    zoom = lerp(1.0, 1.08, smooth(0, 1, k))
    cw, ch = PW / zoom, PH / zoom
    pan_x = math.sin(k * math.pi) * 16 * (1 if idx % 2 == 0 else -1)
    ox = clamp((PW - cw) / 2 + pan_x, 0, PW - cw)
    oy = clamp((PH - ch) / 2 - k * 20, 0, PH - ch)
    affine = (cw / W, 0, ox, 0, ch / H, oy)
    frame = plates[pidx].transform((W, H), Image.AFFINE, affine, resample=Image.BILINEAR)
    if idx > 0 and t - st < 0.16:
        prev = plates[SCENES[idx - 1][2]].transform((W, H), Image.AFFINE, affine, resample=Image.BILINEAR)
        frame = Image.blend(prev, frame, clamp((t - st) / 0.16))
    def S(x, y): return ((x + OX - ox) * W / cw, (y + OY - oy) * H / ch)
    sc_ = W / cw
    d = BlendDraw(frame)
    mouth = 0.35 + 0.25 * math.sin(t * 9) if any(c["start"] <= t < c["end"] for c in CAPS) else 0.1

    if idx == 0:  # rua: caminha ate a porta verde, chave brilha
        cx = lerp(330, 520, smooth(0, 1, k)); fy = lerp(1580, 1620, k)
        footprints(frame, S, sc_, [(240 + i * 55, 1560 + i * 8) for i in range(6)], k)
        gx, gy = S(700, 1180)
        paste_glow(frame, GLOW_WARM, gx, gy, 380 * (0.7 + 0.5 * k), 0.55)
        place_char(frame, t, *S(cx, fy), 0.68 * sc_, walk=1.0, fear=0.5, mouth=mouth, look=(0.7, -0.1), raise_k=0.75)
    elif idx == 1:  # soleira: interior escuro, porta abre sozinha com feixe
        d.rectangle([0, 0, W, H], fill=(4, 8, 24, 150))  # escuro antes da porta
        open_k = smooth(0.15, 0.75, k)
        # moldura da porta verde a direita + folha abrindo
        dx0, dy0 = S(640, 560); dx1, dy1 = S(960, 1500)
        d.rounded_rectangle([dx0, dy0, dx1, dy1], 36, fill=(18, 60, 48, 255), outline=(90, 160, 120, 255), width=10)
        x0, y0 = S(660, 600); x1, y1 = S(660 + 280 * open_k, 1480)
        d.polygon([(x0, y0), (x1, y0 + 70), (x1, y1), (x0, y1)], fill=(255, 220, 150, int(215 * open_k)))
        d.polygon([(x0, y1), (x1, y1), (x1 - 180 * open_k, H), (x0 - 320 * open_k, H)],
                  fill=(255, 214, 130, int(90 * open_k)))  # luz no chao
        paste_glow(frame, GLOW_WARM, *S(800, 1050), 760 * open_k + 60, 0.65 * open_k)
        d = BlendDraw(frame)
        cx = lerp(360, 560, smooth(0.2, 1, k)); fy = 1620
        footprints(frame, S, sc_, [(300 + i * 60, 1600) for i in range(5)], k)
        place_char(frame, t, *S(cx, fy), 0.68 * sc_, walk=0.9, fear=0.65, mouth=mouth, look=(0.8, -0.2), raise_k=0.8)
    elif idx == 2:  # hall vazio: explora, lanterna varre
        cx = lerp(300, 620, smooth(0, 1, k)); fy = 1620
        lx, ly = S(cx + 260, 1150)
        paste_glow(frame, GLOW_WARM, lx, ly, 620, 0.42 + 0.08 * math.sin(t * 7))
        place_char(frame, t, *S(cx, fy), 0.66 * sc_, walk=0.8, fear=0.45, mouth=mouth, look=(0.6, -0.35), raise_k=0.9)
    elif idx == 3:  # relogio close: ponteiro treme na meia-noite
        tremble = math.sin(t * 24) * 0.014 * smooth(0.3, 1, k)
        ccx, ccy = S(540, 860)
        for ang, ln, wd in [(-math.pi / 2 + tremble, 215, 22), (-math.pi / 2 + 0.04 + tremble * 2, 305, 15)]:
            d.line([(ccx, ccy), (ccx + math.cos(ang) * ln * sc_, ccy + math.sin(ang) * ln * sc_)],
                   fill=(50, 42, 72, 255), width=wd)
        d.ellipse([ccx - 24, ccy - 24, ccx + 24, ccy + 24], fill=(240, 196, 92, 255), outline=(140, 100, 40, 255), width=6)
        # pendulo quase parado, tremendo
        px = ccx + math.sin(t * 3.2) * 26 * sc_; py = ccy + 520 * sc_
        d.line([(ccx, ccy + 40), (px, py)], fill=(120, 90, 50, 255), width=10)
        d.ellipse([px - 52 * sc_, py - 52 * sc_, px + 52 * sc_, py + 52 * sc_], fill=(240, 196, 92, 255), outline=(140, 100, 40, 255), width=6)
        place_char(frame, t, *S(400, 1640), 0.62 * sc_, walk=0.0, fear=0.55, mouth=mouth, look=(0.3, -0.7), raise_k=0.85)
    elif idx == 4:  # escada/mecanismo: sobe 2 degraus, TOC
        for (gxw, gyw, gr, sp) in [(250, 620, 185, 0.3), (820, 880, 155, 0.4), (560, 470, 135, -0.45)]:
            gx, gy = S(gxw, gyw)
            draw_gear(frame, gx, gy, gr * sc_, t * sp, color=(150, 128, 84))
        d = BlendDraw(frame)
        cx = lerp(340, 560, smooth(0, 0.8, k)); fy = lerp(1580, 1330, smooth(0, 0.8, k))
        if k > 0.62:  # anel do TOC
            rk = (k - 0.62) / 0.38; cxr, cyr = S(760, 620)
            r = (60 + 340 * rk) * sc_
            d.ellipse([cxr - r, cyr - r, cxr + r, cyr + r], outline=(255, 224, 150, int(220 * (1 - rk))), width=8)
        place_char(frame, t, *S(cx, fy), 0.62 * sc_, walk=0.85, fear=0.6, mouth=mouth, look=(0.7, -0.4), raise_k=0.7)
    elif idx == 5:  # janela: sombra aprendeu o caminho
        place_shadow(frame, *S(180, 1500), 700 * sc_, smooth(0.05, 0.45, k) * 0.95)
        # olhos ciano na janela
        for sgn in (-1, 1):
            ex, ey = S(180 + sgn * 42, 900)
            paste_glow(frame, GLOW_CYAN, ex, ey, 80, 0.85)
            d = BlendDraw(frame)
            d.ellipse([ex - 9, ey - 9, ex + 9, ey + 9], fill=(220, 252, 255, 255))
        place_char(frame, t, *S(620, 1620), 0.68 * sc_, walk=0.0, fear=0.85, mouth=mouth, look=(-0.85, -0.3), raise_k=0.65)
    elif idx == 6:  # pegadas atravessam a soleira, sombra atras
        footprints(frame, S, sc_, [(180 + i * 78, 1600 - i * 6) for i in range(9)], k)
        place_shadow(frame, *S(220, 1610), 680 * sc_, smooth(0.25, 0.8, k) * 0.92)
        place_char(frame, t, *S(680, 1620), 0.68 * sc_, walk=0.35, fear=0.8, mouth=mouth, look=(-0.7, 0.45), raise_k=0.7)
    else:  # decisao ACENDER x ESCONDER
        tremble = math.sin(t * 24) * 0.012
        ccx, ccy = S(540, 860)
        for ang, ln, wd in [(-math.pi / 2 + tremble, 215, 22), (-math.pi / 2 + 0.04 + tremble * 2, 305, 15)]:
            d.line([(ccx, ccy), (ccx + math.cos(ang) * ln * sc_, ccy + math.sin(ang) * ln * sc_)],
                   fill=(50, 42, 72, 255), width=wd)
        d.ellipse([ccx - 24, ccy - 24, ccx + 24, ccy + 24], fill=(240, 196, 92, 255), outline=(140, 100, 40, 255), width=6)
        # luz central (ACENDER) pulsa de um lado; escuro do outro
        paste_glow(frame, GLOW_WARM, 270, 980, 560 * (0.8 + 0.25 * math.sin(t * 3.6)), 0.5)
        place_shadow(frame, *S(150, 1620), 700 * sc_, 0.9)
        place_char(frame, t, *S(600, 1600), 0.68 * sc_, walk=0.0, fear=0.55, mouth=mouth,
                   firm=smooth(0.3, 0.6, k), look=(0.05, -0.05), raise_k=0.85)
        d = BlendDraw(frame)
        d.text((540, 1506), "Comenta só 1 palavra:", font=ImageFont.truetype(FONT, 40),
               fill=(255, 255, 255, 255), anchor="mm", stroke_width=4, stroke_fill=(8, 10, 26, 255))
        for i, (label, col) in enumerate([("ACENDER", (255, 214, 64)), ("ESCONDER", (120, 224, 255))]):
            pulse = 0.5 + 0.5 * math.sin(t * 3.6 + i * math.pi)
            cx = 278 + i * 524; cy = 1570
            d.rounded_rectangle([cx - 252, cy - 46, cx + 252, cy + 46], 28,
                                fill=(8, 12, 34, int(205 + 40 * pulse)), outline=col + (255,), width=int(4 + 4 * pulse))
            d.text((cx, cy), label, font=ImageFont.truetype(FONT, 52), fill=col + (255,), anchor="mm")

    if idx in (0, 6):  # neve/nevoa exterior (foreground parallax)
        d = BlendDraw(frame)
        for (x0, y0, size, speed, ph0) in SNOW:
            y = (y0 + t * speed) % (H + 40) - 20
            x = x0 + math.sin(t * 0.9 + ph0) * 30
            d.ellipse([x, y, x + size, y + size], fill=(240, 246, 255, 170))
        paste_glow(frame, GLOW_FOG, W / 2 + math.sin(t * .3) * 160, 1330, 1500, 0.13)
    frame.alpha_composite(vignette())
    draw_hud(frame, idx, batt)
    draw_caption(frame, t)
    if t < 1.15:  # capa no primeiro frame
        fade = 1 - smooth(0.75, 1.15, t); d = BlendDraw(frame)
        d.text((540, 356), "LUMI · EP. 7", font=ImageFont.truetype(FONT, 104),
               fill=(255, 255, 255, int(255 * fade)), anchor="mm",
               stroke_width=7, stroke_fill=(10, 12, 40, int(255 * fade)))
        hook = "A PORTA ABRIU SOZINHA!"
        tw = d.textlength(hook, font=ImageFont.truetype(FONT, 52))
        d.rounded_rectangle([(W - tw) / 2 - 30, 424, (W + tw) / 2 + 30, 508], 30,
                            fill=(196, 64, 66, int(235 * fade)), outline=(255, 214, 64, int(255 * fade)), width=4)
        d.text((540, 466), hook, font=ImageFont.truetype(FONT, 52), fill=(255, 255, 255, int(255 * fade)), anchor="mm")
    return frame.convert("RGB")

def render_chunk(a, b, seg):
    p = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "rawvideo", "-pix_fmt", "rgb24",
                          "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-", "-an",
                          "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p",
                          "-crf", "16", "-maxrate", "20M", "-bufsize", "40M",
                          "-g", "120", "-keyint_min", "120", "-sc_threshold", "0",
                          "-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", seg],
                         stdin=subprocess.PIPE)
    for f in range(a, b):
        p.stdin.write(render_frame(f / FPS).tobytes())
    p.stdin.close(); p.wait()
    assert p.returncode == 0

def main():
    if "--stills" in sys.argv:
        times = [1.0, 6.5, 12.0, 17.5, 23.0, 27.5, 33.0, 41.0]
        sheet = Image.new("RGB", (1080, 1920), (10, 10, 24))
        for i, tt in enumerate(times):
            im = render_frame(tt).resize((270, 480))
            sheet.paste(im, ((i % 4) * 270, (i // 4) * 480))
        out = "/tmp/lumi-ep7-v2-sheet.png"; sheet.save(out); print(out); return
    if "--chunk" in sys.argv:
        i = sys.argv.index("--chunk")
        render_chunk(int(sys.argv[i + 1]), int(sys.argv[i + 2]), sys.argv[i + 3]); return
    total = int(DUR * FPS); n = 4; bounds = [round(total * i / n) for i in range(n + 1)]
    segs = [f"/tmp/lumi-ep7-v2-seg{i}.mp4" for i in range(n)]
    procs = [subprocess.Popen([sys.executable, __file__, "--chunk", str(bounds[i]), str(bounds[i + 1]), segs[i]])
             for i in range(n)]
    for p in procs: assert p.wait() == 0
    with open("/tmp/lumi-ep7-v2-concat.txt", "w") as fh:
        for s in segs: fh.write(f"file '{s}'\n")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0",
                    "-i", "/tmp/lumi-ep7-v2-concat.txt", "-i", AUDIO,
                    "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-af", f"loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000,apad,atrim=0:{DUR:.3f}",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000",
                    "-movflags", "+faststart", "-shortest", OUT], check=True)
    # capa + contact sheet do arquivo final
    base = OUT.rsplit(".", 1)[0]
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", "0.4", "-i", OUT,
                    "-frames:v", "1", base + "-capa.png"], check=True)
    times = [1.0, 6.5, 12.0, 17.5, 23.0, 27.5, 33.0, 41.0]
    sheet = Image.new("RGB", (1080, 960), (10, 10, 24))
    for i, tt in enumerate(times):
        tmp = f"/tmp/lumi-ep7-v2-f{i}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(tt), "-i", OUT,
                        "-frames:v", "1", "-vf", "scale=270:480", tmp], check=True)
        sheet.paste(Image.open(tmp), ((i % 4) * 270, (i // 4) * 480))
    sheet.save(base + "-contact-sheet.png")
    print("OUT:", OUT)

if __name__ == "__main__":
    main()
