"""Elementos de cena declarativos (pintores originais NZ).

Cada elemento da spec JSON tem type/x/y/scale/depth; o pintor recebe um
contexto com câmera (parallax por profundidade), tempo local da cena e
paleta. Luz/sombra: brilho direcional, sombra projetada e de contato.
"""
import math
from PIL import Image, ImageDraw
from .drawkit import (hex2rgb, mix, shade, glow, contact_shadow, hex_points,
                      sparkle, seeded_rng, font, outlined_text, vertical_gradient, rrect)
from .easing import clamp01, lerp, smoothstep, ease_out_back, ease_out_cubic

def _c(el, key, default):
    return hex2rgb(el.get(key, default))

def sky(ctx, el):
    img = vertical_gradient(ctx.W, ctx.H, el.get("top", "#2a1a4a"),
                            el.get("bottom", "#f7b733"), el.get("mid"))
    ctx.img.paste(img, (0, 0))
    ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
    if el.get("sun", True):
        sx, sy = ctx.P(el.get("sun_x", 800), el.get("sun_y", 330), 0.12)
        r = ctx.S(el.get("sun_r", 105), 0.12)
        glow(ctx.img, sx, sy, r * 3.1, "#ffd76a", 105)
        ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
        ctx.d.ellipse([sx-r, sy-r, sx+r, sy+r], fill=hex2rgb("#ffe9a8") + (255,))
        ctx.d.ellipse([sx-r*0.82, sy-r*0.82, sx+r*0.82, sy+r*0.82], fill=hex2rgb("#fff6d8") + (255,))
    rng = seeded_rng(el.get("seed", 7))
    for i in range(el.get("clouds", 5)):
        bx, by = rng.uniform(-80, 1080), rng.uniform(120, 760)
        drift = (ctx.t * (6 + i * 2.2) + bx) % 1360 - 160
        cx, cy = ctx.P(drift, by, 0.18)
        s = ctx.S(rng.uniform(0.7, 1.5), 0.18)
        col = (255, 244, 220, 165)
        for ox, oy, rr in ((-70, 12, 52), (0, -18, 72), (76, 10, 56), (10, 22, 62)):
            ctx.d.ellipse([cx+(ox-rr)*s, cy+(oy-rr*0.55)*s, cx+(ox+rr)*s, cy+(oy+rr*0.55)*s], fill=col)

def hills(ctx, el):
    depth = el.get("depth", 0.3); base_y = el.get("y", 1400)
    col = _c(el, "color", "#8a5a2b"); amp = el.get("amp", 90); seed = el.get("seed", 3)
    pts = []
    for x in range(-160, 1260, 40):
        y = base_y + math.sin(x * 0.004 + seed) * amp + math.sin(x * 0.011 + seed * 2) * amp * 0.35
        pts.append(ctx.P(x, y, depth))
    pts += [ctx.P(1260, 2100, depth), ctx.P(-160, 2100, depth)]
    ctx.d.polygon(pts, fill=col + (255,))
    # crista iluminada
    ctx.d.line(pts[:-2], fill=shade(col, 1.28) + (200,), width=max(3, int(ctx.S(7, depth))))

def ground(ctx, el):
    depth = el.get("depth", 0.75); y = el.get("y", 1500)
    col = _c(el, "color", "#6b4218")
    x0, y0 = ctx.P(-200, y, depth); x1, y1 = ctx.P(1280, 2120, depth)
    ctx.d.rectangle([x0, y0, x1, y1], fill=col + (255,))
    ctx.d.rectangle([x0, y0, x1, y0 + ctx.S(14, depth)], fill=shade(col, 1.35) + (255,))
    rng = seeded_rng(el.get("seed", 5))
    for i in range(46):  # textura: pedrinhas/pontos em perspectiva
        gx, gy = rng.uniform(-60, 1140), y + rng.uniform(24, 400)
        px, py = ctx.P(gx, gy, depth); r = ctx.S(rng.uniform(4, 13) * (0.5 + (gy - y) / 400), depth)
        ctx.d.ellipse([px-r, py-r*0.45, px+r, py+r*0.45], fill=shade(col, rng.uniform(0.75, 1.3)) + (170,))

