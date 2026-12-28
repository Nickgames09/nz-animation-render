// Nick RPG Ep.1 v6 — POV DE VERDADE no motor ORIGINAL toon-pov (haiderfarooq3, MIT).
// Correcao QA v5: Nick NUNCA inteiro — so maos POV do motor (kind:'hands',
// grips presos nos props) em primeiro plano. Mira de frente pra camera,
// slime no chao da ponte com sombra/contato vindo pra camera, golpe de
// espada com contato visivel, pocao grande nas maos, legenda y=0.79.
// Identidade NZ: paleta teal/roxo/dourado, Mira curandeira LV5, HUD proprio
// CLASSE:??? / HP / XP / inventario. Nada copiado do teste 1890.
const { scenes, core } = TOON;
const { paint, flat, ellipse, circle, rrect, rect, poly, capsule, line, glow, vgrad, text, RNG, lerp, span, rgba } = core;

const HANDS = { kind: 'hands', pose: 'hold', size: 0.22, skin: '#c98a5e', outfit: 'shirt', colors: { shirt: '#123c4a' } };
function handsHold(S, draw, name, y = 0.66) {
  const h = S.char({ ...HANDS, poseOpts: { w: 0.3, y } });
  h.hold(draw, { hand: 'both', grip: 'pinch', name });
  return h;
}

