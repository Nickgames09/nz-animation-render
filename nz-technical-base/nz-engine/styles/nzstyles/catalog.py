"""Catálogo/taxonomia ampla de estilos 3D parametrizáveis (original NZ).

Mecânica incorporada (abstrata): um "pack de estilo" não é uma imagem fixa,
é um ponto num espaço de eixos combináveis — geometria × material × luz,
com câmera/paleta/render derivados por rotação determinística. Cruzar os
eixos gera centenas de variantes nomeáveis, filtráveis e reproduzíveis
(mesmo id => mesmos parâmetros => mesmo visual), sem copiar lista, código,
personagens ou marcas de terceiros.

12 famílias × 9 materiais × 6 luzes = 648 estilos catalogados.
"""
import itertools

FAMILIES = [
    # id, geometria, descrição curta
    ("voxel-blocado", "cubos em grade", "mundo de blocos cúbicos empilháveis"),
    ("avatar-blocado", "primitivas blocadas articuladas", "personagem de blocos estilizado"),
    ("diorama-isometrico", "caixa-cenário isométrica", "cômodo/cena de vida em miniatura"),
    ("lowpoly-retro", "malha low-poly facetada", "polígonos grandes, paleta curta, névoa"),
    ("lowpoly-suave", "malha low-poly arredondada", "facetas macias, luz difusa"),
    ("clay-render", "formas macias tipo massinha", "superfície fosca, bordas arredondadas"),
    ("papel-3d", "planos dobrados em camadas", "recorte e dobra com profundidade"),
    ("brinquedo-brilhante", "primitivas com verniz", "plástico polido, reflexo especular"),
    ("miniatura", "diorama com tilt-shift", "maquete fotografada de perto"),
    ("holograma", "malha translúcida emissiva", "linhas de luz sobre fundo escuro"),
    ("wireframe-neon", "arestas luminosas", "estrutura de fios com brilho"),
    ("isometrico-flat", "isométrico de cores chapadas", "sem textura, sombra mínima"),
]

MATERIALS = [
    # id, roughness, flat_shading, outline, texture_scale
    ("fosco", 0.95, True, 0.0, 1.0),
    ("satinado", 0.55, True, 0.0, 1.0),
    ("verniz", 0.18, False, 0.0, 1.0),
    ("granulado", 0.9, True, 0.0, 0.35),
    ("pixel-textura", 0.85, True, 0.0, 0.12),
    ("contorno-tinta", 0.8, True, 3.0, 1.0),
    ("translucido", 0.3, False, 0.0, 1.0),
    ("metalico", 0.25, True, 0.0, 1.0),
    ("emissivo", 0.4, True, 0.0, 1.0),
]

LIGHTS = [
    # id, tipo, direção(azimute,elevação), intensidade, sombra
    ("sol-manha", "direcional", (35, 48), 1.0, "dura-curta"),
    ("meio-dia", "direcional", (10, 78), 1.1, "curta"),
    ("por-do-sol", "direcional-quente", (140, 16), 0.9, "longa"),
    ("estudio-tres-pontos", "tres-pontos", (30, 45), 1.0, "suave"),
    ("noite-luar", "direcional-fria", (200, 55), 0.45, "suave"),
    ("neon-ambiente", "ambiente-colorida", (90, 30), 0.8, "colorida"),
]

CAMERAS = [
    ("isometrica-30", "ortografica", 30, 0),
    ("tres-quartos", "perspectiva", 35, 42),
    ("frontal-palco", "perspectiva", 0, 38),
    ("aerea-obliqua", "perspectiva", 55, 50),
    ("close-baixo", "perspectiva", -8, 55),
    ("orbita-lenta", "perspectiva", 25, 40),
]

