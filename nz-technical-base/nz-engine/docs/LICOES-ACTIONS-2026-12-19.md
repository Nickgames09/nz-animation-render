# Lições dos artefatos Actions — 2026-12-19

Análise dos 7 zips baixados de `~/workspace/browser_downloads/node-session-a98ecc4a-42f0-493e-a021-c78891241400/`
(extraídos em `/tmp/nz-actions/`): manim, remotion, shotlist-qa, qa-pipeline,
tts-edge, tts-kokoro, whisperx. QA feito com ffprobe/ffmpeg (formato,
loudness EBU R128, movimento frame a frame, contact sheets) e análise de
áudio (RMS/pico/silêncio/pitch/centroide/correlação entre arquivos).

**Veredito geral:** são *smoke tests* ("a ferramenta roda no Actions e gera
arquivo"), **não** provas de qualidade NZ. Nenhum vídeo é vertical, nenhum
tem 60 fps, nenhum tem cena/personagem/legenda NZ, e **nenhum zip traz
relatório, log, código-fonte, versão ou tempo de render** — só mídia. O valor
real está em 4 primitivas de pipeline (stroke/morph do Manim, timeline do
Remotion, loudnorm medido, TTS local Kokoro) e em 3 lições negativas
(artefato sem manifesto, dummy que passa como "QA", voz boa sem licença
comercial clara). Nada aqui substitui o NZ Engine nem entra em rotação sem
protótipo aprovado pelo Nicolas.

## Inventário e QA medido

| Artefato | Conteúdo real | Medido | Veredito |
|---|---|---|---|
| manim-test | `Test.mp4` + 3 parciais + SVG de glifos | 1280×720, 30 fps, 3,5 s, **sem áudio**; texto "Manim OK" em write-on + círculo desenhado, depois hold; 24% dos frames estáticos | Rodou; prova stroke-reveal, não qualidade |
| remotion-test | 1 mp4 | 1280×720, 30 fps, 3,0 s, sem áudio; texto estático + bola amarela transladando em velocidade constante | Rodou; prova render por frame, nada além |
| shotlist-qa-test | só `qa/out/dummy.mp4` | 1280×720, 30 fps, 3,0 s, **azul sólido 100% estático** + tom ~440 Hz, −21,8 LUFS | **Não prova shotlist nem QA** — é um dummy |
| qa-pipeline-test | `dummy.mp4` + `dummy-loudnorm.mp4` | Azul sólido estático + tom ~333 Hz; −21,86 → **−14,02 LUFS** (ganho 2,47×), TP −5,49 dB | Loudnorm acertou o alvo; ver defeitos abaixo |
| tts-edge-test | 3 mp3 + 3 srt (Antonio/Francisca/Thalita) | 24 kHz mono, 48 kbps; 11,38 s / 9,60 s / 9,60 s p/ o mesmo texto de 27 palavras | Qualidade técnica limpa; **licença comercial não clara** |
| tts-kokoro-test | 3 wav (pf_dora/pm_alex/pm_santa) | 24 kHz mono PCM, ~4,1 s cada, RMS −26…−27 dBFS, sem clipping | Candidato legal; **sem texto/SRT p/ julgar** |
| whisperx-test | só `referencia.mp3` | 5,62 s, 24 kHz mono | **Alinhamento NÃO provado** — só o áudio de entrada |
| hyperframes / motioncanvas / givemotion | **nenhum zip na pasta** | — | **Ausentes/falharam antes do artefato; sem conclusão** |

## Por ferramenta

### Manim — primitivas boas, estética não é NZ
- O que o artefato prova: write-on de texto e desenho de traço (círculo por
  comprimento de arco), render em **segmentos parciais com cache por hash**
  (1,0 + 2,0 + 0,5 s) e cache de glifos SVG. É exatamente a gramática de
  "diagrama que se constrói" que falta em temas de ciência/matemática.
- O que não prova: fundo preto + linha fina + hold longo reprova no QA
  anti-simples NZ (24% estático, 1 camada, sem atmosfera/personagem).
  Manim como *estilo* seria um retrocesso; como *primitiva dentro do mundo
  pintado NZ* é ganho.
- Licença: MIT (uso comercial livre, vídeos sem atribuição obrigatória);
  **não** usar assets/personagens do 3Blue1Brown (Pi creatures são
  protegidos). Dependências (LaTeX/fontes) precisam de checagem própria se
  um dia rodar como renderizador externo.
- Incorporar (reimplementação original no NZ Engine): `stroke_reveal`
  (path por arc-length com easing), `morph` entre paths com mesmo nº de
  pontos, `diagram_build` (nós/arestas/rótulos entrando em sequência),
  cache de cena por hash da spec+assets (re-render parcial). Usos: molécula/
  favo se desenhando no mel, medidor de pH, pegadas ciano se revelando na
  Lumi, NZ-O07 Blueprint Vivo, NZ-O12 Microscópio.

### Remotion — timeline é a lição; dependência é o risco
- O artefato é mínimo (bola em velocidade constante, sem easing visível,
  sem áudio/legenda): prova só que o Chromium renderiza no Actions.
- A mecânica que vale copiar como *conceito* (já parcialmente no NZ Engine):
  frame como função pura do tempo, `interpolate` com clamp de extrapolação,
  springs parametrizados, sequências com offset. Implementar um solver de
  spring original + trilhas de timeline na spec v2 (entrada/saída de
  elementos e legenda com overshoot controlado).
- Licença: source-available, grátis p/ indivíduo e equipes de até 3 pessoas
  (uso comercial incluído), pago acima disso. Hoje caberia, mas cria teto e
  dependência de Chromium pesado — **não virar núcleo**; no máximo
  renderizador opcional no Actions p/ um formato específico, com a spec NZ
  continuando a fonte da verdade.

### Shotlist-QA — lição negativa (a mais importante do lote)
- O zip contém apenas um dummy azul estático com tom. Não há shotlist,
  relatório de QA, asserção nem plano vertical. Se esse artefato fosse
  aceito como "QA passou", o QA estaria mentindo: pelo QA atual do NZ
  Engine ele reprova em cena parada (100%), camadas, câmera e formato.
- Lição concreta p/ v2: **contrato de artefato** — todo teste no Actions
  deve entregar `manifest.json` (ferramenta, versão, commit, comando, seed,
  tempo de render, hash dos arquivos) + `qa.json` com asserções nomeadas e
  resultado pass/fail; artefato sem manifesto = teste inconclusivo, nunca
  "ok". Dummy só vale rotulado como dummy de pipeline.
- A ideia de shotlist continua válida como mecânica (biblioteca de planos
  nomeados escolhidos por linha do roteiro), mas a biblioteca deve ser
  **original NZ** (hero reveal, diagram build, comparação de escala, macro,
  decisão freeze…), cada plano declarando propósito/câmera/transição/QA na
  spec — sem copiar os 34 planos de terceiros. Licença do shotlist é MIT,
  mas ele roda sobre Remotion (licença acima) e logos/assets de exemplos
  têm donos próprios.

### QA-pipeline / loudnorm — acertou o alvo, com 3 defeitos
- Medido: −21,86 → −14,02 LUFS, TP −5,49 dB. O alvo NZ (−14 LUFS) é
  atingível no Actions com ffmpeg puro, custo zero — confirma a rota atual.
- Defeitos a não repetir: (1) saída **mono 96 kHz** (o loudnorm faz
  upsample interno e ninguém fez `aresample` de volta p/ 48 kHz);
  (2) duração 4,0 → 4,1 s no container (sem `apad/atrim` p/ duração exata);
  (3) TP −5,49 dB desperdiça headroom (teto NZ é −1,5 dB) e não há
  relatório da medição p/ saber se foi 1 ou 2 passadas.
- Incorporar: fixture de regressão no QA v2 (tom conhecido → loudnorm
  2 passadas → assert LUFS ±0,5, TP ≤ −1,5, 48 kHz, estéreo, duração
  exata) + verificação pós-encode sempre, nunca confiar no filtro.

### TTS Edge — tecnicamente bom, juridicamente fora
- Medido: sem clipping, pico −3,5 dBFS, RMS −19,1 dBFS (Francisca/Thalita)
  e −21,2 dBFS (Antonio); silêncio de cabeça ~0,17 s e cauda ~0,83 s
  (aparar sempre). Ritmo: Antonio ~156 ppm na fala; Francisca/Thalita
  ~189 ppm — rápido demais p/ narração NZ sem `atempo`/rate menor.
- **Francisca e Thalita são praticamente a mesma renderização**
  (correlação 0,9986, mesma duração/SRT/métricas): não são duas opções de
  voz, é uma só com dois nomes. Não contar como variedade.
- SRT é por frase (3 cues), com sobreposição de 50 ms entre cues e texto
  **sem acentos** ("Ola", "narracao") — risco de pronúncia e inútil p/
  legenda palavra a palavra sem pós-alinhamento.
- Licença: a biblioteca `edge-tts` é LGPL/MIT, mas ela acessa o serviço
  Read Aloud do Edge; **não há concessão pública da Microsoft p/ uso
  comercial/monetizado** dessa rota (a rota comercial documentada é o Azure
  AI Speech, pago). Pela regra "nada pago" + segurança de monetização:
  **não adotar p/ produção NZ**, no máximo referência interna de timing.
  Qualidade percebida não foi julgada de ouvido nesta análise — só métricas.

### TTS Kokoro — o candidato certo, ainda sem prova completa
- Medido: WAV PCM 24 kHz mono, ~4,1 s nas 3 vozes pt-BR, RMS −26…−27 dBFS
  (7–8 dB mais baixo que o Edge — normalizar antes de comparar de ouvido),
  pico −6,6…−8,6 dBFS, cabeça ~0,21 s/cauda ~0,25 s (mais justas que o
  Edge), pitch mediano pf_dora ~182 Hz, pm_alex ~137 Hz, pm_santa ~140 Hz,
  waveforms distintas (vozes de verdade diferentes).
- Falta no artefato: texto falado, SRT/timings e qualquer relatório — não
  dá p/ julgar inteligibilidade, pronúncia de nomes/números nem ritmo.
  Vozes não-inglesas do Kokoro não têm QA completo upstream: testar antes
  de postar, sempre.
- Licença: pesos Apache-2.0 (uso comercial permitido, manter avisos/NOTICE);
  conferir o front-end usado no Actions (ex.: espeak-ng é GPL — como
  subprocesso é o padrão seguro; misaki/lexicons têm licenças próprias).
  É a única rota de voz do lote que é local, grátis **e** comercialmente
  limpa.
- Próximo passo obrigatório: A/B com o **mesmo roteiro** de 30 s do mel e
  da Lumi nas 3 vozes, loudnorm −14 LUFS, teste cego do Nicolas, checagem
  de números ("3.000 anos"), nomes e pausa dramática. Só então trocar a voz
  da rotina; até lá manter a voz atual do ambiente.

### WhisperX — não testado de fato
- O zip traz só o áudio de referência (5,62 s); sem transcrição, JSON ou
  word timings, **o alinhamento forçado não foi demonstrado**.
- A mecânica continua sendo a certa p/ legenda palavra a palavra e
  lipsync: alinhar o roteiro conhecido ao áudio (não transcrever do zero).
  Licença do código BSD-2-Clause; modelos têm termos próprios (Whisper MIT;
  modelo wav2vec2 pt a verificar; diarização pyannote tem acordo/CC-BY —
  **não precisamos de diarização**, pular essa parte).
- Incorporar como conceito no QA v2: métrica de deriva de legenda
  (mediana/p95 em ms entre palavra falada e palavra exibida) e cobertura
  (toda palavra do roteiro com timing). Rota preferida continua
  faster-whisper com word timestamps sobre roteiro conhecido; WhisperX só
  se a deriva reprovar.

### HyperFrames / Motion Canvas / givemotion — ausentes
- **Nenhum artefato dos três existe na pasta analisada** (só os 7 zips
  listados). Não há como afirmar sucesso, falha de render ou qualidade —
  apenas que não entregaram artefato nesta rodada. As licenças registradas
  na pesquisa de 2026-12-19 (HyperFrames Apache-2.0, givemotion MIT,
  Motion Canvas MIT) seguem **não verificadas por artefato**.
- Reexecutar com o contrato de artefato acima e um teste real (vertical
  1080×1920, 60 fps, ≥6 cenas, legenda limpa) antes de qualquer conclusão;
  smoke horizontal de 3 s não decide nada, como este lote mostrou.

## Comparação com o padrão NZ atual

Nenhum artefato chega perto do protótipo mel v1/v2 ou da Lumi v2
(1080×1920, 60 fps, 6–7 cenas, parallax, personagem articulado, −14 LUFS):
todos são 720p/30 fps horizontais de 3–4 s ou áudios isolados. A comparação
justa é de **primitivas**: Manim ganha em construção de diagrama, Remotion
em ergonomia de timeline, Kokoro em voz local licenciada, loudnorm confirma
a rota de áudio atual. Em visual, personagem, atmosfera e formato, o NZ
Engine continua sendo a referência — os testes não trazem nada p/ copiar
de arte/estilo (e não se deve copiar código/arte de terceiros; só mecânicas
reimplementadas, como já é a regra em `docs/LICOES.md`).

## Recomendações priorizadas p/ NZ Engine v2

### P0 — antes do próximo lote
1. **Contrato de artefato Actions**: `manifest.json` + `qa.json` obrigatórios;
   sem manifesto = inconclusivo. Teste "de verdade" = vertical 1080×1920,
   60 fps, ≥6 cenas, câmera em movimento, legenda limpa, −14 LUFS;
   smoke test rotulado como smoke.
2. **Decisão de voz via Kokoro A/B** (mesmo roteiro mel+Lumi, normalizado,
   ouvido do Nicolas). Edge fora da produção por licença; não gastar mais
   tempo comparando Francisca×Thalita (são a mesma voz).
3. **QA de áudio endurecido**: assert pós-encode de LUFS/TP/48 kHz/estéreo/
   duração exata; aparar cabeça/cauda de TTS; SRT sem sobreposição e com
   acentos; timing por palavra (TTS boundaries ou alinhamento), nunca só
   por frase.

### P1 — primitivas novas originais
4. `stroke_reveal` + `morph` + `diagram_build` (lição Manim) dentro dos
   mundos pintados NZ; cache de cena por hash (lição dos parciais), com
   poda de artefatos.
5. Trilhas de timeline + spring original com clamp (lição Remotion) p/
   entradas/saídas e pop de legenda; biblioteca de planos **original NZ**
   declarada na spec (lição shotlist, sem copiar planos).
6. Métrica de deriva de legenda/lipsync (lição WhisperX) no QA, com
   roteiro conhecido como fonte da verdade.

### P2 — opcionais, sem pressa
7. Manim como renderizador externo no Actions só p/ insert de ciência/
   matemática se a primitiva interna não bastar (MIT, sem assets 3b1b).
   Remotion só como renderizador opcional, nunca núcleo (teto de licença).
8. Reexecutar HyperFrames/Motion Canvas/givemotion com teste real e
   contrato de artefato; até lá, fora de qualquer decisão.

## Aplicação direta: mel, Lumi v2 e estilos originais

- **Mel (Lume Pintado)**: favo/molécula/escudo se desenhando por
  `stroke_reveal`, medidor de pH e linha do tempo "3.000 anos" por
  `diagram_build`, morph gota→pote→selo; voz Kokoro testada no roteiro
  real (números e "Egito" são o teste de pronúncia); legenda por palavra
  com deriva medida.
- **Lumi v2 (Noite de Veludo)**: pegadas ciano reveladas por traço na neve,
  morph da sombra de chapéu (translúcida, nunca sólida), luz da lanterna
  como morph de halo âmbar×ciano, freeze de decisão com spring que acalma;
  voz consistente episódio a episódio (mesma voz Kokoro + seed/rate fixos
  no manifesto) e lipsync alinhado por palavra. Nada disso muda a
  assinatura visual — só a gramática de movimento.
- **Estilos originais**: NZ-O07 Blueprint Vivo é o herdeiro natural do
  Manim (cotas e explosão de peças por `diagram_build`); NZ-O05 Bordado
  Vivo e NZ-O06 Areia e Luz pedem `stroke_reveal` contínuo; NZ-O02 Vitral
  e NZ-O10 Geodo pedem morph de luz; todos ganham a biblioteca de planos
  original e o QA de deriva/loudness. Nenhum estilo novo deve nascer de
  template dos testes — os artefatos não têm estética aproveitável, só
  mecânica.

## Fontes de licença consultadas (2026-12-19)

- Manim Community (MIT, assets 3b1b protegidos): https://docs.manim.community/en/v0.19.1/index.html
- Remotion (grátis indivíduo/equipe ≤3, comercial incluído): https://www.remotion.dev/docs/license/faq
- Edge TTS (sem concessão comercial pública da rota Read Aloud): https://learn.microsoft.com/en-us/answers/questions/6102333/is-microsoft-edge-tts-permitted-for-commercial-use
- Kokoro-82M (Apache-2.0, vozes pt-BR pf_dora/pm_alex/pm_santa): https://embeddings.au/voice-ai/kokoro/
- WhisperX (BSD-2-Clause; modelos com termos próprios): https://github.com/m-bain/whisperX
- Shotlist (MIT sobre Remotion): https://agentskillshub.top/skill/Liamrjohnston/shotlist/
