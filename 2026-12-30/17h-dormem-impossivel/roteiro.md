# Roteiro — "3 animais que dormem de um jeito impossível"
NZ 2026-12-30 17h · RANKING3 · cartoon-3d-short (paper-diorama) · 1080×1920 · 30 fps · **35,767 s** (1073 frames)

Ranking 3→2→1 com número grande (círculo amarelo 190px) e cenário próprio
por item, mais inacreditável por último (golfinho). HUD contável sem barra
no topo: pílula "SONO IMPOSSÍVEL" + pílulas 3·2·1 acendendo no item atual
(apagadas depois de passar). Legenda limpa entra na finalização
(voz/legenda.ass, 68px no master ≈ 45px em 720p, MarginV 430).

## Linhas (Voz C avocado_v2 vdc_2561, speed 110 — timings reais de voz/timings.json)

| # | Tempo | Linha | Microcena |
|---|-------|-------|-----------|
| l1 | 0,12–3,55 | Três animais dormem de um jeito impossível! | 1 |
| l2 | 3,69–7,78 | Número três: o morcego dorme de cabeça para baixo! | 2 |
| l3 | 7,92–12,04 | O peso do corpo trava os tendões dos pés. Zero esforço! | 3 |
| l4 | 12,18–16,16 | Número dois: a lontra-marinha dorme de mão dada! | 4 |
| l5 | 16,30–20,68 | De barriga para cima, ela se segura para a correnteza não levar. | 5 |
| l6 | 20,82–25,27 | E o número um: o golfinho dorme com metade do cérebro acordada! | 6 |
| l7 | 25,41–29,90 | Um olho vigia, o outro lado descansa. Depois, eles trocam! | 7 |
| l8 | 30,04–35,07 | Qual você queria ser: MORCEGO, LONTRA ou GOLFINHO? Comenta! | 8 |

Gancho: frame 1 já com os três dormindo ao mesmo tempo em três faixas
(caverna/superfície/fundo do mar) + título "3 SONOS IMPOSSÍVEIS" — payoff
parcial imediato, sem logo/intro. Escalada: pendurado sem esforço →
segurando a parceira contra a correnteza → metade do cérebro acordada.
Fecho conecta com a abertura: pódio 3-2-1 com os três + voto de uma palavra.

## Microcenas (8, corte ~0,12 s antes de cada frase; câmera perto, glide sempre)

1. **Gancho (3 faixas):** morcegos pendurados na caverna (topo), par de
   lontras de mão dada (meio), golfinho de olho aberto (baixo), título.
2. **Nº 3 — caverna:** morcego grande de cabeça para baixo no galho, asas
   enroladas, Zzz, estalactites, lua, cristais em primeiro plano, número 3.
3. **Tendões travados:** close no galho grosso, dedos enrolados, setas da
   gravidade descendo, anel amarelo nos pés — o peso trava, zero esforço.
4. **Nº 2 — superfície ao pôr do sol:** par de lontras de barriga para cima,
   patinhas juntas no centro com coraçãozinho, kelp dos lados, número 2.
5. **Correnteza:** noite, fitas de correnteza e folha levada embora; o par
   segurado (uma com kelp enrolado) fica — contraste visual do "não levar".
6. **Nº 1 — submerso:** golfinho nadando devagar de olho aberto, cérebro
   metade amarelo (acordada, olho) metade azul (dormindo, Zzz) ligado à
   cabeça por pontinhos, raios de luz, corais, número 1.
7. **Troca de metades:** golfinho sobe para respirar (esguicho do espiráculo)
   sem acordar de vez; no meio da frase as metades do cérebro trocam de cor
   e o olho visível fecha.
8. **Pódio 3-2-1:** morcego no arco (3), lontras na banheirinha (2), golfinho
   no topo com cérebro metade/metade (1); pílulas MORCEGO / LONTRA /
   GOLFINHO? acima da legenda.

Correções do teste de 23/12 aplicadas: sujeito grande e centrado (câmera
z≈6,4–7,5, look no centro), metade inferior preenchida (cristais, ondas,
corais, pódio), nenhuma cena parada, legenda em todos os trechos (22 blocos
sincronizados, sem buraco > gap de 0,14 s entre frases). Render enxuto:
esferas 14×10, partículas ≤18/cena, shadow-map 512, sem pós.

## v2 — correções do QA REPROVADO (2026-12-30)

1. Shot 8/pódio: câmera afastada (z 8,6→8,3, fov 50, glide ±0,15),
   blocos mais baixos (tops 0,75/1,0/1,3) e compactos (±2,08 c/ margem),
   morcego+DUAS lontras (2ª à frente/mais alta)+golfinho centralizados,
   pílulas fonte 40 c/ inset 72px (MORCEGO inteira).
2. Lontras (12,07–20,68s e demais pares): braço interno curto/horizontal,
   patinhas se tocando no centro sem cruzar (sem X, sem vão).
3. Gancho 0–3,6s: morcegos agarrados no galho (pés em contato),
   lontras flutuando baixas c/ espuma na linha d'água, não em pé na faixa.
4. 16,2–20,68s: correnteza atrás do par + espuma só nas laterais (sem
   fita atravessando a barriga); kelp curto atrás/nas bordas, sem cobrir
   pernas/legenda.
