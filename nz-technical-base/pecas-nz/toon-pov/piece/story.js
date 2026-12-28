// NZ animações — teste toon-pov (9:16): "Se você acordasse em 1890, sem luz elétrica?"
// Uma cena por linha de voice/script.json. Só APIs documentadas no SKILL.md do repo
// (S.look / S.set / S.char / S.fx / S.callout / S.captions / S.cam.frame, grips hook e wrap).
// Sem barra no topo: o único texto extra é o callout numérico "1890" na linha 1.
// Personagem recorrente: mesmo seed, mesma roupa, mesmas cores em todas as cenas.
// Unidades em cm, y para baixo, chão em y = 0.
const { scenes, core } = TOON;
const { paint, ellipse, rrect, line, glow } = core;

const YOU = {
  outfit: 'farmer1840',
  colors: { shirt: '#8a5a3b', pants: '#44546a', vest: '#5d4030' },
  hair: 'messy', hairColor: 'brown', beard: 'stubble',
  eyes: 'brown', skin: 'tan', hat: null, seed: 'nz1890',
};

// Lampião a óleo desenhado em grip space: a origem (0,0) é o topo da alça,
// onde os dedos curvados seguram (grip 'hook', como a bolsa do exemplo gold-rush).
// O corpo pende abaixo da mão e fica sempre em pé.
function oilLamp(lit) {
  return (c, t) => {
    const flicker = lit ? 1 + Math.sin(t * 11) * 0.05 + Math.sin(t * 23) * 0.03 : 1;
    if (lit) glow(c, 0, 21, 26 * flicker, '#ffb661', 0.55);
    // alça: do corpo até o ponto de pegada na origem
    line(c, [[-7, 30], [-7, 14], [-4, 4], [0, 0], [4, 4], [7, 14], [7, 30]], { color: '#4a3826', width: 1.3 });
    // chaminé de vidro
    paint(c, rrect(-5.5, 10, 11, 20, 4), { fill: lit ? '#ffe3a1' : '#cfd8dc', ink: 0.55, shade: 0.2, gloss: 0.5 });
    if (lit) {
      paint(c, ellipse(0, 21, 2.4 * flicker, 5 * flicker), { fill: '#ff9a2e', ink: 0.25, shade: 0.1 });
      paint(c, ellipse(0, 22.5, 1.2, 2.8 * flicker), { fill: '#ffe9a8', ink: 0.15, shade: 0.05 });
    }
    // gargalo, reservatório de óleo e base
    paint(c, rrect(-3, 28, 6, 5, 1), { fill: '#8a6428', ink: 0.45, shade: 0.3 });
    paint(c, ellipse(0, 34, 9.5, 5.5), { fill: '#c9973f', ink: 0.55, shade: 0.3, gloss: 0.5 });
    paint(c, rrect(-8.5, 38, 17, 4, 2), { fill: '#8a6428', ink: 0.5, shade: 0.35 });
  };
}

// Caneca com a alça na origem, para o punho fechar nela (grip 'wrap', como no starter).
function mug(c) {
  c.save(); c.lineWidth = 1.4; c.strokeStyle = '#8a6a4a';
  c.beginPath(); c.arc(-1.2, 0, 2.6, 0, Math.PI * 2); c.stroke(); c.restore();
  paint(c, rrect(-13, -6, 10.5, 12.5, 2), { fill: '#e8ddc8', ink: 0.6, shade: 0.3 });
  paint(c, rrect(-13, -6, 10.5, 2.2, 1), { fill: '#7a4a32', ink: 0.35, shade: 0.2 });
}

// 1 — gancho: close no rosto, sono virando choque quando o ano cai.
scenes.acordar = (S) => {
  S.look('night');
  S.set('studio', { color: ['#0d1533', '#2a3560'], bokeh: true });
  const you = S.char({ ...YOU, turn: 0.18, expr: 'sleep', pose: 'down' });
  you.expr('shock', 'acordasse', 0.22).expr('worried', 'elétrica', 0.3);
  you.look(0, 0.55, 0).look(0.05, -0.05, 'acordasse', 0.2);
  you.head({ nod: -2 }, 'acordasse', 0.35);
  S.callout('1890', { at: '1890', y: 0.15, size: 0.11 });
  S.captions({ y: 0.74 });
  S.cam.frame(you, { shot: 'cu', move: 'in', amt: 0.12 });
};

// 2 — armazém: compra o óleo segurando o lampião (ainda apagado) pela alça.
scenes.oleo = (S) => {
  S.look('lamp');
  const A = S.set('store', { prices: ['ÓLEO', 'VELAS', 'QUEROSENE'], scale: false });
  const you = S.char({
    ...YOU, x: A.customer.x, y: A.customer.y, depth: 1.002,
    turn: 0.35, expr: 'neutral', pose: 'hold-one', poseOpts: { dx: 26, y: 34 },
  });
  you.hold(oilLamp(false), { hand: 'R', grip: 'hook', name: 'lampiao' });
  you.expr('determined', 'comprava', 0.3);
  you.look(0.45, 0.35, 0).look(-0.2, 0, 'armazém', 0.25);
  S.captions({ y: 0.7 });
  S.cam.frame(you, { shot: 'ms', move: 'in', amt: 0.07 });
};

