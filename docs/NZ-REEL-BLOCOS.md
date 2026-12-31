# Prova — Farol de encaixe (brinquedo blocado genérico)

Branch isolada `test/dot-reel-brick-farol-20261231`. Novo roteiro original em seis planos: fundação, base, torre, lanterna, luz e barco civil em segurança. Sem qualquer marca, logotipo, imagem, personagem ou objeto do exemplo. 336 quadros/11,2 s, 30 poses reais/s, sem interpolação ou áudio. 
   
Origem técnica: `reel-skills-lego-brick` no commit `abb8f8b0849714fe220bf7a8c49b4e00b6e96079`; manifesto SHA-256 `6c06ba2805fd3fd1ac914a1b46f775abfa2f943a5cdcca05af3f19f7e4c0fbd6`; blob story.js `651e5a1aa8365c7db63806ee67caef3386207d04`. Licença MIT da distribuição pinada, mantida no kit temporário (Copyright 2026 reel-skills contributors). O adaptador extrai somente os quatro construtores de plástico/studs/blocos/adicionador: pl, stud, brick, add. Uso de R3/RS/THREE original, materiais com cantos e studs reais, instanciamento da baseplate e sombras. Não usa o construtor padrão de cenas orbitais, objetos ou trilha do demo.

Direção: 28 posições de encaixe, movimento determinístico com desaceleração/quique breve e câmera com 5 junções contínuas. Luz e barco civil acionados após montagem. Resolução 3D interna 900×1600 (maior que o padrão nativo 720×1280 do pack), composta no master vertical 1080×1920 e proxy 720×1280. 30 poses reais e 30 fps. Sem alteração do papel V3/30 poses já aprovado como referência.

QA local: 336 instantes distintos, 28 assentamentos e cinco fronteiras de câmera; manifesto e blob conferidos, extração de código real passou sintaxe Node. Render real/PTS/fluidez e revisão artística ainda pendentes. Actions somente nesta branch; sem merge, postagem, agenda, instalação na máquina do Nicolas ou homologação.
