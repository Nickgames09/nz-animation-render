
// =====================================================================
//  ERAS, CÂMERA, BRIDGES — lido por kit/morph.js
//  Morphs nas fronteiras de era (centros em TIMELINE.morphs), d=0.16
//  (0.32s cada; d=0.5 deixava ~0.45s de frame creme em branco — QA), objetos nas MESMAS coordenadas desenhadas nas cenas:
//    8.68s  olho da coruja no close (c2 s=1.95: olho dir. ~555,685)
//           -> lua cheia da era da cabeça (760,430 r60)
//    17.95s anel do eco no escuro total (740,780 r105)
//           -> lua cheia do campo (740,420 r70)
//    25.49s disco facial da coruja (430,715 rx165 ry145)
//           -> lua crescente da captura (780,400 r58)
// =====================================================================
const ERA_BG = ['#2a1e3f', '#26315f', '#173a35', '#14384f'];
function pieceCam(era, t) { return null; }
const BRIDGES = [
  { tc: 8.68, d: 0.16, A: () => ({ P: ellipsePts(555, 685, 53, 60, 0, 64), c: '#d9a441' }),
    B: () => ({ P: ellipsePts(760, 430, 60, 60, 0, 64), c: '#f6ecc8' }) },
  { tc: 17.95, d: 0.16, A: () => ({ P: ellipsePts(740, 780, 105, 105, 0, 64), c: '#f6cf55' }),
    B: () => ({ P: ellipsePts(740, 420, 70, 70, 0, 64), c: '#f6ecc8' }) },
  { tc: 25.49, d: 0.16, A: () => ({ P: ellipsePts(430, 715, 165, 145, 0, 64), c: '#fbf6ea' }),
    B: () => ({ P: ellipsePts(780, 400, 58, 58, 0, 64), c: '#f6ecc8' }) },
];
