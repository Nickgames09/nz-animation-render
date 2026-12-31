# Blueprint — Como a bicicleta se move? · prova genérica original
 
Origem MIT satyaxbt/reel-skills pin abb8f8b0849714fe220bf7a8c49b4e00b6e96079, manifesto eeccbfe706cde03f3a8872f5a9511642f3f0e91e, story 973cd8961c0be030999ed76c78c859f13f201061, licença bb58862b3ee49d80d51ec8b054cbd23a9f619087. Adaptador extrai grid, T, dim, note, axis (técnica de cianotipia, guias, notas e setas) do exemplo; não copia o objeto ou suas cenas, título, história, mídia ou som. Prancha original de teste sobre mecanismo civil de bicicleta, sem conteúdo privado.
 
## Peça
576 seeks t=i/60, 9,6s, seis beats visão geral → pedal/coroa → corrente → pinhão menor → roda traseira → conjunto. Diagrama sem escala, sem alegações de dimensões reais. Modelagem cinemática didática: duas circunferências de passo e caminho de corrente tangente externo, dois trechos retos e dois arcos de contato, caminho fechado; 51 elementos visuais em espaçamento quase uniforme. Coroa/pedal rigidamente ligados; v=r*ω em ambos, pinhão menor gira mais rápido no esquema, roda traseira concêntrica. Dentes/elo ilustrativos (não são projeto mecânico dimensional). Câmera aproxima continuidade para mostrar transmissão, desbota quadro/rodas em segundo plano, acompanha e abre para o conjunto. Grid e título da prancha, setas, eixos, legenda PT em área reservada. Sem áudio.
 
## Teste local
576 instantes, todos os elos fora dos círculos de passo; erro contato tangente zero, continuidade de emenda máxima 2,0e-5 unidade em comparação ±1e-5, acoplamento linear/angular exato, passo da câmera máx4,134px por frame. Mock e seis stills locais dos helpers pinados vistos: vista geral, zoom, corrente, pinhão, retorno, sem legendas tocando o rodapé; close revela engrenagens e caminho. Não equivale ao QA real de MP4.
 
## Render
Branch de testes isolada, draft sem trigger até commit separado; uma execução autorizada, runner público CPU padrão, sparse allowlist 11 somente código/texto, no-audio, sem MP4 no Git. Strict gate escala180×320 n=-50dB/d=.65 e blackdetect d=.15/pic_th=.98, PTS, 60/1 CFR, BT709, recibo hash, proxy <5MB, arte humana pendente. Se falhar, bloqueada e sem retentativa automática. Sem merge/publicação/agenda.

## Resultado V1 — bloqueada antes do render
Run [53018977036](https://github.com/Nickgames09/nz-animation-render/actions/runs/53018977036) FAILURE, commit ffcd147cda1afc3a9fa05cf62647c4c39276fe47, artefato diagnóstico 18352091744 somente preparar.log (nenhum MP4). Testes prévios e QA de originalidade (15 comparações, sem alertas) passaram, preparação recusada pelo guard de isolamento do exemplo: identificador genérico inglês sprocket contém a substring proibida rocket. Réguas e contornos do objeto original não foram renderizados em Actions; não classificar como prova técnica visual. Correção proposta apenas renomear esse identificador para gearWheel (sem enfraquecer guard nem mudar desenho/geometria) e testar adaptador final antes de nova execução se autorizada. Sem retentativa automática.
