"""Cenas demo curtas dos 4 packs genéricos originais (PIL, determinístico).

Cada pack é função pura frame(t) no espírito da NZ Engine: mesmo t, mesmo
frame. Geometria/paletas/personagens 100% originais e genéricos — nenhum
nome, marca, personagem ou asset de terceiros. Sem texto na tela.
"""
import math, random
from PIL import Image, ImageDraw, ImageFilter

W, H = 540, 960


def _rgb(c):
    c = c.lstrip("#")
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4))


def _shade(c, f):
    return tuple(max(0, min(255, round(v * f))) for v in _rgb(c))


def _sky(w, h, top, bottom, bands=0):
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    ct, cb = _rgb(top), _rgb(bottom)
    for y in range(h):
        t = y / max(h - 1, 1)
        if bands:
            t = round(t * bands) / bands
        d.line([(0, y), (w, y)],
               fill=tuple(round(a + (b - a) * t) for a, b in zip(ct, cb)))
    return img


def _iso_box(d, cx, cy, w, dep, hgt, color, top_f=1.18, left_f=0.78,
             right_f=0.58, outline=None):
    """Caixa isométrica: (cx,cy)=centro da base; w/dep = pegada, hgt altura."""
    hw, hd = w / 2, dep / 2
    # cantos da base (losango) e do topo
    b = [(cx, cy + hd), (cx + hw, cy), (cx, cy - hd), (cx - hw, cy)]
    t = [(x, y - hgt) for x, y in b]
    d.polygon([b[3], b[0], t[0], t[3]], fill=_shade(color, left_f),
              outline=outline)
    d.polygon([b[0], b[1], t[1], t[0]], fill=_shade(color, right_f),
              outline=outline)
    d.polygon(t, fill=_shade(color, top_f), outline=outline)
    return t


def _shadow(d, cx, cy, w, alpha=90):
    d.ellipse([cx - w / 2, cy - w * 0.11, cx + w / 2, cy + w * 0.11],
              fill=(15, 20, 30, alpha))