// ---------- cenarios NZ pintados em camadas ----------
function sky(c, top, mid, bot) { vgrad(c, -340, -360, 680, 720, [top, mid, bot]); }
function sun(c, x, y, r, col) { glow(c, x, y, r * 2.6, col, 0.55); paint(c, circle(x, y, r), { fill: '#fff3c4', ink: 0.2, gloss: 0.6 }); }
function hills(c, colA, colB) {
  paint(c, ellipse(-150, 78, 230, 95), { fill: colA, ink: 0.25, shade: 0.25 });
  paint(c, ellipse(170, 88, 240, 105), { fill: colB, ink: 0.25, shade: 0.3 });
}
function tree(c, x, y, s, col) {
  paint(c, capsule(x, y, x + 3 * s, y - 34 * s, 4.5 * s, 3 * s), { fill: '#5a3d24', ink: 0.5, shade: 0.35 });
  paint(c, circle(x, y - 52 * s, 24 * s), { fill: col, ink: 0.45, shade: 0.3, gloss: 0.3 });
  paint(c, circle(x - 17 * s, y - 38 * s, 16 * s), { fill: col, ink: 0.45, shade: 0.35 });
  paint(c, circle(x + 17 * s, y - 40 * s, 17 * s), { fill: col, ink: 0.45, shade: 0.25 });
}
function house(c, x, y, w, h, wall, roof, lit, t) {
  paint(c, ellipse(x, y + 3, w * 0.62, 6), { fill: 'rgba(20,16,30,0.35)', ink: 0 });
  paint(c, rrect(x - w / 2, y - h, w, h, 3), { fill: wall, ink: 0.55, shade: 0.3 });
  paint(c, poly([[x - w * 0.62, y - h], [x, y - h - w * 0.42], [x + w * 0.62, y - h]]), { fill: roof, ink: 0.55, shade: 0.35 });
  paint(c, rrect(x - 6, y - 24, 12, 24, 5), { fill: '#4a3220', ink: 0.55, shade: 0.3 });
  const flick = lit ? 0.85 + Math.sin(t * 7 + x) * 0.15 : 0.25;
  for (const wx of [x - w * 0.3, x + w * 0.3]) {
    if (lit) glow(c, wx, y - h * 0.62, 15, '#ffd98a', 0.35 * flick);
    paint(c, rrect(wx - 6, y - h * 0.62 - 7, 12, 14, 2), { fill: lit ? '#ffe2a8' : '#2a3444', ink: 0.55, gloss: 0.5 });
    line(c, [[wx, y - h * 0.62 - 7], [wx, y - h * 0.62 + 7]], { color: '#4a3220', width: 1.4 });
  }
}
function ground(c, col, y = 58) {
  paint(c, rect(-340, y, 680, 320), { fill: col, ink: 0, shade: 0.25 });
  const R = RNG('grass', 11);
  for (let i = 0; i < 60; i++) {
    const gx = R.r(-130, 130), gy = y + R.r(4, 90);
    line(c, [[gx, gy], [gx + R.r(-3, 3), gy - R.r(5, 11)]], { color: 'rgba(20,80,50,0.55)', width: 1.5 });
  }
}
function bridgeBg(c, t, dusk) {
  sky(c, dusk ? '#2a1a4e' : '#7ec8e8', dusk ? '#7b3a6e' : '#bfe8f2', dusk ? '#e88a5a' : '#f7e8b8');
  sun(c, 92, -118, 20, dusk ? '#ff9a5a' : '#ffd98a');
  hills(c, dusk ? '#2e4a3e' : '#4a9e6e', dusk ? '#243e34' : '#3a8a5e');
  house(c, -96, 34, 52, 44, '#f2e2c4', '#8a4a3a', true, t);
  house(c, 104, 30, 46, 40, '#e8d8f2', '#5a3a7a', true, t);
  tree(c, -128, 52, 1.1, dusk ? '#1e4a3a' : '#2e7a4a');
  tree(c, 132, 56, 1.25, dusk ? '#1e4a3a' : '#2e7a4a');
  // rio sob a ponte
  paint(c, rect(-340, 74, 680, 300), { fill: dusk ? '#1d3a6e' : '#2a7ac4', ink: 0, shade: 0.3 });
  for (let i = 0; i < 14; i++) {
    const wx = -140 + i * 21 + Math.sin(t * 2 + i * 1.7) * 4;
    line(c, [[wx, 92 + (i % 4) * 17], [wx + 13, 92 + (i % 4) * 17]], { color: 'rgba(200,240,255,0.65)', width: 2 });
  }
  // tabuas da ponte em perspectiva, chao onde o slime pisa
  for (let i = 0; i < 7; i++) {
    const py = 40 + i * 9, pw = 66 + i * 15;
    paint(c, rrect(-pw, py, pw * 2, 8, 2), { fill: i % 2 ? '#8a6238' : '#9a6e40', ink: 0.5, shade: 0.3 });
  }
  for (const sx of [-1, 1]) { // corrimão com postes
    line(c, [[sx * 62, 16], [sx * 118, 66]], { color: '#6a4a2a', width: 4 });
    for (let i = 0; i < 4; i++) {
      const px = sx * (66 + i * 17), py = 22 + i * 14;
      paint(c, rrect(px - 3, py - 16, 6, 22, 2), { fill: '#7a5636', ink: 0.5, shade: 0.3 });
    }
  }
}
function villageBg(c, t, smoke) {
  sky(c, '#8ad0f0', '#c8ecf6', '#f7e8b8'); sun(c, -98, -122, 19, '#ffd98a');
  hills(c, '#57b874', '#3f9e5e');
  house(c, -88, 44, 62, 54, '#f2e2c4', '#a84a3a', true, t);
  house(c, 6, 36, 54, 48, '#f6e8d8', '#7b2ff7', true, t);
  house(c, 94, 46, 58, 50, '#e2f2e8', '#0f766e', true, t);
  tree(c, -138, 58, 1.2, '#2e7a4a'); tree(c, 140, 60, 1.1, '#2e7a4a');
  ground(c, '#4a9e5e', 52);
  paint(c, poly([[-26, 52], [26, 52], [58, 190], [-58, 190]]), { fill: '#d9c49a', ink: 0.3, shade: 0.2 });
  if (smoke) for (let i = 0; i < 9; i++) {
    const ph = (t * 0.22 + i * 0.13) % 1;
    flat(c, circle(-88 + Math.sin(ph * 6 + i) * 9, -34 - ph * 74, 7 + ph * 13), { fill: rgba('#5a5a6e', 0.5 - ph * 0.4) });
  }
}
function clearingBg(c, t) {
  sky(c, '#6ec4e8', '#b8e8d8', '#f2e8a8'); sun(c, 86, -126, 21, '#ffd98a');
  hills(c, '#4a9e6e', '#357a52');
  tree(c, -112, 62, 1.5, '#256e42'); tree(c, 118, 66, 1.4, '#256e42');
  tree(c, -66, 48, 0.9, '#2e7a4a'); tree(c, 70, 44, 0.85, '#2e7a4a');
  ground(c, '#57b874', 54);
  const R = RNG('flowers', 4);
  for (let i = 0; i < 26; i++) flat(c, circle(R.r(-120, 120), 62 + R.r(0, 80), 2.2), { fill: ['#ffd98a', '#f2a8c8', '#ffffff'][i % 3] });
}
function shopBg(c, t) {
  vgrad(c, -340, -360, 680, 720, ['#3a2a1e', '#5a4230', '#7a5a3e']);
  for (const sy of [-96, -38]) {
    paint(c, rrect(-150, sy + 30, 300, 7, 2), { fill: '#4a3220', ink: 0.55, shade: 0.35 });
    const R = RNG('shop' + sy, 6);
    for (let i = 0; i < 9; i++) {
      const fx = -132 + i * 33 + R.r(-4, 4);
      paint(c, ellipse(fx, sy + 18, 9, 12), { fill: ['#22d3ee', '#a855f7', '#34d399', '#f59e0b'][i % 4], ink: 0.5, shade: 0.25, gloss: 0.65 });
      paint(c, rrect(fx - 3, sy, 6, 8, 1), { fill: '#7a5636', ink: 0.5 });
    }
  }
  glow(c, 0, -120, 150, '#ffd98a', 0.35 + Math.sin(t * 5) * 0.04);
  paint(c, rect(-340, 66, 680, 300), { fill: '#4a3220', ink: 0, shade: 0.3 });
  paint(c, rrect(-170, 44, 340, 26, 4), { fill: '#8a6238', ink: 0.55, shade: 0.3 }); // balcao
}
function studioBg(c, t, a, b) {
  vgrad(c, -340, -360, 680, 720, [a, b, a]);
  const R = RNG('bokeh', 9);
  for (let i = 0; i < 26; i++) {
    const tw = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.6 + i * 2.1));
    flat(c, circle(R.r(-150, 150), R.r(-190, 130), R.r(2, 7)), { fill: rgba('#c084fc', tw * 0.5) });
  }
}

