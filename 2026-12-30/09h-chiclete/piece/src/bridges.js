
// =====================================================================
//  ERAS, CÂMERA, BRIDGES — lido por kit/morph.js
//  Morphs nas fronteiras de era (centros em TIMELINE.morphs), d=0.16
//  (0.32s cada; d=0.5 deixava ~0.45s de frame creme em branco — QA
//  2026-12-28), objetos nas MESMAS coordenadas desenhadas nas cenas:
//    8.646s  relógio da cozinha (760,470 r96) -> bolinha de chiclete
//            dentro da barriga (470,1010 r118)
//    17.1s   bolinha deslizando (690,968 r104) -> bolinha no topo do
//            túnel do intestino (470,600 r96)
//    25.226s calendário riscado (740,1260) -> lixeira da cozinha
//            (740,1210), fechando o loop com a abertura
// =====================================================================
const ERA_BG = ['#5b2a4a', '#6e2447', '#7c2d52', '#5b2a4a'];
function pieceCam(era, t) { return null; }
const BRIDGES = [
  { tc: 8.646, d: 0.16, A: () => ({ P: ellipsePts(760, 470, 96, 96, 0, 64), c: '#fbf6ea' }),
    B: () => ({ P: ellipsePts(470, 1010, 118, 111, 0, 64), c: '#f28bb4' }) },
  { tc: 17.1, d: 0.16, A: () => ({ P: ellipsePts(690, 968, 104, 98, 0, 64), c: '#f28bb4' }),
    B: () => ({ P: ellipsePts(470, 600, 96, 90, 0, 64), c: '#f28bb4' }) },
  { tc: 25.226, d: 0.16, A: () => ({ P: ellipsePts(740, 1260, 78, 94, 0, 64), c: '#fff8ea' }),
    B: () => ({ P: ellipsePts(740, 1210, 85, 120, 0, 64), c: '#3fa08a' }) },
];
