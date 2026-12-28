# Roteiro — Esse peixe sobe em árvore e respira fora d'água!

NZ animações · 2026-12-28 12h30 · ANIMAL_ACAO · sprite-stacking / ply2d
(danielwh2/ply2d, MIT, npm 0.1.1) como elemento em cena NZ.
1080×1920, 30 fps, **28,821 s** (= `voz/timings.json`, Voz C speed 110).
Tema novo, nunca postado. Peixe-saltador (mudskipper, *Periophthalmus*) no
manguezal — peixe voxel original NZ, grande em cena, girando em vários
planos; 8 microcenas com cortes (correção do teste de 2026-12-23: cena
única repetida 89% e sujeito pequeno).

## Narração (Voz C, frase a frase) × microcena

| # | Tempo | Linha | Microcena / ação / giro |
|---|-------|-------|--------------------------|
| 1 | 0,12–2,24 | Esse peixe sobe em árvore! | **Frame 1 já no ar**, saltando para a raiz diagonal do mangue (lama, amanhecer); pousa com respingo e sobe. Yaw lado→3/4. HUD "SOBE EM ÁRVORE!" + altura 1/5 |
| 2 | 2,38–5,05 | E respira fora da água, no manguezal! | Escalando o tronco vertical, câmera subindo junto; giro frente→3/4 prova o sprite-stacking. Altura 2/5 |
| 3 | 5,19–8,73 | Os olhos ficam em cima da cabeça, vigiando tudo. | Close frontal no lamaçal: olhos em pedúnculos no topo, giro curto esq./dir., libélula circulando, sombra de predador varrendo a lama. HUD "OLHOS NO TOPO" |
| 4 | 8,87–12,89 | As barbatanas da frente viram bracinhos fortes. | Plano lateral: "flexão" nas barbatanas peitorais atravessando a lama quente, pegadas aparecendo. HUD "BRACINHOS!" altura 3/5 |
| 5 | 13,03–16,39 | Com elas, ele anda, pula e escala raízes! | Três pulos subindo arco de raízes até o galho baixo, respingo em cada pouso, yaw muda a cada pulo. Altura 4/5 |
| 6 | 16,53–20,54 | Na pele úmida, ele absorve o oxigênio do ar. | Rolando na poça para molhar a pele, giro −0,85→+0,85 rad, bolhas de O₂ subindo. HUD "PELE ÚMIDA RESPIRA" |
| 7 | 20,68–23,39 | E guarda água nas guelras pra não secar. | Close 3/4 na sombra das raízes, pulso de respiração, gotas/bolhas nas guelras. Altura 5/5 |
| 8 | 23,53–28,12 | Se um predador chega, ele salta e some! PEIXE ou LAGARTO? | Garça-silhueta entra no pôr do sol; ele salta do galho para a copa baixa e posa. Pílula de voto "PEIXE ou LAGARTO?" a partir de ~52% da cena |

## Regras cumpridas

- Gancho ANIMAL_ACAO: animal já fazendo a coisa impossível no frame 1
  (no ar, subindo na raiz); nunca parado + nome científico (o nome só vai
  na legenda/descrição).
- 8 microcenas/cenários variados do manguezal (raiz diagonal, tronco,
  lamaçal, lama close, arco de raízes/galho, poça, sombra das raízes,
  copa ao pôr do sol), paleta e câmera próprias por cena, parallax
  (manguezal distante, feixes de luz, juncos frente/fundo, folhas nos cantos).
- Peixe GRANDE: palco ply2d 92×92 scale 15, desenhado 1260–1460 px
  (~75–90% da largura útil); giro como prova em vários planos.
- HUD contador de altura 1/5→5/5 em pontos + rótulo curto, fonte 57 px
  (legível a 720p), **sem barra de progresso no topo**; voto 74 px.
- Anatomia conectada: olhos em pedúnculos 5×5 com raiz no crânio,
  barbatanas-braço com ombro dentro do tronco + cotovelo + leque,
  dorsal/caudal 2 voxels com base enterrada, ventosas pélvicas coladas.
  Nenhuma parte de 1 px.
- Contato físico: sombra elíptica sob o peixe em lama/raiz/tronco
  (encolhe no salto), respingos nos pousos, pegadas na lama.
- Legenda limpa padrão NZ (branco bold, contorno fino, palavra-chave
  amarela, blocos de 3–5 palavras) via `gen_voice.py` → `voz/legenda.ass`.
  Sem texto extra além do HUD/voto.
- Fatos conferidos com fonte em `fontes.md`. Limites: "sobe em árvore" =
  raízes, troncos e galhos baixos do mangue (não copa alta); respiração
  fora d'água depende de pele/guelras úmidas — a narração diz isso.
