# Catálogo completo de estilos NZ animações — para Nicolas e Codex

> Organizado em 2026-12-28 a partir de `~/memory/topics/nz-anims*.md`,
> `~/workspace/custom-skills/nz_anims_animation/SKILL.md`,
> `~/workspace/nz-engine/` e registros do goal NZ
> (`~/workspace/goals/3-anima-es-por-dia-na-nz-anims/hidden_files/`).
> **Documento de preparação apenas: nenhum vídeo publicado, nenhum merge,
> nenhuma escrita no GitHub feita para produzi-lo.** Publicação continua
> exigindo QA aprovado + aprovação do Nicolas; modelo Nick Ep.1 exige o
> ok dele antes de agendar.

## Regras que valem para todos os estilos

1. **Repositório original como motor/base, identidade NZ por cima**
   (2026-12-26): nunca clone em código próprio imitando o estilo, nunca
   cópia do teste aprovado/referência. Cenários, paleta, personagens e
   HUD próprios da NZ.
2. **Custo zero** ("Não quero nada pago!"): só ferramentas
   gratuitas/open-source/locais e assets originais ou claramente livres.
   Sem afiliados, sem comprar curso/ferramenta de referência.
3. **Temas sempre novos**; só formatos/estilos vencedores repetem.
   Nunca repetir o mesmo estilo em dias seguidos nem entre os 3 curtos
   do mesmo dia; casar estilo × tema; registrar o estilo no registro do dia.
4. **Render de terceiros só via GitHub Actions** em
   `Nickgames09/nz-animation-render` (execução local bloqueada, não
   retentar). Conector GitHub é leitura; escrita vai pelo navegador
   logado como Nickgames09 ou por PR do Codex revisado pela Geo.
5. **QA bloqueante** (`~/workspace/nz-engine/qa-agent/`): frame a frame,
   anatomia conectada em crop ampliado por microcena, contato físico e
   sombra, espécie correta, legenda limpa na zona segura, **sem barra de
   progresso no topo**, ≥4 cenas (padrão 6+), câmera em movimento,
   proxy Instagram 720×1280, ~−14 LUFS, BT.709. REPROVADO/PENDENTE não agenda.
6. **Prioridade do Nicolas (2026-12-25):** toon-pov e toonshorts
   roundfolk principais; corpo-por-dentro e cartoon-3d em seguida;
   animate cut-paper e sprite-stacking só ocasionalmente. As demais
   bibliotecas (39 + 99 + 16 + 132) seguem em rodízio ("quero todos",
   2026-12-16) casadas ao tema, sem derrubar a barra dos favoritos.

---

## 1. Motores favoritos aprovados (barra de qualidade)

