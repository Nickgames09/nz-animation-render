// Morphs nas fronteiras de era. CORREÇÃO QA 2027-01-01: a máscara
// antiga (objeto pequeno) virava íris cinza vazia e o personagem
// sumia (~7.9-8.3s). Agora A/B são elipses maiores que a tela
// inteira: a janela do morph nunca fecha, a praia/personagem ficam
// visíveis durante toda a transição (corte limpo entre eras).
const ERA_BG = ['#1d2a52', '#16305e', '#14324e', '#27406b'];
function pieceCam(era, t) { return null; }
const BRIDGES = [
  { tc: 8.083, d: 0.16, A: () => ({ P: ellipsePts(540, 960, 780, 1180, 0, 48), c: '#fff8ea' }),
    B: () => ({ P: ellipsePts(540, 960, 780, 1180, 0, 48), c: '#fff8ea' }) },
  { tc: 16.656, d: 0.16, A: () => ({ P: ellipsePts(540, 960, 780, 1180, 0, 48), c: '#f28bb4' }),
    B: () => ({ P: ellipsePts(540, 960, 780, 1180, 0, 48), c: '#e85454' }) },
  { tc: 25.648, d: 0.16, A: () => ({ P: ellipsePts(540, 960, 780, 1180, 0, 48), c: '#35a3b8' }),
    B: () => ({ P: ellipsePts(540, 960, 780, 1180, 0, 48), c: '#f6cf55' }) },
];
