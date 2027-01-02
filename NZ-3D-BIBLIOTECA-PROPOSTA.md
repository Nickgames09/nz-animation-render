# NZ — Biblioteca reutilizável 3D: inventário mínimo / proposta v0

**Estado:** inventário de código existente verificado em commits fixos, não biblioteca executável ou nova homologação. Sem copiar a skill privada da referência. Geo produz histórias novas; os mentores dão manutenção nos motores originais. Catálogo e IDs abaixo são propostas para a futura interface, e os elementos ainda estão acoplados às cenas de prova.

## Componentes realmente encontrados

| ID proposto | Família | Componente já presente e limitação | Fonte verificável |
|---|---|---|---|
| `rbx-kid-hoodie` | Roblox nativo | `makeKid`, variante cabelo swoop, hoodie, pele/roupa/sapato do A. Não criar geometria nova. | [scene.mjs](https://github.com/Nickgames09/nz-animation-render/blob/be497b86c8737e3fdca69ff3f7dbc726456f125b/engines/claude-roblox-gallery/scene.mjs) |
| `rbx-kid-bob` | Roblox nativo | `makeKid`, variante cabelo bob, camiseta/roupa do B. Mesmo rig preservado. | mesma fonte |
| `rbx-galeria` | Roblox nativo | `makeStage`, piso quadriculado, paredes, bancos laterais, quadros e suporte articulado com pegada. Atualmente composição embutida; extrair factory sem alterar medidas. | mesma fonte |
| `rbx-stand`, `rbx-walk`, `rbx-reaction`, `rbx-grip` | Roblox nativo | `POSES.stand`, `gaitAt`, `solveLeg`, `animateWalker`, `animateFriend`, `contact`. Preservar ancoragem de sola, limites de joelhos e alvo real; não parametrizar marcha antes dos testes. | [timeline.mjs](https://github.com/Nickgames09/nz-animation-render/blob/be497b86c8737e3fdca69ff3f7dbc726456f125b/engines/claude-roblox-gallery/timeline.mjs) e cena |
| `lp-rover` | Low-poly | Rover original articulado `rob/head/wheels/arm0/arm1/claw`; trajetória, rodas e pegada acopladas à manivela. Não é rig humano. | [scene.mjs](https://github.com/Nickgames09/nz-animation-render/blob/d6f576051b50bba7ab532eb782020e1ce24d4b60/engines/claude-lowpoly-proof/scene.mjs) |
| `lp-estacao` | Low-poly | Piso procedural, rochas, base, estação, antena, painel e manivela com alvo físico; câmera da cena. | mesma fonte |
| `lp-rover-approach`, `lp-rover-contact` | Low-poly | `sceneAt`: deslocamento/rotação de rodas, contato e alinhamento, movimento de cabeça. Somente para o rover compatível. | [timeline.mjs](https://github.com/Nickgames09/nz-animation-render/blob/d6f576051b50bba7ab532eb782020e1ce24d4b60/engines/claude-lowpoly-proof/timeline.mjs) |
| `ps1-jardim-ponte` | Reel PS1 | Jardim, estrada, ponte, estufa, água, árvores; texturas procedurais originais. | [scene.js](https://github.com/Nickgames09/nz-animation-render/blob/022b3ee84844f72ba550886a9822ad7e31c8fc6a/engines/reel-ps1-jardim/scene.js) |
| `ps1-cart-motorista` | Reel PS1 | Veículo com quatro rodas, motorista sentado e duas caixas de mudas; composição fixa. Não prometer pose em pé nem rig humano independente enquanto não validado. | mesma fonte |
| `ps1-cart-drive` | Reel PS1 | `pose(t)` e `QA(t)` validam rodas, carga, margem da ponte, projeção e suporte. | mesma fonte |

Roblox usa STYLE KIT nativo MIT verificado por blob b2cc58b0ddff32bf39087e473e6dd9e41be960e4 e pin e225238a715e5533c0c8f1579eb159a2b849760a, via [prepare.mjs](https://github.com/Nickgames09/nz-animation-render/blob/be497b86c8737e3fdca69ff3f7dbc726456f125b/engines/claude-roblox-gallery/prepare.mjs), nunca importa história do exemplo. Prova Roblox V4 53092603620 PASS; low-poly 52977174418 PASS; PS1 jardim 53026857509 PASS. **A prova das cenas não prova que cada módulo já é independente.**

## Interface proposta — não disponível ainda

`nz-cena validar pedido.json` → seleção de IDs fechados/versões e compatibilidades, validação de escopo, geometria, caminhos de ação e colisões, geração de peça canônica + SHA, sem render.

`nz-cena preparar pedido.json` → apenas IDs validados geram pedido da oficina, no formato já autorizado pelo gateway. Geo submete e baixa pelo cliente da oficina; check/render separados. Sem payload de código, URL ou caminho arbitrário. QA físico e artístico continuam separados, aprovação humana final indispensável.

Exemplo conceitual (não enviar à fila atual):
```json
{"schema":1,"motor":"roblox-nativo","cenario_id":"rbx-galeria","atores":[{"id":"a","preset":"rbx-kid-hoodie"},{"id":"b","preset":"rbx-kid-bob"}],"acoes":[{"ator":"a","pose":"rbx-walk","inicio_frame":0,"fim_frame":240},{"ator":"b","pose":"rbx-reaction","inicio_frame":240,"fim_frame":360}],"camera":"tres-quartos","fps":60}
```

## Primeira implementação após revisão da proposta

1. Extrair factories apenas da cena Roblox comprovada, manter modelo/pin e relações de coordenadas, validar cada objeto contra a referência. Sem reusar roteiro.
2. Cada preset vira módulo declarativo com capacidade documentada (tipo de rig, pontos de contato, escala, câmera permitida); teste de composição de dois personagens sem cruzamentos e pé/pegada correta, checks determinísticos.
3. Só então adaptar ao gateway em branch de teste isolada; provar um novo cenário/ação técnico original, não dizer que virou rota ativa antes de QA.
4. Repetir para rover e PS1 jardim; driver permanece acoplado inicialmente. Não misturar rigs/pose entre famílias sem prova.
5. Geo recebe inventário, exemplo e relatório. Sem instalar dependência, custos, merge, publicação ou agendamento sem aceite.
