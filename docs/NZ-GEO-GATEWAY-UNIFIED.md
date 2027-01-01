# Gateway Geo unificado — proposta local de revisão (não implantada)
Base pública fixada: Nickgames09/nz-animation-render, branch Code Live Split, commit `7fb2a7d2a3de96660b4363ba265c9be89dfd3188`; prova isolada 53106942595 aprovada tecnicamente/visualmente pela revisão independente. Esta proposta foi testada localmente, sem Git write, Actions, merge, publicação ou agenda. A branch proposta `test/nz-geo-gateway-unified-20270101` ainda não foi criada.

## Verdade da capacidade
Antes desta proposta, a branch Versus `bb915de7558d702c3617922ea3c0ade64f54b051` contém scripts e histórico das rotas anteriores, mas somente Versus dispara/executa nela. A branch Code Live descendente contém seis famílias de código (Toon + cinco dados), mas seus workflows têm filtros de branch separados e `--only-motor`. O schema antigo enumerava Toon/PAPER/PS1 etc. e não os cinco dados. Portanto código presente ≠ capacidade executável em uma entrada única.

A proposta aceita somente estes cinco modos concretos; qualquer outro motor/operação é rejeitado **antes** do histórico e staging. Todas as saídas são provas mudas 720×1280, 576 poses nativas, 60fps BT.709, 9,6s. Sem voz, vídeo de produção, script arbitrário, publicação ou aprovação artística.

| Motor exato | Entrada pública `peca` além de motor,tipo:prova,fps:60 | Limite semântico |
|---|---|---|
| reel-skills-bar-race | tema paginas/sementes/pecas; series exatamente manga,ceu,lilas,menta,coral nessa ordem; 7 inteiros 1..3200 cada, incremento ≥60 | contagens fictícias e títulos derivados; não pesquisa real |
| reel-skills-line-graph | tema temperaturas-ficticias; curvas A/B, 9 inteiros 0..40 cada, amplitude ≥3 e distintas | duas curvas fictícias, sem local/medição |
| reel-skills-timeline-rail | tema ceramica-ilustrativa; duracoes_frames seis inteiros 72..120, soma 576; acabamento terracota/azul/verde | processo/ordem de seis fases fixos; não uma história arbitrária |
| reel-skills-versus | tema rodas-ilustrativas; raios [60/72/84,96/108/120]; voltas_maior 1/2, n*r_maior ≤4*r_menor | duas rodas em comparação gráfica, não performance real |
| reel-skills-code-live-split | tema desenho-restrito; parametros [5/6,144/150/156]; paleta mint/sky/rose | seis objetos/linhas internas de demonstração; nunca executa código do cliente |

A tabela é catálogo executável da proposta, **não** autorização para produzir qualquer tema ou episódio maior. A validação Python é autoritativa para tipos inteiros estritos, hash, somas/rank/variação/razão, segurança e histórico; JSON Schema v2020-12 confirma estrutura e enums, não todos os limites cruzados.

Toon-POV: rota separada histórica `test/nz-geo-gateway-20261231`, com validação/checagem e prova/episódio 30fps (1–900/1800–3600f) originalmente declarados. Seu PIN `2cd881e91c67aa8e9ecacf529e33a2cb36778ba9`, tools/render.mjs blob `92e49bdbcdc28b5bce32e21701ba783004ca7814`, chama chromium.launch sem executablePath/channel e workflow exige playwright install chromium. Como só FFmpeg condicional no runner está autorizado, **Toon inteiro bloqueado neste gateway** até adaptador de Chrome instalado ser revisado/testado ou autorização explícita diferente. Não tocar no workflow histórico nem dispará-lo.

PAPER: branches isoladas `test/nz-geo-gateway-paper-20261231` e `test/nz-geo-gateway-paper60-20261231`. Operação piloto exige mesmo manifesto integral previamente validado e hash, plano permitido 1–12 exceto 4, ≤300 frames. P01 revisão60 aceitou apenas arquivo fixo geo-lua-pilot-01-revisao60.json e [0,194) original→388 poses 60; não full render/novo modelo.
PS1: branch `test/dot-geo-ps1-faroleira-p01-20261231`, marcador engines/geo-ps1-faroleira/RUN-P01.json. P01 [0,180) a 30→360 poses a 60, 6s, outros planos não suportados. Não é inbox genérico da Geo.
Roundfolk/corpo/Roblox e demais estilos: provas/rotas separadas, não entram neste gateway. Catálogo 83 técnicas/provas não significa 83 motores que aceitam brief arbitrário. Não ampliar enum por estética/aprovação automática.

