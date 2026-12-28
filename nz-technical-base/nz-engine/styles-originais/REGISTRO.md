# Registro — estilos originais NZ (2026-12-19)

- Criados 14 estilos originais NZ (NZ-O01…O14) além do catálogo paramétrico
  de 648 e dos 4 packs genéricos: assinatura, paleta, câmera, luz, textura,
  movimento, temas, evitar e QA anti-simples em `catalogo.json`/`README.md`.
- Demos verticais renderizadas em código próprio (540×960, 3s, 30fps,
  mudas, prova de movimento — NÃO postadas): NZ-O01 Papel-Maré, NZ-O02
  Vitral Respirante, NZ-O03 Argila Cinematográfica, NZ-O04 Neon de Chuva
  (`demos/*.mp4`+`.png`, `demos/contact-sheet.png`).
- Lições Actions 2026-12-19 incorporadas (`primitivas.py`, código próprio):
  stroke_reveal/morph/diagram_build (NZ-O05/O06 stroke contínuo, NZ-O07
  diagram_build, NZ-O02/O10 morph de luz), timeline/spring+clamp, biblioteca
  de planos original NZ, QA anti-dummy medido e contrato de artefato
  (`manifest.json`+`qa.json`). Prova: `demos/primitivas-acoes-proof.png`.
- QA: `python3 qa.py` = 71/71 asserções (incl. anti-dummy ratio=0,000 nas
  4 demos, sem marcas de terceiros). Nada postado; NZ-O05…O14 só entram na
  rotação após demo aprovada pelo Nicolas.