| Estilo | Motor / repo original | Licença | Exemplo aprovado (barra) | Arquivos locais | Uso ideal |
|---|---|---|---|---|---|
| **toon-pov** | `haiderfarooq3/toon-pov` (commit fixado `2cd881e`) | MIT | Teste "Se você acordasse em 1890, sem luz elétrica?" (2026-12-23, QA aprovado) — `~/workspace/your_files/nz-teste-toon-pov-2026-12-23.mp4` | `~/workspace/nz-engine/build/teste-skills-2026-12-23/toon-pov/`, finalizar em `.../finalizar/`; Nick v6–v8 em `~/workspace/nz-engine/build/nick-ep1-v{6,7,8}/` | **Principal.** SE_VOCE histórico, série Nick RPG 20h (mãos POV, grip, HUD), suspense/personagem recorrente |
| **toonshorts roundfolk** | `sannatkrdev-art/toonshorts-skill` (commit `7d6d0cf`) — 17 estilos no repo (clay, X-ray, paper cutout, miniature town, toy bricks, roundfolk 3D, cel anime, retro anime, pop art, oil paint…) | MIT (ElevenLabs/Exa opcionais pagos — não usar) | Teste borboleta "Ela vê o invisível!" aprovado por Nicolas ("incrível"); uso real: lontra 12h30 e tubarão vs orca 17h em 2026-12-26, polvo vs golfinho 2026-12-27 | `~/workspace/your_files/nz-teste-toonshorts-2026-12-23.mp4`; `~/workspace/nz-engine/build/teste-skills-2026-12-23/toonshorts/` | **Principal.** ANIMAL_ACAO, X_VS_Y. Atenção: render CPU lento (~40min no teste) — produzir na véspera |
| **corpo-por-dentro** (pixel-art) | `talescavalcanti/reel-corpo-por-dentro` (commit `02c6325`) via HyperFrames | MIT (manter aviso no registro do lote; HyperFrames/GSAP licenças próprias) | Teste dedo/agulha aprovado — `~/workspace/your_files/nz-teste-corpo-por-dentro-agulha-2026-12-23.mp4` (29s, 60fps). Uso real: espirro 2026-12-26, dedos/artrose 2026-12-27 | `~/workspace/nz-engine/build/teste-repos-2026-12-23/corpo-por-dentro/` | SE_VOCE corpo humano. Menos sangue, rótulos maiores |
| **cartoon-3d-short** | `fahniazz/claude-shorts-skills` (shorts-studio-skills) — personagens 2D em mundo 3D three.js/Remotion (looks painted/PBR/paper diorama/voxel) | MIT + licença Remotion (grátis indivíduo/equipe pequena) | Teste "gelo sem geladeira" aprovado no teste geral 2026-12-23 ("todos os estilos estão toppp"); uso real: sem-piscar v6 17h 2026-12-28 | `~/workspace/your_files/nz-teste-cartoon-3d-2026-12-23.mp4`; `~/workspace/nz-engine/build/teste-claude-sprite-2026-12-23/cartoon/` | Especial/quinzenal: render ~1h58/32s sem GPU — nunca travar a grade; enquadramento corrigido obrigatório |
| **animate cut-paper** | `cth9191/animate` (commit `7e5eb56`) — 7 estilos: cut paper, crosshatch ink, riso, sketchbook, math, pixel, isometric | MIT (ElevenLabs opcional — não usar) | Teste gato/papel recortado aprovado ("esse tbm") | `~/workspace/your_files/nz-teste-animate-2026-12-23.mp4`; `~/workspace/nz-engine/build/teste-skills-2026-12-23/animate/` | Ocasional: história/animal/suspense (cut paper, crosshatch); tecnologia/espaço (pixel, isometric). Exigir personagem atuando, 30/60fps |
| **sprite-stacking / ply2d** | `danielwh2/ply2d` (ex-`danielwh2/sprite-stacking`, skill em `skills/sprite-stacking`) | MIT | Teste tartaruga aprovado no teste geral; uso real: ranking bioluminescente 2026-12-25, peixe-saltador 2026-12-28 | `~/workspace/your_files/nz-teste-sprite-stacking-2026-12-23.mp4`; `~/workspace/nz-engine/build/teste-claude-sprite-2026-12-23/sprite/` | Ocasional, como elemento em cena NZ com sujeito grande e ação clara — não vídeo sozinho de cena única |

**Meta Nick/Gabriel:** animação igual à do @gabriel.cta na animação
mesmo (recorte 2D articulado, contorno escuro grosso, sombreado suave,
protagonista colorido × figurantes dessaturados repetidos, placa de
nível, legenda grande com palavra amarela, ficha fixa, HUD/legenda na
edição) — mecânica/estilo, nunca personagem/história/arte dele.
Nick v6 e v7 QA REPROVADO e julgados por Nicolas abaixo do Gabriel;
v8 empacotada, render/QA pendentes. Não agendar v1–v7.

---

## 2. Bibliotecas grandes em rodízio (os "100+ estilos")

### 2.1 deenukhan/animation-styles — 39 estilos (Remotion)

- Repo: `deenukhan/animation-styles`. Todos os 39 renderizados via
  Actions (artifact "todos-estilos"); catálogo visual numerado em
  `~/workspace/proactivity/nz-catalogo-39-estilos/catalogo-39-estilos-{1,2,3}.png`.