# ---------------------------------------------------------------- voxel
def frame_voxel(t, w=W, h=H):
    """Mundo de cubos em grade: terreno em degraus, casa, árvores, figura."""
    img = _sky(w, h, "#6ec6e8", "#dff6ff")
    d = ImageDraw.Draw(img, "RGBA")
    pan = math.sin(t * 0.5) * 14
    # sol quadrado + nuvens de blocos
    sx, sy = w * 0.8 + pan * 0.3, h * 0.13
    d.rectangle([sx - 34, sy - 34, sx + 34, sy + 34], fill=(255, 214, 64, 255))
    d.rectangle([sx - 46, sy - 46, sx + 46, sy + 46],
                outline=(255, 214, 64, 90), width=10)
    for i, (cx, cy, s) in enumerate([(90, 120, 26), (300, 80, 20),
                                     (430, 190, 22)]):
        cx = (cx + t * (6 + i * 3)) % (w + 160) - 80
        for dx, dy, ww in [(0, 0, 3), (1, -0.6, 2), (2, 0, 2)]:
            d.rectangle([cx + dx * s, cy + dy * s,
                         cx + (dx + ww) * s, cy + (dy + 1) * s],
                        fill=(255, 255, 255, 235))
    # terreno voxel (grade isométrica com alturas determinísticas)
    rng = random.Random(7)
    heights = {(x, y): rng.choice([0, 0, 1, 1, 2]) for x in range(9)
               for y in range(9)}
    tile, ox, oy = 66, w / 2 + pan, h * 0.33
    cells = sorted(heights.items(), key=lambda kv: kv[0][0] + kv[0][1])
    for (gx, gy), gh in cells:
        cx = ox + (gx - gy) * tile / 2
        cy = oy + (gx + gy) * tile / 4
        base = 26 + gh * 30
        col = "#58b368" if gh < 2 else "#7ec850"
        if (gx, gy) in [(6, 4), (6, 5), (6, 6), (6, 7), (6, 8)]:
            col = "#d9b380"  # caminho de terra
        _iso_box(d, cx, cy + 60, tile, tile / 2, base, col)
        # textura pixelada no topo
        r = random.Random(gx * 31 + gy)
        for _ in range(5):
            px = cx + r.uniform(-tile / 3, tile / 3)
            py = cy + 60 - base + r.uniform(-tile / 7, tile / 7)
            d.rectangle([px, py, px + 5, py + 3], fill=_shade(col, 0.82))
    # casa de blocos (parede, telhado em degraus, porta, janela acesa)
    hx, hy = ox - 118, oy + 150
    _shadow(d, hx, hy + 66, 190)
    _iso_box(d, hx, hy + 62, 150, 78, 92, "#e8dcc3")
    for i, ww in enumerate([168, 132, 92]):
        _iso_box(d, hx, hy - 28 - i * 22, ww, ww * 0.52, 24, "#c0392b")
    d.polygon([(hx - 8, hy + 58), (hx + 26, hy + 40), (hx + 26, hy - 6),
               (hx - 8, hy + 12)], fill=_shade("#7a4a21", 1.0))  # porta
    glow = 200 + int(40 * math.sin(t * 3))
    d.polygon([(hx - 62, hy + 30), (hx - 34, hy + 16), (hx - 34, hy - 14),
               (hx - 62, hy)], fill=(255, glow, 110, 255))  # janela
    # árvores cúbicas
    for tx, ty, s in [(ox + 150, oy + 120, 1.0), (ox + 205, oy + 205, 0.8),
                      (ox - 200, oy + 235, 0.9)]:
        _shadow(d, tx, ty + 58 * s, 90 * s)
        _iso_box(d, tx, ty + 56 * s, 22 * s, 12 * s, 58 * s, "#7a4a21")
        sway = math.sin(t * 1.6 + tx) * 3
        _iso_box(d, tx + sway, ty + 6 * s, 84 * s, 44 * s, 62 * s, "#2d8a4e")
        _iso_box(d, tx + sway * 1.4, ty - 44 * s, 56 * s, 30 * s, 44 * s,
                 "#35a65c")
    # figura blocada pulando no caminho (contato + sombra que encolhe)
    hop = abs(math.sin(t * 3.2)) * 26
    fx, fy = ox - 33, oy + 252  # sobre a célula do caminho (6,7)
    _shadow(d, fx, fy + 34, 74 - hop * 0.7, alpha=int(110 - hop))
    by = fy - hop
    _iso_box(d, fx - 13, by + 30, 22, 12, 34, "#3355aa")   # pernas
    _iso_box(d, fx + 13, by + 30, 22, 12, 34, "#3355aa")
    _iso_box(d, fx, by - 2, 52, 28, 52, "#e4572e")          # torso
    _iso_box(d, fx - 36, by - 6 + math.sin(t * 3.2) * 6, 18, 10, 44,
             "#e4572e")                                     # braços
    _iso_box(d, fx + 36, by - 6 - math.sin(t * 3.2) * 6, 18, 10, 44,
             "#e4572e")
    _iso_box(d, fx, by - 52, 46, 25, 44, "#f2c49b")         # cabeça
    _iso_box(d, fx, by - 96, 50, 27, 14, "#4a2f1d")         # cabelo
    d.rectangle([fx - 14, by - 78, fx - 6, by - 68], fill=(30, 30, 40, 255))
    d.rectangle([fx + 7, by - 78, fx + 15, by - 68], fill=(30, 30, 40, 255))
    # ilhas flutuantes menores + cubos de primeiro plano (parallax/profundidade)
    for ix, iy, iscale in [(70, 700, 0.55), (462, 760, 0.7), (120, 862, 0.9)]:
        bob_i = math.sin(t * 1.1 + ix) * 8
        _iso_box(d, ix + pan * 1.6, iy + bob_i, 150 * iscale, 76 * iscale,
                 30 * iscale, "#8a5a3b")
        _iso_box(d, ix + pan * 1.6, iy - 26 * iscale + bob_i, 158 * iscale,
                 80 * iscale, 26 * iscale, "#58b368")
        _iso_box(d, ix + pan * 1.6, iy - 74 * iscale + bob_i, 34 * iscale,
                 18 * iscale, 40 * iscale, "#2d8a4e")
    _iso_box(d, -30 + pan * 2.2, h + 30, 240, 120, 150, "#2d6a4f")
    _iso_box(d, w + 36 + pan * 2.2, h + 44, 260, 130, 180, "#1b4332")
    # partículas quadradas subindo
    r = random.Random(3)
    for i in range(26):
        px = (r.uniform(0, w) + math.sin(t + i) * 8) % w
        py = (r.uniform(0, h) - t * 26) % h
        d.rectangle([px, py, px + 5, py + 5], fill=(255, 255, 255, 120))
    return img