def pyramid(ctx, el):
    depth = el.get("depth", 0.35); s = ctx.S(el.get("scale", 1), depth)
    cx, cy = ctx.P(el["x"], el["y"], depth)
    w, h = 560 * s, 430 * s
    left = [(cx - w/2, cy), (cx, cy - h), (cx, cy)]
    right = [(cx, cy - h), (cx + w/2, cy), (cx, cy)]
    ctx.d.polygon(left, fill=hex2rgb("#e8b96a") + (255,))
    ctx.d.polygon(right, fill=hex2rgb("#c98f3e") + (255,))
    for i in range(1, 7):  # fiadas de pedra
        fy = cy - h * i / 7; fx = w/2 * (1 - i / 7)
        ctx.d.line([(cx - fx, fy), (cx + fx, fy)], fill=(140, 95, 40, 130), width=max(2, int(3*s)))
    ctx.d.polygon([(cx-34*s, cy-h+52*s), (cx, cy-h), (cx+34*s, cy-h+52*s)], fill=hex2rgb("#ffe1a0") + (255,))
    contact_shadow(ctx.d, cx, cy + 8*s, w * 1.05, alpha=90)

def palm(ctx, el):
    depth = el.get("depth", 0.55); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    sway = math.sin(ctx.t * 1.4 + el.get("seed", 0)) * 10 * s
    top = (x + 60*s + sway, y - 430*s)
    pts = [(x + math.sin(i/8*1.2)*55*s, y - i/8*430*s) for i in range(9)]
    ctx.d.line(pts, fill=hex2rgb("#7a4a21") + (255,), width=max(4, int(26*s)), joint="curve")
    for i in range(7):
        ang = math.radians(-165 + i * 28) + math.sin(ctx.t*1.4+i)*0.03
        ex, ey = top[0] + math.cos(ang)*230*s, top[1] + math.sin(ang)*120*s + 70*s
        mid = ((top[0]+ex)/2, top[1] - 66*s)
        ctx.d.line([top, mid, (ex, ey)], fill=hex2rgb("#2e8b57") + (255,),
                   width=max(3, int(13*s)), joint="curve")
        for k in range(1, 6):
            fx = top[0] + (ex-top[0]) * k/6; fy = top[1] + (ey-top[1]) * k/6 - 30*s*math.sin(k/6*math.pi)
            ctx.d.ellipse([fx-42*s, fy-13*s, fx+42*s, fy+13*s], fill=hex2rgb("#35a05f") + (235,))
    for ox in (-26, 8, 38):
        ctx.d.ellipse([top[0]+ox*s-17*s, top[1]+8*s, top[0]+ox*s+17*s, top[1]+42*s],
                      fill=hex2rgb("#8a5a2b") + (255,))
    contact_shadow(ctx.d, x, y + 6*s, 190*s, alpha=95)

def column(ctx, el):
    depth = el.get("depth", 0.5); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    w, h = 118*s, 620*s
    ctx.d.rectangle([x-w/2, y-h, x+w/2, y], fill=hex2rgb("#d9a75c") + (255,))
    ctx.d.rectangle([x+w*0.12, y-h, x+w/2, y], fill=hex2rgb("#b9833c") + (255,))
    ctx.d.rectangle([x-w*0.72, y-h-44*s, x+w*0.72, y-h], fill=hex2rgb("#e8bd76") + (255,))
    ctx.d.rectangle([x-w*0.72, y-30*s, x+w*0.72, y], fill=hex2rgb("#c99747") + (255,))
    rng = seeded_rng(el.get("seed", 11))
    for row in range(7):  # glifos geométricos originais
        gy = y - h + 70*s + row * 76*s; kind = rng.randrange(4)
        col = (110, 70, 25, 220)
        if kind == 0: ctx.d.ellipse([x-20*s, gy-20*s, x+20*s, gy+20*s], outline=col, width=max(2, int(6*s)))
        elif kind == 1: ctx.d.polygon([(x, gy-24*s), (x+24*s, gy+18*s), (x-24*s, gy+18*s)], outline=col, width=max(2, int(6*s)))
        elif kind == 2:
            for k in range(3):
                ctx.d.line([(x-26*s+k*24*s, gy+16*s), (x-14*s+k*24*s, gy-16*s), (x-2*s+k*24*s, gy+16*s)], fill=col, width=max(2, int(5*s)))
        else: ctx.d.line([(x-24*s, gy), (x+24*s, gy)], fill=col, width=max(2, int(7*s)))
    contact_shadow(ctx.d, x, y + 8*s, 230*s, alpha=100)