PALETTES = [
    ("dia-claro", ["#7ec8e3", "#58b368", "#f4d35e", "#ee964b", "#faf0ca"]),
    ("entardecer", ["#2d4059", "#ea5455", "#f07b3f", "#ffd460", "#f5f0e1"]),
    ("pastel", ["#a8dadc", "#f1faee", "#e63946", "#457b9d", "#ffb4a2"]),
    ("floresta", ["#1b4332", "#2d6a4f", "#74c69d", "#d8f3dc", "#b08968"]),
    ("deserto", ["#cb997e", "#ddbea9", "#ffe8d6", "#b7b7a4", "#6b705c"]),
    ("noite-azul", ["#0b132b", "#1c2541", "#3a506b", "#5bc0be", "#f4f1de"]),
    ("candy", ["#ff8fab", "#ffc2d1", "#bde0fe", "#a2d2ff", "#caffbf"]),
    ("terra", ["#582f0e", "#7f4f24", "#936639", "#a68a64", "#ede0d4"]),
    ("gelo", ["#caf0f8", "#90e0ef", "#00b4d8", "#0077b6", "#ffffff"]),
]

RENDER_FINISHES = [
    # id, escala_resolucao, pixelacao, dither, antialias
    ("limpo", 1.0, 1, 0.0, True),
    ("retro-pixel", 0.5, 2, 0.6, False),
    ("suave-cinema", 1.0, 1, 0.08, True),
    ("posterizado", 0.75, 1, 0.25, True),
]


def build_catalog():
    """648 entradas determinísticas; câmera/paleta/render giram por índice
    (passos coprimos) para toda combinação aparecer em contextos variados."""
    entries = []
    combos = itertools.product(FAMILIES, MATERIALS, LIGHTS)
    for i, ((fam, geom, desc), (mat, rough, flat, outline, tex),
            (luz, tipo, direcao, inten, sombra)) in enumerate(combos):
        cam = CAMERAS[(i * 5 + 1) % len(CAMERAS)]
        pal = PALETTES[(i * 4 + 2) % len(PALETTES)]
        fin = RENDER_FINISHES[(i * 3) % len(RENDER_FINISHES)]
        entries.append({
            "id": f"NZ3D-{i + 1:03d}",
            "family": fam,
            "geometry": geom,
            "description": desc,
            "material": {"name": mat, "roughness": rough, "flat_shading": flat,
                         "outline_px": outline, "texture_scale": tex},
            "lighting": {"name": luz, "type": tipo,
                         "direction_deg": list(direcao),
                         "intensity": inten, "shadow": sombra},
            "camera": {"name": cam[0], "projection": cam[1],
                       "elevation_deg": cam[2], "fov_deg": cam[3]},
            "palette": {"name": pal[0], "colors": pal[1]},
            "render": {"finish": fin[0], "resolution_scale": fin[1],
                       "pixelation": fin[2], "dither": fin[3],
                       "antialias": fin[4]},
        })
    return entries


def taxonomy():
    return {
        "axes": {
            "family": [f[0] for f in FAMILIES],
            "material": [m[0] for m in MATERIALS],
            "lighting": [l[0] for l in LIGHTS],
            "camera": [c[0] for c in CAMERAS],
            "palette": [p[0] for p in PALETTES],
            "render_finish": [r[0] for r in RENDER_FINISHES],
        },
        "catalog_size": len(FAMILIES) * len(MATERIALS) * len(LIGHTS),
        "full_space_size": (len(FAMILIES) * len(MATERIALS) * len(LIGHTS)
                            * len(CAMERAS) * len(PALETTES)
                            * len(RENDER_FINISHES)),
        "note": ("Catálogo materializa família×material×luz (648); câmera, "
                 "paleta e acabamento giram deterministicamente e podem ser "
                 "trocados livremente — espaço completo > 100 mil pontos."),
    }


def find(entries, family=None, material=None, lighting=None, camera=None):
    """Filtro simples para escolher estilo por eixo (ex.: rotação diária)."""
    out = entries
    for key, val in (("family", family),):
        if val:
            out = [e for e in out if e[key] == val]
    for key, val in (("material", material), ("lighting", lighting),
                     ("camera", camera)):
        if val:
            out = [e for e in out if e[key]["name"] == val]
    return out
