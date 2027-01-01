// Morphs nas fronteiras de era (d=0.16), objetos nas coordenadas das cenas:
// 8.083 flor no mar (790,1010) -> flor de oferenda (250,900)
// 16.656 coração-pedido (760,640) -> coração acelerado (760,700)
// 25.648 gota grande (250,640) -> fogo de artifício (240,430)
const ERA_BG = ['#1d2a52', '#1a3560', '#1d2a52', '#1d2a52'];
function pieceCam(era, t) { return null; }
const BRIDGES = [
  { tc: 8.083, d: 0.16, A: () => ({ P: ellipsePts(790, 1010, 62, 62, 0, 48), c: '#fff8ea' }),
    B: () => ({ P: ellipsePts(250, 900, 58, 58, 0, 48), c: '#fff8ea' }) },
  { tc: 16.656, d: 0.16, A: () => ({ P: ellipsePts(760, 640, 58, 58, 0, 48), c: '#f28bb4' }),
    B: () => ({ P: ellipsePts(760, 700, 72, 72, 0, 48), c: '#e85454' }) },
  { tc: 25.648, d: 0.16, A: () => ({ P: ellipsePts(250, 640, 52, 68, 0, 48), c: '#35a3b8' }),
    B: () => ({ P: ellipsePts(240, 430, 70, 70, 0, 48), c: '#f6cf55' }) },
];
