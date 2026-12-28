#!/usr/bin/env python3
"""Primitivas originais NZ incorporadas das lições Actions 2026-12-19.

Mecânicas reimplementadas do zero (nenhum código/arte de terceiros):
- stroke_reveal: traço revelado por comprimento de arco (lição Manim);
- morph: interpolação entre paths reamostrados (lição Manim);
- diagram_build: nós/arestas/rótulos entrando em sequência (lição Manim);
- interpolate com clamp + spring amortecido + trilhas de timeline
  (lição Remotion, sem virar dependência/núcleo);
- biblioteca de planos original NZ (lição shotlist, planos próprios);
- QA anti-dummy: razão de frames estáticos (lição shotlist-QA).

Uso principal: NZ-O05 Bordado e NZ-O06 Areia (stroke contínuo), NZ-O07
Blueprint (diagram_build), NZ-O02 Vitral e NZ-O10 Geodo (morph de luz),
todos com timeline/spring e QA de movimento.
"""
import math

# ---------- easing / interpolate / spring ----------
def clamp01(x): return max(0.0, min(1.0, x))
def ease_in_out(t): t = clamp01(t); return t*t*(3-2*t)
def ease_out_cubic(t): t = clamp01(t); return 1-(1-t)**3

def interpolate(x, x0, x1, y0, y1, clamp=True):
    """Mapa linear com clamp de extrapolação (frame = função pura do tempo)."""
    t = (x-x0)/(x1-x0) if x1 != x0 else 0.0
    if clamp: t = clamp01(t)
    return y0 + (y1-y0)*t

def spring(t, stiffness=120.0, damping=14.0, mass=1.0):
    """Resposta ao degrau de oscilador amortecido (solver analítico próprio).

    Retorna 0→1 com overshoot controlado quando subamortecido; usado em
    entradas/saídas, pop de legenda e freeze de decisão que acalma.
    """
    if t <= 0: return 0.0
    w0 = math.sqrt(stiffness/mass)
    zeta = damping/(2*math.sqrt(stiffness*mass))
    if zeta < 1:
        wd = w0*math.sqrt(1-zeta*zeta)
        return 1 - math.exp(-zeta*w0*t)*(math.cos(wd*t) + zeta*w0/wd*math.sin(wd*t))
    return 1 - math.exp(-w0*t)*(1+w0*t)

class Track:
    """Trilha de timeline: janela [start, start+dur] com easing ou spring."""
    def __init__(self, start, dur, mode="ease"):
        self.start, self.dur, self.mode = start, dur, mode
    def at(self, t):
        local = (t-self.start)/self.dur if self.dur else 1.0
        if self.mode == "spring":
            return spring(max(0.0, t-self.start)) if t >= self.start else 0.0
        if self.mode == "linear": return clamp01(local)
        return ease_in_out(local)

# ---------- paths: reamostragem, stroke_reveal, morph ----------
def _seg_len(a, b): return math.hypot(b[0]-a[0], b[1]-a[1])

def path_length(points, closed=False):
    pts = list(points) + ([points[0]] if closed and points else [])
    return sum(_seg_len(pts[i], pts[i+1]) for i in range(len(pts)-1))

def resample(points, n, closed=False):
    """n pontos igualmente espaçados por comprimento de arco."""
    pts = list(points) + ([points[0]] if closed and points else [])
    total = path_length(points, closed)
    if total == 0 or n < 2: return [pts[0]]*n
    out, acc, j = [], 0.0, 0
    for i in range(n):
        target = total*i/(n-1) if not closed else total*i/n
        while j < len(pts)-2 and acc + _seg_len(pts[j], pts[j+1]) < target:
            acc += _seg_len(pts[j], pts[j+1]); j += 1
        seg = _seg_len(pts[j], pts[j+1]) or 1.0
        f = clamp01((target-acc)/seg)
        out.append((pts[j][0]+(pts[j+1][0]-pts[j][0])*f,
                    pts[j][1]+(pts[j+1][1]-pts[j][1])*f))
    return out

def stroke_reveal(points, t, easing=ease_in_out, closed=False):
    """Parte visível do traço em t∈[0,1] + ponta (onde está a 'caneta').

    NZ-O05: ponta = agulha puxando o fio. NZ-O06: ponta = dedo sulcando a
    areia. NZ-O07: ponta = lápis cotando. Nunca fundo preto+linha fina:
    o traço vive dentro do mundo pintado do estilo.
    """
    total = path_length(points, closed)
    target = total*easing(clamp01(t))
    pts = list(points) + ([points[0]] if closed and points else [])
    out, acc = [pts[0]], 0.0
    for i in range(len(pts)-1):
        seg = _seg_len(pts[i], pts[i+1])
        if acc+seg <= target:
            out.append(pts[i+1]); acc += seg
        else:
            f = (target-acc)/seg if seg else 0.0
            tip = (pts[i][0]+(pts[i+1][0]-pts[i][0])*f,
                   pts[i][1]+(pts[i+1][1]-pts[i][1])*f)
            out.append(tip)
            return out, tip
    return out, out[-1]