def tomb_wall(ctx, el):
    depth = el.get("depth", 0.22)
    x0, y0 = ctx.P(-220, -80, depth); x1, y1 = ctx.P(1300, 2020, depth)
    ctx.d.rectangle([x0, y0, x1, y1], fill=hex2rgb("#4a3220") + (255,))
    rng = seeded_rng(el.get("seed", 9))
    bh = ctx.S(150, depth)
    row = 0; yy = y0
    while yy < y1:
        offset = (row % 2) * ctx.S(150, depth)
        xx = x0 - offset
        while xx < x1:
            bw = ctx.S(rng.uniform(260, 340), depth)
            tone = rng.uniform(0.82, 1.18)
            ctx.d.rectangle([xx+5, yy+5, xx+bw-5, yy+bh-5],
                            fill=shade(hex2rgb("#6b4a2c"), tone) + (255,))
            ctx.d.rectangle([xx+5, yy+5, xx+bw-5, yy+16], fill=shade(hex2rgb("#6b4a2c"), tone*1.22) + (255,))
            xx += bw
        yy += bh; row += 1
    # arco escuro ao fundo
    ax, ay = ctx.P(el.get("arch_x", 540), el.get("arch_y", 760), 0.3)
    aw, ah = ctx.S(430, 0.3), ctx.S(760, 0.3)
    rrect(ctx.d, [ax-aw/2, ay-ah/2, ax+aw/2, ay+ah/2], radius=aw/2-3,
                            fill=hex2rgb("#1d1208") + (255,))
    rrect(ctx.d, [ax-aw/2, ay-ah/2, ax+aw/2, ay+ah/2], radius=aw/2-3,
                            outline=hex2rgb("#8a6238") + (255,), width=max(4, int(ctx.S(16, 0.3))))

def torch(ctx, el):
    depth = el.get("depth", 0.6); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    flick = 0.85 + 0.15 * math.sin(ctx.t * 11 + el.get("seed", 0)) + 0.07 * math.sin(ctx.t * 23)
    glow(ctx.img, x, y - 120*s, 330*s*flick, "#ff9a3c", 95)
    ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
    ctx.d.line([(x, y), (x, y - 150*s)], fill=hex2rgb("#5a3a1a") + (255,), width=max(4, int(20*s)))
    ctx.d.polygon([(x-34*s, y-140*s), (x+34*s, y-140*s), (x+18*s, y-96*s), (x-18*s, y-96*s)],
                  fill=hex2rgb("#3a3a42") + (255,))
    for rr, col in ((58, "#ff7a1e"), (40, "#ffb03c"), (23, "#ffe9a8")):
        fh = rr * 1.9 * flick * s; fw = rr * s
        sway = math.sin(ctx.t * 7 + rr) * 8 * s
        ctx.d.polygon([(x-fw, y-140*s), (x+sway, y-140*s-fh), (x+fw, y-140*s)],
                      fill=hex2rgb(col) + (235,))

def honeycomb(ctx, el):
    depth = el.get("depth", 0.35); s = ctx.S(el.get("scale", 1), depth)
    cx, cy = ctx.P(el["x"], el["y"], depth)
    r = 74 * s; cols, rows = el.get("cols", 7), el.get("rows", 6)
    rng = seeded_rng(el.get("seed", 4))
    fills = ["#f7b733", "#ffc93c", "#f0a51e", "#ffcf5c", "#e8940f"]
    cell_fill = [[rng.choice(fills) for _ in range(cols)] for _ in range(rows)]
    for row in range(rows):
        for col in range(cols):
            hx = cx + (col - (cols-1)/2) * r * 1.52
            hy = cy + (row - (rows-1)/2) * r * 1.34 + (r * 0.67 if col % 2 else 0)
            wave = 0.5 + 0.5 * math.sin(ctx.t * 2.2 - (col + row) * 0.55)
            base = hex2rgb(cell_fill[row][col])
            ctx.d.polygon(hex_points(hx, hy, r * 0.94), fill=mix(base, (255, 230, 150), wave * 0.35) + (255,))
            ctx.d.polygon(hex_points(hx, hy, r * 0.94), outline=hex2rgb("#b96f08") + (255,),
                          width=max(2, int(5*s)))
            ctx.d.polygon(hex_points(hx - r*0.18, hy - r*0.2, r * 0.34), fill=(255, 240, 190, 90))
    # mel escorrendo da base
    for i, ox in enumerate((-2.2, -0.4, 1.5)):
        dx = cx + ox * r * 1.52; dy = cy + rows * r * 0.67
        drip = (ctx.t * 0.24 + i * 0.37) % 1.0
        length = 30*s + drip * 130*s
        rrect(ctx.d, [dx-13*s, dy, dx+13*s, dy+length], radius=12*s,
                                fill=hex2rgb("#f5a623") + (235,))
        ctx.d.ellipse([dx-17*s, dy+length-8*s, dx+17*s, dy+length+26*s], fill=hex2rgb("#ffb03c") + (255,))

