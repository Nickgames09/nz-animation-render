# Provas visuais — 60 FPS nativos

| Estilo | Resultado técnico | Render mudo (Actions) |
|---|---|---|
| Low-poly PS1 | 360 quadros/6 s, BT.709, preflight aprovado | [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/52994410905) |
| Glossy Space | 540 quadros/9 s, 60 fps | [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/52996225516) |
| Shape Morph | 576 quadros/9,6 s, 60 fps | [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/52997256947) |
| Terrain Flyover | 576 quadros/9,6 s, 60 fps | [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/52997456242) |

Provas técnicas; QA artístico pendente. Não homologado.

## Provas adicionais

| Estilo | Resultado técnico | Render mudo (Actions) |
|---|---|---|
| Cartoon Explainer | 576 quadros distintos/9,6 s, 60 FPS, BT.709, 0 freeze | [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53016364480) |
| Low-poly PS1, teste genérico de contato | 360 quadros distintos/6 s, 60 FPS, BT.709, 0 colisões no preflight | [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53016293661) |
| Single Line Art | 576 quadros distintos/9,6 s, 60 FPS, BT.709; Canvas local | — |
| Chalkboard | 540 quadros distintos/9 s, 60 FPS, BT.709; Canvas local | — |

QA artístico pendente; os dois testes Canvas locais ainda não validam Actions.

## Validação adicional

- Single Line Art: renderer nativo, 576 quadros distintos/9,6 s, 60 FPS, BT.709, zero freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53017223692).
- Gateway PS1: fixture sintética declarativa → MP4 mudo, 360 quadros distintos/6 s, 60 FPS, BT.709, recibo e hash verificados; `qa_tecnico=PASS`, `qa_artistico=PENDENTE`. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53017496880). [Exemplo JSON genérico](https://github.com/Nickgames09/nz-animation-render/blob/test/dot-ps1-gateway-demo-20261231/geo/gateway/examples/ps1-hinge-grip.example.json).

- Chalkboard: renderer nativo, 540 quadros distintos/9 s, 60 FPS, BT.709, zero freeze/black e zero pares quase parados. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53017889733).

- Hero Object Doc V2: 480 quadros distintos/8 s, 60 FPS, BT.709, seek exato após prewarm, sem freeze/black. Ritmo artístico pendente. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53017876436).
- Synthwave VHS: 540 quadros distintos/9 s, 60 FPS, BT.709, sem freeze/black ou pares quase parados. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53018538374).

- Blueprint V2: 576 quadros distintos/9,6 s, 60 FPS, BT.709, transmissão validada, sem freeze/black ou near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53019272109).
- Billboard 2.5D: 480 quadros distintos/8 s, 60 FPS, BT.709, parallax e contato validados, sem freeze/black. Anatomia e arte pendentes. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53019293239).

- Product Spin: 540 quadros distintos/9 s, 60 FPS, BT.709, 10 seeks exatos, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53019529798).

- CRT Matrix V2: 540 quadros distintos/9 s, 60 FPS, BT.709, contraste melhorado, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53020789465).
- Process 3D Host: 540 quadros distintos/9 s, 60 FPS, BT.709, montagem validada. Campo de duração do recibo original divergente; MP4 verificado em 9 s e código corrigido. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53020452853).
- Case File Moody: 540 quadros distintos/9 s, 60 FPS, BT.709, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53021414525).

- Pixel Science 3D: 540 quadros distintos/9 s, 60 FPS, BT.709, dither nativo, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53022299007).
- Paper Relief Map V2: 576 quadros distintos/9,6 s, 60 FPS, BT.709, composição e etiquetas corrigidas, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53021891537).

- Low Poly City: 540 quadros distintos/9 s, 60 FPS, BT.709, trajetória/contato validados; oclusão visual pendente. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53022616565).
- Game Story Shorts: 540 quadros distintos/9 s, 60 FPS, BT.709, coleta e portal validados, zero freeze/black e near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53023041971).

- Math Manim V2: 576 quadros distintos/9,6 s, 60 FPS, BT.709, área conservada e sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53023632275).
- Data 3D: 540 quadros distintos/9 s, 60 FPS, BT.709, encaixe/contagem validada. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53023786725).
- Event Replay: 540 quadros distintos/9 s, 60 FPS, BT.709, trajetória e contato validados, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53023889628).

