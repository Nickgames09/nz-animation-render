// Transições entre eras: CORTE SECO, sem morph/wipe.
// QA v3 reprovou a transição de 8,05–8,35s (tela creme vazia): o
// morph do motor passa por papel em branco e o personagem some.
// Fronteira de era sem bridge = hard cut no motor (kit/morph.js),
// então BRIDGES fica vazio de propósito — nenhum frame vazio.
// ERA_BG = cor dominante do céu no início de cada era.
const ERA_BG = ['#16204a', '#16305e', '#14324e', '#f7b267'];
function pieceCam(era, t) { return null; }
const BRIDGES = [];