def jar(ctx, el):
    depth = el.get("depth", 0.8); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)  # y = base do pote
    pop = ease_out_back(clamp01(ctx.lt / 0.55)) if el.get("pop", True) else 1.0
    s *= 0.6 + 0.4 * pop
    w, h = 400*s, 520*s
    if el.get("contact_shadow", True):
        contact_shadow(ctx.d, x, y + 14*s, w * 1.12, alpha=125)
    glow(ctx.img, x, y - h*0.45, w * 1.15, "#ffbe3c", int(52 + 20*math.sin(ctx.t*2.4)))
    ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
    # corpo de vidro
    rrect(ctx.d, [x-w/2, y-h, x+w/2, y], radius=70*s,
                            fill=(255, 244, 214, 70), outline=(255, 250, 235, 220), width=max(3, int(7*s)))
    # mel dentro com superfície ondulando
    level = el.get("level", 0.78)
    top_y = y - h * level
    pts = []
    for i in range(21):
        fx = x - w/2 + 16*s + i/20 * (w - 32*s)
        pts.append((fx, top_y + math.sin(ctx.t*3 + i*0.7) * 7*s))
    pts += [(x+w/2-16*s, y-24*s), (x-w/2+16*s, y-24*s)]
    ctx.d.polygon(pts, fill=hex2rgb("#f5a623") + (242,))
    ctx.d.polygon([(x-w/2+16*s, top_y+60*s), (x-w*0.08, top_y+60*s), (x-w*0.16, y-24*s), (x-w/2+16*s, y-24*s)],
                  fill=(255, 205, 90, 120))
    for i in range(9):  # bolhas subindo
        rng = seeded_rng(el.get("seed", 2) * 100 + i)
        bx = x + rng.uniform(-w*0.36, w*0.36)
        by = y - 40*s - ((ctx.t * rng.uniform(22, 44) + rng.uniform(0, 380)) % (h*level - 70*s))
        br = rng.uniform(5, 13) * s
        ctx.d.ellipse([bx-br, by-br, bx+br, by+br], fill=(255, 236, 180, 150))
    # reflexo do vidro
    rrect(ctx.d, [x-w*0.40, y-h*0.92, x-w*0.26, y-h*0.18], radius=26*s,
                            fill=(255, 255, 255, 66))
    # boca + tampa de cera/tecido
    rrect(ctx.d, [x-w*0.34, y-h-58*s, x+w*0.34, y-h+26*s], radius=26*s,
                            fill=hex2rgb(el.get("lid", "#8a5124")) + (255,))
    rrect(ctx.d, [x-w*0.34, y-h-58*s, x+w*0.34, y-h-30*s], radius=12*s,
                            fill=shade(hex2rgb(el.get("lid", "#8a5124")), 1.3) + (255,))
    ctx.d.line([(x-w*0.36, y-h+34*s), (x+w*0.36, y-h+34*s)], fill=hex2rgb("#6b3a17") + (255,),
               width=max(3, int(10*s)))
    # rótulo
    if el.get("label"):
        lw, lh = w*0.62, h*0.30; ly = y - h*0.52
        rrect(ctx.d, [x-lw/2, ly-lh/2, x+lw/2, ly+lh/2], radius=22*s,
                                fill=hex2rgb("#fff3d6") + (255,), outline=hex2rgb("#b96f08") + (255,),
                                width=max(2, int(5*s)))
        _ls = int(74*s)
        from .drawkit import text_size as _ts2
        while _ls > 30 and _ts2(ctx.d, el["label"], font(_ls, black=True))[0] > lw*0.88:
            _ls -= 5
        outlined_text(ctx.d, (x, ly), el["label"], font(_ls, black=True),
                      hex2rgb("#7a3c08") + (255,), stroke=(255, 243, 214), stroke_w=1)
    # gota escorrendo por fora
    drip = (ctx.t * 0.3 + 0.2) % 1.0
    dy = y - h*0.94 + drip * h * 0.8
    ctx.d.ellipse([x+w*0.30-15*s, dy, x+w*0.30+15*s, dy+42*s], fill=hex2rgb("#ffb03c") + (240,))
    for i in range(3):
        ph = (ctx.t * 0.7 + i * 0.33) % 1.0
        if ph < 0.5:
            sparkle(ctx.d, x + math.cos(i*2.2)*w*0.62, y - h*(0.25+i*0.3),
                    (16 + 26*math.sin(ph*math.pi)) * s, rot=ctx.t + i)

