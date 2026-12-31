# Entrada única Geo → NZ (teste isolado)
**Branch:** `test/nz-geo-gateway-20261231`. Nada foi mesclado nem publicado.
Uma entrada é um JSON declarativo público, nunca um programa, URL, gravação,
token, transcrição privada, arquivo de áudio ou zip. O fluxo é de revisão,
não de publicação/agendamento. Uma credencial GitHub com conteúdo write não
é isolada por branch: Nico deve decidir a autorização segura na interface.
Quem puder editar o workflow é um colaborador de confiança; o gateway não
substitui proteção de branch, autenticação de remetente ou controle de contas.

## Passos da Geo
1. Confira tema inédito e QA, escolha slug e ID únicos. A peça do Toon-POV
   usa o contrato de direção existente. O envelope schema 1 legado entra
   como **validar**, nunca dispara render automaticamente. Para schema 2:
   ```json
   {"schema":2,"destino":"github-public-review","operacao":"validar","pedido":{"schema":1,"id":"geo-ep-001","motor":"toon-pov","peca":"geo-ep-novo","modo":"episodio"},"peca":{"motor":"toon-pov","tipo":"episodio","titulo":"Título","tema":"Tema novo","planos":[]}}
   ```
   Exemplo de estrutura apenas; planos vazios são rejeitados.
2. Se a sua peça é **proposta** (os três novos episódios), conserve a
   origem e normalize **localmente** antes de enviar:
   ```sh
   python3 scripts/nz_geo_gateway.py --normalize /privado/ep3-papel-lua.json --id geo-lua-intake-01 --slug ep3-papel-lua > /privado/geo-lua-intake-01.json
   ```
   O comando conserva `tipo/modo: episodio-autonomia`, todos os planos
   e descrições editoriais públicas, calcula hash dos bytes de origem e
   remove os metadados de voz/roteiro privado. Não converte silenciosamente
   a proposta para um episódio executável. Na interface GitHub, não envie
   o arquivo bruto se contiver informações privadas. O recibo declara
   `origem_sha256_declarado`: só quem detém o original pode reconferi-lo;
   a peça normalizada tem hash próprio calculado pelo gateway.
3. Adicione **um novo arquivo** `geo/gateway/inbox/<pedido.id>.json` por
   commit externo (conector autenticado da Geo ou interface), nesta branch,
   sem editar código, filas antigas ou pedidos anteriores. Nome do arquivo
   = ID. Confira HEAD antes de enviar; nunca force push. Não precisa de
   workflow_dispatch nem de um token em um workflow disparando outro push.
4. Aguarde o recibo do commit antes de enviar outro pedido. Em Actions,
   procure “NZ Geo gateway — intake e executor Toon-POV” e baixe
   `nz-geo-gateway-receipt-<run>-<attempt>`; retenção de 3 dias. O push
   guarda o envio; apenas o recibo prova que houve processamento.
   Para Toon-POV aceito, `check` executa o check real e **não** exporta;
   `render` executa o check e, se passar, exporta um vídeo mudo de revisão.
   Para avançar do validar ao check/render, crie outro ID, conserve slug,
   bytes semânticos da peça, e mude apenas a operação. A checagem nativa
   sempre é repetida antes do render. Reenvio da mesma operação/conteúdo,
   novo slug para conteúdo igual, atualização do inbox e rerun do Actions
   são bloqueados. Não há retry automático pago nem operação de publicação.
5. Revise o vídeo integralmente, dublagem/mix em ambiente privado usando
   NZ-GEO-AUTONOMIA; QA e autorização do Nicolas são obrigatórios para
   promover um modelo, publicar ou agendar.

## Capacidade exata
| Motor | Validação | Executor desta entrada |
| --- | --- | --- |
| toon-pov | Contrato nativo, originalidade, 1–900f prova / 1800–3600f episódio, 30fps | check e render mudo, QA técnico; QA artístico pendente |
| toonshorts-roundfolk | Contrato existente, prova ≤180f, originalidade | bloqueado nesta entrada até adaptar o executor; fila nativa independente já existe |
| corpo-por-dentro | Perfil farpa/soluco permitido, 60–360f a 60fps | bloqueado nesta entrada até adaptar o executor; só diagnóstico, sem história nova |
| roblox-nativo / low-poly-ps1 / reel-recorte-papel | Proposta oficial de 1800–3600f a 30fps, soma, ordem, IDs, metadados e segurança; sem homologação | blocked_adapter: piloto e adaptação do contrato ainda exigidos |
Todos os demais motores, modos ou operações são rejeitados.
`check-regressao` é diagnóstico especial, somente a peça existente
`torre` idêntica à versão Git. Não é um episódio inédito nem uma aprovação.
O gate nativo reutiliza o PIN existente e não baixa representação musical,
não usa voz e não instala programas no computador do Nicolas.
Não há render_interval arbitrário aceito do cliente. O campo é nulo até
adaptadores reais. Em piloto futuro derivar intervalo exclusivo
`{start_frame,frames,shot_id}` da peça validada completa + escolha de plano
explícita; preservar hash completo e tempo global, sem renomear tipo.
Não aceitar operação de render de proposta até haver executor revisado.

## Estados e limites
- Arquivo imutável no inbox = enviado, não necessariamente processado.
- `validated` = validação declarativa nativa, **sem** MP4.
- `blocked_adapter` = entrada verificável mas motor/execução bloqueados.
- `checked` = check nativo executado com sucesso, **sem** exportação.
- `rendered` = MP4 mudo efetivamente produzido, decodificado, 30fps,
  frames e dimensões exatas, BT.709 e teste editorial de congelamento sem
  alertas; recibo informa hashes de master/proxy. Nunca significa aprovação.
- `failed_validation` / `failed` = rejeição/falha, não entregar como sucesso.
  Erros de segurança não reproduzem o payload no log/recibo.
Todos mantêm `publicacao:false` e `qa_artistico:PENDENTE`. A origem
declarada não prova copyright, nem aprovação. O detector de originalidade
nativo não captura plágio semântico/visual; propostas de texto têm
originalidade pendente. O histórico append-only compara ID, slug,
hash normalizado, operação, e originalidade nativa com peças anteriores.
O checkout tem permissão read-only e não persiste credenciais. O GitHub
concurrency mantém um job ativo e pode substituir a execução pendente
se vários pushes forem empilhados; envie só depois de receber o recibo.
Um histórico sintaticamente inválido não bloqueia pedidos posteriores: o recibo conta entradas rejeitadas sem expor conteúdo, e mantém os demais registros válidos. O histórico preserva mesmo envio cancelado, que deverá ser reconciliado
manualmente (não há reexecução/recuperação automática de falhas). Segredos
e arquivos privados nunca entram. O repositório é público: os artefatos
de revisão também podem ser acessíveis. Gate técnico experimental, não
prova de escrita independente da Geo nem processamento contínuo.
