# Agente QA NZ — gate obrigatório pré-postagem

Ordem do Nicolas (2026-12-19): **antes de agendar/postar qualquer vídeo NZ**,
um agente QA dedicado analisa o arquivo final frame a frame, cita TODOS os
erros com timestamps e severidade, e dá veredito **APROVADO/REPROVADO**.
Bug = **bloqueio de agendamento**: corrigir, re-renderizar e reanalisar.
Nunca agendar versão reprovada ou sem revisão visual.

## Como funciona (2 camadas, as duas obrigatórias)

1. **Automática** — `nz_qa.py analyze`: métricas frame a frame (amostra
   densa 10 fps), folhas de contato 4 fps + folha de transições + faixa de
   legenda, legenda travada/ausente (imagem + timestamps declarados),
   sincronia com silêncios da voz, cena parada, frames duplicados/pretos,
   cortes/cenas, cenário repetido (hash perceptual), loudness/true-peak/
   clipping, música sob a voz (piso nas pausas vs voz), correlação estéreo,
   formato/fps/duração e, com `--cues`, a cue sheet SFX (abaixo).
2. **Visual do agente** — o agente QA **lê as folhas geradas** (imagens) e
   preenche o JSON `--manual`: roupa/corpo completo e opaco, contato físico
   (sem flutuar, sombra coerente), cenário/progresso visível, legenda sobre
   personagem/ação, bugs visuais (pop, teleport, membro faltando, texto
   cortado, frame fantasma de crossfade) e capa/texto. Sem essa camada o
   veredito é `PENDENTE-REVISAO-VISUAL` e o agendamento continua bloqueado —
   script sozinho **não aprova** vídeo.

## Uso

```bash
cd ~/workspace/nz-engine/qa-agent

# 1) análise automática + folhas
python3 nz_qa.py analyze ~/workspace/your_files/VIDEO.mp4 \
  --kind curiosidade --captions spec-ou-blocos.json \
  --out reports/VIDEO-qa ; echo "exit=$?"

# 2) agente lê reports/VIDEO-qa/folha-*.png, escreve manual.json
#    (modelo em examples/manual-exemplo.json) e roda de novo:
python3 nz_qa.py analyze ~/workspace/your_files/VIDEO.mp4 \
  --kind curiosidade --captions spec-ou-blocos.json \
  --manual reports/VIDEO-qa/manual.json --out reports/VIDEO-qa ; echo "exit=$?"

# 3) gate p/ rotina/cron: só agenda se exit 0
python3 nz_qa.py gate reports/VIDEO-qa/qa-report.json && echo LIBERADO
```

`--kind`: `curiosidade` (≥4 cenas, cenário variado), `lumi` (mesma vila é
esperada, mas progresso/planos são cobrados na revisão visual), `zumbi`
(episódio completo horizontal 1920×1080, **mínimo de 300 s/5 min** e ≥20
cenas detectadas; alvo de produção 5:20–6:00 e 30–36 planos), `zumbi-corte`
(corte vertical 1080×1920 derivado do episódio, cena centralizada),
`prototipo` (sem mínimo de cenas).
`--captions`: lista `[{"start":0.1,"end":1.0,"text":"..."}]` ou spec NZ
(`examples/mel.json`, agrupa palavras como o render). Sem `--captions` a
sincronia é conferida só por imagem+áudio e isso fica registrado.
`--allow-same-setting`: cenário único intencional (repetição vira MEDIO).
`--shorts shorts.json` (modelo: `examples/shorts-exemplo.json`): QA de
publicação YouTube Shorts — 1º frame como capa do feed legível em miniatura
(folha `folha-primeiro-frame-capa-feed.png`, sempre gerada), título-gancho,
capa, comentário de UMA palavra, vídeo relacionado, divulgação de IA quando
exigida, horário programado e análise 48h registrada; exige também os checks
visuais `shorts_capa_feed`/`shorts_titulo_gancho` no `--manual`.
`--cues cue-sheet.json` (formato/render em `../sfx/README.md`, exemplo em
`../sfx/examples/cue-sheet-exemplo.json`): QA de SFX amarrado à ação pelo
pico (`start = ação − peak_offset_s`). Valida schema da cue sheet, licença
**só original/CC0 com procedência via manifest** (`../sfx/manifest.json`:
`sources[]` originais + `sounds[]` CC0 do Openverse; sha256 conferido),
pico declarado x **medido na fonte** (ALTO se erro >80 ms) e
**onset/energia no áudio final** perto da ação (pico em ±150 ms, subida de
envelope em ±100 ms vs fundo voz/música). Sem energia ou onset longe da
ação = ALTO (bloqueia); mascarado pela voz/música = MEDIO com timestamp.
Métricas por cue na seção SFX do `qa-report.md/.json`. Usar sempre que o
vídeo tiver SFX pontual sincronizado a ação (porta, pop, clique).