// ---------- Mira NZ: curandeira LV5 de frente pra camera ----------
function mira(c, x, groundY, s, t, expr, wave) {
  const bob = Math.sin(t * 2.2) * 1.6 * s;
  c.save(); c.translate(x, groundY + bob);
  flat(c, ellipse(0, 3, 30 * s, 6 * s), { fill: 'rgba(15,20,25,0.4)' }); // sombra de contato
  // botas + pernas presas ao vestido
  for (const sx of [-1, 1]) {
    paint(c, capsule(sx * 9 * s, -26 * s, sx * 10 * s, -4 * s, 5.5 * s, 4.5 * s), { fill: '#312e5f', ink: 0.5, shade: 0.3 });
    paint(c, rrect(sx * 10 * s - 7 * s, -7 * s, 15 * s, 7 * s, 3 * s), { fill: '#4a3220', ink: 0.55, shade: 0.3 });
  }
  // vestido teal com barra dourada
  paint(c, poly([[-13 * s, -78 * s], [13 * s, -78 * s], [24 * s, -22 * s], [-24 * s, -22 * s]]), { fill: '#0f766e', ink: 0.55, shade: 0.3 });
  flat(c, rect(-23 * s, -27 * s, 46 * s, 4.5 * s), { fill: '#f59e0b' });
  paint(c, rrect(-14 * s, -62 * s, 28 * s, 7 * s, 2 * s), { fill: '#f59e0b', ink: 0.5, shade: 0.3 }); // cinto
  // emblema de curandeira no peito
  flat(c, rect(-2.2 * s, -76 * s, 4.4 * s, 13 * s), { fill: '#ffffff' });
  flat(c, rect(-6.5 * s, -71.5 * s, 13 * s, 4.4 * s), { fill: '#ffffff' });
  // braco esquerdo apontando/baixo, direito acenando (ombro dentro do tronco)
  const waveA = wave ? Math.sin(t * 6) * 0.35 : 0;
  paint(c, capsule(-12 * s, -74 * s, -27 * s, -46 * s, 5.5 * s, 4.2 * s), { fill: '#0f766e', ink: 0.5, shade: 0.35 });
  paint(c, circle(-28 * s, -43 * s, 5 * s), { fill: '#e8b088', ink: 0.5, shade: 0.25 });
  const hx = 30 * s + Math.sin(waveA) * 12 * s, hy = (wave ? -102 : -48) * s;
  paint(c, capsule(12 * s, -74 * s, hx, hy, 5.5 * s, 4.2 * s), { fill: '#0f766e', ink: 0.5, shade: 0.3 });
  paint(c, circle(hx, hy - 3 * s, 5.4 * s), { fill: '#e8b088', ink: 0.5, shade: 0.25 });
  // cabeca: pele, rabo de cavalo castanho, olhos grandes de frente
  paint(c, capsule(13 * s, -104 * s, 24 * s, -66 * s, 6 * s, 4 * s), { fill: '#6a3d1e', ink: 0.5, shade: 0.35 });
  paint(c, circle(0, -96 * s, 17 * s), { fill: '#f2c096', ink: 0.55, shade: 0.22, gloss: 0.3 });
  paint(c, ellipse(0, -108 * s, 17.5 * s, 10 * s), { fill: '#7a4a24', ink: 0.5, shade: 0.3 });
  flat(c, circle(14 * s, -106 * s, 4.5 * s), { fill: '#f59e0b' }); // presilha
  for (const sx of [-1, 1]) {
    paint(c, ellipse(sx * 6.5 * s, -96 * s, 3.1 * s, expr === 'shock' ? 4.4 * s : 3.8 * s), { fill: '#241812', ink: 0.3 });
    flat(c, circle(sx * 6.5 * s + 1 * s, -97.5 * s, 1.1 * s), { fill: '#ffffff' });
    line(c, [[sx * 3.5 * s, -103 * s], [sx * 9.5 * s, (expr === 'worried' ? -101 : -104) * s]], { color: '#4a2c14', width: 1.6 * s });
    flat(c, ellipse(sx * 11 * s, -89 * s, 3.6 * s, 2.2 * s), { fill: 'rgba(242,140,140,0.55)' });
  }
  if (expr === 'shock') paint(c, ellipse(0, -85 * s, 3.4 * s, 4.4 * s), { fill: '#7a2e2e', ink: 0.4 });
  else if (expr === 'grin') line(c, [[-5 * s, -86 * s], [0, -82.5 * s], [5 * s, -86 * s]], { color: '#7a2e2e', width: 1.9 * s });
  else line(c, [[-4 * s, -84 * s], [4 * s, -84 * s]], { color: '#7a2e2e', width: 1.8 * s });
  c.restore();
}