- Licença: tratar como MIT/Apache conforme registro da skill — conferir
  o LICENSE do repo no workflow antes de uso comercial novo.
- **Já usados em vídeo:** ukiyo-e (33, rena), vitral (35, água-viva),
  teatro de sombras (27, Cleópatra), holograma HUD (84), microscópio
  (81, células), anime anos 80 (21, Vênus), pop-up de papel (25,
  Oxford), claymation/massinha (62, camarão-pistola), pixel art RPG
  (64, bug v2 aprovado — referência de qualidade), giz/quadro-negro
  (ossos), neon, papel recortado/cut-out (23, basilisco).
- **Ainda não usados (fila 2026-12-22):** 01 quadro branco, 05 rabisco
  no caderno, 06 planta técnica/blueprint, 08 lápis à mão, 09 sketch
  urbano, 10 giz de cera, 11 aquarela, 13 uma linha só, 16 traço
  tremido/cel boil, 17 vetor chapado, 22 palitinho, 24 recorte
  vermelho, 28 xilogravura, 29 gravura, 31 serigrafia, 34 art déco,
  39 diorama Memphis, 51 adesivos explicativos, 52 diagrama
  matemático, 57 ilha low-poly, 58 blocos de montar, 59 vidro/produto,
  70 cinema mudo, 71 jornal antigo, 80 varredura lidar, 85 placa de
  circuito, 87 movimento líquido, 89 abstrato generativo.
  (02 quadro-negro ≈ giz já usado — conferir antes de contar como novo.)
- **Uso ideal / casamento:** claymation = natureza/bichos; pixel art =
  tecnologia/games; microscópio/holograma = ciência/corpo; anime 80 e
  teatro de sombras = história/suspense; ukiyo-e/vitral = arte/história;
  vetor/adesivos = curiosidade geral/RANKING3; lidar/blueprint/circuito
  = tecnologia/espaço; aquarela/xilogravura = animal/folclore original.
- **Fila sugerida registrada:** aquarela → ilha low-poly → cel boil →
  art déco → blocos de montar → sketch urbano → adesivos → xilogravura
  → lidar → movimento líquido → cinema mudo → recorte vermelho.
- Rota: workflow clona o repo, injeta cena NZ original (`src/films`),
  renderiza 1080×1920, artifact; voz/legenda/mix finalizados fora.

### 2.2 lemomo-ai/lemo-opuscar — 99 estilos code-only

- Repo: `lemomo-ai/lemo-opuscar`. **Licença:** código MIT com permissão
  expressa para filmes comerciais próprios; docs CC BY-NC.
  **Exclusões obrigatórias:** personagem Clawd (Anthropic), marcas de
  terceiros, vozes de demo fora de licença, CREDITS de cada estilo;
  proibido revender a biblioteca.
- **Exemplo aprovado:** `flat-space-explainer` — demo 52s via Actions
  (run 49841178228) aprovada por Nicolas ("A animação está perfeita")
  e protótipo original "Cabem todos os planetas entre a Terra e a
  Lua?" (32s vertical) no ar 2026-12-17 9h; arquivos em
  `~/workspace/your_files/nz-lemo-prototipo-planetas/` e demo em
  `~/workspace/your_files/lemo-teste/styles/flat-space-explainer/`.
- **Estado:** só flat-space-explainer usado de verdade; ~98 estilos sem
  uso. **A lista nominal completa não está salva localmente** — fica em
  `lemo/styles/<estilo>/demo/` no repo e deve ser varrida no Actions ao
  montar cada lote, registrando o nome exato no registro do dia.
  Varrer por família: explainer 3D, isométrico, data-viz, cartoon.
- **Receita comprovada (Actions):** clone; Node 22; ffmpeg +
  python3-venv; `sh plugin/skills/lemo-opuscar/scripts/setup.sh deps voice`
  (cria `.venv`); `sh tools/fetch.sh instruments vcsl vsco2ce freepats`;
  pular só a checagem de leitura se travar; `WORKERS=4 bash build.sh`
  no demo do estilo; filme em `lemo/styles/<estilo>/<estilo>.mp4`.
  Produção NZ: vertical 1080×1920, tema/voz pt-BR/legenda próprios —
  nunca postar o demo do repo.

