# QA candidato de blocking, antes do render

A camada `pipeline/qa/blocking-contract.mjs` não tem dependências e recebe retângulos normalizados (esquerda/direita/cima/baixo, 0–1) **depois** de pose e câmera, bem como atores esperados, margem, gap e limite da faixa de overlay. Não mede a raiz do ator. Em Three.js o adaptador projeta oito cantos do Box3 composto. É conservador e não substitui QA artístico, oclusão física, rig, legibilidade, props, cenário ou contato real; um detalhe invisível na hierarquia pode ampliar a caixa, não é autorização para afrouxar o limiar. Cada motor requer seu adaptador validado.

O candidato Roundfolk usa a mesma base de render pinada e existente, com `act`, `faceAll` e câmera reais; só faz medições antes de `post.render`. Não muda desenho, queue, narração, entrega ou publicação. Não ativa o gate em peças antigas: omitir **ambos** `qa_blocking` e `blocking` (em todos os planos) resulta em `not_requested`, jamais `passed`. Para testar uma cópia privada/novo arquivo de prova **sem alterar a fila de produção**, declarar `"qa_blocking":"candidate"` na raiz e `blocking` completo em cada plano. Só disparar o workflow candidato apontando para a peça autorizada, nunca sobrepor a fila de produção. Exemplo:

```json
{"required":["lia","beto"],"margin":0.025,"minGap":0.012,"maxBottom":0.73,"contacts":[]}
```

Solo deve ter somente o ator efetivamente previsto na câmera; dupla deve ter todo elenco do plano. Limiar por plano: margem .015–.20, gap .01–.20, maxBottom .40–.73 (legenda do palco em .77). Esses limites são do Roundfolk, não os do filme dos quadrúpedes. Contato é motivo editorial específico, não bypass. Exemplo em segundo local do plano: `{"pair":["lia","beto"],"from":0.3,"to":0.6,"reason":"entrega de objeto","maxOverlapFraction":0.12}`. O mesmo par não admite janelas sobrepostas; não desabilita margens nem faixa de legenda; fração máxima nunca supera .25 da caixa menor. Não inventar contatos só para passar QA.

Pré-flight candidato: compile com `python3 .../engines/roundfolk/preparar.py src/film.js PECA.json` no clone efêmero; execute `node src/nz-blocking-preflight.mjs film.html out/blocking-qa.json` com navegador suportado. A workflow usa o gate opcional antes do render. Avalia cada frame nativo 30 fps e cada corte exato, salva falhas, quadro positivo por plano e totais; falha se houver erro ou violação, sem entregar master. Sem opt-in não há render extra. QA de layout não autoriza publicar. Testes: `node pipeline/qa/test-blocking.mjs` e `python3 engines/roundfolk/test_palco.py`.

### Enquadramento candidato por plano

`camera.y` (.3–2.2), `target_y` (.2–1.4), `target_z` (-.8–.8), `travel` (0–.5) e `pan` (0–.4) são opcionais e limitados; omissão preserva a câmera legada. Ajuste marcações no espaço, altura de mira e profundidade para mostrar ambos os atores com tamanho legível antes de renderizar. Não use zoom-out excessivo, recorte ou ocultação de elenco obrigatório para passar no gate. Valide candidato em todos os quadros, mantenha solo apenas quando motivado pelo roteiro e revise a arte. Este recurso não altera a fila de produção nem homologa nenhuma peça.