## Veredito e códigos de saída

| exit | veredito | agendamento |
|---|---|---|
| 0 | APROVADO | liberado |
| 2 | REPROVADO (≥1 bug CRITICO/ALTO) | **BLOQUEADO** |
| 3 | PENDENTE-REVISAO-VISUAL | **BLOQUEADO** |

Severidades: `CRITICO`/`ALTO` = bug, bloqueia. `MEDIO`/`BAIXO` =
observação registrada no relatório (corrigir se der tempo; não bloqueia
sozinha, mas o agente pode elevar p/ ALTO na revisão visual se for bug de
verdade — ex.: roupa faltando é sempre ALTO+).

## Limiares principais (calibrados nos vídeos NZ aprovados)

- Formato 1080×1920 (episódio zumbi 1920×1080 e ≥300 s; corte zumbi
  1080×1920), 60 fps nativos (ALTO se <30).
- Loudness −14 LUFS ±1,5; true peak ≤ −0,8 dB; clipping >0,05% = ALTO.
- Música: piso nas pausas ≥12 dB abaixo da voz (alvo 19–21 dB; <8 = ALTO).
- Legenda: bloco ≤3,2s (ALTO acima), 2–5 palavras, sem buraco >1,2s com
  voz ativa, mesma máscara de texto imóvel >3,2s na imagem = travada.
- Cena parada ≥1,4s sem movimento = ALTO; duplicados >10% = ALTO.
- Curiosidade com <4 cenas = ALTO (regra dura 2026-12-17).
- Cenário repetido: >55% das amostras iguais a momento ≥3s distante = ALTO
  (MEDIO p/ Lumi/protótipo/mesmo-cenário intencional).
- SFX (`--cues`): licença fora de original/CC0 ou sem procedência = ALTO;
  pico declarado x medido >80 ms = ALTO; sem energia no mix final em
  ±150 ms da ação (pico <−50 dBFS) = ALTO; onset forte >150 ms longe da
  ação = ALTO; mascarado/sem onset claro = MEDIO.

## Arquivos

- `nz_qa.py` — script executável (Python + Pillow + NumPy + ffmpeg, zero custo)
- `SKILL.md` — instruções do agente QA (como revisar e julgar)
- `CHECKLIST.md` — checklist completo por categoria
- `examples/manual-exemplo.json`, `examples/legendas-lumi-v4.json`,
  `examples/shorts-exemplo.json`
- `reports/` — relatórios e folhas de cada análise (qa-report.md/.json)

## Limites honestos

O automático não enxerga roupa faltando, flutuação sutil nem progresso
narrativo — por isso a revisão visual das folhas é obrigatória e o gate
fica bloqueado sem ela. Hash de cenário e máscara de legenda são proxies:
confirmar nas folhas antes de reprovar só por eles (o relatório cita o
timestamp p/ conferir).

Tempo de análise: ~1–2 min por vídeo curto neste ambiente compartilhado
(decodifica o arquivo em passadas de métricas/folhas/áudio). Rodar logo
após o render, em paralelo à preparação das legendas do post — nunca
pular o QA por causa do horário.