def microbe(ctx, el):
    depth = el.get("depth", 0.85); s = ctx.S(el.get("scale", 1), depth)
    flee = smoothstep(clamp01((ctx.lt - el.get("flee_at", 1.2)) / 1.6)) if el.get("flee") else 0.0
    x, y = ctx.P(el["x"] + flee * el.get("flee_dx", 420), el["y"] + flee * el.get("flee_dy", -160), depth)
    wob = math.sin(ctx.t * 6 + el.get("seed", 0)) * 8 * s
    x += wob; y += math.cos(ctx.t * 5.2 + el.get("seed", 0)) * 7 * s
    r = 74 * s * (1 - flee * 0.35)
    col = _c(el, "color", "#7ac74f")
    for i in range(9):  # flagelos/espinhos
        ang = i / 9 * math.pi * 2 + math.sin(ctx.t*4+i)*0.16
        x1, y1 = x + math.cos(ang)*r*0.9, y + math.sin(ang)*r*0.9
        x2, y2 = x + math.cos(ang)*(r+30*s), y + math.sin(ang)*(r+30*s)
        ctx.d.line([(x1, y1), (x2, y2)], fill=shade(col, 0.8) + (255,), width=max(3, int(9*s)))
        ctx.d.ellipse([x2-11*s, y2-11*s, x2+11*s, y2+11*s], fill=shade(col, 1.15) + (255,))
    ctx.d.ellipse([x-r, y-r*0.92, x+r, y+r*0.92], fill=col + (255,))
    ctx.d.ellipse([x-r*0.6, y-r*0.7, x-r*0.05, y-r*0.2], fill=(255, 255, 255, 70))
    # olhos assustados olhando para a fuga
    for side in (-1, 1):
        ex, ey = x + side*26*s, y - 14*s
        ctx.d.ellipse([ex-17*s, ey-20*s, ex+17*s, ey+20*s], fill=(255, 255, 255, 255))
        px = ex + (10*s if el.get("flee_dx", 420) > 0 else -10*s)
        ctx.d.ellipse([px-7*s, ey-8*s, px+7*s, ey+8*s], fill=(30, 30, 30, 255))
    ctx.d.arc([x-20*s, y+8*s, x+20*s, y+40*s], start=200, end=340, fill=(40, 60, 30, 255),
              width=max(3, int(7*s)))  # boca de pânico (arco invertido)
    if flee > 0.05:  # linhas de velocidade
        for k in range(3):
            ly = y - 30*s + k * 30*s
            ctx.d.line([(x - r - 90*s*flee, ly), (x - r - 18*s, ly)],
                       fill=(255, 255, 255, 170), width=max(3, int(7*s)))

def drop_world(ctx, el):
    """Gota gigante de mel (mundo microscópico) com gauge de água."""
    depth = el.get("depth", 0.6); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    r = 330 * s * (1 + math.sin(ctx.t*2.0)*0.015)
    glow(ctx.img, x, y, r*1.7, "#ffbe3c", 80)
    ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
    pts = []
    for i in range(57):
        ang = i / 56 * math.pi * 2
        # teardrop: estreita e alonga no topo (sin<0)
        pinch = 1 - 0.52 * max(0.0, -math.sin(ang)) ** 1.4
        stretch = 1 + 0.42 * max(0.0, -math.sin(ang)) ** 1.6
        pts.append((x + math.cos(ang) * r * pinch, y + math.sin(ang) * r * stretch))
    ctx.d.polygon(pts, fill=hex2rgb("#f5a623") + (238,))
    ctx.d.polygon([(x-r*0.55, y-r*0.5), (x-r*0.12, y-r*0.72), (x-r*0.3, y+r*0.55), (x-r*0.68, y+r*0.4)],
                  fill=(255, 214, 110, 110))
    ctx.d.ellipse([x-r*0.52, y-r*0.78, x-r*0.18, y-r*0.34], fill=(255, 255, 255, 130))
    for i in range(14):
        rng = seeded_rng(el.get("seed", 6)*50+i)
        bx = x + rng.uniform(-r*0.7, r*0.7)
        by = y + rng.uniform(-r*0.5, r*0.75) - ((ctx.t*18 + i*37) % 90) * s
        br = rng.uniform(6, 17) * s
        ctx.d.ellipse([bx-br, by-br, bx+br, by+br], fill=(255, 238, 190, 140))
    contact_shadow(ctx.d, x, y + r*1.08, r*1.5, alpha=110)

def gauge(ctx, el):
    depth = el.get("depth", 0.9); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    w, h = 330*s, 64*s
    value = lerp(el.get("from", 0.85), el.get("to", 0.17),
                 ease_out_cubic(clamp01(ctx.lt / max(ctx.dur*0.7, 0.1))))
    rrect(ctx.d, [x-w/2, y-h/2, x+w/2, y+h/2], radius=h/2-2,
                            fill=(30, 20, 40, 190), outline=(255, 255, 255, 230), width=max(3, int(6*s)))
    if value > 0.03:
        rrect(ctx.d, [x-w/2+7*s, y-h/2+7*s, x-w/2+7*s+(w-14*s)*value, y+h/2-7*s],
                                radius=h/2-9*s, fill=hex2rgb("#39b6ff") + (255,))
    outlined_text(ctx.d, (x, y - 74*s), el.get("label", "ÁGUA LIVRE"), font(int(46*s), black=True),
                  (255, 255, 255, 255), stroke_w=max(2, int(6*s)))

