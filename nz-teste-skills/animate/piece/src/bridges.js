
// =====================================================================
//  ERAS, CÂMERA, BRIDGES — lido por kit/morph.js
//  ERA_BG: cor dominante de cada era (fade para o papel em branco).
//  BRIDGES: em tc o objeto A (fim da era velha) morphs no B (início da
//  nova). d = 0.5 -> cada morph custa 1.0s (peça curta, 3 morphs).
//  Os objetos precisam estar em quadro e nas MESMAS coordenadas/tamanho
//  desenhados nas cenas (scenes.js):
//    7s  lua (780,420 r55)        -> íris do olho direito (665,800)
//    14s pupila aberta (275,800)  -> globo ocular (560,850 r290)
//    21s fonte de luz (150,850)   -> sol da manhã (780,420 r85)
// =====================================================================
const ERA_BG = ['#26315f', '#4a4550', '#4c6fb5', '#a9d9c6'];
function pieceCam(era, t) { return null; }   // câmera parada, como no demo
const BRIDGES = [
  { tc: 7.0, d: 0.5, A: () => ({ P: ellipsePts(780, 420, 55, 55, 0, 64), c: '#f6ecc8' }), B: () => ({ P: ellipsePts(665, 800, 175, 215, 0, 64), c: '#3f9f9a' }) },
  { tc: 14.0, d: 0.5, A: () => ({ P: ellipsePts(275, 800, 78, 150, 0, 64), c: '#2a1d18' }), B: () => ({ P: ellipsePts(560, 850, 290, 290, 0, 64), c: '#fbf6ea' }) },
  { tc: 21.0, d: 0.5, A: () => ({ P: ellipsePts(150, 850, 45, 45, 0, 64), c: '#f6cf55' }), B: () => ({ P: ellipsePts(780, 420, 85, 85, 0, 64), c: '#f6cf55' }) },
];