// ---------- slime no chao, vindo pra camera ----------
function slime(c, x, groundY, s, t, hitAt) {
  if (hitAt != null && t > hitAt + 0.6) return; // derrotado: some apos o splash
  const hit = hitAt != null && t > hitAt ? Math.min((t - hitAt) / 0.16, 1) : 0;
  const hop = Math.abs(Math.sin(t * 4.6));
  const rx = 27 * s * (1 - hop * 0.1) * (1 + hit * 0.85);
  const ry = 21 * s * (1 + hop * 0.12) * (1 - hit * 0.8);
  const cy = groundY - ry - hop * 13 * s + hit * 10 * s;
  flat(c, ellipse(x, groundY + 3, rx * (1 - hop * 0.25), 5.5 * s), { fill: 'rgba(15,25,20,0.45)' }); // sombra no chao
  glow(c, x, cy, rx * 1.5, '#34d399', 0.3 * (1 - hit));
  paint(c, ellipse(x, cy, rx, ry), { fill: '#34d399', ink: 0.6, shade: 0.22, gloss: 0.65 });
  paint(c, ellipse(x - rx * 0.35, cy - ry * 0.45, rx * 0.3, ry * 0.32), { fill: 'rgba(220,255,235,0.75)', ink: 0.15, gloss: 0.7 });
  for (const sx of [-1, 1]) {
    paint(c, ellipse(x + sx * rx * 0.36, cy - ry * 0.08, 3.6 * s, 5.4 * s * (1 - hit * 0.55)), { fill: '#052e22', ink: 0.3 });
    flat(c, circle(x + sx * rx * 0.36 + 1.2 * s, cy - ry * 0.24, 1.2 * s), { fill: '#ffffff' });
  }
  paint(c, ellipse(x, cy + ry * 0.38, 5 * s, 3.2 * s), { fill: '#065f46', ink: 0.35 });
  if (hit > 0) for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    paint(c, circle(x + Math.cos(a) * (rx + hit * 26 * s), cy + Math.sin(a) * 12 * s - hit * 20 * s, 3.4 * s), { fill: '#6ee7b7', ink: 0.25, gloss: 0.6 });
  }
}

