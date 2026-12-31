# Registry de física — todos os estilos do catálogo público
Arquivo `style-physics-registry.json`: **83 IDs únicos**, extraídos somente do catálogo público `docs/NZ-STYLE-TEMPLATES.json` no commit `c1e9ccb2f19ba15d4435fd6d0832a6f352c9dc68`. O hash de IDs ordenados é verificado em testes; nenhum ledger, fila, roteiro, voz, status de produção, cache, ou recibo privado foi copiado. A classificação em famílias é uma hipótese de aplicabilidade técnica nossa, não validação de capacidade de cada engine.
## Como usar
```js
import fs from 'node:fs';
import {resolveStyle} from './style-physics-registry.mjs';
const registry=JSON.parse(fs.readFileSync('pipeline/physics/style-physics-registry.json','utf8'));
const r=resolveStyle(registry,'reel-skills-retro-collage',{
  space:'2.5d',native_fps:60,actions:['vehicle_roll','paper_cutout'],
  available:['frame_index','native_time','shot_id','native_fps','expected_frame_count','post_transform_sample']
});
```
- Escolher **ações explicitamente declaradas para o plano**, não inferir evento físico de nome do estilo. `family_hints` apenas indica caminhos típicos; outros eventos são reportados como `unproven_actions` e precisam revisão/implementação do motor. `actions:[]` significa ausência de declaração e mantém todos checks unvalidated, nunca tudo N/A.
- `check_fields` são semânticas mínimas de sensores concretos, não dados de roteiro. Cada adapter mapeia esses sensores para o estado real pós-transform do renderer. Ex.: bone_endpoints vêm da pose real; wheel_angle_continuous do draw/mesh, não do roteiro; flow volume do solver, não da quantidade artística de sprites. `available` informa campos presentes, não que valores são válidos ou que foram medidos.
- Cada check fica **unvalidated** (aplicável com sensores faltando, ou presentes mas ainda sem medição) ou **not_applicable** (ação explicitamente declarada não necessita). `ready_for_measurement:true` só significa formato/fields prontos, nunca QA pass. Retorno global sempre unvalidated, publicacao/approval false, visualQA PENDING.
- Base em todos planos: clock nativo 30/60 informado, índice/t/shot/contagem, unidades/eixos, câmera/projeção, enquadramento, QC real de mídia (PTS, frames únicos, black/freeze). Não inventar 60FPS quando renderer só retorna 30, não duplicar quadros por FFmpeg.
### Perfis mínimos (exemplos)
| Ação | Sensores além da base | N/A explícito quando não declarado |
|---|---|---|
| Personagem caminhando/atuando | root, pose local, comprimento/limites de ossos, âncoras pé/suporte, janela contato, colisores | voo/gravidade livre; mão/objeto se não manipula |
| Personagem segurando/entregando | hand anchors, object local anchors, grip IDs, ownership, colisão/swept | roda e fluidos |
| Equilíbrio quase estático | massas, COM world e footprint de apoios | COM estático não serve para acrobacia aérea |
| Voo livre físico | centro world, gravidade, janelas e exceções de forças, colisão/sweep | não forçar g em efeito mágico, gráficos ou pan de câmera |
| Veículo com roda | root, velocidade/accel/brake, raio/ângulo/eixo, contato patch, suporte, slip relativo, sweep | ossos humanos N/A se não há piloto rig |
| Construção/apoio | face/shape, suporte, estado de montagem, colisão e transições de carga | queda só se explicitamente live ballistic |
| Fluido literal | posições/velocidades, massa/volume, limites, fontes/sumidouros, evidência solver | não fingir gate físico de fluidos para aurora/glow abstrata |
| Papel/flat | pivot/CTM locais, peso/contato quando ação, layer order/oclusão, velocidade/root, squash quando escolhido | não forçar COM/gravidade literal em papel recortado abstrato |
| Gráfico/UI/motion | valores/regras/ordem, legibilidade, transições e composição | gravidade, pés, rodagem, corpo, deformação física |
Os 83 IDs têm critérios; **nenhum passa por estar no registry**. Ativação por ação e por renderer validado; usar flat gate ou 3D conforme espaço físico real, não simplesmente a extensão do arquivo.
## Nova prova de adapter 2D
`flat/wheel-contact.mjs`: rolling constraint em 2D y-up, coords relativas ao suporte, ângulo contínuo CCW, raio nominal, contato/gap e slip por diferença finita, câmera affine fixa separada do root.
`flat/retro-draw-adapter.mjs`: instrumenta exatamente o source público auditado e pinado no commit 0ade066e972ea0be9e24a2f680adcd05cdf4125d (`engines/reel-retro-collage-v2-proof/{plan.js,story-kit.js,scene.js}`). Arquivos de source **não copiados** aqui; SHA256 individual obrigatório, nenhuma URL/download pelo adapter. Ao chamar com os três arquivos locais confiáveis, executa state/draw real (renderAt / RS.put) com mock Canvas transform stack; captura chamadas de roda e matriz affine, subtrai transform de root para medir câmera, converte eixo Y e ângulo, mede solo nominal/radius e rolling relative ao suporte. Não produz imagem/MP4, não é sandbox de código arbitrário; apenas source auditado pinado. Não é prova de tire pixels, atrito/COM, malha/colisão dinâmica, cadência perceptual ou arte. Sem voo declarado, gravidade N/A.
```sh
node --test pipeline/physics/style-physics-registry.test.mjs pipeline/physics/flat/wheel-contact.test.mjs
# Optional source-only measured test: provide an existing local audited checkout of the exact public pin.
NZ_RETRO_SOURCE=/path/to/audited/engines/reel-retro-collage-v2-proof node --test pipeline/physics/flat/retro-draw-adapter.test.mjs
```
O adapter source é adicional à prova genérica PS1 3D; todos outros engines ainda requerem integração. Nunca copiar receipts privados ou source de roteiro para a branch de critérios. Sem Actions, instalação, merge ou publicação deste registry code-only.