# ------------------------------------------------------- avatar blocado
def frame_avatar(t, w=W, h=H):
    """Avatar blocado estilizado articulado em palco de estúdio."""
    img = _sky(w, h, "#241b4d", "#5b3a8e")
    d = ImageDraw.Draw(img, "RGBA")
    # fundo: círculos de luz + confetes geométricos flutuantes
    for cx, cy, r, col in [(90, 180, 130, (255, 143, 171, 60)),
                           (460, 300, 150, (162, 210, 255, 55)),
                           (270, 120, 90, (202, 255, 191, 45))]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=col)
    rng = random.Random(11)
    for i in range(22):
        x = rng.uniform(20, w - 20)
        y = (rng.uniform(0, h) - t * (14 + i % 5 * 4)) % h
        s = rng.uniform(6, 15)
        col = rng.choice([(255, 209, 102, 200), (255, 143, 171, 200),
                          (162, 210, 255, 200), (202, 255, 191, 200)])
        if i % 3 == 0:
            d.ellipse([x - s, y - s, x + s, y + s], fill=col)
        elif i % 3 == 1:
            d.rectangle([x - s, y - s, x + s, y + s], fill=col)
        else:
            d.polygon([(x, y - s), (x + s, y + s), (x - s, y + s)], fill=col)
    # plataforma + sombra de contato
    cx, ground = w / 2, h * 0.82
    d.ellipse([cx - 190, ground - 34, cx + 190, ground + 44],
              fill=_shade("#3a2a6e", 1.0))
    d.ellipse([cx - 190, ground - 48, cx + 190, ground + 30],
              fill=_shade("#6c4ab0", 1.0))
    d.ellipse([cx - 150, ground - 40, cx + 150, ground + 22],
              outline=(255, 209, 102, 220), width=5)
    bob = math.sin(t * 4.4) * 7
    _shadow(d, cx, ground - 2, 190 - bob * 2, alpha=120)
    hip_y = ground - 210 + bob
    swing = math.sin(t * 4.4)
    # pernas blocadas articuladas (coxa + canela + tênis)
    for side in (-1, 1):
        ph = swing * side
        knee = (cx + side * 44 + ph * 26, hip_y + 92)
        foot = (cx + side * 50 + ph * 44, ground - 14 - max(0, -ph) * 20)
        d.line([(cx + side * 40, hip_y), knee], fill=_shade("#2b50aa", 1),
               width=46)
        d.line([knee, foot], fill=_shade("#2b50aa", 0.88), width=40)
        d.rounded_rectangle([foot[0] - 30, foot[1] - 12, foot[0] + 38,
                             foot[1] + 14], radius=11, fill=(245, 245, 250))
        d.rectangle([foot[0] - 30, foot[1] + 4, foot[0] + 38, foot[1] + 14],
                    fill=_shade("#e4572e", 1))
    # torso blocado com listra
    torso_top = hip_y - 168
    d.rounded_rectangle([cx - 86, torso_top, cx + 86, hip_y + 26], radius=26,
                        fill=_shade("#ffb703", 1))
    d.rectangle([cx - 86, torso_top + 92, cx + 86, torso_top + 122],
                fill=_shade("#fb8500", 1))
    d.ellipse([cx - 30, torso_top + 26, cx + 30, torso_top + 86],
              fill=(255, 255, 255, 235))
    d.polygon([(cx, torso_top + 36), (cx + 9, torso_top + 52),
               (cx + 26, torso_top + 54), (cx + 13, torso_top + 65),
               (cx + 17, torso_top + 82), (cx, torso_top + 72),
               (cx - 17, torso_top + 82), (cx - 13, torso_top + 65),
               (cx - 26, torso_top + 54), (cx - 9, torso_top + 52)],
              fill=_shade("#e4572e", 1))  # estrela original no peito
    # braços: esquerdo balança, direito acena (juntas ombro/cotovelo)
    sh_l, sh_r = (cx - 82, torso_top + 34), (cx + 82, torso_top + 34)
    el_l = (sh_l[0] - 52, sh_l[1] + 74 + swing * 16)
    ha_l = (el_l[0] - 16 + swing * 22, el_l[1] + 66)
    wave = math.sin(t * 7.0) * 26
    el_r = (sh_r[0] + 58, sh_r[1] - 42)
    ha_r = (el_r[0] + 30 + wave, el_r[1] - 78)
    for sh, el, ha in [(sh_l, el_l, ha_l), (sh_r, el_r, ha_r)]:
        d.line([sh, el], fill=_shade("#ffb703", 0.92), width=42)
        d.line([el, ha], fill=_shade("#f2c49b", 1), width=36)
        d.ellipse([ha[0] - 23, ha[1] - 23, ha[0] + 23, ha[1] + 23],
                  fill=_shade("#f2c49b", 1))
    # cabeça cúbica arredondada, cabelo em blocos, rosto simples original
    head_cy = torso_top - 86 + bob * 0.4
    d.rounded_rectangle([cx - 78, head_cy - 80, cx + 78, head_cy + 80],
                        radius=30, fill=_shade("#f2c49b", 1))
    for i, dx in enumerate([-58, -20, 20, 58]):
        hh = 34 + (14 if i % 2 else 0)
        d.rounded_rectangle([cx + dx - 22, head_cy - 80 - hh + 16,
                             cx + dx + 22, head_cy - 44], radius=12,
                            fill=_shade("#3d2b1f", 1))
    blink = (t % 2.6) > 2.45
    for side in (-1, 1):
        ex = cx + side * 32
        if blink:
            d.line([(ex - 13, head_cy - 6), (ex + 13, head_cy - 6)],
                   fill=(35, 28, 24), width=6)
        else:
            d.ellipse([ex - 13, head_cy - 20, ex + 13, head_cy + 8],
                      fill=(35, 28, 24))
            d.ellipse([ex - 4, head_cy - 15, ex + 5, head_cy - 6],
                      fill=(255, 255, 255))
        d.ellipse([cx + side * 56 - 15, head_cy + 22, cx + side * 56 + 15,
                   head_cy + 44], fill=(255, 150, 140, 150))  # bochecha
    d.arc([cx - 30, head_cy + 8, cx + 30, head_cy + 58], 15, 165,
          fill=(120, 60, 40), width=7)
    return img