// ---------- props nas maos POV (grip space) ----------
function heldSword(swingAt) {
  return (c, t, info) => {
    const w = Math.max(34, info.span || 34);
    let ang = -0.62 + Math.sin(t * 1.8) * 0.045; // pronta, respirando
    if (swingAt != null) {
      if (t > swingAt - 0.45 && t <= swingAt) ang = lerp(-0.62, -1.25, span(t, swingAt - 0.45, swingAt, 'out3')); // recua
      else if (t > swingAt) ang = lerp(-1.25, 0.72, span(t, swingAt, swingAt + 0.16, 'in')); // golpe
    }
    c.save(); c.rotate(ang);
    const L = w * 2.5;
    if (swingAt != null && t > swingAt && t < swingAt + 0.3) { // arco do golpe
      c.save(); c.globalAlpha = 0.5 - (t - swingAt); c.strokeStyle = '#ffe2a8'; c.lineWidth = 7;
      c.beginPath(); c.arc(0, 0, L * 0.82, -2.6, -1.5); c.stroke(); c.restore();
    }
    paint(c, poly([[-3.4, 6], [3.4, 6], [2.2, -L], [0, -L - 9], [-2.2, -L]]), { fill: '#d9a441', ink: 0.55, shade: 0.25, gloss: 0.5 }); // lamina de madeira dourada
    line(c, [[0, 2], [0, -L + 4]], { color: '#a8742a', width: 1.6 });
    paint(c, rrect(-13, 4, 26, 5.5, 2), { fill: '#7b2ff7', ink: 0.55, shade: 0.3 }); // guarda roxa NZ
    paint(c, rrect(-3.2, 9, 6.4, 17, 2), { fill: '#3b2a1a', ink: 0.55, shade: 0.3 }); // cabo entre os grips
    paint(c, circle(0, 29, 5), { fill: '#d9a441', ink: 0.5, shade: 0.3 });
    c.restore();
  };
}
function heldPotion(c, t, info) {
  const w = Math.max(34, info.span || 34), bob = Math.sin(t * 2.4) * 1.5;
  c.save(); c.translate(0, bob);
  glow(c, 0, -w * 0.5, w * 0.95, '#22d3ee', 0.45);
  paint(c, rrect(-w * 0.14, -w * 1.12, w * 0.28, w * 0.3, 2), { fill: '#7b2ff7', ink: 0.55, shade: 0.3 }); // rolha
  paint(c, rrect(-w * 0.17, -w * 0.88, w * 0.34, w * 0.34, 3), { fill: 'rgba(200,245,255,0.85)', ink: 0.55, gloss: 0.6 });
  paint(c, ellipse(0, -w * 0.34, w * 0.52, w * 0.56), { fill: '#22d3ee', ink: 0.55, shade: 0.25, gloss: 0.65 });
  paint(c, ellipse(-w * 0.18, -w * 0.52, w * 0.13, w * 0.24), { fill: 'rgba(255,255,255,0.8)', ink: 0.15, gloss: 0.7 });
  for (let i = 0; i < 6; i++) {
    const ph = (t * 0.7 + i * 0.29) % 1;
    flat(c, circle(-w * 0.3 + i * w * 0.12, -w * 0.12 - ph * w * 0.55, 2.2), { fill: rgba('#ffffff', 0.85 - ph * 0.6) });
  }
  c.restore();
}
function heldMap(c, t, info) {
  const w = Math.max(40, (info.span || 40) * 1.25), bob = Math.sin(t * 2) * 1.2;
  c.save(); c.translate(0, bob); c.rotate(Math.sin(t * 1.4) * 0.02);
  paint(c, rrect(-w / 2, -w * 0.78, w, w * 0.72, 4), { fill: '#f5e6c8', ink: 0.55, shade: 0.2 });
  line(c, [[-w * 0.36, -w * 0.18], [-w * 0.16, -w * 0.4], [w * 0.04, -w * 0.34], [w * 0.26, -w * 0.56], [w * 0.38, -w * 0.64]], { color: '#b45309', width: 2.4 });
  paint(c, circle(-w * 0.36, -w * 0.18, 6), { fill: '#0f766e', ink: 0.45 });
  paint(c, circle(w * 0.38, -w * 0.64, 5.5), { fill: '#7b2ff7', ink: 0.45 });
  text(c, 'VILA', -w * 0.36, -w * 0.3, { size: 8.5, color: '#5a3d24', weight: 800 });
  text(c, 'PONTE', w * 0.3, -w * 0.72, { size: 8.5, color: '#5a3d24', weight: 800 });
  c.restore();
}
function heldRune(c, t, info) {
  const w = Math.max(34, info.span || 34), p = 1 + Math.sin(t * 5) * 0.06, cy = -w * 0.62;
  glow(c, 0, cy, w * 0.95 * p, '#a855f7', 0.55);
  const ring = [];
  for (let i = 0; i <= 32; i++) { const a = i / 32 * Math.PI * 2 + t * 0.7; ring.push([Math.cos(a) * w * 0.42 * p, cy + Math.sin(a) * w * 0.42 * p]); }
  line(c, ring, { color: '#c084fc', width: 3 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2 + 0.4 + t * 0.7;
    line(c, [[Math.cos(a) * w * 0.42 * p, cy + Math.sin(a) * w * 0.42 * p], [Math.cos(a) * w * 0.54 * p, cy + Math.sin(a) * w * 0.54 * p]], { color: '#e9d5ff', width: 2.6 });
  }
  line(c, [[0, cy - w * 0.26], [w * 0.17, cy], [0, cy + w * 0.26], [-w * 0.17, cy], [0, cy - w * 0.26]], { color: '#e9d5ff', width: 3 });
  paint(c, circle(0, cy, 4.5), { fill: '#ffffff', ink: 0.3, gloss: 0.7 });
}
function heldHandsEmpty(c, t, info) { // maos abertas POV: so o brilho do HUD entre elas
  const w = Math.max(34, info.span || 34);
  glow(c, 0, -w * 0.55, w * 0.8, '#7ae0d0', 0.35 + Math.sin(t * 3) * 0.08);
}

// ---------- HUD RPG proprio (grande, legivel em 720p, sem barra no topo) ----------
function hud(c, hp, xp, classe) {
  c.save(); c.translate(-52, -124);
  paint(c, rrect(0, 0, 104, 40, 7), { fill: 'rgba(18,10,38,0.88)', ink: 0.6, shade: 0.2 });
  flat(c, rect(0, 0, 104, 3.5), { fill: '#7b2ff7' });
  text(c, 'NICK LV 1', 8, 15, { size: 10.5, color: '#ffffff', weight: 800 });
  text(c, classe, 62, 15, { size: 10.5, color: '#ffd98a', weight: 800 });
  flat(c, rrect(8, 20, 52, 7, 3), { fill: '#3a2a4e' });
  flat(c, rrect(8, 20, 52 * hp / 100, 7, 3), { fill: hp > 85 ? '#34d399' : '#f59e0b' });
  text(c, 'HP ' + hp, 64, 26.5, { size: 9.5, color: '#ffffff', weight: 800 });
  flat(c, rrect(8, 30, 52, 6, 3), { fill: '#3a2a4e' });
  flat(c, rrect(8, 30, 52 * xp / 100, 6, 3), { fill: '#22d3ee' });
  text(c, 'XP ' + xp + '/100', 64, 35.5, { size: 8.5, color: '#a8e8f2', weight: 800 });
  c.restore();
}
function base(S, look, bg, hp, xp, classe) {
  S.look(look);
  S.draw((c, t) => bg(c, t), { depth: 0.55, blur: 1.5 });
  S.draw((c) => hud(c, hp, xp, classe || 'CLASSE: ???'), { depth: 0.96 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -24, h: 202 }, to: { x: 0, y: -28, h: 188 } });
}

