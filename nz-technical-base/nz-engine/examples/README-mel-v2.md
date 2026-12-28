# Mel v2 — assinatura visual original NZ: **Lume Pintado NZ**

Estilo cinematográfico **próprio da NZ animações**, definido e criado para o
protótipo Mel v2 (`render_mel_v2.py`). Por decisão do Nicolas, ele fica
**fora de todos os catálogos/templates de estilo** (voxel, low-poly, diorama
isométrico, flat explainer, presets de terceiros etc.): não é derivado de
nenhum deles — é a assinatura visual original da NZ para vídeos de
curiosidade, reutilizável nos próximos temas trocando cenário/paleta, nunca
a gramática abaixo.

## A assinatura (o que torna um frame reconhecível como NZ)

1. **Palco teatral em profundidade** — cada cena é um palco pintado em
   5–7 planos reais (fundo → silhuetas → arquitetura → chão → herói →
   primeiro plano desfocado), com parallax por profundidade e DOF nas
   bordas. Nada de fundo chapado com elementos colados.
2. **Pincelada visível + grão** — toda superfície (céu, pedra, areia,
   cerâmica, favo) recebe textura de pincel com variação de tom, e o frame
   final leva grão de filme sutil + vinheta. Sem cor sólida digital.
3. **Luz dourada volumétrica contra sombra colorida** — a fonte de luz da
   cena (tocha, sol, lua, mel brilhando) emite raios e halo; as sombras
   são roxas/azuis/marrons saturadas, nunca preto chapado. O mel é sempre
   matéria luminosa: escorre brilhando, reflete, sela, protege.
4. **Favo como arquitetura** — o favo não é enfeite: é parede, chão,
   arco, teto e moldura da cena, com células cheias/vazias e brilho úmido.
5. **Mascote articulado e vivo** — personagem felpudo desenhado por frame
   com juntas de verdade (asas translúcidas com veios batendo, 6 pernas
   articuladas, antenas segmentadas balançando, piscada, olhar, boca por
   expressão, poses de apresentação). Nunca sprite estático deslizando.
6. **Câmera cinematográfica contínua** — cada cena tem um movimento
   próprio (push-in, travelling, dolly macro, arco orbital, crane,
   tilt-up, pull-out) com zoom/pan proporcionais à profundidade; os cortes
   são transições motivadas: **whip** (velocidade), **morph** (matéria
   virando matéria) e **match** (íris dourada a partir do pote).
7. **Legenda limpa NZ** — bold branco direto sobre a cena, sem caixa nem
   sombra pesada (só halo suave de leitura), 2–3 palavras por vez,
   palavra atual/palavra-chave em dourado `#ffd76a`.

## Paleta-base

Dourado de mel (`#f7b733`/`#ffd76a`) + âmbar (`#e8930c`) como luz;
sombras em violeta-noite (`#241640`/`#4a2a5e`), teal profundo
(`#14586b`) e marrom cerâmica (`#6b4423`). Cada cena pode puxar a paleta
para o seu mundo (tumba, Egito, prado, noite), mantendo o contraste
luz-dourada × sombra-colorida.

## O que NÃO é Lume Pintado NZ

- Forma flat de cor sólida com contorno fino (o v1 reprovado).
- Preset de catálogo (voxel/blocado/low-poly/diorama/catalogo-3d) ou
  template de explainer genérico.
- Fundo repetido entre cenas, personagem estático, câmera parada,
  corte seco sem transição, legenda com caixa.

## Implementação

`render_mel_v2.py` — placas pintadas por cena em camadas com overscan
(`build/mel_v2/plates/`), composição por profundidade, dinâmicos por
frame (abelha, chamas, gota, micróbios, escudo, selo em morph, contador),
partículas por cena, legendas/timings e áudio reaproveitados de
`examples/mel.json` + mix existente (loudnorm −14 LUFS). 1080×1920,
60 fps, ~28,9 s. Saída: `~/workspace/your_files/nz-engine-prototipo-mel-v2.mp4`
(+ capa e contact sheet). Protótipo interno — não postado.

## Lições dos testes Actions (2026-12-19) incorporadas/registradas

Artefatos inspecionados em `~/workspace/browser_downloads/node-session-a98ecc4a-…/`
(só saídas, sem relatórios/código). HyperFrames, Motion Canvas e
GiveMotion **sem artefato** — não usados nem presumidos.

- **Manim / Remotion**: renderizam (720p30 nos testes), mas o visual é
  vetor flat de explainer — incompatível com o Lume Pintado NZ; ficam
  como referência de pipeline (ex.: cache de arquivos parciais do Manim),
  não de estilo. O v2 já usa o equivalente próprio: placas em cache +
  render em chunks paralelos.
- **Shotlist/QA e QA-pipeline**: artefatos são vídeos dummy 720p30 —
  provam o encanamento, não qualidade. Lição aplicada: QA do v2 é visual
  de verdade (contact sheets de cenas e de transições, frame a frame nos
  stills) + verificação de loudness no arquivo final, não só "gerou mp4".
  Atenção: o dummy-loudnorm saiu a 96 kHz — o v2 força `aresample=48000`
  após o loudnorm.
- **Edge TTS**: vozes pt-BR gratuitas (Antonio/Francisca/Thalita) com SRT
  por frase — útil como fonte de timing de frase em vídeos futuros; não
  substitui o alinhamento palavra a palavra das legendas NZ.
- **Kokoro**: vozes pt (pf_dora, pm_alex, pm_santa) em WAV 24 kHz mono —
  candidatas a narração local gratuita; exigiriam upsample/mix e teste
  de naturalidade antes de entrar na rotina. Áudio do v2 foi reaproveitado
  do v1 por decisão do protótipo, então nenhuma troca de voz aqui.
- **WhisperX**: artefato traz só o mp3 de referência, sem transcrição —
  alinhamento forçado **não comprovado** por esse teste; não depender dele
  sem novo teste com saída de palavras.

### Correção conforme relatório completo (`docs/LICOES-ACTIONS-2026-12-19.md`)

Os 7 artefatos são **smoke tests horizontais 720p30** — provam que a
ferramenta roda, não qualidade NZ. Aplicado ao mel v2, como reimplementação
original (sem copiar código/arte de terceiros):

- `stroke_reveal` (escudo ácido se desenhando por comprimento de arco;
  linha do tempo "3.000 anos"), `morph` (transições + selo de cera) e
  `diagram_build` (nós da linha do tempo em stagger; medidor de água).
- Timeline com `interpolate`+clamp e `spring` original com overshoot
  controlado (rótulo do escudo, nós, selo NZ).
- QA endurecido pós-encode em `qa_and_manifest()`: formato vertical,
  60 fps, duração exata (`apad/atrim`), áudio 48 kHz estéreo, loudness
  −14 ±0,5 LUFS e TP ≤ −1,5 medidos no arquivo final, legenda com
  cobertura total e zero sobreposição.
- **Contrato de artefato**: `build/mel_v2/manifest.json` + `qa.json`
  (ferramenta, comando, seed, hashes sha256, asserções pass/fail).
- **Voz**: Edge TTS **fora de produção** (sem concessão comercial pública
  da rota Read Aloud; Francisca≈Thalita é a mesma voz). Kokoro é o
  candidato: **A/B futuro** com o mesmo roteiro do mel/Lumi, normalizado
  −14 LUFS e ouvido do Nicolas antes de qualquer troca — o v2 mantém o
  mix existente. WhisperX não provou alinhamento (só mp3 de referência).