### 2.3 artemnovitckii/claude-animation-skills — 16 estilos

- Repo: `artemnovitckii/claude-animation-skills` (minecraft, kurzgesagt,
  graph, stick-figure etc.). Cada estilo precisa de spec/roteiro
  próprio; **Kurzgesagt funcionou** (teste vertical com texto pt-BR);
  os outros 15 não produziram vídeo no lote (vox timeout) e aguardam
  spec individual. Nunca usar marca/personagem de jogo (ex.: Minecraft
  só como mecânica voxel original, sem IP).
- Uso ideal: explainer ciência (kurzgesagt-like com identidade NZ),
  data-viz (graph) só com ação/história — tipográfico puro reprova.

### 2.4 doorlessai/explainer-video — 132 templates Three.js/Canvas

- Repo: `doorlessai/explainer-video`, **MIT**, custo zero.
  **Exclusões:** TTS/edge-tts e parceiro pago OpenSpeaker, logos/marcas/
  personagens e assets de terceiros; ACE Music fora até validar licença.
- **Exemplo:** protótipo mel (`~/workspace/your_files/nz-explainer-prototipo/nz-explainer-mel-final.mp4`,
  workflow em `.../render-workflow.yml`) — prova técnica apenas;
  Nicolas: "Muito simples esse video". **Não é referência de qualidade
  e não postar.** Só entra enriquecido no padrão upgrade máximo
  (cenas variadas, parallax, luz/atmosfera, elemento articulado).
- Receita: cena NZ original HTML/canvas com `window.seekTo(t)`/`READY`;
  `node core/render/render-video.mjs cena.html --aspect 9:16 --fps 60 --out out.mp4 --poster capa.png`.

### 2.5 Outros motores testados/observados

| Motor | Repo | Licença | Estado / exemplo | Uso |
|---|---|---|---|---|
| Rigby2D | (teste 2026-12-23) | MIT/Apache-2.0 | Smoke test passou: autorig + wave 540×960, membros presos ao tronco; `~/workspace/your_files/nz-teste-rigby2d-wave-2026-12-23.mp4` | Observar: candidato a rig de personagem recorrente com arte NZ em camadas; retestar 1080×1920/60fps |
| video-ci-gates | (teste 2026-12-23) | MIT | Gate mecânico pegou congelado/BT.709/texto invadindo; não pega anatomia | Só QA mecânico complementar, nunca substitui QA visual |
| reel-skills shape-morph | `satyaxbt/reel-skills` | MIT | Polvo limpo mas cena única simples; render caro | Fora da rotação como está |
| muse-animated-shorts | `rezabz/muse-animated-shorts` | MIT (Remotion grátis indivíduo/pequena empresa; Piper varia) | Skill auditada/instalada em `~/workspace/custom-skills/muse-animated-shorts/`; modelo chibi em código próprio rejeitado ("Tá uma bosta") | Não imitar em código próprio; re-auditar antes de atualizar |
| HyperFrames + GSAP | `heygen-com/hyperframes` | conferir (rotas pagas HeyGen/ElevenLabs fora) | Base do corpo-por-dentro; testes smoke sem artifact em alguns motores | Infra de render HTML/canvas quando o estilo pedir |
| Manim / Remotion / MotionCanvas | vários | MIT/Apache (Remotion licença própria) | Lições incorporadas como primitivas NZ (stroke/morph/diagram, timeline/spring) | Primitiva, nunca estilo; diagrama puro reprova |
| painted-animation / roblox-reels | skills.sh | MIT | Testáveis; evitar Clawd e marca Roblox | Só mecânica original |
| BB-Video (47–49 estilos), art-motion (35), papercut-explainer (24 cenários), ReelMimic, reel-ciencia-3d | vários | MIT (auditar assets/Remotion) | Observação registrada 2026-12-23, sem piloto aprovado | Candidatos a piloto fora da cadência + QA + olho do Nicolas |
| Wan/WanGP, Pocket TTS | notebook RTX 5050 | — | **Rejeitados por Nicolas** para Nick/vozes (deformação, lento cena a cena; vozes piores que nuvem) | Só testes futuros/live; fora da rota principal |

