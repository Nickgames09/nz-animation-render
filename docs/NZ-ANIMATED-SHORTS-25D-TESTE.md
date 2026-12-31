# NZ — prova por código: técnica 2.5D

A prova usa exclusivamente o rig, painter e renderizador Toon-POV existentes, pin 2cd881e91c67aa8e9ecacf529e33a2cb36778ba9. O código adaptador é original NZ; não é instalação de outro motor, não reutiliza cenas, personagens, imagens, músicas ou outros assets de terceiros.

Referência de técnica consultada: mromidev/claude-animated-shorts, e3b817b6afc6cd413466d43f11ba31209e034bbf, referências de profundidade, iluminação e movimento. Aplicações: transição câmera smootherstep simétrica em vez de saltos; luz somente em emissivo; neblina distante, camadas de paralaxe e folhagem próxima desfocada; olhar direcionado e movimento do rig original. Como o Toon-POV é canvas, trata-se de aparência 2.5D por planos com profundidade e personagem articulado, não mundo 3D verdadeiro. Prova do contrato: seis planos, 360 quadros, 30 fps, 12 s, bosque/ponte/mercado. QA técnico/artístico separado, mudo, nada publicado.

## V3 — revisão da mesma prova, não novo tema

Críticas observadas na V2: antebraço excessivamente dobrado, marcha curta, cenários planos e luz parecendo esfera. A revisão usa pose de apontar nativa, agachamento/retorno e reações com início/final; uma caminhada longa com defasagem e espaço entre os dois atores (testada em 61 amostras); sombra de contato por fase do passo; piso orgânico, margens, montes distantes, três planos de atmosfera e corte desfocado próximo à lente. O inseto ganha cabeça, antenas, asas e abdômen emissivo. Mantém história/legendas/360 quadros. Nada de I2V, assets de terceiros, novo motor ou áudio.
