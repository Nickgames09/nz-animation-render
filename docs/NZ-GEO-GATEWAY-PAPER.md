# Gateway Papel • piloto, branch isolada
A partir de `47e6984c686619cc72ff9bce144d91ec4c0a961e` na branch
`test/nz-geo-gateway-paper-20261231`. Reutilizamos os arquivos do adaptador
Lua revisado para piloto de `cb84c1012e6e0b1216391a79c788344aabb992b2`;
a prova P4 52987324495 não é reexportada nem homologada. Nenhum motor ou
peça integral foi refeito. A branch gateway anterior e a integração oficial
permanecem intactas.
## Entrada
Envie um novo envelope schema 2 idêntico à entrada visual integral
`geo/gateway/inbox/geo-lua-intake-01.json`, com novo ID de pedido,
`operacao:"piloto"` e um campo `plano_id:1` (inteiro). O slug, SHA de
origem declarada, tipo `episodio-autonomia` e hash canônico com newline da
peça precisam coincidir com a versão já validada. Sem campo externo de
intervalo, comando, URL, voz ou metadado privado. O gateway deriva [0,194)
de P01 no relógio global (6.4667s, 30fps). Não envia somente um recorte
da direção; a peça integral ancora o adaptador. Permissão somente para
os planos 1–12, exceto 4 já verificado em outro piloto, ≤300 quadros.
Um intake anterior idêntico é obrigatório; não aceite um segundo piloto
do mesmo plano. Um piloto diferente com a mesma peça requer novo ID.
Não é aprovação para full render.
## Executor
Entrada `pilot_ready` ainda não é vídeo. A projeção temporária
`gateway-pilot/envelope.json` remove apenas `plano_id` e usa
`operacao:"validar"` para a API prepare-only original, sem alterar
`pedido` ou `peca`. `preparar_geo_ep.py prepare` verifica o PIN e origem
do kit Reel, os hashes integral/intervalo e prepara em uma subpasta nova.
Os arquivos temporários não são commitados. O workflow usa Chrome e
`render-video.mjs` originais, sem música, áudio ou novos pacotes,
e captura a 30fps/step 30, 720×1280. Fallback FFmpeg apenas no runner
efêmero. Valida 2162 estados no teste simulado original e cinco seeks
de pixels no Chrome em ordem reversa; valida PTS, duração, CFR, quadros
decodificados únicos, BT.709, ausência de áudio/telas pretas/freezes.
O recibo `pilot_rendered` só é possível depois do MP4 e gates técnicos;
`publicacao:false` e `qa_artistico:PENDENTE` permanecem. Falha é falha,
não entrega aprovada. Artefato de revisão: proxy, folha, hashes,
recibo preparado e recibo final/logs, sem áudio. Nenhum outro motor foi
habilitado. `render` de qualquer proposta continua `blocked_adapter`;
um piloto aprovado não libera episódio completo. Um pedido de render
integral exigirá autorização/QA adicionais e novo executor revisado.
