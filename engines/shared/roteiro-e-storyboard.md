# Roteiro único do teste — "Uma vida por uma gota" (mel/abelha)

Vertical 1080x1920, 30 fps, 18 s, 6 cenas de 3 s, legenda limpa (branco bold,
contorno fino, palavra-chave amarela, sem caixa), sem áudio nesta etapa
(narração pt-BR + mix -14 LUFS entram depois, no pipeline NZ — assim o teste
mede só o motor visual). Arte 100% própria (SVG/canvas/TSX desenhados para
este pacote), nenhum asset, fonte ou personagem de terceiro; fonte do sistema.

| # | Tempo | Narração (referência) | Cena / câmera | Legenda na tela |
|---|-------|----------------------|---------------|-----------------|
| 1 | 0–3 s | "Esse pote de mel custou uma vida inteira?" | Pote gigante em primeiro plano, abelha entra voando com rastro pontilhado, push-in; favos desfocados atrás (parallax) | ESSE POTE DE MEL / custou uma **VIDA INTEIRA?** |
| 2 | 3–6 s | "Uma abelha faz só um doze avos de colher de chá." | Colher enorme, uma gotinha dourada cai e brilha; abelha pequena pousada na borda, sombra de contato | UMA ABELHA FAZ SÓ / **1/12** DE COLHER DE CHÁ |
| 3 | 6–9 s | "Em cada viagem, ela visita cinquenta a cem flores." | Campo de flores em 3 profundidades, abelha em trajetória curva de flor em flor, pan acompanhando | EM CADA VIAGEM / **50 A 100 FLORES** |
| 4 | 9–12 s | "De volta, entrega o néctar e ventila com as asas." | Interior âmbar da colmeia, abelhas ventilando (asas articuladas), gotículas de água subindo/evaporando | ELA VENTILA COM AS ASAS / pra água **EVAPORAR** |
| 5 | 12–15 s | "A colmeia inteira trabalha até virar mel." | Parede de favos hexagonais enchendo de mel em onda, brilho viajando, zoom-out lento | A COLMEIA INTEIRA / até virar **MEL** |
| 6 | 15–18 s | "Cada colherada é trabalho de milhares. Segue pra próxima!" | Pote final com selo NZ, abelhas orbitando, gota caindo em câmera lenta, cartão final | CADA COLHERADA / é trabalho de **MILHARES** |

## Fatos (conferir de novo antes de qualquer postagem)
- "≈1/12 de colher de chá de mel por vida de operária" e "50–100 flores por
  viagem" são estimativas clássicas repetidas por extensão universitária/USDA
  e pela National Geographic Brasil (que fala em 12 abelhas por colher de chá);
  são ordem de grandeza, não medição individual — por isso o roteiro diz
  "só 1/12" sem prometer precisão. Fontes consultadas em 2026-12-19:
  nationalgeographicbrasil.com (curiosidades sobre abelhas) e páginas de
  extensão citando USDA. Se um dia postar, revalidar e registrar a fonte.
- Ventilação para evaporar a água do néctar: comportamento real das operárias.

## Barra de qualidade (upgrade máximo NZ)
Cada cena: foreground/midground/background com parallax, luz/sombra coerentes,
abelha articulada (asas, pernas, antenas, follow-through), câmera com easing,
atmosfera (partículas/pólen), legenda limpa sem cobrir a ação, contato físico
com sombra quando pousada. Cena parada ou chapada = reprovação, mesmo se o
render for rápido. Comparar lado a lado com bug pixel v2 e planetas
flat-space-explainer (ver qa/checklist-qa.md).
