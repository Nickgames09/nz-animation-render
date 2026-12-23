# Registro do teste — cartoon-3d-short — 2026-12-23

## Origem e inspeção (só leitura)

- Skill: `fahniazz/shorts-studio-skills`, `skills/cartoon-3d-short`, licença
  **MIT**, commit pinned `63b9d9f9f1d3b43b1cd6a882bb12efff76cc15ee`.
- Lido via conector GitHub read-only (`get_file_contents`), **nenhum código
  de terceiros executado localmente**: `SKILL.md`,
  `references/RENDERING.md`, `references/WORKFLOW.md`,
  `references/motion-camera.md` (grep), `references/lessons-summary.md`,
  `templates/diorama/README.md`, `templates/diorama/sandbox_index.tsx`,
  `templates/diorama/Court.tsx` (início), `templates/diorama/chars.ts`
  (início), `templates/tsconfig.json`, `templates/scripts/render_final.mjs`
  e `render_draft.mjs`.
- O que a skill é: instruções + templates (rail/bridge/palace/court/diorama),
  não cena pronta. Mecânica aproveitada: personagens 2D (cards de papel com
  margem branca e sombra) em mundo 3D three.js dentro do Remotion
  (`ThreeCanvas` de `@remotion/three`), câmera alta olhando a maquete
  (diorama), shot plan em `story.ts`, corte 0–3 frames antes da palavra,
  glide contínuo dentro do shot, idle sempre, safe zone, render via
  `bundle`+`renderMedia` com GL explícito (a skill alerta que a CLI pura
  já produziu final sem os efeitos dela — aqui não há pós, mas mantivemos o
  render próprio com `chromiumOptions.gl` explícito).
- **Nada copiado**: cena, personagens, roteiro e código são originais NZ.
  Sem Minecraft/marcas/assets de terceiros, sem ElevenLabs, nada pago,
  nada postado. A parte Minecraft da skill fica fora (marca Mojang/Microsoft).

## O que foi entregue nesta pasta

- `roteiro.md` + `linhas.json` — SE_VOCE histórico "gelo no verão de 1800",
  7 linhas pt-BR.
- `voz/` — Voz C gerada localmente com
  `teste-skills-2026-12-23/finalizar/voz.py` (avocado_v2:vdc_2561, speed 90):
  **32,67 s** no total (linhas + gaps + cauda), com `timings.json`,
  `captions.json` e `legenda.ass` limpa.
- `piece/` — projeto Remotion mínimo original:
  - `package.json` — remotion/@remotion/cli/@remotion/renderer/
    @remotion/bundler/@remotion/three **4.0.290** (mesma versão em todos),
    three **0.170.0** (pin da lição da skill), @react-three/fiber 8.17.10,
    react 18.3.1, typescript 5.6.3. Sem lockfile (gerado no `npm install`
    do Actions; commitar depois do 1º render bom).
  - `src/index.ts`, `src/Root.tsx` — composição `NzCartoonGelo`,
    1080×1920, 30 fps, 981 frames.
  - `src/story.ts` + `src/timings.json` (cópia de `../voz/timings.json`) —
    6 shots sincronizados aos timings reais da voz.
  - `src/Scene.tsx` — cena paper-diorama: personagem 2D articulado em
    planos finos (pivos ombro/quadril, margem de papel, idle/piscada),
    mundo 3D (lago, tripé, galpão de serragem, carroça), câmera gliding
    alta, partículas determinísticas. **Sem pós-processamento** (sem
    DOF/bloom/AO/ink da skill) para caber no swangle sem GPU.
  - `scripts/render.mjs` — `bundle` + `selectComposition` + `renderMedia`
    (h264, crf 16, escala 1 = 1080×1920), `chromiumOptions.gl` =
    `REMOTION_GL` (padrão `swangle`), `--range/--scale/--concurrency`.
  - `remotion.config.ts` — só formato de imagem/overwrite; GL vai no
    render.mjs (equivalente CLI: `--gl=swangle`).
- `workflow-job.yml` — fragmento de job (ver abaixo).

