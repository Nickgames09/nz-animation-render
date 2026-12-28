# Assinatura visual original — Lumi v2

## Nome
**Noite de Veludo NZ** — estilo cinematográfico original e próprio da NZ
animações para a mini-série Lumi. Não é derivado de catálogo de estilos,
template genérico ou referência de terceiro: nasceu da vila, do explorador
de ushanka e da lógica de luz da própria série (2026-12-19, pedido do
Nicolas: fora de todos aqueles estilos etc.).

## Definição (o que torna reconhecível em 1 segundo)
Uma vila teatral pintada à mão sob uma noite azul-veludo profunda, onde só
existem duas luzes com significado: o **âmbar doméstico** (janelas, lampiões
e a lanterna da Lumi = segurança/casa) e o **ciano sobrenatural** (pegadas e
olhos da sombra = o mistério). A Lumi, mascote articulada de ushanka e
cachecol laranja, atravessa essa fronteira entre as duas luzes.

## Pilares
1. **Noite de veludo** — céu índigo profundo com nebulosas suaves, lua
   craterada com halo, montanhas e pinheiros em silhueta azul; nunca preto
   chapado nem pastel lavado.
2. **Casas-cenário únicas** — rosa, amarela e verde, cada uma com silhueta,
   telhado, porta e janelas próprias; madeira com veios/nós, telhas
   escamadas com neve e sincelos, cortinas, guirlanda de luzinhas, fumaça
   viva nas chaminés e luz volumétrica vazando para a neve.
3. **Profundidade teatral** — camadas pintadas (céu → casas → chão →
   primeiro plano desfocado) com parallax real; caminho de pedras em
   perspectiva, cercas, lampiões, pinheiros e boneco de neve no meio-termo.
4. **Lumi articulada, rosto próprio** — mascote simples sem traço anime:
   olhos amendoados com íris/luz, sobrancelhas expressivas, sardas, bochechas
   rosadas; ushanka de pelo com distintivo de estrela, cachecol laranja de
   tricô com cauda ao vento, casaco verde-azulado com cinto/chave/bolsa,
   walk cycle com pés plantados e sombra de contato, lanterna detalhada
   sempre na **mão esquerda**, respiração no frio.
5. **A sombra de chapéu** — figura translúcida azul-noite, bordas macias,
   rim-light ciano e olhos brilhantes; surge na névoa, nunca sólida nem
   caricata.
6. **Câmera cinematográfica em 3 atos** — push-in de abertura, órbita com
   parallax seguindo as pegadas, close moderado de decisão (nunca rosto
   gigante); micro-handheld que acalma no freeze final.
7. **Atmosfera viva** — neve em 3 profundidades, névoa rasteira, fumaça,
   motes ciano subindo das pegadas, brilho de neve, vinheta e grão de filme
   sutil.
8. **Legenda limpa NZ** — bold branca sem caixa, contorno fino, palavra-chave
   amarela, revelação palavra a palavra no terço inferior.

## Paleta-assinatura
- Noite: `#070A26` → `#2C4270` (veludo índigo)
- Neve em sombra: `#42568A` → `#1E2A58`, brilho `#DCE8FA`
- Âmbar doméstico: `#FFC460` / `#F49A3E`
- Ciano do mistério: `#54E0FF`
- Casas: rosa `#E286A0`, amarela `#F2C264`, verde `#7CC490`
- Lumi: casaco `#187078`, cachecol `#F48624`, ushanka `#7A5234`

## Regras
- Exclusiva da Lumi (20h): nunca aplicar a vila/ushanka/pegadas às
  curiosidades ou outras séries — cada uma mantém o seu mundo.
- Nada de catálogo: não copiar estilo, personagem, arte ou texto de
  terceiros; referências externas servem só de mecânica (ritmo, gancho,
  decisão), nunca de visual.
- Simples = reprovado no QA: cena chapada, personagem estático, sem contato
  com o chão ou close exagerado não passa.
- Zero custo: só código próprio NZ Engine + assets originais.

## Implementação
`examples/render_lumi_v2.py` (NZ Engine) — camadas pintadas proceduralmente,
rig articulado, câmera 3 atos, QA de contato/lanterna/zoom/pegadas,
1080x1920 60fps, áudio reutilizado do protótipo a -14 LUFS.
Protótipo v2 para aprovação do Nicolas; não posta nem substitui publicados.

## Lições dos testes Actions (2026-12-19) incorporadas
Artefatos analisados: manim, remotion, shotlist-qa, qa-pipeline, tts-edge,
tts-kokoro, whisperx (hyperframes/motioncanvas/givemotion: sem artefato).
- **Render em chunks + concat** (partial_movie_files do Manim): a v2 já
  renderiza em 4 chunks paralelos e concatena; mantém memória baixa.
- **Reveal com easing** (Create do Manim / interpolação por frame do
  Remotion): pegadas acendem em sequência com pulse, legenda revela palavra
  a palavra com pop elástico, câmera só com easing — nada linear seco.
- **QA automatizado + loudnorm** (qa-pipeline/shotlist): `qa_final()` no
  script confere 1080x1920/60fps/duração via ffprobe e mede LUFS/TP,
  falhando alto fora de -14 LUFS ±1.
- **Timings de legenda do TTS** (SRT do Edge, nível de frase com ~0,1s de
  lead-in): ao regenerar voz, derivar os cues do SRT em vez de chutar
  tempos; Kokoro pt (pf_dora/pm_alex/pm_santa) fica como opção de voz
  futura — a v2 reutiliza o áudio do protótipo, sem troca.
- **WhisperX**: artefato só trouxe o áudio de referência, sem transcrição —
  alinhamento palavra a palavra não comprovado; não depender dele ainda.