// 3 — cabana: acende a chama e levanta o lampião, com medo de apagar.
scenes.chama = (S) => {
  S.look('lamp');
  S.set('cabin', { lampLit: false });
  const you = S.char({ ...YOU, turn: 0.3, expr: 'determined', pose: 'hold-one', poseOpts: { dx: 28, y: 24 } });
  you.hold(oilLamp(true), { hand: 'R', grip: 'hook', name: 'lampiao' });
  you.pose('hold-one', 'chama', 0.35, { dx: 30, y: 16 });
  you.expr('worried', 'apagar', 0.3);
  you.look(0.5, 0.3, 0).look(0.55, 0.1, 'chama', 0.25);
  S.fx('light', { x: 30, y: -105, r: 270, amt: 0.75 });
  S.fx('dust', { count: 26 });
  S.captions({ y: 0.72 });
  S.cam.frame(you, { shot: 'ms', move: 'in', amt: 0.09 });
};

// 4 — rio ao entardecer: sem tela, a noite chega e ele cruza os braços.
scenes.noite = (S) => {
  S.look('dusk');
  const A = S.set('river', { tents: 0, look: 'dusk' });
  const you = S.char({ ...YOU, x: 0, y: A.bank + 12, turn: 0.55, expr: 'neutral', pose: 'hips' });
  you.expr('tired', 'noite', 0.35);
  you.pose('crossed', 'cedo', 0.4);
  you.look(0.5, -0.15, 0).look(0.1, 0.25, 'noite', 0.3);
  S.captions({ y: 0.68 });
  S.cam.frame(you, { shot: 'fs', fill: 0.58, move: 'out', amt: 0.05 });
};

// 5 — cabana à noite: sentado à mesa, à luz do lampião, o sono vence.
scenes.dormir = (S) => {
  S.look('night');
  const A = S.set('cabin', { lampLit: true });
  const you = S.char({
    ...YOU, x: A.seat.x, y: A.seat.y, depth: 0.999, stance: 'sit', turn: 0.25,
    expr: 'tired', pose: 'table', poseOpts: { top: A.table.top }, armsDepth: 1.004,
  });
  you.expr('sleep', 'dormia', 0.45);
  you.look(0.15, 0.5, 0);
  you.head({ nod: 5 }, 'escuridão', 0.6);
  S.captions({ y: 0.72 });
  S.cam.frame(you, { shot: 'ms', move: 'in', amt: 0.07 });
};

// 6 — rio de manhã: o galo assusta, o amanhecer vira sorriso.
scenes.galo = (S) => {
  S.look('morning');
  const A = S.set('river', { tents: 0, look: 'morning' });
  const you = S.char({ ...YOU, x: 0, y: A.bank + 12, turn: -0.4, expr: 'sleep', pose: 'down' });
  you.expr('surprised', 'galo', 0.2).expr('grin', 'amanhecer', 0.35);
  you.pose('hands-up', 'galo', 0.3).pose('hips', 'amanhecer', 0.4);
  you.look(-0.6, -0.1, 'galo', 0.15).look(0.05, 0, 'amanhecer', 0.25);
  S.fx('dust', { count: 24 });
  S.captions({ y: 0.7 });
  S.cam.frame(you, { shot: 'ms', move: 'in', amt: 0.08 });
};

// 7 — cabana de manhã: caneca na mão, luz entrando pela janela.
scenes.caneca = (S) => {
  S.look('morning');
  S.set('cabin', { lampLit: false });
  const you = S.char({ ...YOU, x: -35, y: 10, turn: 0.3, expr: 'smile', pose: 'hold-one', poseOpts: { dx: 24, y: 30 } });
  you.hold(mug, { hand: 'R', grip: 'wrap', angle: -90, name: 'caneca' });
  you.expr('grin', 'começava', 0.3);
  you.look(0.4, 0.4, 0).look(0.05, -0.05, 'dia', 0.25);
  S.fx('shafts', { x: -130, y: -140, angle: 24, amt: 0.35 });
  S.fx('dust', { count: 30 });
  S.captions({ y: 0.72 });
  S.cam.frame(you, { shot: 'mcu', move: 'in', amt: 0.09 });
};

// 8 — payoff: rio dourado, braços para cima, o sol "liga" ele.
scenes.sol = (S) => {
  S.look('golden');
  const A = S.set('river', { tents: 0, look: 'golden' });
  const you = S.char({ ...YOU, x: 0, y: A.bank + 12, turn: 0.35, expr: 'determined', pose: 'hips' });
  you.expr('grin', 'sol', 0.3);
  you.pose('cheer', 'ligava', 0.4);
  you.look(0.45, -0.25, 0).look(0.05, -0.05, 'ligava', 0.25);
  you.head({ tilt: -3 }, 'ligava', 0.4);
  S.fx('glints', { area: [-200, A.water.top, 200, A.water.bottom], count: 12 });
  S.captions({ y: 0.7 });
  S.cam.frame(you, { shot: 'ms', move: 'out', amt: 0.06 });
};
