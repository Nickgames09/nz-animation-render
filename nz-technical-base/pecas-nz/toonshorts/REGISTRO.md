# Registro do teste — toonshorts (roundfolk) — 2026-12-23

## Origem

- Skill: `sannatkrdev-art/toonshorts-skill`, licença **MIT** (Copyright (c) 2026 Sannat Kumar),
  commit pinned `7d6d0cf9154a4eb5a5037a30d80e40e0e0557886`.
- Clone somente leitura em `/tmp/nz-skills/toonshorts-skill` (HEAD conferido = commit acima).
  **Nenhum código de terceiros foi executado localmente** — só leitura de texto:
  `examples/roundfolk/` (`README.md`, `film.html`, `src/film.js`, `src/world.js`, `src/folk.js`,
  `src/util.js`, `src/post.js`, `src/pops.js`, `cues.json`), `examples/clay/README.md`,
  `kits/base/tools/render.js`, `kits/base/tools/lib.js`, `kits/base/tools/score.js`,
  `kits/base/package.json` e `scripts/setup.sh`.
- Nada postado, nada pago: sem ElevenLabs, sem Exa (são opcionais no `setup.sh`; o workflow
  nem roda o `setup.sh` inteiro — replica só a parte gratuita dele, ver abaixo).

## Por que roundfolk e não clay

O exemplo **clay** é um único shader **ray-marched** para o cenário inteiro (blobs elipsoides
com smooth-blend, até **130 passos de marcha por pixel** com supersampling 2x). O README dele
mede **1,94 s/frame num laptop Apple-silicon com GPU**. No GitHub Actions não há GPU: o Chrome
headless cai para SwiftShader (CPU), onde ray-marching em tela cheia 1080x1920 tende a custar
uma ordem de grandeza a mais por frame — 300 frames virariam facilmente horas e estourariam o
timeout do job. O **roundfolk** é three.js rasterizado comum (toon shading, sombras, DOF em
pós) e o README mede **0,35 s/frame** na mesma máquina com GPU (~5,5x mais rápido que o clay
antes mesmo de entrar a CPU). Ainda é pesado sem GPU (ver riscos), mas é viável; o clay, não.

## O que foi adaptado (só `film.js`)

Entrega mínima, para o workflow montar o resto a partir do clone pinned:

- `film/film.html` — igual ao do exemplo, só o título mudou (import map aponta para
  `./node_modules/three/...`, que o workflow linka de `kits/base`).
- `film/src/film.js` — cópia adaptada do `src/film.js` do exemplo com:
  - **Borboleta 3D original**: abdômen em cápsula, tórax e cabeça esféricos, olhos, antenas
    curvas (`TubeGeometry`) com pontinhas ciano emissivas, 6 perninhas e **4 asas planas**
    (`ShapeGeometry` DoubleSide, violeta/magenta com camada escura 6% maior por baixo como
    borda/verso e manchas ciano/douradas emissivas — o "ultravioleta" dela). As asas nascem em
    pivôs colados no tórax (raiz da forma em x=0, coberta pela esfera do tórax) e batem
    girando no eixo Z do corpo; manchas são filhas do mesmo pivô. Nenhuma parte flutua.
  - **Trajetória** por pontos-chave Catmull-Rom (função pura de `t`): já em quadro no frame 1
    à frente da menina, acompanha a caminhada, orbita a maçã enquanto ela pula, passa perto do
    velho, assusta e sobe na batida no tronco (8,45 s), desce atrás da maçã que cai, paira na
    frente da menina e **pousa no topo da maçã às 10,75 s**, acompanhando a posição real dela
    nas mãos da menina; pousada, abre/fecha as asas devagar (0,75 Hz). Em voo bate a ~5 Hz
    (legível a 30 fps, sem strobo), traseiras com atraso de fase.
  - **Câmera do plano C** empurra um pouco mais perto no fim (z 4,3 → 3,6) com foco na
    maçã/borboleta, para o pouso ficar grande no quadro.
  - **Shadow map 4096 → 2048** (documentado no código): o shadow pass rasteriza a cena de novo
    e em CPU isso pesa; com frustum de 20 m, 2048 ≈ 1 cm/texel com `radius 3` — borda um pouco
    mais macia, sem perda visível num toon 1080x1920. Com GPU, voltar para 4096.
  - Duração mantida em **12 s** (justificativa completa em `roteiro.md`): 2x deixaria pulo,
    queda e caminhada em câmera lenta estranha; a narração de 6 linhas foi escrita para 12 s.