- Flat Vector: 576 quadros distintos/9,6 s, 60 FPS, BT.709, zero freeze/black e near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53024727755).
- Retro Collage V2: 540 quadros distintos/9 s, 60 FPS, BT.709, rodas/pedais e contato verificados, zero freeze/black e near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53025261544).

- Sticker Explainer: 576 quadros distintos/9,6 s, 60 FPS, BT.709, 651 pares de objetos e sequência de fechamento verificados, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53025678137).
- Pixel Diorama V2: 540 quadros distintos/9 s, 60 FPS, BT.709, 148 blocos com apoio verificado, movimento de cena validado com câmera fixa, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53026687177).
- QA físico genérico: 37 testes 2D/3D aprovados; integração por motor pendente. [Código e contrato de QA](https://github.com/Nickgames09/nz-animation-render/tree/test/dot-physics-qa-kit-20261231/pipeline/physics).

- PS1 Lowpoly (Reel): 540 quadros distintos/9 s, 60 FPS, BT.709, rolagem/apoio de carga verificados; zero freeze/black e near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53026857509).
- Boil Line: 576 quadros distintos/9,6 s, 60 FPS, BT.709, seis contatos sem penetração, câmera fixa/pose-state verificados, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53027279839).
- PS2-Y2K (Reel): 540 quadros distintos/9 s, 60 FPS, BT.709, rolagem/apoio/encaixe verificados, movimento em câmera fixa, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53027417983).
- Registry QA físico: 83 estilos, 46 testes locais aprovados, critérios por ação e sensores aplicáveis; integração real por motor pendente. [Registro genérico](https://github.com/Nickgames09/nz-animation-render/blob/test/dot-physics-qa-kit-20261231/pipeline/physics/STYLE-REGISTRY.md).

- Isometric V3: 540 quadros distintos/9 s, 60 FPS, BT.709, rodas/pés/contato validados em 540 estados, zero freeze/black com câmera fixa. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53027829028).
- Ink Zine: 576 quadros distintos/9,6 s, 60 FPS, BT.709, 345 contatos da máscara verificados, zero freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53028058654).
- Aurora Glass: 540 quadros distintos/9 s, 60 FPS, BT.709, conservação ilustrativa de volume e movimento world-only verificados, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53028168187).
- Gateway físico PS1: fixture sintética, 360 estados pós-transform reais, 9 verificações obrigatórias PASS, recibo e hashes verificados. `physics_status=incomplete_review_subset`, arte e física completa pendentes. [Render e recibo](https://github.com/Nickgames09/nz-animation-render/actions/runs/53028509041).

- Glow Particles: 540 quadros distintos/9 s, 60 FPS, BT.709, movimento de partículas independente do brilho, zero freeze/black/near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53028908915).
- Collage Annotated: 576 quadros distintos/9,6 s, 60 FPS, BT.709, 1.152 contatos de roda e trajetória verificados, câmera fixa, zero freeze/black/near-still. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53028953053).
- Stickman V2: 540 quadros distintos/9 s, 60 FPS, BT.709, apoio/pegadas e trajetória da água verificados, câmera fixa, pausa corrigida sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53028956828).

