# A/B Lanterna pixel: 60fps de fonte (preparado, sem execução)

Revisão autorizada para preparar, sem disparar até nova liberação de capacidade. Base 30fps histórica `5eda5dc` e run `52989128465`, artefato 18338963040: 330f/11s, PTS sem gaps, 330 hashes únicos, 35/329 near-still (10,64%, 12 isolados, maior corrida 5), render 28s. Roteiro e arte preservados: `lanterna60.json` replica título, tema, cenas, textos, ações, fundos, câmera e duração, dobra quadros para 660 e especifica fps60. Grade nativa 144×256, paleta, cenário, recortes, lanternas e caption iguais.

## Fonte temporal

O `brief` só aceita 60 nesta direção pixel; demais roteiros mantêm 30. `POSE_FPS=60` no candidato, o source renderer pinado usa `Math.round(duration*fps)`, `frame(i/fps)` e encoder image2pipe `-framerate fps`; CLI `--fps 60`, portanto 660 seeks em t=i/60, sem duplicação/interpolação pós. Câmera/posições/joelhos/prop avaliados em cada instante, sempre snapped na grade pixel. Somente detalhes secundários como lenço/folha têm cadência deliberada de 18 poses/s no candidato.

## Gesto e contato (somente 60)

Pés assentam gradualmente nos marcos de parada/travessia e chegada ao mirante, corpo suaviza o desnível dos degraus enquanto o pé plantado continua na superfície, lean/agachamento mais claros na coleta e no poste e lanterna acompanha a mão até prender no gancho. Variante 30 de `lanterna.js` mantém as mesmas chamadas de desenho de todas as 330 amostras: hash command sequence `78f1e6762464961346e5fcc6f715bbafe348da4e43cbcb1f90416b83a7ed2ce3` em ambos os códigos com fps30.

Teste local candidato: 660 instantes distintos, 907 amostras de pé plantado, 212 amostras de lanterna presa à mão, zero salto de pé/tronco >0,12 pixel nativo entre fronteiras de movimento 3,25/3,6/5,4/7,2/8,98s. Mesmos beats exatos em 30/60; local p95 de deslocamento por quadro no corpo/mão/câmera (pixels nativos) 2/3,16/3 na base30 vs 1/2/2 no candidato60; máximos 5/5,83/4,12 → 2/2,83/2,24. Subamostra 30-equivalente do candidato max corpo/mão 3/4,12. São métricas sintéticas de pose, não QA de MP4 nem garantia perceptiva.

## Como comparar depois do aval

`qa_pixel_ab.py` compara MP4s locais autorizados: PTS, hashes, decodificação, near-still luma 180×320 (MAD<=0,2 e fração |dif|>5<=0,005), maior corrida, p50/p95/p99 MAD. Compara candidato60 bruto e `[::2]` em mesmos instantes 30fps; near-still em 60 pode aumentar por passos menores e não significa congelamento. Verificar perceptualmente os saltos de gesto/contato, custo de render, retenção visual e ausência de filtro de interpolação. Não iniciar até autorização de capacidade. Workflow draft fora da pasta ativa, sem trigger, 720p60 fonte, proxy <=5MB, sem som/master, público runner padrão; uma execução autorizada, sem merge/publicação.