**Descartados (não usar):** town-story-engine (pago/licença confusa/IP
Roblox), openshorts/clips-studio, ACE Music (licença não validada),
Edge TTS em produção monetizada, XTTS-v2/F5-TTS/Wav2Lip/MusicGen/
rembg RMBG (licença), Aureon-TTS-PTBR (CC BY-NC), Wan pago, FramePack,
kinetic type/whiteboard/cards/stickman neon (simples/tipográfico).

---

## 3. Estilos e motores originais NZ (código próprio)

### 3.1 NZ Engine (motor da casa)

- Caminho: `~/workspace/nz-engine/` (`nzengine/`, `examples/`, `docs/`,
  `qa-agent/`, `sfx/`). Pillow + ffmpeg, 100% original; licenças das
  ferramentas em `~/workspace/nz-engine/docs/LICENCAS.md`
  (Python PSF, Pillow HPND, NumPy BSD-3, ffmpeg LGPL/GPL via CLI,
  Noto Sans OFL 1.1).
- **Exemplos aprovados:** Lumi remaster v4 ("está muito boa") —
  `~/workspace/your_files/nz-engine-lumi-remaster-v4.mp4`, script
  `~/workspace/nz-engine/examples/render_lumi_v4.py`; padrão v7 Lumi
  ("Agora ficou bom, mantém esse padrão"). Lumi encerrada no Ep.12
  (2026-12-26); mundo da vila/explorador **só** da Lumi, nunca reusar
  em curiosidades.
- Regra: motor próprio **não** substitui imitar estilo de repo
  (2026-12-26); vale onde já é padrão aprovado (Lumi/Bia/zumbi) ou
  falha real registrada do Actions.

### 3.2 Estilos autorais NZ-O01…O14

- Caminho: `~/workspace/nz-engine/styles-originais/`
  (`catalogo.json`, `estilos.py`, `primitivas.py`, `render_demos.py`,
  `demos/`, `manifest.json`, `qa.json`). Código próprio PIL+numpy+ffmpeg.
- Demos renderizadas (540×960, 3s, mudas, **não postadas**): O01–O04.
  O05–O14 definidos; só entram após demo aprovada por Nicolas.

| ID | Estilo | Uso ideal | Demo |
|---|---|---|---|
| NZ-O01 | Papel-Maré (papel recortado, borda rasgada, sombra entre planos) | natureza, oceanos, viagem, história | ✅ |
| NZ-O02 | Vitral Respirante (vidro+chumbo, cáusticas) | história, arte, luz, mitos | ✅ |
| NZ-O03 | Argila Cinematográfica (stop-motion 12fps, digital) | corpo, animais, comida, hábitos | ✅ |
| NZ-O04 | Neon de Chuva (reflexo asfalto molhado, bokeh) | tecnologia, cidade, futuro, mistério | ✅ |
| NZ-O05 | Bordado Vivo (agulha costura ao vivo) | história, natureza, mapas antigos | catálogo |
| NZ-O06 | Areia e Luz (areia retroiluminada) | tempo, deserto, evolução, ciclos | catálogo |
| NZ-O07 | Blueprint Vivo (projeto cotado que se constrói) | tecnologia, engenharia, espaço | catálogo |
| NZ-O08 | Aquarela Submersa (pigmento em água) | oceanos, emoções, clima, sonhos | catálogo |
| NZ-O09 | Xilogravura em Movimento | folclore, história, natureza bruta | catálogo |
| NZ-O10 | Geodo Prismático (cristais refratam feixe) | geologia, óptica, química, espaço | catálogo |
| NZ-O11 | Sombra Dourada (silhuetas articuladas) | mitos, fábulas, teatro, astronomia | catálogo |
| NZ-O12 | Microscópio Bioluminescente | biologia, corpo, oceanos profundos | catálogo |
| NZ-O13 | Nanquim Cinematográfico (1 acento vermelho) | filosofia, natureza, mistério | catálogo |
| NZ-O14 | Cerâmica Esmaltada (craquelado, highlight) | arte, materiais, comida, casa | catálogo |