## Passos da Geo (somente após revisão e criação confirmada da branch)
1. Escolher um dos cinco motores e quaisquer valores **públicos e fictícios novos** da tabela. Sem nome de pessoa, cliente, história privada, transcrição, voz, arquivo, e-mail, URL, token ou texto livre. Mesmo slug/ID são públicos: nomes neutros. GitHub é público e o commit antecede CI; um segredo enviado permanece público até revogação/remediação. Pré-checagem não é detector universal de dados privados.
2. Criar envelope schema2, destino github-public-review, pedido schema1, modo prova, ID e slug diferentes de todos existentes (regex ^[a-z][a-z0-9_-]{0,45}$, sem "ambas"), operação validar/check/render. Exemplo **local**, números novos obrigatórios antes de qualquer envio:
```json
{"schema":2,"destino":"github-public-review","operacao":"validar","pedido":{"schema":1,"id":"geo-revisao-001","motor":"reel-skills-code-live-split","peca":"criacao-geometrica-001","modo":"prova"},"peca":{"motor":"reel-skills-code-live-split","tipo":"prova","fps":60,"tema":"desenho-restrito","parametros":[5,150],"paleta":"mint"},"origem_sha256":"CALCULAR_LOCALMENTE"}
```
3. Calcular origem SHA256 da **peca pública**, UTF-8, ordenação chaves, compact separators, ensure_ascii=False, allow_nan=False, newline final. Exemplo local:
```python
from hashlib import sha256
import json
from pathlib import Path
p=Path("geo-revisao-001.json")
d=json.loads(p.read_text(encoding="utf8"))
d["origem_sha256"]=sha256((json.dumps(d["peca"],sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False)+"\n").encode("utf8")).hexdigest()
p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
```
4. Executar **localmente** antes de commit `python3 scripts/nz_geo_unified.py preflight geo-revisao-001.json --inbox geo/gateway/inbox` no checkout atual da nova branch. Se tiver só interface/connector, a ferramenta local é bloqueio a resolver, não pule segurança: confira esquema/canonical hash e capacidade de validar localmente em ambiente autorizado. Não enviar arquivo cru. Preflight imprime motor, operação, hash e quantidade de registros, não o payload. Histórico local pode estar desatualizado; servidor verifica novamente. Somente novo arquivo regular ≤8192 bytes.
5. Conector GitHub da Geo autenticado pela interface, sem senha/token em chat/JSON: um commit externo, somente adicionar `geo/gateway/inbox/<pedido.id>.json`, na branch aprovada, sem mudar código, sem force push. O permissionamento GitHub contents:write não garante isolamento por branch; proprietário deve limitar acesso/proteger a main. O workflow é read-only, checkout sem credenciais persistentes. A autorização de envio independente da Geo ainda precisa ser comprovada; provas anteriores do Dot não comprovam suas credenciais.
6. Esperar recibo de Actions `NZ Geo gateway — unified five declarative review modes` e artifact `nz-geo-unified-receipt-<run>-<attempt>` (3 dias). Um único active job; GitHub pode substituir fila pendente se empilhar pushes. Não reexecutar: mesmo ID/slug+hash+op bloqueado; avanço validar→check/render ou check→render exige novo ID e mesma peça/slug/hash. Render sempre repete native check. Receipt checked não tem MP4; rendered é só MP4 mudo de revisão após QA técnico. Falha/rejeição sem retry e sem vídeo aprovado; não força commit. Operações divergentes em branches antigas não entram automaticamente no histórico compartilhado desta branch; não continuar escrevendo nas antigas em paralelo.
7. Para vídeo real, somente depois da prévia a Geo faz QA artístico, roteiro/dublagem/mix privados e Nicolas aprova antes de publicar/agendar ou unir branches. O trabalho restante é autenticar a Geo com permissão segura, primeiro pedido original dela, validar histórico e revisão artística, e adaptar produção de episódios/voz/estilos sem dados privados. A proposta não torna todos os 83 autônomos.

## O que muda (proposta)
- `scripts/nz_geo_gateway.py`: flag explícito --unified, exclusivo de --only-motor/--normalize; chama admit após decode, antes de history/stage; mantém todo gate histórico original.
- `scripts/nz_geo_unified.py`: registro imutável cinco rotas, preflight, dispatcher só de constantes, check evidence e require-render. Receipts/source hash não recebem path/comando do cliente.
- `geo/gateway/envelope.schema.json`: schema de verdade para cinco modos; sem Toon/PAPER/PS1/Roblox.
- `scripts/test_nz_geo_unified.py`: testes fonte-only.
- `.github/workflows/nz-geo-gateway-unified.yml`: única branch e path, reutiliza fixtures existentes, checkout pinado e allowlist/hash de 11 arquivos; menu fechado de adapter/stage/lib; native state check + Chrome health obrigatório, require-render antes de FFmpeg/render, QA comum já existente. Sem workflow_dispatch, sem alteração dos demais workflows.
- `docs/NZ-GEO-GATEWAY-UNIFIED.md`: este guia.

## Evidência e próximos passos de review
31/31 testes locais (stdlib) em fontes exatas do commit: todos 5 adaptadores decode/stage validar/check/render sem execução real; hash fonte/brief verificados, CLI simulada Git metadata sem Git writes, dois motores, rejeita Toon, cross-motor ID/slug/replay e batch/edita/rerun; falha sem native check; schema validado adicionalmente com jsonschema já instalado local (15 aceitos/3 rejeitados; não adicionar ao CI), YAML/permissions/trigger analisados com PyYAML já instalado.
Não foi renderizado nem ativado o workflow unificado; os cinco foram provados em branches isoladas. Antes de Git write, revisão do candidato e autorização do proprietário. Depois, um único pedido genérico sanitizado em branch nova com gates iguais, sem aprovação artística/publicação. Teste independente da Geo é outra evidência.

Auditoria de trigger: 57 YAMLs herdados no commit Code Live, hashes Git verificados contra árvore pública, nenhum deles corresponde ao push de novo JSON na branch unificada; seis workflows gateway antigos têm filtros literais de suas branches. Nova branch terá apenas o novo workflow compatível. A árvore base é `81cd1aad04e047198c2f5d1a965a437096934fe5`. Inbox herdado contém 8 blobs (6 testes sintéticos públicos Dot, 1 regressão e 1 intake); nenhum arquivo de inbox está no diff candidato. Não foi aberta a proposta Geo ou regressão para esta auditoria. O parse_history original continua aceitando registros legados, pois --unified se aplica apenas ao novo pedido antes de stage; os inválidos contam como rejeitados e não somem do Git. Exemplos sintéticos completos em auditoria privada `examples-validate.json`, não são roteiros reais ou autorização de envio. Para provar a unificação em runtime após revisão, emitir dois pedidos sintéticos de motores distintos, um commit cada, aguardar o primeiro PASS/receipt e revisar histórico antes do segundo. Isso não prova autoria independente Geo.
