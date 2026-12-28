"""Personagem articulado por juntas (abelha exploradora original NZ).

Rig 2D: cabeça/tronco/ombro-cotovelo-mão/quadril-joelho-pé/antenas/asas,
interpolado continuamente no tempo — nunca troca seca de sprite.
Expressões + lipsync por amplitude da narração + visema simples da palavra.
Follow-through: antenas e cachecol atrasam em relação ao corpo.
"""
import math
from PIL import Image, ImageDraw
from .drawkit import hex2rgb, shade, contact_shadow, rrect
from .easing import lerp, clamp01

# pose: (ombro_L, cotovelo_L, ombro_R, cotovelo_R, inclinação_corpo, cabeça)
# ângulos em graus; 0 = braço para baixo, positivo = levanta para fora
POSES = {
    "point":     (-18, -25, 118, -12, -4, -6),
    "wave":      (-22, -18, 158, -38, 3, 5),
    "shrug":     (72, -55, 72, -55, 0, 0),
    "hold":      (38, -72, 38, -72, -2, 3),
    "celebrate": (145, -20, 145, -20, 0, -4),
    "think":     (-15, -20, 30, -118, 5, 8),
    "present":   (55, -30, 55, -30, 0, 0),
    "fly":       (48, -35, 48, -35, -10, -3),
}
# expressão: (abertura_olho, sobrancelha, boca_base, bochecha)
EXPRESSIONS = {
    "surprised":  (1.25, -1.0, 0.55, 0.4),
    "happy":      (0.95, -0.3, 0.35, 0.8),
    "determined": (0.8, 1.0, 0.08, 0.0),
    "wink":       (0.95, -0.4, 0.4, 0.7),
    "amazed":     (1.35, -1.0, 0.8, 0.5),
    "proud":      (0.85, 0.2, 0.3, 0.4),
    "curious":    (1.05, -0.6, 0.15, 0.3),
}

def _joint(x, y, length, angle_deg):
    a = math.radians(angle_deg)
    return x + length * math.sin(a), y + length * math.cos(a)

def _limb(d, p0, p1, p2, width, color):
    d.line([p0, p1], fill=color, width=int(width))
    d.line([p1, p2], fill=color, width=int(width * 0.85))
    for p, r in ((p0, width * 0.55), (p1, width * 0.48)):
        d.ellipse([p[0]-r, p[1]-r, p[0]+r, p[1]+r], fill=color)


def _wing_points(root, tip, width):
    """Asa oval alongada root->tip (não triângulo)."""
    mx, my = (root[0]+tip[0])/2, (root[1]+tip[1])/2
    dx, dy = tip[0]-root[0], tip[1]-root[1]
    length = max((dx*dx+dy*dy) ** 0.5, 1)
    nx, ny = -dy/length, dx/length
    pts = []
    for i in range(17):
        a = i/16 * 6.283185307
        along = (a/6.283185307)
        # elipse paramétrica centrada no meio
        ex = mx + dx*0.5*__import__("math").cos(a)
        ey = my + dy*0.5*__import__("math").cos(a)
        w = width * __import__("math").sin(a)
        pts.append((ex + nx*w, ey + ny*w))
    return pts

def blink_amount(t, seed=0):
    """Piscada suave determinística a cada ~3,1 s."""
    ph = (t + seed * 1.37) % 3.1
    if ph > 0.22: return 0.0
    return math.sin(ph / 0.22 * math.pi)

