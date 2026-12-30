# Roteiro — Tubarão-branco vs Orca: quem manda no mar?

NZ animações · 2026-12-30 12h30 · X_VS_Y · sprite-stacking / ply2d
(danielwh2/ply2d, MIT, npm 0.1.1) como elemento em cena NZ.
1080×1920, 30 fps, **30,385 s** (= `voz/timings.json`, Voz C speed 110).
Tema novo, nunca postado. Dois voxel originais NZ grandes em cena,
placar visível mudando por rodada, vencedor só no fim (payoff ~74–100%).

## Narração (Voz C, frase a frase) × microcena × placar

| # | Tempo | Linha | Microcena / ação | Placar |
|---|-------|-------|------------------|--------|
| 1 | 0,12–3,15 | Tubarão-branco ou orca: quem manda no mar? | **Frame 1: os dois já carregando um contra o outro** em diagonal (tubarão cima-esq., orca baixo-dir.), anéis de arena, cardume ao fundo. HUD "QUEM MANDA NO MAR?" | 0×0 |
| 2 | 3,29–6,62 | O branco chega a seis metros e duas toneladas! | Tubarão solo GRANDE no recife de kelp, giro perfil→3/4 (prova sprite-stacking). HUD "6 m • 2 t" | **1×0** |
| 3 | 6,76–10,99 | Mas a orca chega a quase dez metros e dez toneladas. | Orca solo ainda maior, azul aberto, giro oposto. HUD "QUASE 10 m • 10 t" | **1×1** |
| 4 | 11,13–15,11 | Ele ataca de baixo, na surpresa, com dentes serrilhados. | Emboscada: tubarão sobe de baixo em direção à foca-silhueta na superfície clara. HUD "EMBOSCADA!" | **2×1** |
| 5 | 15,25–19,04 | Ela caça em grupo: cerca, coordena e não solta. | Orca grande em frente + 3 silhuetas do grupo cercando; tubarão menor recuando. HUD "CAÇA EM GRUPO" | **2×2** |
| 6 | 19,18–22,32 | E algumas orcas miram no fígado do tubarão-branco. | Tubarão de perfil com brilho âmbar pulsante no abdômen (alvo, sem gore); orca aproximando ao fundo. HUD "ALVO: O FÍGADO" | 2×2 |
| 7 | 22,46–25,79 | Depois, os brancos fogem da região por semanas! | Costa/falésias ao pôr do sol: tubarão fugindo para a esquerda, orca atrás. HUD "ELE FOGE!" | **2×3** |
| 8 | 25,93–29,69 | Quem manda no mar é a orca! TUBARÃO ou ORCA? | Orca heroína grande girando para 3/4, tubarão pequeno fugindo ao fundo. HUD "ORCA VENCEU!" + pílula de voto a partir de ~45% da cena | 2×3 |

## Regras cumpridas

- Gancho X_VS_Y: dois lados já competindo no frame 1, título-pergunta na
  fala/HUD, placar visível mudando (0×0→1×0→1×1→2×1→2×2→2×3), vencedor
  só no fim, comentário de uma palavra (TUBARÃO ou ORCA).
- 8 microcenas oceânicas variadas (arena, recife kelp, azul aberto,
  superfície/emboscada, cerco, alvo fígado, costa pôr do sol, vitória),
  paleta/câmera/props próprios, parallax 3+ profundidades (recife
  distante, feixes de luz/superfície, kelp/cardume, bolhas/plâncton frente).
- Sujeitos GRANDES: palco ply2d 96×96 scale 14, desenhados 760–1260 px
  (solo 1080–1260 px); giro sprite-stacking como prova em vários planos.
  Silhuetas do grupo/foca são fundo, nunca sujeitos.
- HUD placar 54 px + rótulo 52 px (legíveis a 720p), voto 72 px,
  **sem barra de progresso no topo**; progresso = placar contável.
- Anatomia conectada: dorsal/peitorais/caudal com raiz enterrada no corpo
  (≥2 voxels, nenhuma parte de 1 px); tubarão com caudal heterocerca,
  guelras embutidas, dentes dentro da boca; orca com mancha ocular
  embutida, sela cinza, caudal horizontal com pedúnculo grosso.
  **Crop QA obrigatório por microcena**: nadadeiras/cauda ligadas,
  espécie legível em miniatura (mancha da orca × dorsal/cauda do tubarão).
- Contato/presença: sombra suave sobre o fundo do mar sob cada animal,
  bolhas/plâncton em suspensão, superfície ondulante com luz.
- Legenda limpa padrão NZ (branco bold, contorno fino, palavra-chave
  amarela, 21 blocos de 3–5 palavras) via `gen_voz.py` → `voz/legenda.ass`.
  Sem texto extra além do HUD placar/voto.
- Fatos com fonte em `fontes.md`. Limites: tamanhos são máximos
  aproximados ("chega a", "quase"); "algumas orcas" (populações que caçam
  tubarões, não todas); fuga por semanas = estudo de Mossel Bay/Gansbaai.
