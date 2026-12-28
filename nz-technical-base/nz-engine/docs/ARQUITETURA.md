# NZ Engine v1 — Arquitetura

## Princípio central: filme como dados, render como função pura

O filme inteiro é uma **spec JSON declarativa** (cenas, câmera, elementos com
profundidade, personagem, partículas, narração, legendas, cues de SFX).
O render é `frame(spec, t) -> imagem`, **determinístico**: mesma spec + mesmo
`t` = mesmo frame, em qualquer processo (teste `test_render_deterministico`).
Isso permite render paralelo por frames sem estado compartilhado, seek
instantâneo para QA/contact sheet/capa, e re-render parcial de uma cena.

## Spec (nzengine/spec.py)

- `meta`: título, 1080×1920, fps.
- `scenes[]`: `id`, `duration`, `camera{move, amount, shake}` (**1 movimento
  por plano**, obrigatório), `elements[]` com `depth` (**mínimo 3
  profundidades** — parallax real), `character{pose, expression, look, enter,
  grounded, ground_y}`, `particles{type,count,color,speed,size}`,
  `caption{words[{text,t0,t1,keyword}]}`.
- Validação impõe as regras NZ na entrada: ≥6 cenas, câmera sempre em
  movimento, ≥3 camadas, personagem/elemento `grounded` exige
  `contact_shadow`, legenda ordenada e dentro da cena. Spec inválida não
  renderiza — falha cedo, com mensagem clara.
- `word_timings()` distribui palavras ponderando comprimento + pausa de
  pontuação; `viseme_for()` mapeia a palavra ativa p/ forma de boca.

## Câmera e parallax (nzengine/render.py)

Movimentos: `push_in`, `pull_out`, `pan_left/right`, `tilt_up/down`, `arc`,
com easing in-out e tremor orgânico opcional (soma de senos lentos).
Cada elemento tem `depth` (0=fundo, ~1.3=primeiro plano); a transformação
`P(x,y,depth)`/`S(tamanho,depth)` escala em torno do centro e desloca
proporcional à profundidade — parallax subpixel real entre fundo/meio/frente,
sem crop inteiro nem resize por frame.

## Personagem articulado (nzengine/rig.py)

Abelha exploradora original (cachecol teal = acento NZ), desenhada por
**juntas**: cabeça, tronco, ombro-cotovelo-mão, quadril-joelho-pé, antenas
em 2 segmentos, asas ovais batendo. Poses declarativas (`point`, `wave`,
`shrug`, `celebrate`…) com gesto contínuo; expressões (`surprised`, `wink`,
`determined`…) com sobrancelha/bochecha/piscada suave/olhar direcionado.
**Lipsync**: abertura da boca = envelope RMS da narração (10 ms) × **visema**
da palavra ativa (fechada m/b/p, redonda o/u, larga e/i, aberta a).
Follow-through: antenas e cachecol atrasam em relação ao corpo; respiração,
balanço e squash sutil constantes — personagem nunca congelado.
Contato físico: `grounded` fixa os pés no `ground_y` com sombra de contato.

## Elementos e atmosfera (nzengine/elements.py)

Pintores registrados por `type`: céu com sol/nuvens à deriva, colinas/dunas,
pirâmide, palmeira, coluna com glifos geométricos originais, parede de tumba
com arco e tochas tremulantes, favo hexagonal com onda de luz e mel
escorrendo, pote de vidro (nível ondulando, bolhas, reflexo, rótulo, gota),
gota-mundo microscópica, micróbios articulados que fogem, escudo de bolhas,
medidor (gauge), colmeia no galho, selo de cera que fecha, prateleira com
contador de anos e ciclos sol/lua, título cinético com auto-ajuste, selo NZ,
flores/grama/folhas de primeiro plano. Luz coerente: glow radial cacheado,
rim light, sombra projetada e de contato em tudo que toca o chão.
Partículas determinísticas por hash de índice: pólen, poeira, bolhas,
brilhos — posição é função de (índice, t), sem estado.

## Legenda limpa

Blocos de até 4 palavras no terço inferior, branco bold direto sobre a cena
(sem caixa/sombra pesada), contorno fino, palavra ativa e palavra-chave em
amarelo, pop sutil na troca de palavra, auto-ajuste de largura p/ área segura.

## Grade

Vinheta + **grão estático** anti-banding pré-combinados num único overlay
(grão que cicla tiles causa flicker — lição da v5; aqui é fixo).

## Áudio (nzengine/audio.py)

Tudo sintetizado por código, nenhum sample: trilha original (C–Am–F–G,
arpejo dedilhado, baixo, pad, shaker, bumbo suave) em estéreo com pan
varrendo; SFX originais (whoosh nos cortes, sparkle, pop, plip, thud do
selo, zumbido da abelha, chime do CTA) espacializados; **ducking** pela
envelope da voz; reverb leve decorrelacionado (espaço sem abafar a voz —
voz banda larga, sem filtro walkie-talkie); limitador suave; **loudnorm em
2 passadas** p/ −14 LUFS, TP ≤ −1,5 dB, AAC 48 kHz, faststart.
Narração pt-BR gratuita do ambiente, aparada de silêncio e posicionada por
cena; a mesma envelope alimenta o lipsync.

## Encode

Frames RGB crus via pipe p/ ffmpeg: H.264 High, yuv420p BT.709, CRF 14,
maxrate 24 Mbps, GOP fechado de 2 s sem scene-cut, 60 fps nativos (nunca
duplicar frames). Workers paralelos com ordem preservada (`imap`).

## QA automático (nzengine/qa.py)

Formato/duração vs spec; **cena parada** (janela de 1 s sem movimento);
**fps duplicado** (% de frames idênticos); frames pretos; movimento por cena;
**legenda** (largura do bloco mais largo vs área segura); **contato físico**
(grounded ⇒ sombra, validado na spec + conferência visual); estrutura
(cenas/câmera/camadas por cena); **loudness** medida (LUFS/TP/LRA).
Contact sheet rotulada (tempo + cena) p/ QA frame a frame humano.

## Performance medida (protótipo mel)

~160–380 ms/frame em 1 núcleo conforme a cena (favo/partículas pesam mais);
7 cenas/28,9 s/60 fps ≈ 1.733 frames. Com 4 workers, render completo em
poucos minutos neste ambiente — registrar tempo em cada lote.
Otimizações já aplicadas: gradiente e glow cacheados, grade pré-combinada,
sprites de abdômen por máscara, sem resize por frame. **Cache sempre limitado e quantizado**: glow com raio contínuo sem teto estourou a RAM dos workers no primeiro render (1,2 GB/worker, swap) — raio/alfa quantizados + teto de entradas + teste de regressão.

## Limites honestos da v1

- Formas vetoriais Pillow sem antialiasing total (bordas levemente serrilhadas
  em diagonais; mitigado por grade/grão e movimento contínuo a 60 fps).
- Lipsync é amplitude+visema simples, não fonema a fonema.
- Biblioteca de elementos cobre o tema mel; novos temas pedem novos pintores
  (é o ponto de extensão: registrar em `PAINTERS` e declarar na spec).
- Sem editor visual: a spec é o editor (JSON legível + contact sheet rápida).