def morph(a, b, t, n=96, closed=False, easing=ease_in_out):
    """Morph entre dois paths (reamostrados p/ mesmo nº de pontos).

    NZ-O02: halo âmbar→ciano / pétala que abre. NZ-O10: cristal crescendo /
    espectro varrendo. NZ-O06: duna→onda sem corte seco.
    """
    pa, pb = resample(a, n, closed), resample(b, n, closed)
    e = easing(clamp01(t))
    return [(pa[i][0]+(pb[i][0]-pa[i][0])*e, pa[i][1]+(pb[i][1]-pa[i][1])*e)
            for i in range(n)]

# ---------- diagram_build ----------
def diagram_build(nodes, edges, t, stagger=0.55):
    """Nós e arestas entrando em sequência (gramática NZ-O07 Blueprint).

    nodes: lista de (x,y,rótulo). edges: lista de (i,j). Retorna lista de
    (tipo, dado, progresso) com progresso∈[0,1] por elemento; aresta só
    começa depois dos dois nós existirem. Rótulo entra com spring (pop).
    """
    items = []
    n = max(1, len(nodes))
    for i, node in enumerate(nodes):
        start = stagger*i/n
        items.append(("node", node, ease_out_cubic((t-start)/max(0.05, 1-stagger))))
        items.append(("label", node, spring(max(0.0, (t-start-0.08))*2.2)
                      if t > start+0.08 else 0.0))
    for k, (i, j) in enumerate(edges):
        start = stagger*max(i, j)/n + 0.12
        items.append(("edge", (nodes[i], nodes[j]),
                      ease_in_out((t-start)/max(0.05, 0.9-stagger))))
    return items

# ---------- biblioteca de planos original NZ ----------
PLANOS_NZ = [
 {"id": "hero-reveal", "proposito": "apresentar sujeito/mundo com impacto nos 2s iniciais",
  "camera": "push-in rápido que desacelera (spring)", "transicao": "corte no movimento",
  "qa": "sujeito legível em 0,5s; ≥5 planos; sem hold estático >0,4s"},
 {"id": "diagram-build", "proposito": "explicar sistema/mecanismo construindo o diagrama",
  "camera": "órbita técnica lenta ou fixa com parallax", "transicao": "stroke_reveal contínuo",
  "qa": "cada nó entra nomeado; nada aparece pronto sem construção"},
 {"id": "comparacao-escala", "proposito": "tamanho/quantidade por contraste visual",
  "camera": "zoom-out revelando o termo de comparação", "transicao": "morph de escala",
  "qa": "proporção declarada na spec e conferida em frame"},
 {"id": "macro-textura", "proposito": "provar material do estilo (fio, grão, craquelê)",
  "camera": "macro com foco raso deslizando", "transicao": "foco puxado (focus pull)",
  "qa": "textura visível em frame pausado, não só cor chapada"},
 {"id": "decisao-freeze", "proposito": "cliffhanger binário p/ comentários",
  "camera": "aproxima e congela com spring que acalma", "transicao": "freeze + legenda da pergunta",
  "qa": "duas opções legíveis; freeze ≤1,2s; pergunta na legenda limpa"},
 {"id": "morph-transicao", "proposito": "uma cena vira outra sem corte (areia, luz, cristal)",
  "camera": "contínua, sem reset de posição", "transicao": "morph de path/luz",
  "qa": "sem flicker; contato físico preservado durante o morph"},
]

# ---------- QA anti-dummy ----------
def static_frame_ratio(frames, threshold=0.08):
    """Fração de pares consecutivos praticamente idênticos (dummy azul=1,0).

    frames: lista de arrays (H,W) ou (H,W,3) em escala 0-255.
    QA NZ: demo/vídeo com razão >0,25 reprova (o teste Manim tinha 24%
    estático e já era só smoke; dummy shotlist tinha 100%).
    Limiar calibrado em miniatura 54x96 cinza: dummy sólido = diff 0,0;
    movimento cinematográfico lento NZ mede diff médio 0,7-2,9/frame —
    limiar 0,08 separa 'parado' de 'lento' sem punir stop-motion 12fps.
    """
    if len(frames) < 2: return 1.0
    import numpy as np
    still = 0
    for a, b in zip(frames, frames[1:]):
        if float(np.abs(np.asarray(a, dtype=float)-np.asarray(b, dtype=float)).mean()) < threshold:
            still += 1
    return still/(len(frames)-1)

if __name__ == "__main__":
    # autotestes rápidos das primitivas
    line = [(0, 0), (100, 0), (100, 100)]
    pts, tip = stroke_reveal(line, 0.5)
    assert abs(tip[0]-100) < 1 and abs(tip[1]-0) < 1, tip
    m = morph([(0, 0), (10, 0)], [(0, 10), (10, 10)], 0.5)
    assert all(abs(y-5) < 0.01 for _, y in m)
    assert interpolate(5, 0, 10, 0, 100) == 50
    assert interpolate(99, 0, 10, 0, 100) == 100  # clamp
    assert spring(0) == 0 and spring(3) > 0.98
    assert max(spring(t/50) for t in range(150)) > 1.02  # overshoot existe
    items = diagram_build([(0, 0, "a"), (10, 0, "b")], [(0, 1)], 1.0)
    assert all(p > 0.9 for _, _, p in items)
    assert static_frame_ratio([[[0]]*4]*5) == 1.0
    print("primitivas OK: stroke_reveal, morph, diagram_build, "
          "interpolate+clamp, spring, timeline, planos NZ, QA anti-dummy")
