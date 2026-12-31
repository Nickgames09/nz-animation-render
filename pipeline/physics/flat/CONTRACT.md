# NZ Física de movimento — gate reutilizável 2D/2.5D, voxel e gráficos
**Objetivo:** movimento convincente, peso, contato, ritmo e lógica espacial preservando a linguagem gráfica de cada técnica. Não altera render, não promete fotorrealismo e não substitui direção artística. Protótipo stdlib Python, offline, sem depender de motor; integração posterior em branches de teste.

## Dados obrigatórios por quadro real (não por chave de pose)
Cada adaptador grava antes da captura, com o estado efetivamente desenhado:

    {
      "frame": 30, "t": 0.5, "shot": "plano-1",
      "camera": [0.1, 0.0, 1.04],
      "actors": {
        "actor": {
          "root": [1.2, 0.8], "pose": [0.25, -0.31, 0.22, -0.15],
          "anchors": {"footL": [1.1,0.0], "footR": [1.35,0.15]},
          "on_ground": ["footL"], "scale": [1.1,0.91],
          "world_box": [0.9,0.0,1.5,1.9], "screen_box": [0.3,0.4,0.5,0.75]
        }
      }
    }

- Exporte como array, frame consecutivo e t=frame/FPS. Defina expected_frame_count e require_frame_index. PTS/quadros únicos e freeze perceptual continuam no QA de vídeo, não nesta biblioteca.
- Use coordenadas físicas **Y para cima** (Canvas/Paper Y para baixo deve ser convertido, incluindo pontos de contato). Unidade de mundo definida pelo perfil: metro se escala conhecida; unidades de personagem, bloco ou ilustração se estilizado. Nunca misture px/tela com física do mundo. Para 3D dimensions:3 (x,y,z), integrar com gate 3D dedicado para rig, COM, suportes móveis, capsule/swept collisions e raycast.
- shot é ID do corte real previsto no storyboard. Trocar shot reinicia derivados, nunca para esconder saltos dentro do plano. Entradas/saídas declaradas devem ser auditadas em subset explicitamente, não atores invisíveis arbitrários.
- pose: vetor fixo de juntas locais (ângulos contínuos sem wrap ou landmarks normalizados, mesma ordem, mesma escala). Não inclua câmera, root ou posição em tela; senão zoom falsifica atuação. Um ator rígido legítimo não precisa vetor de pose animada.
- anchors são pontos mundo já transformados pelo rig final, não coordenadas brutas. on_ground lista apoios da fase atual; um salto usa lista vazia. A duração de contato exigida vem de contact_required. Este gate usa plano horizontal fixo; rampas/escadas/plataformas móveis exigem normalização do apoio por superfície/local a cargo do adapter/gate 3D.
- Caixa mundo 2D [minX,minY,maxX,maxY]; 3D [minX,minY,minZ,maxX,maxY,maxZ]. Caixa tela 2D normalizada (ou px, consistente); overlap só para pares cuja visibilidade importa. BBox é aproximação de broad phase, não collision solver, deformação por pixel nem prova de ordem de Z. Contato de mão/objeto requer âncora/shape específica e QA instrumental dedicado, não bbox do corpo inteiro.
- camera é vetor estável de parâmetros (posição/zoom/ângulos contínuos). Checagem de congelamento usa delta da pose local; movimento da câmera é anotação do risco.
- Perfil é a especificação da ação, com intervalos explícitos por segundo para balística, pose exigida, contato obrigatório, squash e par. artistic_QA sempre pendente. Não conceder PASS a todas as físicas por omitir checks: o recibo lista campos de perfil declarados; só habilitar o que o adapter mede. Ausência de metadado exigido bloqueia.

## Exemplo de limites por cena

    {
     "fps":60,"expected_frame_count":540,"require_frame_index":true,"dimensions":2,
     "actors":{"actor":{
        "max_speed":4.0,"max_accel":11.0,"max_braking":9.0,
        "ground_y":0,"contact_tolerance":0.025,"plant_speed":0.12,
        "contact_required":{"start":0.1,"end":1.4},
        "max_pose_rate":16,
        "pose_required":{"start":0.1,"end":1.4,"min_change":0.003,"hold_max":0.25},
        "ballistic":{"start":1.5,"end":2.1,"gravity":9.8,"tolerance":1.1,"horizontal_accel":0.7},
        "squash":{"start":2.1,"end":2.4,"dimensions":2,"baseline":1,"tolerance":0.12}
     }},
     "pairs":[{"a":"actor","b":"parede","start":0,"end":1.4,"world":"separate","world_overlap_tolerance":0.02,"screen":"allow"}]
    }

**Atenção**: valores acima são exemplos em unidade física explícita, não limites universais. Se unidade = altura do personagem, converter gravidade para alturas/s². Aceleração real avaliada por diferenças finitas, sem arredondar posições. ballistic assume centro de objeto em voo livre, sem arrasto/propulsão/teleporte e fora da fase impacto. max_braking é decréscimo da magnitude da velocidade, não direção. Limites de squash preservam produto de escalas (área 2D ou volume aproximado 3D), só onde escolhido pela direção. intentional_contact permite gap ≤ contact_distance e penetração ≤ world_overlap_tolerance no intervalo; uma agarrada complexa exige shapes precisos.

