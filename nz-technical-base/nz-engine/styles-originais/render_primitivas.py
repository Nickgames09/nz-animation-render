#!/usr/bin/env python3
"""Folha-prova das primitivas Actions incorporadas aos estilos originais.

5 painéis (NZ-O05/O06/O07/O02/O10) + faixa timeline/spring. Código próprio.
Saída: demos/primitivas-acoes-proof.png
"""
import math, pathlib, random
from PIL import Image, ImageDraw, ImageFont
from primitivas import stroke_reveal, morph, diagram_build, spring, Track

OUT = pathlib.Path(__file__).parent / "demos" / "primitivas-acoes-proof.png"
PW, PH = 360, 560
try:
    F = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 19)
    S = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 15)
except Exception:
    F = S = ImageFont.load_default()

def panel(bg):
    return Image.new("RGB", (PW, PH), bg)

def label(img, title, sub):
    d = ImageDraw.Draw(img)
    d.rectangle([0, PH-64, PW, PH], fill=(14, 14, 20))
    d.text((14, PH-56), title, fill=(255, 255, 255), font=F)
    d.text((14, PH-30), sub, fill=(175, 180, 195), font=S)

def bordado():
    img = panel((250, 243, 227)); d = ImageDraw.Draw(img)
    for x in range(0, PW, 5): d.line([x, 0, x, PH-64], fill=(238, 228, 205))
    for y in range(0, PH-64, 5): d.line([0, y, PW, y], fill=(240, 231, 210))
    flower = []
    for i in range(161):
        a = i/160*math.pi*2; r = 62+58*math.sin(a*5)
        flower.append((180+r*math.cos(a), 225+r*math.sin(a)))
    stem = [(180, 345), (168, 400), (186, 452)]
    for path, col, t in [(flower, (193, 102, 107), 0.78), (stem, (106, 142, 127), 1.0)]:
        pts, tip = stroke_reveal(path, t)
        for i in range(len(pts)-1):  # ponto corrido: tracejado de fio
            if i % 2 == 0: d.line([pts[i], pts[i+1]], fill=col, width=7)
        if t < 1:  # agulha na ponta
            d.line([tip, (tip[0]+52, tip[1]-64)], fill=(150, 155, 165), width=5)
            d.ellipse([tip[0]+40, tip[1]-66, tip[0]+58, tip[1]-48], outline=(120, 125, 135), width=3)
    d.ellipse([158, 203, 202, 247], fill=(228, 179, 99))
    label(img, "NZ-O05 Bordado Vivo", "stroke_reveal: agulha costura a cena")
    return img

def areia():
    img = panel((26, 18, 11)); d = ImageDraw.Draw(img)
    dune = [(20+i*8, 330-90*math.sin(i/40*math.pi)) for i in range(41)]
    wave = [(20+i*8, 300-120*math.sin(i/40*math.pi*2.2)) for i in range(41)]
    mid = morph(dune, wave, 0.55)
    rng = random.Random(3)
    for x, y in mid:
        for _ in range(46):
            gx, gy = x+rng.gauss(0, 9), y+abs(rng.gauss(0, 26))
            c = rng.choice([(217, 164, 65), (242, 212, 146), (255, 243, 214), (138, 90, 43)])
            d.point((gx, gy), fill=c)
    pts, tip = stroke_reveal(mid, 0.72)
    d.line(pts, fill=(255, 243, 214), width=3)
    d.ellipse([tip[0]-13, tip[1]-13, tip[0]+13, tip[1]+13], outline=(255, 220, 160), width=3)
    label(img, "NZ-O06 Areia e Luz", "morph duna→onda + sulco, sem corte")
    return img