def shield_bubbles(ctx, el):
    depth = el.get("depth", 0.7); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth); r = el.get("r", 360) * s
    pulse = 1 + math.sin(ctx.t * 3.2) * 0.03
    ctx.d.ellipse([x-r*pulse, y-r*pulse, x+r*pulse, y+r*pulse],
                  outline=(140, 230, 255, 210), width=max(4, int(10*s)))
    ctx.d.ellipse([x-r*0.9, y-r*0.9, x+r*0.9, y+r*0.9],
                  outline=(140, 230, 255, 90), width=max(3, int(6*s)))
    for i in range(16):
        ang = ctx.t * 0.55 + i / 16 * math.pi * 2
        bx, by = x + math.cos(ang)*r*pulse, y + math.sin(ang)*r*pulse
        br = (10 + 7*math.sin(ctx.t*4+i)) * s
        ctx.d.ellipse([bx-br, by-br, bx+br, by+br], fill=(190, 240, 255, 200))
    if el.get("label"):
        ly = y - r - 76*s if el.get("label_pos") == "top" else y + r + 76*s
        outlined_text(ctx.d, (x, ly), el["label"], font(int(el.get("label_size", 46)*s), black=True),
                      hex2rgb("#bfeaff") + (255,), stroke_w=max(2, int(7*s)))

def flowers(ctx, el):
    depth = el.get("depth", 0.65); rng = seeded_rng(el.get("seed", 8))
    cols = ["#ff6b9d", "#ffd34d", "#c39bff", "#ff8a5c", "#ffffff"]
    for i in range(el.get("count", 14)):
        fx = rng.uniform(-40, 1120); fy = el.get("y", 1520) + rng.uniform(-30, 190)
        s = ctx.S(rng.uniform(0.55, 1.25) * (0.6 + (fy - el.get("y", 1520) + 30) / 300), depth)
        x, y = ctx.P(fx, fy, depth)
        sway = math.sin(ctx.t*1.8 + i*1.7) * 9 * s
        ctx.d.line([(x, y), (x+sway, y-86*s)], fill=hex2rgb("#2e7d46") + (255,), width=max(3, int(8*s)))
        hx, hy = x + sway, y - 96*s; col = hex2rgb(cols[i % len(cols)])
        for p in range(6):
            ang = p / 6 * math.pi * 2 + ctx.t * 0.15
            px, py = hx + math.cos(ang)*26*s, hy + math.sin(ang)*26*s
            ctx.d.ellipse([px-22*s, py-22*s, px+22*s, py+22*s], fill=col + (255,))
        ctx.d.ellipse([hx-17*s, hy-17*s, hx+17*s, hy+17*s], fill=hex2rgb("#ffbe3c") + (255,))

def grass_fg(ctx, el):
    depth = el.get("depth", 1.25); rng = seeded_rng(el.get("seed", 13))
    col = _c(el, "color", "#1d4a2a")
    for i in range(el.get("count", 42)):
        gx = rng.uniform(-80, 1160); gh = rng.uniform(150, 330)
        x, y = ctx.P(gx, 1980, depth); s = ctx.S(1, depth)
        sway = math.sin(ctx.t*1.6 + i*2.3) * 22 * s
        ctx.d.polygon([(x-13*s, y), (x+sway, y-gh*s), (x+13*s, y)], fill=col + (235,))

def hive_branch(ctx, el):
    depth = el.get("depth", 0.55); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    swing = math.sin(ctx.t * 1.5 + el.get("seed", 0)) * 0.045
    ctx.d.line([(x-560*s, y-330*s), (x+520*s, y-380*s)], fill=hex2rgb("#6b4218") + (255,),
               width=max(6, int(42*s)), joint="curve")
    for lx in (-420, -180, 240, 430):
        for k in range(4):
            ex = x + (lx + k*36) * s; ey = y - (350 + (k % 2)*38) * s
            ctx.d.ellipse([ex-52*s, ey-30*s, ex+52*s, ey+30*s], fill=hex2rgb("#2e8b57") + (255,))
    hx = x + math.sin(swing) * 260*s; hy = y - 60*s
    ctx.d.line([(x, y-356*s), (hx, hy-190*s)], fill=hex2rgb("#8a5a2b") + (255,), width=max(4, int(14*s)))
    for i, (w, yy) in enumerate(((150, -190), (215, -118), (245, -38), (215, 42), (150, 112))):
        rrect(ctx.d, [hx-w*s, hy+yy*s, hx+w*s, hy+(yy+84)*s], radius=40*s,
                                fill=hex2rgb("#f0a51e" if i % 2 else "#ffc93c") + (255,),
                                outline=hex2rgb("#b96f08") + (255,), width=max(2, int(5*s)))
    ctx.d.ellipse([hx-44*s, hy+96*s, hx+44*s, hy+168*s], fill=hex2rgb("#5a3408") + (255,))
    contact_shadow(ctx.d, hx, hy + 330*s, 380*s, alpha=80)

