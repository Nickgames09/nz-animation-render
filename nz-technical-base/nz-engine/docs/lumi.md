# Lumi v7+ (NZ Engine)

Módulo original, zero custo, só para a mini-série Lumi (20h). Vila noturna,
casas rosa/amarela/verde, explorador de ushanka com rig articulado
(ombro/cotovelo/pulso, quadril/joelho/tornozelo, abas do ushanka, cachecol,
lanterna pendular na **mão esquerda**), pegadas ciano que acendem em
sequência, sombra de chapéu que surge no ato 3.

- `scene.py` — camadas pré-renderizadas (céu/lua, colinas/pinheiros, casas,
  chão/caminho, primeiro plano) compostas com parallax por profundidade.
- `rig.py` — poses, walk cycle com pé plantado, expressões (medo, olhar,
  piscada), visema de boca a partir do envelope da voz (lipsync).
- `camera.py` — 3 atos: push-in aberto → dolly de acompanhamento das
  pegadas → push-in no susto e freeze na decisão; easing + micro handheld.
- `captions.py` — legenda limpa: branco bold, sem caixa/sombra pesada,
  contorno fino, palavra-chave amarela, revelação palavra a palavra.
- `qa.py` — contato (pé no chão + sombra de contato, nunca flutuando),
  continuidade (lanterna na mão esquerda, ordem das casas, pegadas só
  crescem, zoom sem saltos). Gate obrigatório antes de agendar.
- `render.py` — 1080x1920 60fps, áudio estéreo sintetizado original
  (vento decorrelacionado, drone, piano mínimo, passos, sinos das pegadas,
  heartbeat, riser+impacto), ducking sob a voz, loudnorm -14 LUFS/TP-1.

Lições adaptadas de ferramentas 2.5D genéricas (sem copiar código/assets):
camadas por profundidade, easing em todo movimento, ambiente vivo
(estrela/fumaça/vagalume), QA frame a frame.

Protótipo: `examples/lumi_remaster.py` → aprovação do Nicolas; não
substitui episódios publicados nem posta sozinho.
