# NZ Styles — packs genéricos de estilos 3D

Quatro packs originais + catálogo parametrizável de 648 estilos, para a
rotação visual da NZ animações (nunca repetir estilo em dias seguidos;
Lumi continua no padrão próprio dela, fora daqui).

## Packs (`presets/*.json` + demo em `demos/`)

| Pack | Linguagem | Uso sugerido |
|---|---|---|
| `voxel-blocado` | cubos em grade isométrica, textura pixelada | construção, mapas, ecossistemas |
| `avatar-blocado` | personagem blocado articulado em palco | apresentador, corpo, gestos |
| `diorama-isometrico` | cômodo-cenário isométrico life-sim | rotina, casa, hábitos |
| `lowpoly-retro` | polígonos facetados, névoa, pixelação/dither | aventura, nostalgia genérica |

Cada preset declara geometria, paleta, material (rugosidade, flat
shading, contorno, textura), luz (tipo/direção/sombra), câmera
(projeção/elevação/FOV/movimento), render (escala, pixelação, dither,
antialias), elementos e regras de QA.

## Catálogo (`catalog.json`, 648 estilos)

12 famílias × 9 materiais × 6 luzes, com câmera/paleta/acabamento
girando deterministicamente (espaço completo: 139.968 pontos).
Taxonomia em `presets/catalogo-3d.json`; geração/filtro em
`nzstyles/catalog.py` (`build_catalog()`, `taxonomy()`, `find(...)`).

## Comandos (a partir de `nz-engine/styles/`)

```bash
python3 build_demos.py     # regenera catalog.json + demos PNG/MP4 + contact sheet
python3 -m nzstyles.qa     # QA: schema, marcas, catálogo, determinismo, movimento
python3 -m pytest tests/ -q   # se pytest estiver instalado; senão, rode as funções test_* de tests/test_styles.py
```

Demos: `demos/<pack>.png` (540×960), `demos/<pack>.mp4` (2,4s, 30fps,
mudo — só prova de movimento) e `demos/contact-sheet.png`.

## Integração com a engine

Isolado de propósito (não altera `nzengine/`). Para usar numa spec,
`nzstyles.presets.to_scene_hint(preset)` devolve o esqueleto
(câmera + elemento `style:<id>`); o passo seguinte é registrar o painter
correspondente em `elements.PAINTERS`. Ver `ANALISE-MECANICA.md` e
`LICENCA-E-USO.md`.