def wax_seal(ctx, el):
    """Tampa de cera fechando favos (progresso na cena)."""
    depth = el.get("depth", 0.85); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    prog = ease_out_cubic(clamp01((ctx.lt - el.get("at", 0.4)) / 1.5))
    drop = lerp(-300, 0, prog) * s
    w, h = 560*s, 120*s
    if prog > 0.92:
        contact_shadow(ctx.d, x, y + h*0.62, w*1.02, alpha=int(110*(prog-0.92)/0.08))
    rrect(ctx.d, [x-w/2, y+drop-h/2, x+w/2, y+drop+h/2], radius=46*s,
                            fill=hex2rgb("#fff0c4") + (int(70+185*prog),), outline=hex2rgb("#d9a75c") + (int(70+185*prog),),
                            width=max(3, int(7*s)))
    for i in range(6):
        hx = x - w/2 + (i+0.5) * w/6
        ctx.d.polygon(hex_points(hx, y+drop, 38*s), outline=hex2rgb("#d9a75c") + (200,),
                      width=max(2, int(5*s)))
    if el.get("label"):
        outlined_text(ctx.d, (x, y + h*0.95), el["label"], font(int(50*s), black=True),
                      (255, 255, 255, 255), stroke_w=max(2, int(7*s)))

def shelf_timeline(ctx, el):
    depth = el.get("depth", 0.5); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    # ciclos sol/lua passando rápido (anos)
    for i in range(5):
        ph = (ctx.t * 0.55 + i * 0.2) % 1.0
        ax = x - 430*s + i * 215*s; ay = y - 470*s - math.sin(ph*math.pi) * 90*s
        if i % 2 == 0:
            glow(ctx.img, ax, ay, 90*s, "#ffd76a", 90); ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
            ctx.d.ellipse([ax-34*s, ay-34*s, ax+34*s, ay+34*s], fill=hex2rgb("#ffe9a8") + (255,))
        else:
            ctx.d.ellipse([ax-32*s, ay-32*s, ax+32*s, ay+32*s], fill=hex2rgb("#e8ecff") + (255,))
            ctx.d.ellipse([ax-8*s, ay-38*s, ax+40*s, ay+26*s], fill=hex2rgb(el.get("sky", "#241640")) + (255,))
    # prateleira com potes de épocas
    ctx.d.rectangle([x-500*s, y+150*s, x+500*s, y+196*s], fill=hex2rgb("#6b4218") + (255,))
    ctx.d.rectangle([x-500*s, y+150*s, x+500*s, y+166*s], fill=hex2rgb("#8a5a2b") + (255,))
    for i, lab in enumerate(el.get("jars", ["hoje", "100", "1000", "3000"])):
        jx = x - 375*s + i * 250*s
        sub = {"type": "jar", "x": 0, "y": 0, "depth": depth, "scale": 0.42 * el.get("scale", 1),
               "label": lab, "pop": False, "seed": i + 3, "level": 0.8 - i*0.04}
        saved = (ctx.cam_x, ctx.cam_y, ctx.cam_scale)
        # desenha pote em coordenadas já transformadas via truque: desloca câmera
        ctx.cam_x += (jx - ctx.W/2) / max(depth, 0.01) * 0  # mantém; usa P direto abaixo
        _jar_at(ctx, jx, y + 150*s, 0.42*s, lab, i)
        ctx.cam_x, ctx.cam_y, ctx.cam_scale = saved
    # contador de anos
    years = int(lerp(0, el.get("years", 3000), ease_out_cubic(clamp01(ctx.lt / (ctx.dur*0.82)))))
    outlined_text(ctx.d, (x, y + 330*s), f"{years:,}".replace(",", ".") + " ANOS",
                  font(int(96*s), black=True), hex2rgb("#ffd34d") + (255,),
                  stroke_w=max(3, int(10*s)))

