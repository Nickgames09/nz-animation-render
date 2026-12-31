# RPG UI nativa do Toon-POV (revisão)
A Geo especifica a interface diretamente no JSON de direção; o motor desenha o Canvas na mesma exportação da animação. Não precisa de PNG manual, edição posterior, API paga nem áudio. Campos antigos continuam válidos. O campo opcional **rpg_ui** substitui as placas antigas **hud/nivel** somente naquele plano; a legenda continua como antes. Não usar no plano final com **escolha** (USAR / GUARDAR).

Cada plano aceita uma modalidade. Tempo em segundos **locais ao plano**, opcional: entrada (padrão 0) e saída (fim do plano); janela mínima 1,4s. A abertura, seleção, fechamento e animações são automáticos e determinísticos. Ficha: pelo menos 2,4s e 0,65s por cartão, o que for maior. O menu cobre a imagem deliberadamente durante a consulta; para ver reações depois, use saída antecipada. Para inventário e barras, prefira planos médios/abertos e confira que rostos não ficam sob o topo da UI.

## Exemplos de campos do plano

```json
{"rpg_ui":{"tipo":"ficha","classes":["guerreiro","mago","arqueiro","oculta"],"bloqueadas":["oculta"],"selecionar":"oculta","entrada":0.2,"saida":3.8}}
```
Classes: guerreiro, mago, arqueiro, ladino, curandeiro, paladino, oculta. De 2 a 4 cartas, sem repetição; selecionar é a classe destacada no fim. bloqueadas é opcional, subconjunto das classes; oculta sempre bloqueada. Os figurinos são desenhados pelo próprio motor.

```json
{"rpg_ui":{"tipo":"xp","nivel":2,"atual":70,"ganho":40,"meta":100}}
```
XP anterior **atual** e ganho são números inteiros. meta 1–9999, atual < meta, ganho 1–meta. nível 0–999. A barra enche, sobe no máximo um nível e mostra o resto. Mantenha o mesmo estado em planos posteriores: aqui resultam nível 3 e XP 10/100.

```json
{"rpg_ui":{"tipo":"item","item":"chave_roxa","quantidade":1}}
{"rpg_ui":{"tipo":"inventario","slots":[{"item":"chave_roxa"},{"item":"pocao","quantidade":2},null,{"item":"mapa"}],"selecionar":3}}
{"rpg_ui":{"tipo":"custo","item":"chave_roxa","recurso":"nivel","valor":1}}
```
Itens: chave, chave_roxa, pocao, mapa, simbolo, luneta, moeda. Quantidade de 1 a 99 (padrão 1). Inventário: 1–4 slots, null indica vazio; selecionar é índice opcional com item (começa em 0). Custo: recurso nivel, xp ou moeda; valor inteiro 1–9999. Estado de itens/XP é declarado pela Geo, não criado nem persistido pelo renderer. Não use custo para aplicar uma escolha; exclusivamente mostrar o preço antes do voto.

## Progresso e exploração
```json
{"rpg_ui":{"tipo":"missao","evento":"nova","titulo":"Proteja a ponte"}}
{"rpg_ui":{"tipo":"missao","evento":"etapa","titulo":"Ponte protegida","atual":1,"meta":3}}
{"rpg_ui":{"tipo":"missao","evento":"area","titulo":"Torre desbloqueada"}}
```
evento: nova, etapa, area ou concluida. titulo em português, texto simples de até 32 caracteres. atual e meta são opcionais em conjunto (meta 1–99; 0 ≤ atual ≤ meta). A barra representa o progresso já alcançado. A notificação não cria a missão nem muda o estado por si só. Os fundos mercado, bosque e portal estão disponíveis; em portal, o evento area ou concluida anima a abertura do portão, mas a direção precisa motivar a conquista. Na direção, faça a ação abrir acesso à próxima área, varie cenários, planos e reações; assegure que cada cenário tenha uma função narrativa, que a progressão seja evidente e que os valores continuem consistentes. A Geo deve revisar isso no vídeo (não só no JSON).

## Validação
Use o mesmo fluxo de check (geo/queue/check.json) antes do pedido de render. O adaptador rejeita campos desconhecidos, listas inválidas, referências externas, números fora dos limites e sobreposição de voto. Os testes do contrato e do estado visual executam no Actions. A validação não substitui QA de composição e legibilidade em movimento. Só homologar após parecer artístico da Geo e autorização de Nicolas; não publica nem agenda.

## Prova de interação mecânica (opt-in, aguardando QA)

`perfil: "acao-curta-portao"`, `tipo: "prova"`: quatro planos contínuos no fundo `portal`, 8–12s no total, único Nick. A sequência de `alavanca` é fixa: `aproximar`, `hesitar`, `puxar`, `abrir`. A prova usa o rig nativo, cabeça proporcional, pega nas duas mãos parentada ao próprio grip, dobradiça no mundo e portão que se eleva, HUD NV1/XP +20 e área desbloqueada. O guia de voz é somente estimado; exportação muda para revisão. A validação estrutural não comprova pegada, proporção, enquadramento, continuidade visual nem qualidade artística. Não usar esta exceção de quatro planos para episódios; não homologar o perfil antes do QA e aceite do Nicolas.