def blueprint():
    img = panel((10, 42, 94)); d = ImageDraw.Draw(img)
    for x in range(0, PW, 24): d.line([x, 0, x, PH-64], fill=(18, 64, 128))
    for y in range(0, PH-64, 24): d.line([0, y, PW, y], fill=(18, 64, 128))
    nodes = [(180, 105, "fonte"), (80, 235, "lente"), (280, 235, "prisma"),
             (180, 370, "espectro")]
    edges = [(0, 1), (0, 2), (1, 3), (2, 3)]
    for kind, data, p in diagram_build(nodes, edges, 0.82):
        if kind == "edge" and p > 0:
            (x0, y0, _), (x1, y1, _) = data
            d.line([(x0, y0), (x0+(x1-x0)*p, y0+(y1-y0)*p)], fill=(127, 200, 248), width=4)
        elif kind == "node" and p > 0:
            x, y, _ = data; r = 26*p
            d.ellipse([x-r, y-r, x+r, y+r], outline=(234, 246, 255), width=4)
            d.ellipse([x-5, y-5, x+5, y+5], fill=(255, 209, 102))
        elif kind == "label" and p > 0.15:
            x, y, name = data
            d.text((x-24, y+34), name, fill=(234, 246, 255), font=S)
    d.line([(60, 452), (300, 452)], fill=(255, 209, 102), width=3)
    d.line([(60, 442), (60, 462)], fill=(255, 209, 102), width=3)
    d.line([(300, 442), (300, 462)], fill=(255, 209, 102), width=3)
    d.text((150, 462), "cota", fill=(255, 209, 102), font=S)
    label(img, "NZ-O07 Blueprint Vivo", "diagram_build: nós, arestas, cotas")
    return img

def vitral():
    img = panel((16, 24, 46)); d = ImageDraw.Draw(img)
    closed_a = [(180+95*math.cos(i/40*math.pi*2), 240+95*math.sin(i/40*math.pi*2)) for i in range(41)]
    closed_b = []
    for i in range(41):
        a = i/40*math.pi*2; r = 55+75*abs(math.sin(a*4))
        closed_b.append((180+r*math.cos(a), 240+r*math.sin(a)))
    for t, col in [(0.0, (255, 183, 3)), (0.5, (255, 143, 163)), (1.0, (128, 255, 219))]:
        pts = morph(closed_a, closed_b, t, closed=True)
        d.polygon(pts, fill=col+(255,) if len(col) == 3 else col, outline=(16, 14, 26), width=5)
    d.ellipse([152, 212, 208, 268], fill=(255, 243, 214), outline=(16, 14, 26), width=5)
    label(img, "NZ-O02 Vitral Respirante", "morph de luz: halo âmbar→ciano")
    return img

def geodo():
    img = panel((20, 9, 46)); d = ImageDraw.Draw(img)
    small = [(180+40*math.cos(i/6*math.pi*2), 250+40*math.sin(i/6*math.pi*2)) for i in range(7)]
    big = [(180+(95 if i % 2 else 60)*math.cos(i/12*math.pi*2),
            250+(150 if i % 2 else 95)*math.sin(i/12*math.pi*2)) for i in range(13)]
    for t, col in [(0.25, (59, 29, 110)), (0.65, (142, 68, 236)), (1.0, (0, 212, 255))]:
        d.polygon(morph(small, big, t, closed=True), outline=col, width=5)
    for i, col in enumerate([(255, 93, 162), (255, 183, 3), (128, 255, 219), (0, 212, 255)]):
        d.line([(180, 250), (60+i*80, 470)], fill=col, width=6)
    d.ellipse([164, 234, 196, 266], fill=(255, 233, 168))
    label(img, "NZ-O10 Geodo Prismático", "morph cristal + espectro varrendo")
    return img

def main():
    panels = [bordado(), areia(), blueprint(), vitral(), geodo()]
    sheet = Image.new("RGB", (PW*5, PH+150), (12, 12, 18))
    for i, p in enumerate(panels): sheet.paste(p, (i*PW, 0))
    d = ImageDraw.Draw(sheet)
    d.text((16, PH+14), "Timeline/spring (lição Remotion, solver próprio): "
           "entrada com overshoot controlado + trilhas com clamp", fill=(255, 255, 255), font=F)
    base = PH+118
    d.line([(16, base), (PW*5-16, base)], fill=(90, 95, 110), width=2)
    d.line([(16, base-58), (PW*5-16, base-58)], fill=(60, 64, 78), width=1)
    pts = [(16+i*4, base-58*spring(i*4/430)) for i in range(431)]
    d.line(pts, fill=(255, 209, 102), width=4)
    for k, (start, dur, mode, col) in enumerate(
            [(0, 1, "spring", (255, 143, 163)), (0.35, 0.8, "ease", (127, 200, 248)),
             (0.7, 0.8, "ease", (128, 255, 219))]):
        tr = Track(start, dur, mode)
        d.line([(16+i*4, base-52*tr.at(i*4/430)) for i in range(431)], fill=col, width=2)
    OUT.parent.mkdir(exist_ok=True)
    sheet.save(OUT)
    print(OUT, sheet.size)

if __name__ == "__main__":
    main()
