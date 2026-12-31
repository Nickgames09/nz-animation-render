# NZ • Billboard 2.5D — O vento levou o chapéu
Estilo pendente do catálogo `reel-skills-billboard-2-5d`, MIT, pin
`abb8f8b0849714fe220bf7a8c49b4e00b6e96079`, manifesto SHA256
`3d059010f99ffd5286aeb138e7074bb4b4c12263c5e3f21489fef9a98b2aad3b`,
blob de exemplo `ca5c21f89e5742485e0427e8ce8a2db27eb978e7`.
Reusa helpers board/again do pack original, R3.tex/mesh/sun, template,
story-kit e renderer pinados. Não importa trama, mídia, persona ou
geometria da demonstração; cenário de praça e personagem desenhados
por código, sem IA. Vento leva chapéu → criança corre → pega e recoloca.
Câmera truck contínua e 6 planos de profundidade; chão/grid, céu,
árvores, flores, sombra e sprites alpha-cut. Rig 2D por cinemática
inversa de ossos fixos sobre plano real 3D; passada ligada à distância,
contato dos pés por fase, mão/chapéu vinculados durante captura. Sem
interpolação pós, 480 poses nativas a 60fps por 8s, 720×1280 BT709.
Prewarm explícito (transiente de partida observado em Hero), duas
séries idênticas de 8 seeks PNG reversos, gate sem tolerância.
QA: crop, sobreposição foreground/torso, contato/folga, comprimento de
braço/perna, parallax near/far, 480 frames reais/únicos, CFR/PTS,
sem black/freeze, sem áudio. Métrica 180×320 Y8 adjacente60 e
matched30: matched mediana ≥0,22/255 e quase parado (<0,25) ≤75%.
Prova visual gratuita em branch teste, nenhuma homologação,
publicação, merge, agendamento ou instalação local.