def _jar_at(ctx, x, y, s, label, seed):
    w, h = 400*s, 520*s
    contact_shadow(ctx.d, x, y + 10*s, w*1.05, alpha=110)
    rrect(ctx.d, [x-w/2, y-h, x+w/2, y], radius=64*s,
                            fill=(255, 244, 214, 70), outline=(255, 250, 235, 220), width=max(2, int(6*s)))
    rrect(ctx.d, [x-w/2+14*s, y-h*0.76, x+w/2-14*s, y-20*s], radius=44*s,
                            fill=hex2rgb("#f5a623") + (242,))
    rrect(ctx.d, [x-w*0.40, y-h*0.9, x-w*0.27, y-h*0.2], radius=22*s, fill=(255,255,255,60))
    rrect(ctx.d, [x-w*0.34, y-h-52*s, x+w*0.34, y-h+22*s], radius=24*s,
                            fill=hex2rgb("#8a5124") + (255,))
    lw, lh = w*0.66, h*0.3; ly = y - h*0.46
    rrect(ctx.d, [x-lw/2, ly-lh/2, x+lw/2, ly+lh/2], radius=20*s,
                            fill=hex2rgb("#fff3d6") + (255,), outline=hex2rgb("#b96f08") + (255,), width=max(2, int(5*s)))
    outlined_text(ctx.d, (x, ly), label, font(int(66*s), black=True), hex2rgb("#7a3c08") + (255,),
                  stroke=(255, 243, 214), stroke_w=1)

def title(ctx, el):
    depth = el.get("depth", 0.95); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    at = el.get("at", 0.15)
    prog = ease_out_back(clamp01((ctx.lt - at) / 0.5))
    if prog <= 0: return
    size = int(el.get("size", 118) * s * (0.55 + 0.45*prog))
    from .drawkit import text_size as _ts
    while size > 44 and max(_ts(ctx.d, ln, font(size, black=True))[0]
                            for ln in el["text"].split("\n")) > 972:
        size -= 6
    lines = el["text"].split("\n")
    for i, line in enumerate(lines):
        col = hex2rgb(el.get("color", "#ffd34d")) if i == el.get("accent_line", 0) else (255, 255, 255)
        outlined_text(ctx.d, (x, y + i * size * 1.04), line, font(size, black=True),
                      col + (255,), stroke=hex2rgb(el.get("stroke", "#3a1c04")),
                      stroke_w=max(3, int(size*0.09)))

def nz_seal(ctx, el):
    depth = el.get("depth", 0.95); s = ctx.S(el.get("scale", 1), depth)
    x, y = ctx.P(el["x"], el["y"], depth)
    prog = ease_out_back(clamp01((ctx.lt - el.get("at", 0.3)) / 0.6))
    r = 118 * s * max(prog, 0.001)
    glow(ctx.img, x, y, r*2.2, "#ffffff", 70)
    ctx.d = ImageDraw.Draw(ctx.img, "RGBA")
    ctx.d.ellipse([x-r, y-r, x+r, y+r], fill=(255, 255, 255, 255),
                  outline=hex2rgb("#1a1a1a") + (255,), width=max(3, int(7*s)))
    outlined_text(ctx.d, (x, y - 8*s), "NZ", font(int(r*0.92), black=True),
                  (18, 18, 18, 255), stroke=(255, 255, 255), stroke_w=1)
    outlined_text(ctx.d, (x, y + r + 58*s), el.get("label", "@nz.anims"),
                  font(int(54*s), black=True), (255, 255, 255, 255), stroke_w=max(2, int(8*s)))

def fg_leaves(ctx, el):
    """Folhas de primeiro plano nas bordas (profundidade, sem tampar a cena)."""
    depth = el.get("depth", 1.3); rng = seeded_rng(el.get("seed", 21))
    col = _c(el, "color", "#14301e")
    for i in range(el.get("count", 10)):
        side = -1 if i % 2 == 0 else 1
        bx = -30 if side < 0 else 1110
        by = rng.uniform(-40, 1960)
        x, y = ctx.P(bx, by, depth)
        s = ctx.S(rng.uniform(0.7, 1.25), depth)
        sway = math.sin(ctx.t*1.3 + i*2.1) * 12 * s
        length, wid = 158*s, 46*s
        tip = (x - side*length + sway, y + rng.uniform(-40, 40)*s)
        pts = [(x, y-wid), ((x+tip[0])/2, y-wid*0.75), tip, ((x+tip[0])/2, y+wid*0.75), (x, y+wid)]
        ctx.d.polygon(pts, fill=col + (128,))
        ctx.d.line([(x, y), tip], fill=shade(col, 1.5) + (150,), width=max(2, int(4*s)))

PAINTERS = {
    "sky": sky, "hills": hills, "ground": ground, "pyramid": pyramid, "palm": palm,
    "column": column, "tomb_wall": tomb_wall, "torch": torch, "honeycomb": honeycomb,
    "jar": jar, "microbe": microbe, "drop_world": drop_world, "gauge": gauge,
    "shield_bubbles": shield_bubbles, "flowers": flowers, "grass_fg": grass_fg,
    "hive_branch": hive_branch, "wax_seal": wax_seal, "shelf_timeline": shelf_timeline,
    "title": title, "nz_seal": nz_seal, "fg_leaves": fg_leaves,
}