## Como renderiza (Actions, nunca local)

1. `ubuntu-latest`, Node 22, ffmpeg via apt, timeout 180 min.
2. Clona a skill pinned **só como referência/licença** (nada dela executa).
3. `npm install` no `piece/`, `tsc --noEmit`, `npx remotion browser ensure`.
4. Smoke frames 0–59 em escala 0,5 (custo/frame no log; se > ~8 s/frame,
   cancelar — o cheio não cabe).
5. Render completo: `REMOTION_GL=swangle node scripts/render.mjs
   out/nz-cartoon-gelo-bruto.mp4 --concurrency 2`.
6. Contact sheet 1 frame/s (6×6) + `frame0.jpg`, ffprobe, artifact com
   mp4 bruto + imagens + logs (7 dias).

## Finalização e QA (depois do artifact, local)

```bash
python3 ~/workspace/nz-engine/build/teste-skills-2026-12-23/finalizar/finalizar.py \
  nz-cartoon-gelo-bruto.mp4 \
  ~/workspace/nz-engine/build/teste-claude-sprite-2026-12-23/cartoon/voz \
  nz-cartoon-gelo-final.mp4 capa-cartoon-gelo.png "GELO SEM GELADEIRA?"
```

Isso monta a Voz C nos timings, queima a legenda limpa ASS, loudnorm
−14 LUFS e gera a capa. O bruto não tem áudio (sem música neste teste —
`finalizar.py` trata bruto sem áudio; se quiser trilha, gerar por código
e remuxar antes, nunca amostra paga).
QA obrigatório antes de mostrar/postar: contact sheet + frame 0 (gancho
legível?), anatomia conectada (mãos nos props: serra, pá, cordas, copo),
personagem sem flutuar (sombra de contato no chão), safe zone, legenda
sincronizada, QA agent NZ (`~/workspace/nz-engine/qa-agent/`) no final.
Só vai ao ar com o olho do Nicolas — teste fora da cadência.

## Validação feita aqui

- Voz C gerada e medida: 32,67 s, 7 linhas, 15 blocos de legenda.
- Sintaxe: `node --check` em `scripts/render.mjs`; parse TS/TSX de
  `Scene.tsx`, `Root.tsx`, `story.ts`, `index.ts`, `remotion.config.ts`
  via transpiler (só parser, nada executado); JSON validado.
- **Não** rodou Remotion/render nem instalou dependências localmente —
  tipos de verdade só o `tsc` do Actions confirma.

## Riscos honestos

- **Linux não testado pela skill** (testada em Windows/macOS; issue #5).
  Nosso projeto é mínimo e sem pós, mas Chromium headless + WebGL em
  software no runner é a incógnita — o smoke existe para falhar cedo.
- **swangle lento**: 981 frames 1080×1920 em CPU. Cena leve (poucas
  centenas de meshes, shadow map 1024, sem pós), mas estimativa honesta é
  **0,5–3 s/frame → ~10–50 min** com concurrency 2. Se estourar: baixar
  para escala 0,75 só para avaliar, reduzir partículas/sombras, ou
  concurrency 3 (memória do runner é o limite).
- **Licença do Remotion**: grátis para indivíduo/equipe pequena; empresa
  maior paga. NZ solo ok hoje — registrar se a operação crescer.
- **Primeiros frames**: a skill relata frames 0..concurrency−1 "off" nos
  renders dela (cadeia de pós). Sem pós o risco cai, mas conferir o
  `frame0.jpg` do artifact; se vier errado, re-renderizar 0–15 com
  `--concurrency 1` e emendar com ffmpeg.
- **Visual não provado**: sem render local, enquadramento/poses foram
  calculados no papel (mãos miradas nos props por trigonometria dos
  pivos). Pode precisar de 1 rodada de ajuste de câmera/pose depois do
  contact sheet — normal neste fluxo, e é para isso que o teste existe.
- Versões: remotion 4.0.290 + three 0.170.0 não foram testadas juntas
  aqui; se o `npm install`/`tsc` reclamar de peer/types, ajustar no
  Actions log antes de mexer na cena.