# ------------------------------------------------- diorama life-sim iso
def frame_diorama(t, w=W, h=H):
    """Diorama isométrico de cômodo: paredes cortadas, móveis, moradora."""
    img = _sky(w, h, "#a8dadc", "#f1faee")
    d = ImageDraw.Draw(img, "RGBA")
    cx, cy = w / 2, h * 0.57
    fw, fd = 478, 239  # pegada do piso
    # base da maquete
    _iso_box(d, cx, cy + 66, fw + 36, fd + 20, 34, "#8a5a3b")
    # piso com tábuas
    _iso_box(d, cx, cy + 34, fw, fd, 16, "#d9a066")
    for i in range(-4, 5):
        d.line([(cx + i * 24 - fd / 2, cy + 18 + i * 12),
                (cx + i * 24 + fd / 2, cy + 18 - i * 12 + fd / 2)],
               fill=_shade("#d9a066", 0.85), width=2)
    wall_h = 372
    # parede esquerda e direita (corte de diorama)
    d.polygon([(cx - fw / 2, cy + 18), (cx, cy + 18 - fd / 2),
               (cx, cy + 18 - fd / 2 - wall_h),
               (cx - fw / 2, cy + 18 - wall_h)], fill=_shade("#f4e1c1", 1))
    d.polygon([(cx, cy + 18 - fd / 2), (cx + fw / 2, cy + 18),
               (cx + fw / 2, cy + 18 - wall_h),
               (cx, cy + 18 - fd / 2 - wall_h)], fill=_shade("#e8cfa8", 1))
    # janela na parede direita com céu e sol que se move
    wx, wy = cx + 108, cy - 250
    d.polygon([(wx - 62, wy + 30), (wx + 62, wy - 32), (wx + 62, wy - 150),
               (wx - 62, wy - 88)], fill=_shade("#8ecae6", 1),
              outline=_shade("#ffffff", 1), width=6)
    sun_y = wy - 120 + math.sin(t * 0.7) * 10
    d.ellipse([wx + 18, sun_y, wx + 54, sun_y + 36], fill=(255, 214, 64))
    d.line([(wx, wy + 0), (wx, wy - 118)], fill=(255, 255, 255), width=5)
    # quadro na parede esquerda
    qx, qy = cx - 112, cy - 238
    d.polygon([(qx - 56, qy - 28), (qx + 56, qy + 28), (qx + 56, qy - 62),
               (qx - 56, qy - 118)], fill=(255, 255, 255),
              outline=_shade("#8a5a3b", 1), width=5)
    d.polygon([(qx - 40, qy - 34), (qx, qy - 92), (qx + 40, qy - 52),
               (qx + 40, qy - 30), (qx - 40, qy - 12)],
              fill=_shade("#74c69d", 1))  # montanha no quadro
    # tapete
    d.polygon([(cx - 120, cy + 52), (cx, cy - 8), (cx + 120, cy + 52),
               (cx, cy + 112)], fill=_shade("#e63946", 0.92))
    d.polygon([(cx - 84, cy + 52), (cx, cy + 10), (cx + 84, cy + 52),
               (cx, cy + 94)], fill=_shade("#f1faee", 1))
    # sofá (base + encosto + braços) com almofada
    sx, sy = cx - 92, cy + 34
    _shadow(d, sx, sy + 30, 210)
    _iso_box(d, sx, sy + 26, 190, 96, 44, "#457b9d")
    _iso_box(d, sx - 34, sy - 6, 190, 40, 74, "#3a6a88")
    _iso_box(d, sx - 96, sy + 18, 36, 84, 62, "#3a6a88")
    _iso_box(d, sx + 96, sy + 18, 36, 84, 62, "#3a6a88")
    _iso_box(d, sx + 38, sy + 2, 52, 30, 40, "#ffb703")
    # mesa de centro + xícara com vapor
    mx, my = cx + 44, cy + 86
    _shadow(d, mx, my + 26, 130)
    _iso_box(d, mx, my + 22, 120, 62, 30, "#8a5a3b")
    _iso_box(d, mx - 26, my - 6, 26, 14, 18, "#e63946")
    for i in range(3):
        ph = (t * 0.9 + i / 3) % 1.0
        d.arc([mx - 38 + math.sin(ph * 9) * 4, my - 44 - ph * 34,
               mx - 16 + math.sin(ph * 9) * 4, my - 20 - ph * 34],
              200, 340, fill=(255, 255, 255, int(170 * (1 - ph))), width=4)
    # luminária com brilho pulsante + planta
    lx, ly = cx + 158, cy - 6
    _shadow(d, lx, ly + 40, 70)
    d.line([(lx, ly + 38), (lx, ly - 108)], fill=_shade("#333333", 1),
           width=7)
    glow_r = 66 + math.sin(t * 2.4) * 7
    d.ellipse([lx - glow_r, ly - 168 - glow_r / 2, lx + glow_r,
               ly - 168 + glow_r * 1.1], fill=(255, 214, 120, 66))
    d.polygon([(lx - 42, ly - 104), (lx + 42, ly - 104), (lx + 26, ly - 162),
               (lx - 26, ly - 162)], fill=_shade("#ffd166", 1))
    px, py = cx - 178, cy + 66
    _shadow(d, px, py + 26, 76)
    _iso_box(d, px, py + 24, 52, 28, 42, "#c96f4a")
    for ang in (-0.7, -0.35, 0, 0.35, 0.7):
        sway = math.sin(t * 1.8 + ang * 4) * 5
        tip = (px + math.sin(ang) * 62 + sway, py - 66 - math.cos(ang) * 34)
        d.line([(px, py - 16), tip], fill=_shade("#2d6a4f", 1), width=7)
        d.ellipse([tip[0] - 15, tip[1] - 10, tip[0] + 15, tip[1] + 10],
                  fill=_shade("#40916c", 1))
    # moradora miniatura em pé lendo (bob + página)
    fx, fy = cx + 96, cy + 118
    bob = math.sin(t * 2.6) * 6
    _shadow(d, fx, fy + 16, 62)
    d.line([(fx - 12, fy + 12), (fx - 10, fy - 34 + bob)],
           fill=_shade("#5a189a", 1), width=17)
    d.line([(fx + 12, fy + 12), (fx + 10, fy - 34 + bob)],
           fill=_shade("#5a189a", 0.9), width=17)
    d.rounded_rectangle([fx - 27, fy - 96 + bob, fx + 27, fy - 28 + bob],
                        radius=14, fill=_shade("#ff8fab", 1))
    d.ellipse([fx - 24, fy - 146 + bob, fx + 24, fy - 96 + bob],
              fill=_shade("#f2c49b", 1))
    d.pieslice([fx - 26, fy - 152 + bob, fx + 26, fy - 104 + bob], 180, 360,
               fill=_shade("#2b2b2b", 1))
    page = math.sin(t * 2.6) * 5
    d.polygon([(fx - 30, fy - 62 + bob), (fx, fy - 52 + bob + page),
               (fx, fy - 24 + bob), (fx - 30, fy - 34 + bob)],
              fill=(255, 255, 255))
    d.polygon([(fx + 30, fy - 62 + bob), (fx, fy - 52 + bob - page),
               (fx, fy - 24 + bob), (fx + 30, fy - 34 + bob)],
              fill=_shade("#f1faee", 0.94))
    # gato dormindo no tapete, cauda balançando
    gx2, gy2 = cx - 128, cy + 108
    _shadow(d, gx2, gy2 + 12, 92)
    d.ellipse([gx2 - 44, gy2 - 22, gx2 + 44, gy2 + 16], fill=_shade("#f4a261", 1))
    d.ellipse([gx2 + 26, gy2 - 34, gx2 + 66, gy2 + 4], fill=_shade("#f4a261", 1))
    d.polygon([(gx2 + 32, gy2 - 30), (gx2 + 38, gy2 - 48), (gx2 + 46, gy2 - 32)],
              fill=_shade("#e76f51", 1))
    d.polygon([(gx2 + 50, gy2 - 32), (gx2 + 58, gy2 - 48), (gx2 + 62, gy2 - 30)],
              fill=_shade("#e76f51", 1))
    tail = math.sin(t * 3.4) * 14
    d.arc([gx2 - 78, gy2 - 34 + tail * 0.3, gx2 - 30, gy2 + 18], 90, 270,
          fill=_shade("#e76f51", 1), width=11)
    d.arc([gx2 + 38, gy2 - 22, gx2 + 54, gy2 - 8], 0, 180,
          fill=(90, 50, 30), width=3)  # olho fechado
    # poeira de luz flutuando na janela (movimento de atmosfera)
    rng2 = random.Random(9)
    for i in range(30):
        px2 = cx - 190 + (rng2.uniform(0, 380) + t * (10 + i % 4 * 5)) % 380
        py2 = cy - 330 + (rng2.uniform(0, 380) + math.sin(t * 1.7 + i) * 14) % 400
        d.ellipse([px2 - 3, py2 - 3, px2 + 3, py2 + 3],
                  fill=(255, 240, 200, 150))
    # nuvens passando atrás da maquete + folhagem de primeiro plano
    for i, (nx, ny) in enumerate([(80, 120), (430, 90), (250, 60)]):
        nx = (nx + t * (12 + i * 5)) % (w + 180) - 90
        d.ellipse([nx - 52, ny - 20, nx + 52, ny + 20], fill=(255, 255, 255, 200))
        d.ellipse([nx - 30, ny - 36, nx + 34, ny + 8], fill=(255, 255, 255, 200))
    for fx2, fy2, s2 in [(-24, h - 30, 1.0), (w + 18, h - 6, 1.25)]:
        for ang in (-0.8, -0.4, 0.0, 0.4):
            sway2 = math.sin(t * 1.5 + ang * 5 + fx2) * 7
            tip2 = (fx2 + math.sin(ang) * 130 * s2 + sway2,
                    fy2 - (120 + math.cos(ang) * 70) * s2)
            d.line([(fx2, fy2), tip2], fill=_shade("#1b4332", 1), width=13)
            d.ellipse([tip2[0] - 30 * s2, tip2[1] - 18 * s2,
                       tip2[0] + 30 * s2, tip2[1] + 18 * s2],
                      fill=_shade("#2d6a4f", 1))
    # relógio de parede com ponteiro girando
    kx, ky = cx - 24, cy - 330
    d.ellipse([kx - 30, ky - 30, kx + 30, ky + 30], fill=(255, 255, 255),
              outline=_shade("#8a5a3b", 1), width=5)
    ang = t * 1.4
    d.line([(kx, ky), (kx + math.sin(ang) * 20, ky - math.cos(ang) * 20)],
           fill=(40, 40, 40), width=4)
    return img