def draw_bee(img, cx, cy, scale, t, pose="present", expression="happy",
             mouth_open=0.0, viseme="rest", look=(0.0, 0.0), flip=1,
             grounded=False, ground_y=None, seed=0, gesture=1.0):
    """Desenha a abelha com centro do corpo em (cx,cy). Retorna juntas (QA)."""
    s = scale
    d = ImageDraw.Draw(img, "RGBA")
    bob = math.sin(t * 2.1 + seed) * 7 * s if not grounded else math.sin(t * 2.4 + seed) * 3 * s
    breathe = 1 + math.sin(t * 2.4 + seed) * 0.018
    cy = cy + bob
    if grounded and ground_y is not None:
        contact_shadow(d, cx, ground_y, 300 * s, alpha=120)

    sh_l, el_l, sh_r, el_r, lean, head_tilt = POSES.get(pose, POSES["present"])
    gest = math.sin(t * 3.1 + seed) * 7 * gesture
    gest2 = math.sin(t * 2.6 + 1.3 + seed) * 6 * gesture
    if pose == "wave":
        el_r += math.sin(t * 9.0) * 26
    lean_r = math.radians(lean + math.sin(t * 1.7 + seed) * 2.2)

    # --- juntas do tronco ---
    hip = (cx, cy + 78 * s)
    chest = (cx + math.sin(lean_r) * 95 * s, cy - 18 * s)
    neck = (chest[0] + math.sin(lean_r) * 42 * s, chest[1] - 40 * s)
    head_r = 92 * s
    head = (neck[0] + math.sin(math.radians(head_tilt)) * 30 * s, neck[1] - head_r * 0.82)

    dark = hex2rgb("#3a2410"); yellow = hex2rgb("#ffc93c"); yellow_d = hex2rgb("#f0a51e")
    cream = hex2rgb("#fff3d6"); teal = hex2rgb("#0e7c86")

    # --- asa distante ---
    flap = math.sin(t * 42 + seed) * (0.55 if not grounded else 0.18)
    for side, alpha, shrink in ((-1, 120, 0.82), (1, 175, 1.0)):
        root = (chest[0] + side * 52 * s, chest[1] - 28 * s)
        tip = (root[0] + side * flip * 175 * s * shrink,
               root[1] - (118 + flap * 88 * side) * s * shrink)
        wpts = _wing_points(root, tip, 52 * s * shrink)
        d.polygon(wpts, fill=(210, 240, 255, alpha))
        d.line(wpts + [wpts[0]], fill=(255, 255, 255, alpha), width=max(2, int(3 * s)))
        if side < 0:
            pass
    # (asa próxima é redesenhada depois do corpo para profundidade)

    # --- pernas (quadril-joelho-pé) ---
    joints = {}
    for side, name in ((-1, "leg_l"), (1, "leg_r")):
        swing = math.sin(t * 3.4 + (0 if side < 0 else math.pi) + seed) * (16 if not grounded else 3)
        hip_p = (hip[0] + side * 44 * s, hip[1] + 52 * s)
        knee = _joint(hip_p[0], hip_p[1], 74 * s, side * 13 + swing)
        foot = _joint(knee[0], knee[1], 70 * s, side * 6 - swing * 0.7)
        if grounded and ground_y is not None:
            foot = (foot[0], ground_y - 8 * s)
            knee = ((hip_p[0] + foot[0]) / 2 + side * 16 * s, (hip_p[1] + foot[1]) / 2)
        _limb(d, hip_p, knee, foot, 21 * s, dark)
        # bota
        d.ellipse([foot[0]-30*s, foot[1]-13*s, foot[0]+34*s, foot[1]+15*s], fill=hex2rgb("#6b3a17"))
        d.ellipse([foot[0]-30*s, foot[1]-13*s, foot[0]+34*s, foot[1]+3*s], fill=hex2rgb("#8a5124"))
        joints[name] = (hip_p, knee, foot)

    # --- abdômen com listras (recortadas por máscara) ---
    abd_w, abd_h = 215 * s * breathe, 252 * s
    abd = Image.new("RGBA", (int(abd_w * 2), int(abd_h * 2)), (0, 0, 0, 0))
    ad = ImageDraw.Draw(abd)
    ad.ellipse([abd_w*0.5, abd_h*0.5, abd_w*1.5, abd_h*1.5], fill=yellow + (255,))
    for i, fy in enumerate((0.78, 1.02, 1.26)):
        ad.rectangle([abd_w*0.5, abd_h*fy, abd_w*1.5, abd_h*(fy+0.13)], fill=dark + (255,))
    # luz: brilho superior-esquerdo + sombra inferior
    ad.ellipse([abd_w*0.62, abd_h*0.56, abd_w*1.05, abd_h*0.92], fill=(255, 236, 170, 90))
    mask = Image.new("L", abd.size, 0)
    ImageDraw.Draw(mask).ellipse([abd_w*0.5, abd_h*0.5, abd_w*1.5, abd_h*1.5], fill=255)
    abd.putalpha(mask)
    img.alpha_composite(abd, (int(cx - abd_w), int(cy + 30 * s - abd_h)))
    d = ImageDraw.Draw(img, "RGBA")
    # ferrão
    d.polygon([(cx-20*s, cy+148*s), (cx+20*s, cy+148*s), (cx, cy+196*s)], fill=dark)
    # rim light
    d.arc([cx-abd_w/2, cy+30*s-abd_h/2, cx+abd_w/2, cy+30*s+abd_h/2],
          start=200, end=320, fill=(255, 244, 200, 200), width=max(3, int(6*s)))

    # --- braço distante ---
    def arm(side, sh_ang, el_ang, col):
        sh = (chest[0] + side * 78 * s, chest[1] + 6 * s)
        el = _joint(sh[0], sh[1], 82 * s, side * flip * sh_ang if side > 0 else -sh_ang)
        ha = _joint(el[0], el[1], 76 * s,
                    (side * flip * (sh_ang + el_ang)) if side > 0 else -(sh_ang + el_ang))
        _limb(d, sh, el, ha, 20 * s, col)
        d.ellipse([ha[0]-21*s, ha[1]-21*s, ha[0]+21*s, ha[1]+21*s], fill=cream + (255,))
        return sh, el, ha
    joints["arm_l"] = arm(-1, sh_l + gest2, el_l, shade(dark, 1.25))

    # --- cachecol teal com follow-through ---
    sway = math.sin(t * 2.2 - 0.7 + seed) * 14 * s
    scarf_tail = [(neck[0]-58*s, neck[1]+16*s), (neck[0]-118*s+sway, neck[1]+96*s),
                  (neck[0]-84*s+sway*1.3, neck[1]+150*s), (neck[0]-30*s, neck[1]+44*s)]
    d.polygon(scarf_tail, fill=teal + (255,))
    d.polygon([scarf_tail[1], scarf_tail[2], (scarf_tail[2][0]+22*s, scarf_tail[2][1]-8*s)],
              fill=shade(teal, 0.75) + (255,))

    # --- cabeça ---
    d.ellipse([head[0]-head_r, head[1]-head_r, head[0]+head_r, head[1]+head_r],
              fill=hex2rgb("#ffd34d") + (255,))
    d.ellipse([head[0]-head_r*0.72, head[1]-head_r*0.85, head[0]-head_r*0.1, head[1]-head_r*0.25],
              fill=(255, 240, 190, 110))
    d.arc([head[0]-head_r, head[1]-head_r, head[0]+head_r, head[1]+head_r],
          start=195, end=315, fill=(255, 248, 215, 220), width=max(3, int(6*s)))
    # faixa/cachecol no pescoço
    rrect(d, [neck[0]-72*s, neck[1]-6*s, neck[0]+72*s, neck[1]+34*s],
                        radius=20*s, fill=teal + (255,))
    rrect(d, [neck[0]-72*s, neck[1]-6*s, neck[0]+72*s, neck[1]+12*s],
                        radius=9*s, fill=shade(teal, 1.25) + (255,))

    # antenas articuladas com atraso (follow-through)
    for side in (-1, 1):
        base = (head[0] + side * 40 * s, head[1] - head_r * 0.88)
        lag = math.sin(t * 3.0 - 0.9 + side + seed) * 12 * s
        mid = (base[0] + side * 30 * s + lag * 0.4, base[1] - 58 * s)
        tip = (mid[0] + side * 26 * s + lag, mid[1] - 44 * s)
        d.line([base, mid, tip], fill=dark + (255,), width=max(3, int(9*s)), joint="curve")
        d.ellipse([tip[0]-17*s, tip[1]-17*s, tip[0]+17*s, tip[1]+17*s], fill=hex2rgb("#ff8a3c") + (255,))
        d.ellipse([tip[0]-7*s, tip[1]-9*s, tip[0]+3*s, tip[1]+1*s], fill=(255, 220, 170, 255))

    # --- rosto / expressão / lipsync ---
    eye_open, brow, mouth_base, cheek = EXPRESSIONS.get(expression, EXPRESSIONS["happy"])
    blink = blink_amount(t, seed)
    lx, ly = look
    for side in (-1, 1):
        ex = head[0] + side * 38 * s + lx * 10 * s
        ey = head[1] - 8 * s + ly * 8 * s
        open_amt = eye_open * (1 - blink)
        if expression == "wink" and side > 0: open_amt = 0.08
        eh = max(4 * s, 30 * s * open_amt); ew = 21 * s
        d.ellipse([ex-ew, ey-eh, ex+ew, ey+eh], fill=(255, 255, 255, 255))
        if open_amt > 0.18:
            px, py = ex + lx * 8 * s, ey + ly * 7 * s
            d.ellipse([px-12*s, py-14*s, px+12*s, py+14*s], fill=hex2rgb("#241408") + (255,))
            d.ellipse([px-5*s, py-10*s, px+4*s, py-2*s], fill=(255, 255, 255, 255))
            d.ellipse([px+3*s, py+4*s, px+9*s, py+10*s], fill=(255, 255, 255, 200))
        # sobrancelha
        by = ey - 44 * s + brow * 8 * s
        tilt = -brow * side * 12 * s  # determinado: interno p/ baixo; surpreso: interno p/ cima
        d.line([(ex-24*s, by - tilt), (ex+24*s, by + tilt)],
               fill=dark + (255,), width=max(3, int(9*s)))
        if cheek > 0:
            d.ellipse([head[0]+side*62*s-20*s, head[1]+26*s, head[0]+side*62*s+20*s, head[1]+48*s],
                      fill=(255, 140, 90, int(90 * cheek)))
    # boca: amplitude (lipsync) x visema
    mo = clamp01(mouth_base * 0.45 + mouth_open * 0.95)
    mx, my = head[0] + lx * 6 * s, head[1] + 46 * s
    if viseme == "closed" and mouth_open > 0.05:
        d.line([(mx-22*s, my), (mx+22*s, my)], fill=dark + (255,), width=max(3, int(8*s)))
    elif mo < 0.12:
        d.arc([mx-26*s, my-16*s, mx+26*s, my+18*s], start=15, end=165,
              fill=dark + (255,), width=max(3, int(8*s)))
    else:
        mw = (20 if viseme == "round" else 34 if viseme == "wide" else 27) * s
        mh = (10 + 30 * mo) * s * (0.65 if viseme == "wide" else 1.0)
        d.ellipse([mx-mw, my-mh*0.4, mx+mw, my+mh], fill=hex2rgb("#7a2d12") + (255,))
        d.ellipse([mx-mw*0.55, my+mh*0.35, mx+mw*0.55, my+mh*0.95], fill=hex2rgb("#e2603f") + (255,))
        d.rectangle([mx-mw*0.8, my-mh*0.4, mx+mw*0.8, my-mh*0.05], fill=(255, 255, 255, 255))

    # --- braço próximo + asa próxima (profundidade) ---
    joints["arm_r"] = arm(1, sh_r + gest, el_r, dark)
    root = (chest[0] + 52 * s, chest[1] - 28 * s)
    tip = (root[0] + flip * 175 * s, root[1] - (118 - flap * 88) * s)
    wpts = _wing_points(root, tip, 56 * s)
    wing = Image.new("RGBA", img.size, (0, 0, 0, 0))
    wd = ImageDraw.Draw(wing)
    wd.polygon(wpts, fill=(215, 242, 255, 105))
    wd.line(wpts + [wpts[0]], fill=(255, 255, 255, 150), width=max(2, int(3*s)))
    wd.line([root, tip], fill=(255, 255, 255, 120), width=max(2, int(3*s)))
    img.alpha_composite(wing)
    joints["head"] = head; joints["chest"] = chest; joints["hip"] = hip
    return joints
