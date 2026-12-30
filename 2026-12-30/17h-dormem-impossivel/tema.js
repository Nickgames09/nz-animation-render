// TEMA NZ (original): "3 animais que dormem de um jeito impossivel" —
// RANKING3, NZ 2026-12-30 17h. Motor/base: fahniazz/shorts-studio-skills,
// skill cartoon-3d-short (MIT, commit pinado no workflow-job.yml; clonada
// no Actions so como referencia/licenca, nada dela executa). Identidade NZ
// por cima: paper-diorama proprio (morcego/lontras/golfinho originais,
// paleta noite roxa + teal + ambar), HUD "SONO IMPOSSIVEL" + pilulas 3-2-1,
// numero grande por item, sem barra no topo, legenda limpa na finalizacao.
// Ciencia (fontes.md): morcego pendura sem esforco (peso trava os tendoes
// dos pes); lontra-marinha flutua de barriga p/ cima segurando a pata da
// parceira / enrolada em kelp p/ a correnteza nao levar; golfinho dorme
// com metade do cerebro de cada vez (sono uni-hemisferico, olho da metade
// acordada vigia, metades trocam). Voz C speed 110, 35,767s, 1073 frames
// a 30fps, 8 microcenas. Render enxuto p/ swangle: esferas 14x10,
// particulas <=18/cena, shadow-map 512.
// v2: correcoes do QA REPROVADO aplicadas em piece/src/Scene.tsx
// (podio afastado/compacto, patinhas no centro sem X, contato no gancho,
// correnteza atras do par, kelp fora das pernas/legenda). Sem geometria aqui.
const TEMA = {
  nome: "nz-2026-12-30-17h-dormem-impossivel",
  formato: "RANKING3",
  estilo: "cartoon-3d-short",
  duracaoS: 35.767,
  frames: 1073,
  fps: 30,
  ranking: [
    { n: 3, animal: "MORCEGO", cenario: "caverna, galho, estalactites, cristais" },
    { n: 2, animal: "LONTRA", cenario: "superficie ao por do sol/noite, kelp, correnteza" },
    { n: 1, animal: "GOLFINHO", cenario: "submerso + superficie, cerebro metade/metade" },
  ],
  voto: ["MORCEGO", "LONTRA", "GOLFINHO"],
};