# ---------------------------------------------------- low-poly retrô
def frame_retro(t, w=W, h=H):
    """Low-poly retrô genérico: render em baixa resolução + upscale nearest,
    céu em faixas, névoa, jitter de vértice quantizado e dither."""
    sw, sh = w // 2, h // 2
    img = _sky(sw, sh, "#3a4a8c", "#e8a87c", bands=9)
    d = ImageDraw.Draw(img, "RGBA")
    jit = lambda seed: (  # jitter muda em degraus (animação "travada")
        (random.Random(seed + int(t * 8)).uniform(-1.6, 1.6),
         random.Random(seed * 3 + int(t * 8)).uniform(-1.6, 1.6)))
    # sol baixo + montanhas facetadas com névoa entre camadas
    d.ellipse([sw * 0.62, sh * 0.16, sw * 0.62 + 52, sh * 0.16 + 52],
              fill=(255, 196, 86))
    for layer, (base_y, col, amp, fog) in enumerate([
            (0.46, "#5a5f9e", 90, 120), (0.56, "#44507e", 110, 70),
            (0.68, "#2f3a5e", 90, 30)]):
        rng = random.Random(20 + layer)
        pts = [(-10, sh * base_y + 60)]
        x = -10
        while x < sw + 20:
            x += rng.uniform(38, 74)
            pts.append((x, sh * base_y - rng.uniform(10, amp)))
            pts.append((x + rng.uniform(16, 34), sh * base_y + rng.uniform(0, 26)))
        pts += [(sw + 10, sh * base_y + 80), (sw + 10, sh), (-10, sh)]
        d.polygon(pts, fill=_shade(col, 1))
        # facetas claras nas encostas
        for i in range(1, len(pts) - 3, 2):
            d.polygon([pts[i], pts[i + 1],
                       (pts[i][0] + 8, pts[i][1] + 46)],
                      fill=_shade(col, 1.28))
        d.rectangle([0, sh * base_y - 8, sw, sh * base_y + 66],
                    fill=(232, 190, 170, fog))  # névoa
    # chão de triângulos em perspectiva
    horizon = sh * 0.70
    rng = random.Random(5)
    rows = 7
    for r in range(rows):
        y0 = horizon + (sh - horizon) * (r / rows) ** 1.7
        y1 = horizon + (sh - horizon) * ((r + 1) / rows) ** 1.7
        cols = 6
        for c in range(cols):
            x0 = -40 + (sw + 80) * c / cols + (r % 2) * 18
            x1 = -40 + (sw + 80) * (c + 1) / cols + (r % 2) * 18
            xm = (x0 + x1) / 2
            base = "#3f7a4e" if (r + c) % 2 else "#356b43"
            jx, jy = jit(r * 17 + c)
            d.polygon([(x0, y0), (x1, y0), (xm + jx, y1 + jy)],
                      fill=_shade(base, 0.9 + r * 0.035))
            d.polygon([(x0, y0), (xm + jx, y1 + jy), (x0 - 12, y1)],
                      fill=_shade(base, 0.78 + r * 0.035))
    # pinheiros low-poly (cones facetados) balançando em degraus
    for i, (tx, ty, s) in enumerate([(44, 372, 1.0), (228, 392, 1.25),
                                     (78, 430, 0.8), (196, 340, 0.7)]):
        sway = round(math.sin(t * 2 + i * 2) * 2)
        _shadow(d, tx, ty + 6, 44 * s, alpha=100)
        d.rectangle([tx - 4 * s, ty - 22 * s, tx + 4 * s, ty],
                    fill=_shade("#5a3a22", 1))
        for k, (ww, yy) in enumerate([(34, 0), (26, -30), (17, -56)]):
            top = (tx + sway * (k + 1) / 2, ty + (yy - 44) * s)
            d.polygon([(tx - ww * s, ty + yy * s), top,
                       (tx, ty + yy * s)], fill=_shade("#1e5c38", 1))
            d.polygon([top, (tx + ww * s, ty + yy * s), (tx, ty + yy * s)],
                      fill=_shade("#2a7a4a", 1))
    # explorador low-poly caminhando (polígonos, sem marca/personagem)
    walk = math.sin(t * 5.2)
    fx, fy = sw / 2 + math.sin(t * 0.6) * 26, sh * 0.86
    _shadow(d, fx, fy + 8, 62, alpha=120)
    bob = abs(math.cos(t * 5.2)) * 4
    hip = fy - 52 - bob
    for side in (-1, 1):
        foot = (fx + side * 10 + walk * side * 17,
                fy - max(0, walk * side) * 9)
        d.polygon([(fx + side * 4, hip), (fx + side * 15, hip),
                   foot], fill=_shade("#4a4e69", 1 if side < 0 else 0.85))
        d.polygon([foot, (foot[0] + 15, foot[1]), (foot[0] + 2, foot[1] - 7)],
                   fill=_shade("#22223b", 1))
    d.polygon([(fx - 21, hip + 4), (fx + 21, hip + 4), (fx + 15, hip - 52),
               (fx - 15, hip - 52)], fill=_shade("#c1666b", 1))  # casaco
    d.polygon([(fx, hip + 4), (fx + 21, hip + 4), (fx + 15, hip - 52),
               (fx, hip - 52)], fill=_shade("#c1666b", 0.8))
    d.polygon([(fx - 15, hip - 52), (fx + 15, hip - 52), (fx + 10, hip - 66),
               (fx - 10, hip - 66)], fill=_shade("#e8c39e", 1))  # pescoço
    hy = hip - 66
    d.polygon([(fx - 17, hy), (fx + 17, hy), (fx + 13, hy - 34),
               (fx - 13, hy - 34)], fill=_shade("#f2c49b", 1))   # cabeça
    d.polygon([(fx, hy), (fx + 17, hy), (fx + 13, hy - 34), (fx, hy - 34)],
              fill=_shade("#f2c49b", 0.82))
    d.polygon([(fx - 19, hy - 30), (fx + 19, hy - 30), (fx + 11, hy - 48),
               (fx - 11, hy - 48)], fill=_shade("#38618c", 1))   # gorro
    d.rectangle([fx - 9, hy - 20, fx - 4, hy - 14], fill=(30, 30, 40))
    d.rectangle([fx + 5, hy - 20, fx + 10, hy - 14], fill=(30, 30, 40))
    for side in (-1, 1):  # braços balançando opostos às pernas
        hand = (fx + side * 30, hip - 6 - walk * side * 13)
        d.polygon([(fx + side * 16, hip - 48), (fx + side * 24, hip - 42),
                   hand], fill=_shade("#c1666b", 0.9))
        d.ellipse([hand[0] - 6, hand[1] - 6, hand[0] + 6, hand[1] + 6],
                  fill=_shade("#f2c49b", 1))
    # mochila facetada
    d.polygon([(fx - 26, hip - 44), (fx - 14, hip - 50), (fx - 14, hip - 8),
               (fx - 26, hip - 14)], fill=_shade("#38618c", 1))
    # dither quadriculado + upscale nearest (pixelação retrô)
    overlay = Image.new("RGBA", (sw, sh), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for y in range(0, sh, 3):
        for x in range((y // 3) % 2 * 3, sw, 6):
            od.point((x, y), fill=(20, 16, 40, 46))
    img = Image.alpha_composite(img.convert("RGBA"), overlay).convert("RGB")
    return img.resize((w, h), Image.NEAREST)


PACKS = {
    "voxel-blocado": frame_voxel,
    "avatar-blocado": frame_avatar,
    "diorama-isometrico": frame_diorama,
    "lowpoly-retro": frame_retro,
}


def contact_sheet(t=0.9, cell=(270, 480)):
    sheet = Image.new("RGB", (cell[0] * 2, cell[1] * 2), (18, 18, 28))
    for i, fn in enumerate(PACKS.values()):
        frame = fn(t).resize(cell, Image.LANCZOS)
        sheet.paste(frame, ((i % 2) * cell[0], (i // 2) * cell[1]))
    return sheet
