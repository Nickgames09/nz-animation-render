# Roteiro — A borboleta que enxerga o invisível

Teste da skill toonshorts, estilo 3D **roundfolk**, tema ANIMAL_ACAO para a NZ animações.
Visual adaptado do exemplo da maçã: a menina tenta pegar a maçã, o velho bate no tronco,
a maçã cai nas mãos dela — e uma borboleta violeta, que voou ao redor o tempo todo, pousa
na maçã no fim.

## Decisão de duração: 12 s (não ~24 s)

O visual original tem 12 s. Estender `window.DUR` para ~24 s com um fator de tempo 2x no
`seek`/`draw` deixaria tudo em câmera lenta estranha, porque cada movimento é função do
mesmo `t`: o pulo da menina (0,42 s) viraria ~0,84 s flutuando, a queda da maçã (0,45 s)
viraria ~0,9 s com gravidade de Lua, a caminhada cairia para ~0,5 m/s e até piscadas e
folhas caindo desacelerariam. A ação perderia legibilidade justamente nos beats cômicos
(pulos, batida, queda).

Então o filme fica nos **12 s naturais** e a narração foi escrita curta para caber neles:
6 linhas, ~29 palavras no total (≈145 palavras/min com pausas curtas — ritmo normal de
narração pt-BR, sem correr). Bônus prático: são 360 frames a 30 fps em vez de 720, o que
corta pela metade o tempo de render em CPU no GitHub Actions (ver `REGISTRO.md`).

## Narração pt-BR (6 linhas, tempos alvo)

| # | Tempo alvo | Linha | O que está na tela |
|---|-----------|-------|--------------------|
| 1 | 0,15–1,95 s | Essa borboleta enxerga o invisível! | Borboleta já em quadro no frame 1, voando à frente da menina pelo caminho (hook imediato) |
| 2 | 2,05–3,90 s | Muitas borboletas veem ultravioleta. | Menina para, avista a maçã; borboleta orbita ao lado da maçã |
| 3 | 4,00–5,90 s | Flores têm desenhos nessa luz. | Menina pula três vezes tentando pegar a maçã; borboleta contorna |
| 4 | 6,00–7,90 s | Pra gente, eles simplesmente somem. | Velho entra, pensa (pop "?"); borboleta perto dele |
| 5 | 8,00–9,90 s | Pra ela, são sinais bem claros! | Velho bate no tronco (8,45 s), maçã cai (8,75 s) nas mãos da menina (9,2 s); borboleta desce atrás |
| 6 | 10,00–11,85 s | Um mundo escondido, bem aqui. | Borboleta pousa na maçã (10,75 s) e abre/fecha as asas devagar; coração sobre a menina |

Texto corrido (para a Voz C / TTS):

> Essa borboleta enxerga o invisível! Muitas borboletas veem ultravioleta. Flores têm
> desenhos nessa luz. Pra gente, eles simplesmente somem. Pra ela, são sinais bem claros!
> Um mundo escondido, bem aqui.

Legendas limpas (padrão NZ): quebrar cada linha em blocos de 2–5 palavras sincronizados,
ex.: "Essa borboleta / enxerga o invisível!".

## Fato (seguro) e limites

- **Muitas** borboletas enxergam luz ultravioleta — não todas; a linha 2 diz "muitas" de propósito.
- Muitas flores têm padrões que refletem ultravioleta e são invisíveis para nós; para
  polinizadores eles funcionam como guias/sinais. A linha 5 ("sinais bem claros") é essa
  ideia em linguagem simples, sem prometer um mecanismo específico.
- O pouso na maçã é gag visual do roteiro: a narração **não** afirma que a borboleta pousou
  por causa de ultravioleta na maçã, nem que maçãs têm padrões UV.
- Nada pago: sem ElevenLabs, sem Exa. A trilha do teste é a partitura por código do próprio
  exemplo (`cues.json` de 12 s, gerada por `tools/score.js`); a narração entra depois com a
  voz padrão NZ, por cima/ducking dessa trilha ou substituindo-a.
