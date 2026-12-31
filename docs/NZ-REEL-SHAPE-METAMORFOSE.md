# Shape morph — Uma forma, muitas ideias (preparada; sem execução)
 
Origem code-only MIT: satyaxbt/reel-skills, pin abb8f8b0849714fe220bf7a8c49b4e00b6e96079. Manifesto 2ffb4cf84bd5409181a1029404ed58e8d9cbb6d1, story 5147162382d4079ab57257e75e865077a6059403, licença bb58862b3ee49d80d51ec8b054cbd23a9f619087. O adaptador reutiliza res (reamostra perímetro), mixS (interpolação), path, at e draw (halo/gradiente original); não executa nenhuma cena, assunto, mídias ou música do demo. Assets handmade matemáticos, paleta NZ azul/turquesa/verde/âmbar. 
 
## Uma silhueta, sem cortes
6 planos narrativos contínuos, 576 seeks/9,6s/60fps nativo, vertical 720×1280. Círculo → gota → folha → pássaro abstrato (não é representação de um fenômeno natural). Todos têm 160 vértices alinhados no topo e orientação horária; área de design normalizada a 12,56 unidades quadradas durante toda interpolação, centroide estabilizado. Easing io3, posição/rotação/escala contínuas, voo com deformação de asas periódica apenas após a silhueta estar formada; contorno nunca cortado. As sete linhas de rastro são estados anteriores reais, traços transparentes sutis, nunca cópia sólida. Interior com veios e acento do pássaro aparece clipado conforme o contorno evolui. Caption PT-BR separado da forma, índice de progresso e label “UMA METAMORFOSE GRÁFICA” tornam o caráter abstrato explícito. 
 
## Teste local JS com helpers do pin
576 instantes, 160 vértices, teste par a par de interseções não adjacentes: zero. Erro máximo de área 1,954e-14, menor aresta 0,06709 unidade, passo máximo 8,218px por quadro de fonte, caixa da forma completa x 65,129–668; y 237,203–803,786, dentro das margens e sem tocar título/legenda. Draw mock 576 frames OK. Não equivale a QA visual real. 
 
## Render
Draft sem gatilho fora de .github/workflows; apenas uma execução após aval de capacidade. 11 arquivos código/texto, pin/runtime/licença confirmados por manifesto, sem mídia externa, sem áudio; runner público padrão, 60 FPS fonte, 576f, proxy <5MB. Gate estrito escala 180×320 freezedetect n=-50dB/d=.65 e blackdetect, PTS, CFR, BT709, decode, hash de peça; QA visual de forma, rastro deliberado e legibilidade. Se falhar, sem rerender automático. Nunca publicar/merge/agenda, aprovação artística pendente.