### 3.3 Packs genéricos 3D + catálogo paramétrico 648

- Caminho: `~/workspace/nz-engine/styles/` (`presets/*.json`,
  `catalog.json` com 648 combinações, `nzstyles/`, `demos/`,
  `LICENCA-E-USO.md`). 100% original NZ; proibido adicionar
  marca/personagem de jogo; QA bloqueia termos de marca.
- **12 famílias × 54 variantes:** voxel-blocado, avatar-blocado,
  diorama-isometrico, lowpoly-retro, lowpoly-suave, clay-render,
  papel-3d, brinquedo-brilhante, miniatura, holograma, wireframe-neon,
  isometrico-flat (família × material × luz, câmera/paleta girando).
- **4 packs com preset+demo:** voxel-blocado (construção/mapas),
  avatar-blocado (apresentador/gestos), diorama-isometrico
  (rotina/casa/hábitos), lowpoly-retro (aventura/nostalgia genérica).
- Uso: rotação visual e prototipagem rápida; não substitui os motores
  favoritos aprovados nem vira clone de estilo de repo.

### 3.4 QA e pipeline (transversal)

- QA agente: `~/workspace/nz-engine/qa-agent/` (relatórios em
  `qa-agent/reports/`, ex.: `nick-ep1-v6-qa/qa-report.md`).
- Finalização: `~/workspace/nz-engine/build/teste-skills-2026-12-23/finalizar/`
  (`finalizar.py` ducking + loudnorm −14 LUFS + capa; `voz.py`).
- Voz padrão curiosidades: Voz C sistema pt-BR `avocado_v2 vdc_2561`
  speed 110; Bia `vdc_11859`; Nick/Mira vozes de nuvem distintas.
  Pocket TTS rejeitado; Kokoro/Piper/Edge fora do padrão aprovado.
- SFX: `~/workspace/nz-engine/sfx/` (fluxo CC0; nenhum asset adotado
  sem licença conferida).

---

## 4. Melhores motores/exemplos — recomendação

1. **toon-pov** — melhor atuação/personagem recorrente comprovada;
   barra 1890; rota do Nick. Prioridade máxima para igualar Gabriel
   (rig articulado + ficha fixa + HUD/legenda na edição).
2. **toonshorts roundfolk** — melhor animal/X_VS_Y; render lento exige
   véspera. Os outros 16 estilos do repo são reserva testável.
3. **corpo-por-dentro** — melhor SE_VOCE corpo; 60fps reais, progresso
   contável de tempo.
4. **lemo-opuscar flat-space-explainer** — melhor explainer ciência;
   98 estilos ainda por varrer são o maior estoque de novidade.
5. **deenukhan 39** — maior variedade pronta com catálogo visual;
   bug pixel v2 é referência; fila de 27 não usados acima.
6. **cartoon-3d** — visual forte, custo de render alto: especial.
7. **animate cut-paper / sprite-stacking** — ocasionais, com atuação/
   sujeito grande obrigatórios.
8. **NZ-O01…O04** — demos próprias prontas para aprovação de Nicolas;
   O05–O14 aguardam demo. **648 paramétricos** para variação rápida.
9. **Explainer 132** — só enriquecido; protótipo mel não é referência.

**Lacunas honestas:** lista nominal dos 99 lemo e dos 16 artemnovitckii
não está salva localmente (varrer no Actions); licença deenukhan
reconferir no LICENSE; nenhum candidato novo (BB-Video, art-motion
etc.) tem qualidade comprovada sem piloto + QA + olho do Nicolas.

