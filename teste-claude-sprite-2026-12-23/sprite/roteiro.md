# Roteiro — A tartaruga que não cabe no casco

Teste Sprite Stacking / ply2d (danielwh2/ply2d, MIT) para a NZ animações.
Formato ANIMAL_ACAO: tartaruga marinha pixel original, sprite-stacked, girando
dentro de cena subaquática desenhada em canvas — não é vitrine vazia.
1080×1920, 30 fps, duração = duração da Voz C (ver `voz/timings.json`; `DUR`
em `src/scene.js` acompanha esse total arredondado).

## Por que tartaruga marinha

- O fato é visual: dá pra **ver** cabeça e nadadeiras fora do casco enquanto
  ela gira — o giro do sprite stacking é a prova, não enfeite.
- Casco achatado + nadadeiras longas leem bem em pixel art com partes ≥2px
  (cabeça, pescoço e remos grossos e conectados ao corpo).
- Cena subaquática dá contexto próprio (raios de luz, areia, corais, algas,
  bolhas, peixinhos) sem repetir fundo de outra série.

## Fato (verificado, simples)

Tartarugas marinhas **não conseguem recolher a cabeça nem as nadadeiras para
dentro do casco**, ao contrário de muitas tartarugas terrestres/de água doce.
O casco é mais achatado e as patas dianteiras são nadadeiras alongadas, em
forma de remo, adaptadas a nadar longas distâncias. Conferido em busca web
2026-12-23 (ex.: americanoceans.org "Can Sea Turtles Hide in Their Shells?",
projetomeubrasil.com.br curiosidades sobre tartarugas; a afirmação também é
a posição atribuída a NOAA/Smithsonian nas fontes encontradas).
Limites: a narração não diz que ela é indefesa nem promete velocidade —
"fugir nadando" é a troca evolutiva em linguagem simples.

## Narração pt-BR (6 linhas, Voz C)

| # | Linha | O que está na tela |
|---|-------|--------------------|
| 1 | Essa tartaruga não cabe no casco! | Frame 1: tartaruga grande, 3/4 de frente, já girando; raios de luz e bolhas (gancho imediato) |
| 2 | A marinha não esconde a cabeça. | Giro mostra a frente: cabeça e pescoço bem fora do casco |
| 3 | Nem as nadadeiras entram pra dentro. | Giro lateral: nadadeiras longas abertas, conectadas ao corpo |
| 4 | O casco dela é achatado pra nadar. | Vista de cima/lado: domo baixo do casco, padrão de placas |
| 5 | As patas viraram remos bem longos. | Zoom aproxima; ela atravessa o 2º anel de plâncton brilhante |
| 6 | Ela trocou esconder por fugir nadando! | Ela acelera pra direita, passa o 3º anel e sai em 3/4, bolhas atrás |

Texto corrido:

> Essa tartaruga não cabe no casco! A marinha não esconde a cabeça. Nem as
> nadadeiras entram pra dentro. O casco dela é achatado pra nadar. As patas
> viraram remos bem longos. Ela trocou esconder por fugir nadando!

Legenda limpa padrão NZ (branco bold, contorno fino, palavra-chave amarela,
blocos de 2–5 palavras) via `voz.py` → `voz/legenda.ass`. Sem texto extra na
tela além da legenda (anéis de plâncton são o progresso contável 1→2→3, sem
número desenhado).

## Cena (resumo; detalhe no REGISTRO.md)

- Fundo canvas 2D: gradiente do mar, raios de luz inclinados, areia com
  ondulações, corais e algas nas bordas, peixinhos-silhueta em parallax,
  bolhas subindo, partículas de plâncton.
- Tartaruga ply2d em canvas próprio transparente, composta no centro com
  balanço de nado, sombra elíptica suave sobre a areia, zoom lento de câmera
  (fundo em parallax + tartaruga cresce) e deslocamento lateral no fim.
- Giro controlado por frame (`setPose({yaw, pitch})`), com pausas curtas nos
  ângulos que provam cada linha (frente → lado → cima → 3/4 final).