## Perfis / adoção sem reescrever motores
| Família | Adaptador no draw/tick existente | Check objetivo | NÃO exigir sem contrato | QA artístico |
|---|---|---|---|---|
| Toon-POV, puppet/chibi, roundfolk | export root, pé em mundo, pose de ombro/cotovelo/punho, cabeça e olhos separados; interação âncora mão | contato/planted slip, local pose-rate + hold, root speed/accel, pair occlusion | gravity de fantasia; mão sobreposta intencional | peso no pé, overlap/anticipação, reação/expressões, pegada, ação legível |
| Paper cutout / After Effects code | transform de cada recorte incluindo eixo de junta, pés quando caminhando, layers em ordem | snap/contato (se aplicável), pose stale no plano que exige atuação, screen overlap de itens essenciais | deformação exagerada, movimento intencional em poses discretas, partículas artísticas | papel com massa e articulação, não placas flutuantes; sombras coerentes |
| Flat/isométrico | stateAt(t): objetos em coordenada mundo x/y/z, base do pé/roda, AABB por faixa, projetor original | transporte aceleração/frenagem, colisão mundo separada de visibilidade, contatos | balística de tiles/revelação que são metáforas de montagem | composição fixa é válida; escala/profundidade e progressão devem ser perceptíveis |
| Motion graphics / editorial / visualização | posições de objetos/painéis e textos no draw; anchors para itens que apoiam; intervalos de movimento solicitado | continuidade, caixas, aceleração/frenagem de UI sob perfil, área squash opt-in | gravidade do texto, poses de um gráfico, física literal de transformação | hierarquia, clareza, transição com leitura suficiente |
| Voxel / Minecraft construction | grid de blocos, coordenadas reais, frame de drop se drop sem magia; rigid root/wheels/legs só se personagem | colisão/respawn, contato de blocos ao assentar, translado suave, gravity opt-in | física realista para pop intencional de construção; personagem inexistente | massa do bloco, animação original, sem disfarçar snap/câmera; personagem com passo/heading quando existir |
| PS2 e outros 3D | transform de mundo e apoio por rig; chamar gate 3D do agente especializado e adaptador 2D de enquadramento | raiz/velocidade/aceleração, apoio, COM/rig/oclusão e swept collision no módulo 3D | gravidade uniforme em partes mecanicamente dirigidas | reflexos/sombras, escala, staging/câmera, ação/consecução |

## Adoção incremental
1. Escolher uma cena por família já existente. A direção marca antes o que é física literal, metáfora/efeito, contato proposital e pose/pausa dramática, no storyboard. Limites vêm do rig e da direção, não de um default global.
2. Sem mudar o motor: exportar frames.json no seek original junto da captura. Instrumentar cabeça, corpo e contatos *depois* do cálculo de transforms. Para 3D/diferentes planos de suporte, bridge para rotina 3D separada; para gráficos, projete caixas de texto/ícones. 
3. Teste sintético ruim/reparado por família (RED/GREEN), avaliação local de traços. Executar python physics_gate.py frames.json profile.json --output physics_receipt.json (exit 1 bloqueia); manter os thresholds no histórico da peça. O QA de frame único, decode, PTS e freeze permanece bloqueante separado.
4. Depois de integrar adapter e testar em branch isolada, uma prévia real de cada técnica, amostra frame a frame e vídeo; comparar com original. A direção avalia antecipação, follow-through, timing, peso/impacto, feedback da cena, silhueta e sombras. Nenhum merge, agenda ou publicação sem autorização e QA. 
5. Só replicar por estilo depois de mapear capacidades realmente disponíveis e validar evidência. Um mesmo gate não é aprovação automática dos estilos catalogados. Não force gravidade nem contato onde o estilo é metáfora. Não reduzir limite para passar.

## Limitações explícitas
AABB pode gerar falso positivo em formas inclinadas ou recortes e falso negativo de tunneling entre amostras rápidas. Use swept shapes/solver ou substep para objetos rápidos. Posição/pose amostradas podem ser adulteradas se renderer exportar antes do transform real: revisar adapter e comparar pixels em pontos-chave. Plano fixo não mede inclinação nem suporte móvel; 3D usa outro módulo. Conservação do produto das escalas é proxy, não malha deformável. Balística assume voo livre; use outros contratos para veículos, drag, arcos expressivos ou magia. O detector de pose local ignora expressão se ela não é exportada. Textos, sombras, áudio e atuação real exigem revisão artística; nenhuma métrica isolada substitui a aprovação do proprietário.

## Hardened contract and evidence boundaries
- Perfil fechado: chaves desconhecidas, booleanos numéricos, janelas inválidas/sem amostras, deriva sem amostras suficientes, caixa de tela degenerada, pose/câmera mudando dimensão e relógio absoluto fora de fase bloqueiam. `require_frame_index` valida frame inteiro e t=(first_frame+index)/fps; sample real 30/60 aceito, nunca converter 30 para 60 por duplicação.
- `not_evaluated` enumera categorias ausentes por ator (N/A ou sensor pendente conforme perfil). `objective_checks_passed` significa APENAS subset declarado medido, `publication:false` e `artistic_QA:pending` sempre. Se ground/contact ativado somente em certas fases, explicitar `contact_required` para exigir amostras. Para física 3D/suporte dinâmico, usar `../physics-qa.mjs` e não aplicar chão fixo a suportes rotativos.
- `audit_native_motion.py` mapeia estados world-root já exportados por renderer confiável (dados JSON), sem importar scripts. `trace_isometric.cjs` recebe callback de timeline auditado e mapa explícito de campos; não interpreta nenhum código vindo de payload. Ambos são root-only, sem inventar contato, wheel slip, pose ou colisão. Testes sintéticos `test_adapters.py`, `trace_isometric.test.cjs`.
