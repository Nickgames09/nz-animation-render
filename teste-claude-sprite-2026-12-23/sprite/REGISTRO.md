# Registro do teste — Sprite Stacking / ply2d — 2026-12-23

## Origem e limites

- Lib: `danielwh2/ply2d` (ex-`sprite-stacking`), licença **MIT**, versão npm
  **0.1.1** fixada exata no `package.json`. Pesquisa:
  `~/workspace/goals/3-anima-es-por-dia-na-nz-anims/hidden_files/pesquisa-reel-joaomov-2026-12-23.md`.
- Inspeção **somente leitura** via conector GitHub (`get_file_contents`):
  `README.md`, `package.json`, `examples/vanilla/index.html`, `src/index.ts`,
  `src/controller.ts`, `src/volume.ts`, no commit
  `d375859b6950fd9b33c91dbf69a991bbf1e4a784`.
  **Nenhum código de terceiros foi instalado ou executado localmente.**
- Nada postado, nada pago. A cena, a tartaruga e o roteiro são originais NZ.

## Tema e fato

**"A tartaruga que não cabe no casco"** (ANIMAL_ACAO, 22 s, 1080×1920, 30 fps).
Tartaruga marinha pixel original, sprite-stacked, girando uma volta completa
dentro de cena subaquática desenhada em canvas (raios de luz, areia, corais,
algas, peixinhos em parallax, bolhas, plâncton), com sombra sobre a areia,
zoom lento de câmera e 3 anéis de plâncton como progresso contável (1→2→3,
sem número na tela). Não é vitrine vazia: o giro prova a narração.

Fato verificado (busca web 2026-12-23): tartarugas marinhas não conseguem
recolher cabeça nem nadadeiras para dentro do casco; casco achatado e patas
dianteiras em forma de remo longo, adaptadas a nadar. Detalhe e limites no
`roteiro.md`.

## API usada (confirmada na leitura do `src/`)

- `createVolume(w, l, h, { name })` → builder com `set(x, y, z, cor)`,
  `fillBox(...)` (extremos inclusivos, com clamp), `fillSphere(cx, cy, cz, r, cor)`,
  `bevel(passes)` e `build({ normals: true })`. Eixos: x largura, y comprimento,
  z altura (confirmado pelo exemplo do carro: rodas em z baixo).
- `createSpriteStack(canvas, { volume, size: [84, 84], scale: 13, squash: 0.68,
  interactive: false, autoSpin: false, paused: true, pauseOffscreen: false,
  outline: true, shadow: false })` — fundo transparente por padrão.
- **Determinismo sem autoSpin**: o controller expõe
  `setPose({ yaw, pitch, roll })`, que atualiza a pose e chama `render()`
  síncrono; `render()` também é público. Logo, cada frame é
  `ctrl.setPose({ yaw: yaw(t), pitch: 0, roll: roll(t) }); ctrl.render();`
  com `yaw(t)` função pura de `t` (chaves com smoothstep, uma volta em 22 s,
  pausas nos ângulos de cada linha). Nenhum `requestAnimationFrame`, nenhum
  relógio: mesmo `t` ⇒ mesmo frame. Fundo/bolhas/peixes também são funções
  puras de `t` com semente fixa.
- Composição: a tartaruga renderiza em canvas próprio transparente (84×84
  art-px × scale 13 = 1092 px) e é desenhada sobre o fundo NZ com
  `imageSmoothingEnabled = false`, balanço de nado e sombra elíptica própria
  sobre a areia (por isso `shadow: false` no ply2d — evita sombra dupla).
- Captura: `capture.mjs` (só no Actions) sobe servidor estático local
  (módulos ES não carregam de `file://`), abre `index.html` no Chromium
  headless do Playwright e grava `f0000.png…f0659.png` via
  `window.renderFrame(t)` + `canvas.toDataURL`. Import map aponta
  `ply2d` → `./node_modules/ply2d/dist/index.js` (dist publicado, sem bundler).

## A tartaruga (anatomia conectada, partes ≥ 2px)

Volume 48×42×15 montado voxel a voxel em `src/scene.js`:

- Casco: elipsoide achatado (domo baixo) com placas alternadas verde-oliva,
  faixa central escura e borda âmbar; barriga creme fechando por baixo.
  `bevel(1)` só no casco, antes de cabeça/nadadeiras.