- Os demais `src/` (`util.js`, `folk.js`, `world.js`, `pops.js`, `post.js`), o `cues.json`
  (12 s, tempos idênticos aos do filme) e as `tools/` **não** foram copiados: o workflow os usa
  direto do clone pinned e só sobrescreve `examples/roundfolk/src/film.js` (e o `film.html`).
  Isso mantém a atribuição MIT limpa e o diff auditável: um arquivo nosso sobre o exemplo.

## Como o render roda (Actions, não local)

Ver `workflow-job.yml` (fragmento de job para colar num workflow do repo `nz-animation-render`,
ajustando `TOONSHORTS_DIR` se a pasta entrar com outro caminho):

1. `ubuntu-latest`, Node 22, ffmpeg instalado via apt, `CHROME=/usr/bin/google-chrome`.
2. Clone do toonshorts-skill com checkout do commit pinned.
3. `npm ci` em `kits/base` (instala exatamente `three@0.187.0` + `puppeteer-core@25.19.0` do
   `package-lock.json`) e links `node_modules`/`tools`/`lib` para dentro de
   `examples/roundfolk` — é o que o `scripts/setup.sh` faz na parte gratuita (ele também só
   *verifica* ffmpeg/node/Chrome; as seções Exa/ElevenLabs são opcionais e ficam de fora).
4. Copia nosso `film.js`/`film.html` sobre o exemplo, gera a trilha por código
   (`tools/score.js cues.json`, sem amostras nem serviço pago) e renderiza com
   `tools/render.js` (30 fps, 360 frames, H.264 crf 15, áudio normalizado a −14 LUFS).
   Antes, um smoke de 2 s com o mesmo nome de saída: os frames são reaproveitados pelo render
   completo (o `render.js` é restart-safe e confere um stamp do código), então ele só serve
   para falhar cedo e revelar o custo por frame no log.
5. Coleta mp4 + contact sheet (1 frame/s, grade 3x4) + logs em `out/` e sobe como artifact.
   Timeout do job: 120 min.

Detalhe importante do `tools/lib.js`: ele aceita `CHROME_ARGS`; o workflow passa
`--no-sandbox --disable-dev-shm-usage`, porque o Chrome nos runners Ubuntu atuais costuma
falhar ao subir o sandbox. O lib já liga `--enable-unsafe-swiftshader` (é o que permite WebGL
sem GPU) e `--ignore-gpu-blocklist`.

## Validação feita aqui

- `node --check` no nosso `film.js` (sintaxe apenas; nada foi executado nem importado).
- Leitura cruzada das APIs usadas contra `util.js`/`folk.js`/`world.js` do clone
  (`toon`, `mesh`, `outline`, `person`, `act`, `handPos`, `headPos`, `APPLE_HANG`, `world.apple`).

## Riscos

- **Tempo de render em CPU é o risco principal.** Referência do README: 0,35 s/frame com GPU
  Apple-silicon. Sem GPU, o custo dominante deve ser o pós: o DOF (`post.js`) faz um gather de
  bokeh em meia resolução (540x960) com até ~260 taps por pixel, além da cena em MSAA 4x
  1080x1920 e do shadow pass. Estimativa honesta: **2–6 s/frame → 12–36 min** para os 360
  frames, mais o encode x264 `preset slow`. Se passar de ~15 s/frame, encosta no timeout de
  120 min — o smoke de 2 s no log mostra o custo real logo no começo para decidir abortar.
  Alavancas se precisar: shadow 1024, desligar/reduzir o DOF (mexe no visual), ou renderizar
  em `--step 2` só para avaliar timing (não serve como final).
- **Posição das mãos da menina** no pouso: a borboleta mira `world.apple.position` (posição
  real da maçã a cada frame), então o pouso acompanha a maçã onde ela estiver; o que não dá
  para conferir sem renderizar é o enquadramento exato do plano C no fim (asas ~0,6 m de
  envergadura estilizada sobre uma maçã de 0,2 m — é propositalmente grande para ler no
  celular, mas vale olhar o contact sheet).
- **Chrome do runner**: se `/usr/bin/google-chrome` não existir na imagem, o job falha no passo
  de verificação com mensagem clara (trocar para instalar `chromium` e ajustar `CHROME`).
- **Narração**: as 6 linhas foram dimensionadas para 12 s no papel; confirmar com a Voz C
  gravada e, se estourar, encurtar a linha 4 primeiro (é a mais folgada visualmente).