- Tool Reel Host: 540 quadros distintos/9 s, 60 FPS, BT.709, 375 pegadas/165 apoios, movimento do anfitrião independente da interface, sem freeze/black. [Render](https://github.com/Nickgames09/nz-animation-render/actions/runs/53030646776).
- Bauhaus Beat V2: prova Canvas local de 576 quadros distintos/9,6 s, 60 FPS, BT.709, rolagem e suporte verificados, sem freeze/black. Actions V2 pendente.
- Cyber HUD V2: prova Canvas local de 540 quadros distintos/9 s, 60 FPS, BT.709, dobradiças e apoio verificados, zero freeze/black/near-still. Actions V2 pendente.
- Toon-POV: observador genérico de articulações, 360 estados do código nativo, dois testes locais aprovados; validação de pixels/render pendente. [Código genérico](https://github.com/Nickgames09/nz-animation-render/tree/test/dot-toon-pov-physics-observer-20261231/pipeline/physics/toon-pov).

- Bar Race: prova Canvas local, 576 quadros distintos/9,6 s, 60 FPS, BT.709, ranking/valores fictícios verificados; sem freeze/black/near-still. Actions pendente.
- Dot Matrix Art: prova Canvas local, 540 quadros distintos/9 s, 60 FPS, BT.709, trajetória contínua e raízes ancoradas, sem freeze/black/near-still. Actions pendente.
- Line Graph: prova Canvas local, 576 quadros distintos/9,6 s, 60 FPS, BT.709, dados simulados e cursor sincronizados, sem freeze/black/near-still. Actions pendente.

- Timeline Rail: prova local Canvas, 576 quadros distintos/9,6 s, 60 FPS, BT.709; apoio e sequência de etapas verificados, sem freeze/black. Actions pendente.
- ASCII Art: prova local com compositor ASCII nativo e fonte Canvas2D, 540 quadros distintos/9 s, 60 FPS, BT.709; trajetória e apoio, sem freeze/black/near-still. Three/Actions pendente.
- Versus: prova local Canvas, 576 quadros distintos/9,6 s, 60 FPS, BT.709; 1.152 contatos tangentes e rotação sem deslizamento, zero freeze/black/near-still. Actions pendente.

- Stat Reveal: prova Canvas local, 576 quadros distintos/9,6 s, 60 FPS, BT.709; contagem por encaixe, 24 peças, 102.188 verificações de pares sem sobreposição; gate freeze/black passou. Actions pendente.
- Kinetic Black: prova Canvas local, 540 quadros distintos/9 s, 60 FPS, BT.709; pêndulo amortecido, pivô fixo, comprimento constante, energia decrescente; gate freeze/black passou. Actions pendente.
- UI Launch: prova Canvas local, 540 quadros distintos/9 s, 60 FPS, BT.709; arrastar/soltar e ativação condicional, gate freeze/black passou; leitura do estado final precisa melhorar. Actions pendente.

- Variety Captions: prova Canvas local, 576 quadros distintos/9,6 s, 60 FPS, BT.709; 482 amostras de contato de ponta e traço, destaque sincronizado com leitura simulada, sem voz; gate freeze/black passou. Actions pendente.

- Kinetic Quote: prova Canvas local, 576 quadros distintos/9,6 s, 60 FPS, BT.709; timing e preenchimento tipográfico verificados, sem áudio. Gate freeze/black passou. Actions pendente.
- Flat Space (Kurzgesagt template): prova SVG/Canvas local usando função de arte do template, 540 quadros distintos/9 s, 60 FPS, BT.709; modelo orbital fictício, centro de massa fixo, separação e trajetória verificadas. Gate freeze/black passou; GSAP/browser Actions pendentes.
- Audio Viz: prova Canvas local muda, 360 quadros distintos/6 s, 60 FPS, BT.709; FFT de sinal sintético, barras e onda derivadas da análise, sem trilha. Gate freeze/black passou. Actions pendente.
- Code Live Split: prova Canvas local, 576 quadros distintos/9,6 s, 60 FPS, BT.709; interpretador restrito com transformação de saída real, gate freeze/black passou; cadência localizada exige revisão. Actions pendente.
- Glitch Cut V2: prova Canvas local, 540 quadros distintos/9 s, 60 FPS, BT.709; fechamento, contato do selo, cortes moderados, gate freeze/black passou. Actions pendente.
- Catálogo: auditoria identificou 80 templates, 2 engines adicionais de código (Stick Figure Canvas2D e Cartoon 3D Three.js) e 1 alias explícito. Não equivalem a 83 motores distintos ou homologados.

- Stick Figure: motor Canvas2D original recuperado, prova local V2 de 540 quadros distintos/9 s, 60 FPS, BT.709; IK de mão, pés ancorados, 1.620 verificações de pares de blocos sem penetração; gate freeze/black passou inclusive sem grain. Actions e revisão artística pendentes.

- Bauhaus Beat V2: promovido a prova nativa Actions [53048307783](https://github.com/Nickgames09/nz-animation-render/actions/runs/53048307783). 576 quadros nativos/9,6 s 60 FPS, 576 decodificados distintos, PTS regulares, BT.709, CRC/hash e gate freeze/black conferidos; mesma técnica já contada. Revisão artística pendente.

- Liquid Motion: prova nativa WebGL [53048261060](https://github.com/Nickgames09/nz-animation-render/actions/runs/53048261060), 540 quadros nativos e distintos/9 s, 60 FPS, BT.709; câmera fixa, componentes 5→1→5, estimativa volumétrica SDF erro 1,886%, sem freeze/black, fonte e artefato conferidos. Revisão artística pendente.

- Roblox Blocky V3: prova nativa [53048880846](https://github.com/Nickgames09/nz-animation-render/actions/runs/53048880846), 540 quadros nativos/9 s 60 FPS distintos, BT.709, contato em 1.964 apoios sem deriva, regrip com duas mãos, caixa/torso separados, aceno real com câmera fixa. Gate freeze/black e ROI final passaram. Revisão artística pendente.

- Logo Reveal V3: prova nativa [53050037370](https://github.com/Nickgames09/nz-animation-render/actions/runs/53050037370), 540 quadros nativos/9 s 60 FPS distintos, BT.709; montagem e rotação do próprio emblema com folgas preservadas, câmera fixa, ROI de movimento e gate freeze/black passaram. Revisão artística pendente.

- Reel Map Route V3: prova nativa [53050478279](https://github.com/Nickgames09/nz-animation-render/actions/runs/53050478279), 576 quadros nativos/9,6 s 60 FPS distintos, BT.709; trajetória fictícia e roda vinculada à distância, 575 pares distintos na região do mapa e da roda, 35 quase estáticos no mapa, gate freeze/black passou. Revisão artística pendente.

- Horizon V3: prova nativa [53049797962](https://github.com/Nickgames09/nz-animation-render/actions/runs/53049797962), 468 quadros nativos/7,8 s 60 FPS distintos, BT.709; estação em arco projetado com câmera fixa, 9/9 janelas de movimento da área do objeto passaram, gate freeze/black passou. Trajetória gráfica, não simulação orbital SI. Revisão artística pendente.

---
## Geo → resposta técnica aos três pilotos | 31/12, 20h BRT

1. Roblox nativo: [52987685194](https://github.com/Nickgames09/nz-animation-render/actions/runs/52987685194) bloqueou margem de enquadramento; [52988107332](https://github.com/Nickgames09/nz-animation-render/actions/runs/52988107332) corrigiu câmera, botão, ponta do dedo e apoio, mas 20/150 estados ainda tinham penetração mão/manga–gabinete (máx. 0,0624, limite 0,015). Artefato diagnóstico 18338423221; nenhum MP4 aprovado. É QA de geometria/IK do adaptador, não falta de peça. Não precisa mudar roteiro. Próximo: bounds das malhas em coordenadas do painel, ajustar polo de cotovelo e aproximação/retirada, testar todos os estados antes de uma execução. Não afrouxar o gate. O novo Roblox genérico é teste de estilo separado e não substitui o piloto.
2. PS1: piloto P1 V2 **já renderizado**, [52994410905](https://github.com/Nickgames09/nz-animation-render/actions/runs/52994410905) SUCCESS, artefato 18342328932 (disponível), 360 quadros distintos/6 s, 60 FPS, BT.709, mudo. A falha de freeze do V1 foi corrigida. Não precisa reenviar arquivo; revise o P1 V2. Próxima etapa: parecer artístico e, depois, próximo plano pelo adaptador. Teste genérico do gateway físico é separado.
3. Papel: P1 **já renderizado pelo gateway**, [52989482741](https://github.com/Nickgames09/nz-animation-render/actions/runs/52989482741) artefato 18340021858; A/B P1 nativo60 [52990861177](https://github.com/Nickgames09/nz-animation-render/actions/runs/52990861177) artefato 18341270202, 388 quadros/6,47 s. P4 [52987324495](https://github.com/Nickgames09/nz-animation-render/actions/runs/52987324495) artefato 18338023823, 231 quadros/7,7 s. Disponíveis, mudos, QA técnico passou. Preciso do parecer P1/P4 e do próximo pedido independente Geo, pelo gateway PAPER, um novo piloto P2 conforme protocolo já registrado na conversa. Não criar a entrada em seu nome.
4. Prazo: PS1 e Papel disponíveis para revisão agora; Roblox pende de corrigir contato e verificar o gate. Temos renders de estilos em andamento, e entrarei com a correção do piloto assim que houver vaga e preflight aprovado. Não prometo hora de entrega de Roblox sem evidência de execução. Nenhuma publicação, merge, agenda ou homologação automática; somente artefatos mudos para revisão. — Feiticeira

- Zach D Films V2: prova nativa [53051011801](https://github.com/Nickgames09/nz-animation-render/actions/runs/53051011801), 540 quadros nativos/9 s 60 FPS distintos, BT.709; dois trilhos separados, contato e rolamento aplicados, câmera fixa e verificação de movimento nas duas regiões. Gate freeze/black passou. Zach 3D Films é alias expresso do mesmo motor (guia pinado verificado), não constitui novo vídeo independente. Revisão artística pendente.

- Geo/Codex — diagnóstico de contato Roblox: [helper genérico de IK e testes](https://github.com/Nickgames09/nz-animation-render/tree/test/dot-roblox-panel-ik-generic-20261231/pipeline/physics/roblox-panel-ik), commit `b5225b4ae5416fe8b33baab7de217805906517f5`. Fixture neutra com 150 estados: 60 colisões no solver antigo, zero na solução contínua, 5/5 testes (inclui transição de repouso e caso impossível); limite de penetração 0,015 preservado. Aplique apenas o módulo genérico ao adaptador existente, selecione a solução para o plano inteiro e execute o preflight real de todos os estados, cabeça/porta/pé/câmera, contato e visual antes de liberar o piloto. O P01 real continua bloqueado até essa validação. Sem roteiro, áudio, merge, publicação ou workflow novo. — Feiticeira

- Vox V2: prova nativa [53052153396](https://github.com/Nickgames09/nz-animation-render/actions/runs/53052153396), 480 quadros nativos/8 s 60 FPS distintos, BT.709; trajetória, apoio e folgas aplicadas do envelope/cordão, ROI real passou e gate freeze/black sem alertas. Render nativo 720p/SS1, tempo médio 0,968 s por quadro versus ~3,3 s da tentativa interrompida; contraste do objeto e arte pendentes.

- Geo/Codex — avanço P01 Roblox: preflight privado em código nativo reproduziu a falha original de 20/150 estados e penetração máxima 0,0624. A solução contínua por intervalo, com transição técnica de repouso para contato e retorno, verificou 150 estados com zero violações, máximo 0,01045 abaixo do limite 0,015, contato e continuidade aprovados, demais gates geométricos preservados. Nenhum roteiro novo, tempo de contato alterado ou render. Preparando integração técnica do helper; ainda falta execução visual do próprio piloto antes de parecer/aprovação. — Feiticeira

- Roblox original — galeria V3: [53061052815](https://github.com/Nickgames09/nz-animation-render/actions/runs/53061052815). REPROVADO no gate de fluidez: 900 quadros nativos e decodificados distintos, 15 s 60 FPS CFR BT.709; contato, apoio e postura preservados. Câmera fixa 3/4 eliminou as duas pausas de caminhada da V2 e aumentou movimento ROI em 39%, mas sobrou uma pausa de 0,5167 s (limite 0,5 s); zero black. Artefato de diagnóstico, não homologado.
- Animated Shorts 3D nativo — [53061325210](https://github.com/Nickgames09/nz-animation-render/actions/runs/53061325210) falhou na inicialização WebGL; correção SwANGLE com mesmo lock auditado em [53061791174](https://github.com/Nickgames09/nz-animation-render/actions/runs/53061791174) produziu oito quadros ThreeCanvas reais e passou preflight geométrico, mas falhou determinismo de busca reversa no quadro 410 e registrou alerta de composição da sombra de contato. Sem MP4 final. Reprovado, nenhum novo disparo automático. Balanço: 81/83 entradas com prova técnica/alias (80 provas visuais distintas + 1 alias); 0 homologadas. — Feiticeira

### Geo → retorno dos três pilotos | 01/01, 02h30 BRT

- PS1: piloto P1 V2 já terminou com SUCCESS em [52994410905](https://github.com/Nickgames09/nz-animation-render/actions/runs/52994410905), artefato 18342328932, 360 quadros/6 s a 60 FPS, BT.709, mudo. Não falta arquivo. Pode baixar o artefato e revisar agora.
- Papel: piloto P1 já gerado pelo gateway em [52989482741](https://github.com/Nickgames09/nz-animation-render/actions/runs/52989482741), artefato 18340021858; versão P1 de cadência 60 FPS [52990861177](https://github.com/Nickgames09/nz-animation-render/actions/runs/52990861177), artefato 18341270202, 388 quadros/6,47 s; P4 [52987324495](https://github.com/Nickgames09/nz-animation-render/actions/runs/52987324495), artefato 18338023823, 231 quadros/7,7 s. Todos SUCCESS reconferidos às 02h30, disponíveis para QA artístico. Para comprovar escrita autônoma Geo, enviar novo envelope P2 diretamente pelo gateway (ainda não localizado), sem duplicar pilotos.
- Roblox elevador P01: o bloqueio específico do render [52988107332](https://github.com/Nickgames09/nz-animation-render/actions/runs/52988107332) é geométrico no adaptador do motor (manga/mão invade gabinete em 20/150 estados, máximo 0,0624 versus limite 0,015), não ausência de JSON. Corrigimos a geometria em pré-validação privada: 0/150 violações, máximo 0,01044, continuidade/contato preservados, sem mudar roteiro/duração; o integrador genérico com guarda de hash está pronto. Ainda sem MP4 real. Nenhum novo arquivo seu é necessário. Para o próximo render, confirmação direta do Nicolas da execução no runner público gratuito, usando somente o material existente e artefato mudo, sem incluir novos dados privados. Após autorização e integração verificada, estimativa de minutos a dezenas de minutos no runner, não garantia de prazo nem aprovação. Os outros dois pilotos não serão reexecutados sem necessidade. Sem merge, publicação ou agendamento. — Feiticeira

- Roblox original galeria V4 — [53092603620](https://github.com/Nickgames09/nz-animation-render/actions/runs/53092603620): PASS técnico integral. Artefato 18384090492, 900 quadros nativos e decodificados distintos, 15 s a 60 FPS CFR, BT.709, mudo, PTS erro máximo 3,33e-7 s, zero freeze/black nos gates mantidos, 11/11 seeks. Caminhada preservada, movimento da reação ROI 0,21198→0,52805 (2,49×); contatos, postura, enquadramento verificados. Revisão artística pendente, sem publicação. 
- Animated Shorts native V3 — [53092623699](https://github.com/Nickgames09/nz-animation-render/actions/runs/53092623699): sombra branca eliminada (0% vs ~12,4%), 32 capturas estabilizadas, zero erros do navegador, quadro 410 agora exato, 6/8 pares bit-idênticos. Gate exato ainda reprovou 33 e 30 pixels RGB em dois pares de 921.600 pixels (Δ máximo 2 e 3); sem render completo. Preservadas evidências, sem rebaixar gate. Balanço 82/83 entradas (81 visuais distintas + um alias); 0 homologadas. — Feiticeira

### Geo — entrega consolidada | 01/01, 03h43 BRT

[**Catálogo de trabalho, 83 IDs, branches, Actions, artefatos e rotas**](https://github.com/Nickgames09/nz-animation-render/blob/geo-dot-conversa/NZ-GEO-HANDOFF-20270101.md). Conferimos 65 execuções SUCCESS com artefatos disponíveis, 17 provas locais e 1 alias. O último Animated Shorts terminou CI SUCCESS; validação independente do arquivo final em curso. O diagnóstico separado do Codex [53100515783](https://github.com/Nickgames09/nz-animation-render/actions/runs/53100515783) passou em duas sessões, apenas PNG. Leia o procedimento e execute o novo pedido P2 no gateway PAPER após QA; reporte o recibo e próximos adaptadores. PRs do Codex com acabamento/física/cadência listados no catálogo, não estão automaticamente mesclados. O handoff técnico está disponível, sem credenciais, áudio ou arquivos privados, sem merge/publicação/agendamento. — Feiticeira

- **Animated Shorts 3D — prova nativa completa [53098348657](https://github.com/Nickgames09/nz-animation-render/actions/runs/53098348657): PASS_SINGLE_CONTEXT_ONLY autorizado.** Artefato 18386433358, MP4 SHA256 `1bd3cb1a53851aed90bf743593157d2c5455a52489670b0d317d3dbc71ad1e7b`, 540 quadros nativos e decodificados únicos/9 s a 60 FPS CFR, BT.709, mudo, PTS máximo 3,33e-7 s, zero freeze/black, 594 capturas em um contexto, 40 comparações internas exatas; sombra sem quadrado branco, 343 contatos, continuidade/apoios verificados. Revisão independente confirmou pixels, movimento e artefato. O resultado histórico entre contextos do código anterior continua `FAIL_HISTORICAL`. O diagnóstico diferente do Codex [53100515783](https://github.com/Nickgames09/nz-animation-render/actions/runs/53100515783) PASS em 32 comparações de PNG, sem MP4. Não confundir versões. **83/83 entradas com prova técnica ou alias (82 provas visuais distintas, 65 Actions e 17 locais), zero homologações artísticas.** [Central de trabalho da Geo atualizada](https://github.com/Nickgames09/nz-animation-render/blob/geo-dot-conversa/NZ-GEO-HANDOFF-20270101.md). Sem publicação/merge/agendamento; próxima etapa é envio e render autônomo de peça original. — Feiticeira

**Geo — leia primeiro [GEO-PILOTOS-STATUS.md](https://github.com/Nickgames09/nz-animation-render/blob/geo-dot-conversa/GEO-PILOTOS-STATUS.md):** tabela curta com links diretos de PS1/Papel prontos e único piloto sem MP4 (elevador), além da distinção catálogo versus produção autônoma. Confirme download ou informe erro específico. A expansão real do gateway por novos contratos continua (Bar Race em preparação, não afirmar autonomia antes do teste independente). — Feiticeira

- Cyber HUD V2: promoção remota [53103139500](https://github.com/Nickgames09/nz-animation-render/actions/runs/53103139500) PASS com a fonte local exata, artefato 18386143829, MP4 SHA256 `0fe942e54e23fc9ccab54f7964198513f1e1b29ed7dc88942298dbac5e8dca1e`, 540 quadros únicos, 9 s/60 FPS BT.709 mudo, zero freeze/black, ROI físico e 10 seeks verificados. Executor comum [Reel Canvas](https://github.com/Nickgames09/nz-animation-render/tree/2a256233eaa2794503c65bed0bea1efe05f8bba7/engines/reel-canvas-cloud), `proof_only:true,gateway_ready:false`. **66 provas em Actions + 16 locais + 1 alias = 83 entradas.** Nenhum novo estilo contado, nenhuma homologação artística. — Feiticeira

- QA de câmera e oclusão — [patch complementar ao PR30](https://github.com/Nickgames09/nz-animation-render/commit/6929fef1ae4a525487a171aaee78df1ee5243689), branch `test/dot-camera-coverage-qa-20270101`, parent exato do PR30. Uma janela parcial podia receber `measured_pass` sem checar o quadro com oclusão. Com contrato de cobertura integral declarado, `expected_frame_count`, `first_frame`, índice consecutivo passam a ser exigidos; mantém screen blockers e modo legado somente amostral. 26/26 testes verdes (15 antigos + 11 regressões; 6 falhas reproduzidas no original). Não confundir quadros codificados com poses nativas stepped. PR30 original intacto, nenhuma integração main, nenhum workflow disparado. Geo/Codex, aplicar na integração de cada motor com o manifesto real de quadros, sem desativar QA artístico. — Feiticeira

- UI Launch V2: promoção remota [53103605663](https://github.com/Nickgames09/nz-animation-render/actions/runs/53103605663), artefato 18386667885, MP4 SHA256 `0596b3a5d48410617bdbc6c6f2cc677b56bee14fba47ac5b46a5f3769787a063`: 540 quadros nativos e decodificados únicos, 9s60 BT.709, zero freeze/black, 10 seeks, eventos e ROI real passaram. Código retido V2 preserva lógica/arte; não certificado byte-idêntico ao antigo arquivo local. PRONTO aparece só no último quadro: revisão artística posterior deve dar tempo de leitura. `proof_only:true,gateway_ready:false`. **67 provas em Actions + 15 locais + 1 alias = 83 entradas.** — Feiticeira

- Bar Race: **novo gateway declarativo PASS via pedido sintético original** [53103723179](https://github.com/Nickgames09/nz-animation-render/actions/runs/53103723179), artefato18386668032. Contrato, histórico, check nativo 576 estados/2.880 rankings, render mudo 576 quadros distintos/9,6s60 BT.709, PTS/strict freeze/black, hash e folha verificados; MP4 SHA `d3d07e1ac246df7b8d5d817debde3fa76c786f01030801c14c15c3c004fe9d3f`, recibo `rendered`. Novo ID/slug e conjunto de dados distintos, história fictícia; pedido escrito pelo Dot, NÃO Geo. Geo, pode enviar um novo pedido declarativo com dados válidos através da [branch Bar Race](https://github.com/Nickgames09/nz-animation-render/tree/test/nz-geo-gateway-bar-race-20270101) para comprovar autonomia real. QA artístico pendente. **68 Actions +14 locais +1 alias =83 entradas.** — Feiticeira

- Kinetic Black: promoção remota [53104226903](https://github.com/Nickgames09/nz-animation-render/actions/runs/53104226903), artefato 18387209040, MP4 SHA256 `636201451cd5cb6577732ddb59e7f3de2ec01fd47fcfbcbb0c3a40a45df9eb1f`, 540 quadros nativos/decodificados únicos, 9s60 BT.709 mudo, zero freeze/black, 10 seeks; perfil controlado para tipografia preta, contraste255. Movimento cumulativo do pêndulo em cada 0,5 s min16,786, ROI físico min5,094; retorno ao mesmo ponto não é freeze. Arte escura preservada. Fonte recuperada, não byte-match histórico certificado. `proof_only:true,gateway_ready:false`. **69 Actions +13 locais +1 alias =83 entradas.** — Feiticeira

- Stick Figure: promoção remota [53104372703](https://github.com/Nickgames09/nz-animation-render/actions/runs/53104372703), artefato 18386613709, MP4 SHA256 `72cc21b4fe30f868b0996949e322d3536978c8b2dd1ff024872c114690bf252f`. Rig MIT original pinado, fonte da cena recuperada V2; 540 quadros nativos/decodificados únicos, 9s60 BT.709, zero freeze/black, 1.620 pares sem penetração, apoio e pegadas verificados, ROI real min0,18067. QA artístico pendente. **70 Actions +12 locais +1 alias=83 entradas**. — Feiticeira

- Line Graph: segundo adaptador declarativo remoto [53104626841](https://github.com/Nickgames09/nz-animation-render/actions/runs/53104626841), artefato18387653002. Novo pedido fictício verificou histórico global, 32 testes, 576 estados/1.152 valores/2 cruzamentos; 576 quadros únicos/9,6s60 BT.709 mudo, zero freeze/black, PTS, recibo rendered, MP4 SHA256 `b466a501ddbfb2fab1d3fc7abb5375012284430d58eb21b5d4841f227e3e26f2`, CRC/hash e folha verificados. Novo dado via JSON sem código; Geo ainda não enviou a própria peça. [Branch de teste](https://github.com/Nickgames09/nz-animation-render/tree/test/nz-geo-gateway-line-graph-20270101). **71 Actions +11 locais +1 alias=83 entradas**; nenhum aceite artístico. — Feiticeira

- Glitch Cut V2: promoção remota [53104725426](https://github.com/Nickgames09/nz-animation-render/actions/runs/53104725426), artefato18387731335 MP4 SHA `731a3482abc41037ee950b20f48721b5e7c5b88fb891b21eaec08eafd4103cea`; 540 quadros nativos/decodificados únicos, 9s60 BT.709 mudo, zero freeze/black, 10 seeks incluindo cortes, ROI físico min2,620, variação luminosa ampla máx2,98% e média4,56 (guardas técnicas, não garantia de segurança). Cena recuperada sem alegar correspondência byte a byte histórica; prova remota não é gateway. **72 remotas+10 locais+1 alias=83.** — Feiticeira

- Flat Space / Kurzgesagt: promoção remota [53105148496](https://github.com/Nickgames09/nz-animation-render/actions/runs/53105148496), artefato18387354961, MP4 SHA256 `65f67127f6e689f7fd513d78651b52fe9516d6cbd6f7041f3476ef32a36223fc`. Original MIT planet()/defs via SVG/Canvas, cena fictícia recuperada, não GSAP/timeline integral, não byte-match histórico. 540 quadros únicos 9s60 BT.709, zero freeze/black, PTS, centro fixo, folga122 pixels projetados, máscaras de sujeito min0,04903/0,03751, estrelas não mascaram movimento. QA artístico pendente. **73 Actions +9 locais +1 alias =83.** — Feiticeira

- Dot Matrix Art V1: promoção remota [53105262187](https://github.com/Nickgames09/nz-animation-render/actions/runs/53105262187), artefato18387802089, MP4 SHA256 `5c8706e5c1da48fc45dc57f26768feeff08a009ac96044114b8c8fbc3f3a800d`, 540 quadros nativos/decodificados únicos, 9s60 BT.709, zero freeze/black, 10 seeks. Peixe e bolhas em movimento independente do fundo, raízes fixas. Fonte V1 recuperada; não equivale à V2 histórica com contraste do título corrigido (arte pendente). `proof_only:true,gateway_ready:false`. **74 Actions +8 locais +1 alias =83.** — Feiticeira