- Pescoço 6×6 saindo da frente do casco, cabeça esférica sobreposta,
  focinho e olhos **2×2×2** nas laterais.
- Nadadeiras dianteiras: remos longos planos, **2 de espessura** e ≥ 3 de
  largura, raiz dentro do casco varrendo para trás; traseiras menores, mesma
  construção; cauda 4×4×2 colada. Nenhuma parte de 1px, nada flutuando.

## Voz e finalização

Voz C gerada com o `voz.py` do pacote de hoje
(`~/workspace/nz-engine/build/teste-skills-2026-12-23/finalizar/voz.py`):
6 linhas, **total 22,00 s** (`voz/timings.json`, `voz/legenda.ass` legenda
limpa, `voz/s1..s6.wav`). `DUR = 22` em `src/scene.js` acompanha esse total.

Depois que o job do Actions devolver o bruto no artifact, finalizar com:

```bash
python3 ~/workspace/nz-engine/build/teste-skills-2026-12-23/finalizar/finalizar.py \
  nz-sprite-tartaruga-bruto.mp4 \
  ~/workspace/nz-engine/build/teste-claude-sprite-2026-12-23/sprite/voz \
  nz-sprite-tartaruga-final.mp4 \
  nz-sprite-tartaruga-capa.png \
  "NÃO CABE NO CASCO!"
```

(legenda limpa queimada + Voz C com ducking sobre o áudio do bruto +
loudnorm −14 LUFS + capa do frame 0,4 s. O bruto sai do job com faixa de
silêncio de propósito: o `finalizar.py` espera áudio no bruto; se um dia
entrar trilha, ela cai −20 dB com ducking automaticamente.)

## QA — teste do traço (antes de qualquer postagem)

1. Contact sheet do artifact: em todos os segundos, cabeça, pescoço e as
   quatro nadadeiras **conectados** ao casco, sem parte sumindo no giro
   (principalmente nos ângulos de lado, ~7–9 s e ~16–18 s) e sem corte nas
   bordas do quadro.
2. Frame 1: tartaruga grande e legível em 3/4, cabeça visível fora do casco
   (gancho). Se a cabeça apontar para o lado errado, ajustar só
   `YAW_OFFSET` em `src/scene.js` (múltiplos de π/2) e recapturar.
3. QA frame a frame do NZ QA agent + olho do Nicolas antes de postar —
   teste fora da cadência, não entra na rotina sem aprovação dele.
4. Conferir legenda limpa sincronizada (blocos de 2–5 palavras, palavra-chave
   amarela), voz sem saturação e −14 LUFS no arquivo final.

## Riscos

- **Orientação inicial do yaw** não pôde ser conferida sem executar a lib
  (proibido localmente): a coreografia assume cabeça em +y apontando para a
  câmera em `yaw = 0`, pelo modelo de eixos do exemplo oficial. Se estiver
  girada, corrige-se com `YAW_OFFSET` (1 linha) após o primeiro contact
  sheet — por isso o smoke + contact sheet vêm antes de qualquer juízo final.
- **npm 0.1.1 × commit lido**: o `package.json` do repo no commit pinned já
  declara 0.1.1, mas o dist publicado pode ser de um build anterior da mesma
  versão. O workflow verifica no log que `createSpriteStack`, `createVolume`,
  `setPose` e `render` existem no dist instalado e falha cedo se não. Se
  divergir, o caminho exato é clonar o commit pinned no Actions,
  `npm install` (não há `package-lock.json` no repo) + `npm run build` e
  apontar o import map para o `dist/` do clone.
- **Enquadramento**: palco 84×84 para a diagonal 48×42 girando; se sobrar
  margem demais (tartaruga pequena) ou cortar nadadeira no giro, ajustar
  `size`/`scale` do `createSpriteStack` e o `size` de composição em
  `renderFrame` — conferir no contact sheet.
- **Tempo de captura**: canvas 2D em CPU é o ponto forte da lib (benchmark do
  README ~0,08 ms/frame para um objeto); o custo dominante deve ser
  `toDataURL` + escrita de 660 PNGs 1080×1920. Smoke de 2 s no log mostra o
  custo real; timeout do job é 30 min.
- **Playwright** fixado em 1.49.1 (versão conhecida, Node 22); o Chromium é
  baixado no job (`playwright install --with-deps chromium`), nada pago.
