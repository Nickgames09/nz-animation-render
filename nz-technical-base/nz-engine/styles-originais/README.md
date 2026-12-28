# Estilos Originais NZ — expansão além do catálogo 648

Linguagens autorais NZ de qualidade cinematográfica, criadas em código
próprio (sem copiar marcas, personagens, artes ou repos de terceiros).
Diferente do catálogo paramétrico de 648 estilos (`../styles/catalog.json`,
família × material × luz) e dos 4 packs genéricos, aqui **cada estilo é uma
linguagem completa com assinatura reconhecível num único frame** — não um
filtro sobre o mesmo desenho.

## Os 14 estilos

| ID | Estilo | Assinatura (resumo) | Demo |
|---|---|---|---|
| NZ-O01 | Papel-Maré | camadas de papel recortado, borda rasgada, sombra real entre planos | ✅ mp4+png |
| NZ-O02 | Vitral Respirante | arco ogival quebrado NZ, vidro+chumbo, cáusticas e feixes | ✅ mp4+png |
| NZ-O03 | Argila Cinematográfica | stop-motion 12fps, impressão digital, sombra de contato | ✅ mp4+png |
| NZ-O04 | Neon de Chuva | neon duplicado no asfalto molhado, rim light, bokeh | ✅ mp4+png |
| NZ-O05 | Bordado Vivo | cena costurada ponto a ponto, agulha desenha ao vivo | catálogo |
| NZ-O06 | Areia e Luz | desenho em areia retroiluminada, transições sem corte | catálogo |
| NZ-O07 | Blueprint Vivo | projeto cotado que se constrói e explode em peças | catálogo |
| NZ-O08 | Aquarela Submersa | pigmento difundindo em água comanda a cena | catálogo |
| NZ-O09 | Xilogravura em Movimento | talha vibrante, misregistration como assinatura | catálogo |
| NZ-O10 | Geodo Prismático | cristais que refratam um feixe em espectro | catálogo |
| NZ-O11 | Sombra Dourada | silhuetas articuladas contra tela dourada | catálogo |
| NZ-O12 | Microscópio Bioluminescente | campo escuro, organismos translúcidos que brilham | catálogo |
| NZ-O13 | Nanquim Cinematográfico | pincelada vira paisagem, vazio compõe, 1 acento vermelho | catálogo |
| NZ-O14 | Cerâmica Esmaltada | esmalte craquelado, highlight viajante, junta de barro | catálogo |

Detalhe completo (assinatura, paleta hex, câmera, luz, textura, movimento,
temas de uso, o que evitar e QA) em `catalogo.json` (schema
`nz-estilos-originais/1`), gerado por `estilos.py`.

## Demos renderizadas

`demos/NZ-O0{1..4}-*.mp4` — verticais 540×960, 3s, 30fps, mudas (prova de
movimento/qualidade, **não são vídeos de postagem**), + poster `.png` de cada
uma e `demos/contact-sheet.png` com as quatro lado a lado.
Renderizador próprio: `render_demos.py` (PIL + numpy + ffmpeg, determinístico).

Cada demo cumpre o piso cinematográfico NZ: ≥5 planos com parallax, luz com
direção declarada, atmosfera (partículas/poeira/chuva/bokeh), elemento
articulado vivo, câmera em movimento contínuo, contato físico coerente,
grão de filme + vinheta.

## QA anti-simples (vale para os 14)

Simples = reprovado (upgrade geral de 2026-12-18). Antes de qualquer vídeo
nestes estilos entrar na rotação:

1. ≥5 planos de profundidade com parallax mensurável (fundo ≠ frente);
2. luz com direção declarada + sombra/contato coerente (nada flutua);
3. atmosfera presente conforme o estilo;
4. ≥1 elemento articulado vivo (não só câmera mexendo em desenho parado);
5. câmera em movimento contínuo subpixel, sem tranco nem zoom borrado;
6. textura do material visível em frame pausado (não só cor chapada);
7. paleta restrita à do estilo; assinatura reconhecível sem legenda;
8. QA quadro a quadro: sem flicker, sem atravessamento, contato ok;
9. comparar com o melhor aprovado (planetas / bug v2 / v7): se parecer
   simples ao lado, refazer antes de mostrar/agendar;
10. regra específica de cada estilo no campo `evitar` do catálogo
    (ex.: Neon sem reflexo no chão reprova; Argila sem impressão digital
    reprova; Vitral sem cáustica reprova).

Validação automática do catálogo/demos: `python3 qa.py`.

## Rotação e limites

- Nunca repetir estilo em dias seguidos; casar estilo × tema
  (`temas_uso` no catálogo).
- Lumi (20h) continua no padrão v7 próprio, fora desta lista; nenhum estilo
  daqui usa a vila/explorador/expressões da Lumi, e curiosidade nunca repete
  o fundo da Lumi.
- Estilos NZ-O05…O14 estão definidos e prontos para prototipar; só entram na
  rotação depois de demo aprovada pelo Nicolas (protótipo antes de postar).
- Custo zero: só código próprio e ferramentas livres/locais.

## Lições Actions 2026-12-19 incorporadas

Fonte: `../docs/LICOES-ACTIONS-2026-12-19.md`. Só mecânicas
reimplementadas em código próprio (`primitivas.py`) — nenhum código, arte,
template ou estética dos testes; smoke test nunca vira estilo.

| Lição | Incorporação NZ | Onde |
|---|---|---|
| Manim: stroke/morph/diagram | `stroke_reveal` (arc-length), `morph` (paths reamostrados), `diagram_build` (nós/arestas/rótulos) dentro do mundo pintado | NZ-O05/O06 stroke contínuo; NZ-O07 diagram_build; NZ-O02/O10 morph de luz; NZ-O12/O13 stroke |
| Remotion: timeline/spring | `interpolate` com clamp, solver `spring` analítico próprio, trilhas `Track` (frame = função pura do tempo) | todos os estilos; pop de legenda, freeze de decisão |
| Shotlist: planos nomeados | biblioteca **original** `PLANOS_NZ` (hero-reveal, diagram-build, comparacao-escala, macro-textura, decisao-freeze, morph-transicao), cada plano com propósito/câmera/transição/QA | `primitivas.py` |
| Shotlist-QA: dummy | QA anti-dummy medido: razão de frames estáticos ≤0,25 nas demos, limiar calibrado (dummy azul diff=0,0 → razão 1,0 reprova; demos NZ diff médio 0,7–2,9) | `qa.py` + `qa.json` |
| Contrato de artefato | `manifest.json` (arquivos, hashes sha256, ferramenta, seed, formato) + `qa.json` (asserções nomeadas pass/fail); sem manifesto = inconclusivo | gerados por `python3 qa.py` |

Prova visual: `demos/primitivas-acoes-proof.png` (painéis NZ-O05/O06/O07/
O02/O10 + faixa timeline/spring). Autoteste: `python3 primitivas.py`.
Cada estilo declara suas primitivas em `primitivas_acoes_2026_12_19` no
`catalogo.json`. Áudio/voz (Kokoro, loudnorm −14 LUFS, deriva de legenda)
são do pipeline de vídeo, não destes estilos visuais — demos daqui são
mudas de propósito e não contam como prova de áudio.