// 1 GANCHO frame 1: acordou na clareira, maos POV, HUD ja visivel.
scenes.acorda = (S) => {
  base(S, 'morning', clearingBg, 100, 0);
  S.draw((c, t) => mira(c, -34, 58, 0.92, t, 'shock', true));
  handsHold(S, heldHandsEmpty, 'maos');
  S.callout('NICK LV 1', { at: 'acordei', y: 0.13, size: 0.09 });
};
// 2 HUD falha: classe secreta em estudio roxo.
scenes.hud = (S) => {
  base(S, 'night', (c, t) => studioBg(c, t, '#150a2e', '#3b1470'), 100, 0);
  handsHold(S, heldRune, 'runa');
  S.callout('CLASSE: ???', { at: 'classe', y: 0.13, size: 0.1 });
  S.fx('dust', { count: 22 });
};
// 3 Mira de frente, acenando, vila atras.
scenes.mira = (S) => {
  base(S, 'morning', (c, t) => villageBg(c, t, false), 100, 0);
  S.draw((c, t) => mira(c, -16, 60, 1.12, t, 'shock', true));
  handsHold(S, heldHandsEmpty, 'maos');
  S.callout('MIRA LV 5 · CURANDEIRA', { at: 'Nick', y: 0.13, size: 0.062 });
};
// 4 Vila atacada: fumaca, Mira preocupada apontando.
scenes.vila = (S) => {
  base(S, 'morning', (c, t) => villageBg(c, t, true), 100, 0);
  S.draw((c, t) => mira(c, 26, 60, 1.0, t, 'worried', false));
  handsHold(S, heldHandsEmpty, 'maos');
  S.callout('VILA INICIAL', { at: 'vila', y: 0.13, size: 0.085 });
};
// 5 Espada de madeira nas maos POV, ponte atras.
scenes.espada = (S) => {
  base(S, 'morning', (c, t) => bridgeBg(c, t, false), 100, 0);
  handsHold(S, heldSword(null), 'espada');
  S.callout('HP 100 · MOCHILA VAZIA', { at: 'espada', y: 0.13, size: 0.06 });
};
// 6 Quest + mapa grande nas maos.
scenes.quest = (S) => {
  base(S, 'morning', (c, t) => villageBg(c, t, false), 100, 0);
  S.draw((c, t) => mira(c, -38, 60, 0.95, t, 'grin', true));
  handsHold(S, heldMap, 'mapa');
  S.callout('QUEST: PROTEGER A PONTE', { at: 'Quest', y: 0.13, size: 0.06 });
};
// 7 Slime no chao da ponte vindo pra camera, Mira avisa ao fundo.
scenes.slime = (S) => {
  base(S, 'dusk', (c, t) => bridgeBg(c, t, true), 100, 0);
  S.draw((c, t) => { mira(c, -42, 56, 0.8, t, 'shock', true); slime(c, 8, 66, 0.9 + Math.min(t / 4.4, 1) * 0.45, t, null); });
  handsHold(S, heldSword(null), 'espada');
  S.callout('SLIME LV 2', { at: 'slime', y: 0.13, size: 0.09 });
};
// 8 Luta: golpe com contato no slime (splash + some), XP a caminho.
scenes.luta = (S) => {
  base(S, 'dusk', (c, t) => bridgeBg(c, t, true), 100, 0);
  S.draw((c, t) => { mira(c, -44, 56, 0.78, t, 'shock', false); slime(c, 10, 68, 1.35, t, 2.05); });
  handsHold(S, heldSword(2.05), 'espada');
  S.fx('glints', { area: [-70, 30, 70, 90], count: 12 });
};
// 9 Payoff: +40 XP na ponte dourada.
scenes.xp = (S) => {
  base(S, 'golden', (c, t) => bridgeBg(c, t, false), 100, 40);
  S.draw((c, t) => mira(c, -36, 58, 0.9, t, 'grin', true));
  handsHold(S, heldSword(null), 'espada');
  S.callout('+40 XP · XP 40/100', { at: 'quarenta', y: 0.13, size: 0.072 });
  S.fx('glints', { area: [-80, -40, 80, 80], count: 16 });
};
// 10 Pocao dropada: grande nas maos, loja atras, Mira comemora.
scenes.pocao = (S) => {
  base(S, 'indoor', shopBg, 100, 40);
  S.draw((c, t) => mira(c, -40, 66, 0.92, t, 'grin', true));
  handsHold(S, heldPotion, 'pocao');
  S.callout('INVENTÁRIO: POÇÃO x1', { at: 'poção', y: 0.13, size: 0.062 });
};
// 11 Mapa desbloqueado nas maos, HUD comecando a falhar (runa fraca).
scenes.mapa = (S) => {
  base(S, 'golden', (c, t) => villageBg(c, t, false), 100, 40);
  handsHold(S, heldMap, 'mapa');
  S.callout('MAPA: VILA INICIAL ✓', { at: 'Mapa', y: 0.13, size: 0.07 });
};
// 12 Simbolo roxo desperta na mao, Mira chocada de frente.
scenes.simbolo = (S) => {
  base(S, 'night', (c, t) => studioBg(c, t, '#1a0525', '#4a0e4e'), 100, 40);
  S.draw((c, t) => mira(c, -38, 62, 0.95, t, 'shock', false));
  handsHold(S, heldRune, 'runa');
  S.callout('✦ SÍMBOLO DESCONHECIDO', { at: 'símbolo', y: 0.13, size: 0.06 });
};
// 13 Custo visivel: HP 100 -> 82 no HUD.
scenes.custo = (S) => {
  base(S, 'night', (c, t) => studioBg(c, t, '#2a0520', '#5e1030'), 82, 40);
  handsHold(S, heldRune, 'runa');
  S.callout('HP 100 → 82', { at: 'oitenta', y: 0.13, size: 0.09 });
  S.fx('dust', { count: 24 });
};
// 14 Fecho: ponte ao por-do-sol, Mira ao lado, decisao USAR x GUARDAR.
scenes.escolha = (S) => {
  base(S, 'golden', (c, t) => bridgeBg(c, t, true), 82, 40);
  S.draw((c, t) => mira(c, -36, 58, 0.95, t, 'worried', false));
  handsHold(S, heldRune, 'runa');
  S.callout('USAR x GUARDAR?', { at: 'uso', y: 0.13, size: 0.082 });
  S.fx('glints', { area: [-80, -30, 80, 80], count: 10 });
};