---

## 5. Revisão do PR #1 — NZ Animation Lab

- PR: https://github.com/Nickgames09/nz-animation-render/pull/1
  (branch `nz-animation-lab`, draft, aberto; revisão feita em
  2026-12-28, sem comentário e sem merge).
- **Conteúdo:** 2 arquivos novos, +60 linhas, zero alteração em
  produção: `.github/workflows/nz-lab-motion.yml` (render determinístico
  frame a frame, 300 frames, 1080×1920, 30fps, 10s, H.264 faststart +
  contact sheet, QA técnico de dimensões/fps/duração, artifact
  `nz-lab-motion-study`, permissão mínima `contents: read`) e
  `nz-animation-lab/prototype.html` (SVG articulado: herói único com
  capa, braço→antebraço aninhados, cabeça/bob, contorno escuro,
  identidade NZ plausível, sem copiar Gabriel).
- **Veredito: aprovado como experimento isolado; NÃO mergear ainda;
  NÃO é qualidade Gabriel.** Pontos fortes: isolamento exemplar,
  determinismo frame a frame (técnica certa para rig de recorte),
  contact sheet + QA técnico. Limites: um personagem só, sem pernas/
  outro braço/blink/expressões/Mira/slime/figurantes/HUD/legenda,
  fundo estático, atuação = 4 rotações em loop; risco de dobra
  exagerada do antebraço (−85° somados) e deformação da capa em skew;
  QA só técnico; actions sem pin por SHA; HTML minificado em 1 linha.
- **Próximos passos sugeridos ao Codex (PRs pequenos):** 1) formatar
  HTML legível; 2) rig completo Nick+Mira (pernas, dois braços, blink,
  expressões) + figurantes dessaturados; 3) cena com slime no chão/
  contato e golpe com grip; 4) HUD/legenda na edição; 5) QA visual no
  workflow. Merge só com QA aprovado + ok do Nicolas.
- Atualização do Nicolas (2026-12-28 15:05): primeiro protótipo
  articulado renderizado com sucesso e inventário automático do repo
  executado pelo ChatGPT/Codex; V7 pode ser modificada/substituída;
  objetivo segue alcançar/superar Gabriel com identidade original,
  trabalhando com todos os 100+ estilos, ferramentas gratuitas/open
  source. Este catálogo é a parte da Geo; documentação no GitHub só
  com autorização específica (não feita aqui).

---

## 6. Caminhos rápidos para o Codex

- Repo de render: `Nickgames09/nz-animation-render`
  (https://github.com/Nickgames09/nz-animation-render), branch de
  desenvolvimento `nz-animation-lab`, PR #1 acima.
- Skill NZ: `~/workspace/custom-skills/nz_anims_animation/SKILL.md`
- Memória de produção/licenças: `~/memory/topics/nz-anims-production.md`
  e `~/memory/topics/nz-anims.md`
- Fila de estilos: `~/workspace/goals/3-anima-es-por-dia-na-nz-anims/hidden_files/estilos-catalogo-fila-2026-12-22.md`
- Testes 2026-12-23: `hidden_files/teste-skills-2026-12-23.md`,
  `teste-repos-2026-12-23.md`, `teste-claude-shorts-sprite-2026-12-23.md`,
  `pesquisa-skills-2026-12-23.md` (mesma pasta)
- Engine/QA/estilos próprios: `~/workspace/nz-engine/`
  (`qa-agent/`, `styles/`, `styles-originais/`, `docs/LICENCAS.md`)
- Barras aprovadas: `~/workspace/your_files/nz-teste-toon-pov-2026-12-23.mp4`,
  `nz-teste-toonshorts-2026-12-23.mp4`,
  `nz-teste-corpo-por-dentro-agulha-2026-12-23.mp4`,
  `nz-teste-animate-2026-12-23.mp4`, `nz-teste-cartoon-3d-2026-12-23.mp4`,
  `nz-teste-sprite-stacking-2026-12-23.mp4`
