// NZ animações — 2026-12-29 17h, toon-pov: "Essa rã fica transparente e dá pra ver o coração!"
// Motor original haiderfarooq3/toon-pov (MIT) como base; identidade NZ por cima:
// floresta de riacho verde-azulada, rã-de-vidro lima translúcida com coração
// vermelho batendo visível, folha grande segurada em POV de verdade (mãos nos
// grips pinch). Cenário em camadas, câmera sempre em movimento. Sem barra no
// topo; texto extra só nos callouts curtos. Unidades em cm, y para baixo.
const { scenes, split, core } = TOON;
const { paint, flat, ellipse, circle, rrect, rect, poly, capsule, line, glow, vgrad, text, RNG, noise1, lerp, span, rgba } = core;

split('folha', 'some', 1, 'sombra');
split('oitenta', 'glóbulos', 1, 'globulos');
split('vidro', 'transparente', 1, 'rio');
split('acorda', 'volta', 1, 'pulo');

// ---------- rã-de-vidro NZ: corpo translúcido, órgãos visíveis, membros presos ----------
// (x,y) = centro do corpo; s = meia-largura. o.transp 0=verde opaca 1=vidro;
// o.liver 0..1 fígado enchendo de vermelho; o.sleep fecha os olhos devagar.
function heart(c, x, y, s, t) {
  const beat = 1 + Math.max(0, Math.sin(t * 6.2)) ** 3 * 0.22;
  c.save(); c.translate(x, y); c.scale(beat, beat);
  glow(c, 0, 0, s * 2.1, '#ff5a5a', 0.45);
  c.beginPath();
  c.moveTo(0, s * 0.95);
  c.bezierCurveTo(-s * 1.25, s * 0.1, -s * 0.95, -s * 0.95, -s * 0.42, -s * 0.95);
  c.bezierCurveTo(-s * 0.12, -s * 0.95, 0, -s * 0.62, 0, -s * 0.45);
  c.bezierCurveTo(0, -s * 0.62, s * 0.12, -s * 0.95, s * 0.42, -s * 0.95);
  c.bezierCurveTo(s * 0.95, -s * 0.95, s * 1.25, s * 0.1, 0, s * 0.95);
  c.closePath();
  c.fillStyle = '#e83a4a'; c.fill();
  c.strokeStyle = 'rgba(90,10,24,0.85)'; c.lineWidth = s * 0.14; c.stroke();
  flat(c, ellipse(-s * 0.38, -s * 0.42, s * 0.2, s * 0.3), { fill: 'rgba(255,255,255,0.55)' });
  c.restore();
}
function toes(c, x, y, s, dir, col) {
  for (let i = -1; i <= 1; i++) {
    const tx = x + dir * (0.1 + Math.abs(i) * 0.05) * s + i * 0.13 * s;
    const ty = y + 0.1 * s + Math.abs(i) * 0.03 * s;
    line(c, [[x, y], [tx, ty]], { color: col, width: 0.07 * s });
    paint(c, circle(tx, ty, 0.085 * s), { fill: '#f2d06b', ink: 0.45, shade: 0.25, gloss: 0.5 });
  }
}
function frog(c, x, y, s, t, o = {}) {
  const transp = o.transp ?? 0.7, liver = o.liver ?? 0.85, sleep = o.sleep ?? 0;
  const breathe = 1 + Math.sin(t * 2.1) * 0.018;
  const bodyRx = s * breathe, bodyRy = s * 0.8;
  c.save(); c.translate(x, y);
  // sombra de contato na folha (some conforme fica transparente)
  flat(c, ellipse(0, bodyRy + 0.3 * s, bodyRx * 1.02, 0.14 * s),
    { fill: rgba('#06281c', lerp(0.42, 0.13, transp)) });
  const skin = rgba('#7ed957', lerp(0.96, 0.34, transp));
  const skinDark = rgba('#4da33a', lerp(0.96, 0.45, transp));
  const limb = (pts, w, col) => {
    for (let i = 0; i < pts.length - 1; i++)
      paint(c, capsule(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], w, w * 0.8),
        { fill: col, ink: 0.5, shade: 0.3, gloss: 0.35 });
  };
  // pernas traseiras dobradas: quadril DENTRO do corpo -> joelho -> pé na folha
  for (const dir of [-1, 1]) {
    limb([[dir * 0.45 * s, 0.35 * s], [dir * 1.02 * s, 0.62 * s]], 0.21 * s, skinDark);
    limb([[dir * 1.02 * s, 0.62 * s], [dir * 0.88 * s, 1.04 * s]], 0.13 * s, skin);
    toes(c, dir * 0.88 * s, 1.04 * s, s, dir, '#4da33a');
  }
  // corpo translúcido
  paint(c, ellipse(0, 0, bodyRx, bodyRy), { fill: skin, ink: 0.55, shade: 0.22, gloss: 0.55 });
  // glóbulos circulando (somem conforme transp sobe)
  const R = RNG('cells', 11);
  c.save(); c.beginPath(); c.ellipse(0, 0, bodyRx * 0.94, bodyRy * 0.94, 0, 0, 7); c.clip();
  for (let i = 0; i < 42; i++) {
    const a = R.r(0, 6.28), rr = Math.sqrt(R.r(0, 1));
    const cx = Math.cos(a) * rr * bodyRx * 0.88 + Math.sin(t * 1.6 + i) * 0.02 * s;
    const cy = Math.sin(a) * rr * bodyRy * 0.88 + Math.cos(t * 1.3 + i * 1.7) * 0.02 * s;
    flat(c, circle(cx, cy, 0.045 * s), { fill: rgba('#e83a4a', (1 - transp) * 0.9) });
  }
  // intestino enrolado pálido
  c.strokeStyle = rgba('#f6e8c8', 0.35 + transp * 0.5); c.lineWidth = 0.09 * s;
  c.beginPath(); c.arc(0.3 * s, 0.42 * s, 0.2 * s, 0, 5.2); c.stroke();
  c.beginPath(); c.arc(-0.34 * s, 0.46 * s, 0.15 * s, 0, 5.2); c.stroke();
  c.restore();
  // fígado espelhado: saco prateado enchendo de vermelho
  paint(c, ellipse(0, 0.34 * s, 0.44 * s, 0.3 * s),
    { fill: rgba('#dfe9ee', 0.55 + transp * 0.4), ink: 0.5, shade: 0.15, gloss: 0.8 });
  if (liver > 0.02) {
    c.save(); c.beginPath(); c.ellipse(0, 0.34 * s, 0.44 * s, 0.3 * s, 0, 0, 7); c.clip();
    flat(c, ellipse(0, 0.34 * s + (1 - liver) * 0.34 * s, 0.46 * s, 0.34 * s),
      { fill: rgba('#c41f36', 0.35 + liver * 0.6) });
    c.restore();
  }
  flat(c, ellipse(-0.16 * s, 0.2 * s, 0.13 * s, 0.07 * s), { fill: 'rgba(255,255,255,0.75)' });
  // coração batendo, sempre visível
  heart(c, 0, -0.18 * s, 0.21 * s, t);
  // bracinhos: ombro dentro do corpo -> cotovelo -> mão na folha
  for (const dir of [-1, 1]) {
    limb([[dir * 0.62 * s, -0.1 * s], [dir * 0.86 * s, 0.42 * s]], 0.11 * s, skin);
    limb([[dir * 0.86 * s, 0.42 * s], [dir * 0.72 * s, 0.98 * s]], 0.085 * s, skin);
    toes(c, dir * 0.72 * s, 0.98 * s, s * 0.85, dir, '#4da33a');
  }
  // cabeça fundida ao corpo + focinho
  paint(c, ellipse(0, -0.72 * s, 0.62 * s, 0.42 * s), { fill: skin, ink: 0.55, shade: 0.2, gloss: 0.55 });
  c.save(); c.strokeStyle = 'rgba(24,70,32,0.8)'; c.lineWidth = 0.035 * s;
  c.beginPath(); c.arc(0, -0.66 * s, 0.34 * s, 0.35, Math.PI - 0.35); c.stroke(); c.restore();
  flat(c, circle(-0.14 * s, -0.8 * s, 0.028 * s), { fill: 'rgba(24,70,32,0.85)' });
  flat(c, circle(0.14 * s, -0.8 * s, 0.028 * s), { fill: 'rgba(24,70,32,0.85)' });
  // pintinhas amarelas da espécie
  const R2 = RNG('spots', 4);
  for (let i = 0; i < 14; i++)
    flat(c, circle(R2.r(-0.8, 0.8) * s, R2.r(-0.95, 0.55) * s, R2.r(0.02, 0.045) * s),
      { fill: rgba('#f6e27a', 0.5 + (1 - transp) * 0.5) });
  // olhos grandes dourados presos na cabeça (piscam / fecham dormindo)
  const blink = sleep > 0.5 ? 1 : (Math.sin(t * 0.9) > 0.985 ? 0.85 : 0);
  for (const dir of [-1, 1]) {
    const ex = dir * 0.4 * s, ey = -1.02 * s;
    paint(c, circle(ex, ey, 0.24 * s), { fill: skinDark, ink: 0.55, shade: 0.25, gloss: 0.4 });
    if (blink < 0.5) {
      paint(c, circle(ex, ey, 0.185 * s), { fill: '#e8b93a', ink: 0.5, shade: 0.2, gloss: 0.6 });
      flat(c, ellipse(ex, ey, 0.07 * s, 0.13 * s), { fill: '#1c1408' });
      flat(c, circle(ex - 0.06 * s, ey - 0.07 * s, 0.045 * s), { fill: '#fffbe8' });
    } else {
      c.save(); c.strokeStyle = '#1e4a26'; c.lineWidth = 0.045 * s;
      c.beginPath(); c.arc(ex, ey - 0.04 * s, 0.15 * s, 0.25, Math.PI - 0.25); c.stroke(); c.restore();
    }
  }
  c.restore();
}

// ---------- cenários: floresta de riacho em camadas ----------
function forestBg(c, t, mode = 'day') {
  const pal = mode === 'night' ? ['#04141f', '#0a2e3a', '#11454a']
    : mode === 'dawn' ? ['#2a3a6e', '#7a5a7e', '#e8a06a'] : ['#7ec8e8', '#a8dcb8', '#d8f2c8'];
  vgrad(c, -320, -340, 640, 680, pal);
  if (mode === 'night') {
    glow(c, 96, -150, 70, '#cfe8ff', 0.55);
    paint(c, circle(96, -150, 21), { fill: '#eef6ff', ink: 0.2, shade: 0.15, gloss: 0.5 });
    const R = RNG('ff', 6);
    for (let i = 0; i < 26; i++) {
      const fx = R.r(-170, 170) + Math.sin(t * 0.7 + i * 2.1) * 7;
      const fy = R.r(-190, 90) + Math.cos(t * 0.55 + i * 1.6) * 6;
      glow(c, fx, fy, 5.5, '#ffe98a', 0.35 + 0.4 * Math.abs(Math.sin(t * 1.8 + i * 2.7)));
    }
  } else {
    glow(c, mode === 'dawn' ? -104 : 110, mode === 'dawn' ? -96 : -150, 110, '#ffd98a', 0.8);
    paint(c, circle(mode === 'dawn' ? -104 : 110, mode === 'dawn' ? -96 : -150, 27),
      { fill: '#ffe9a8', ink: 0.2, shade: 0.1, gloss: 0.6 });
  }
  // troncos e copas desfocados ao fundo
  const R = RNG('trees', 9);
  for (let i = 0; i < 7; i++) {
    const tx = -190 + i * 62 + R.r(-12, 12);
    flat(c, rect(tx, -230, R.r(13, 22), 430), { fill: mode === 'night' ? 'rgba(6,32,34,0.85)' : 'rgba(38,84,58,0.55)' });
    for (let j = 0; j < 4; j++)
      paint(c, ellipse(tx + R.r(-34, 34), -196 + R.r(-26, 30), R.r(30, 52), R.r(18, 30)),
        { fill: mode === 'night' ? 'rgba(10,54,48,0.8)' : 'rgba(46,122,66,0.55)', ink: 0.12, shade: 0.25 });
  }
}
function stream(c, t, y = 96) {
  vgrad(c, -320, y, 640, 260, ['#1d7a8c', '#0f4a63', '#082f47']);
  for (let i = 0; i < 22; i++) {
    const wy = y + 12 + (i % 6) * 17, wx = -180 + ((i * 47 + t * (14 + (i % 4) * 5)) % 370);
    line(c, [[wx, wy], [wx + 26 + (i % 3) * 9, wy]],
      { color: rgba('#bfeef2', 0.5), width: 2.2 });
  }
  const R = RNG('rocks', 3);
  for (let i = 0; i < 6; i++)
    paint(c, ellipse(-150 + i * 58 + R.r(-10, 10), y + R.r(28, 88), R.r(17, 30), R.r(9, 15)),
      { fill: '#5a6a72', ink: 0.45, shade: 0.35, gloss: 0.3 });
}
function bigLeaf(c, x, y, w, t, tone = 0) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 0.8) * 0.012);
  const h = w * 0.52;
  c.beginPath();
  c.moveTo(-w / 2, 0);
  c.bezierCurveTo(-w * 0.28, -h, w * 0.3, -h * 0.92, w / 2, -h * 0.12);
  c.bezierCurveTo(w * 0.3, h * 0.72, -w * 0.3, h * 0.8, -w / 2, 0);
  c.closePath();
  c.fillStyle = tone ? '#2e8c4a' : '#37a856'; c.fill();
  c.strokeStyle = 'rgba(14,64,32,0.9)'; c.lineWidth = w * 0.012; c.stroke();
  c.save(); c.clip();
  vgrad(c, -w / 2, -h, w, h * 2, ['rgba(255,255,220,0.28)', 'rgba(0,60,30,0.05)', 'rgba(0,50,26,0.34)']);
  line(c, [[-w / 2, 0], [w / 2, -h * 0.12]], { color: 'rgba(220,248,200,0.85)', width: w * 0.016 });
  for (let i = 1; i <= 6; i++) {
    const vx = -w / 2 + (w * i) / 7;
    line(c, [[vx, -h * 0.02 * i], [vx + w * 0.09, -h * 0.62]], { color: 'rgba(200,240,190,0.55)', width: w * 0.008 });
    line(c, [[vx, -h * 0.02 * i], [vx + w * 0.09, h * 0.5]], { color: 'rgba(200,240,190,0.45)', width: w * 0.008 });
  }
  const R = RNG('drops', 8);
  for (let i = 0; i < 9; i++) {
    const dx = R.r(-0.42, 0.42) * w, dy = R.r(-0.34, 0.3) * h;
    paint(c, ellipse(dx, dy, w * 0.02, w * 0.014), { fill: 'rgba(190,238,248,0.8)', ink: 0.25, gloss: 0.8 });
  }
  c.restore();
  line(c, [[-w / 2, 0], [-w / 2 - w * 0.14, h * 0.22]], { color: '#2e7a42', width: w * 0.03 });
  c.restore();
}
// folha segurada pelas bordas em POV, rã grande no centro
function heldLeaf(o) {
  return (c, t, info) => {
    const w = Math.max(52, (info.span || 52) * 1.22);
    bigLeaf(c, 0, -w * 0.1, w, t);
    frog(c, 0, -w * 0.34, w * 0.3, t, o);
  };
}
const HANDS = { kind: 'hands', pose: 'hold', size: 0.21, skin: '#f0c8a0', outfit: 'shirt', colors: { shirt: '#0f766e' } };
function handsHold(S, draw, name, y = 0.66) {
  const h = S.char({ ...HANDS, poseOpts: { w: 0.3, y } });
  h.hold(draw, { hand: 'both', grip: 'pinch', name });
  return h;
}

// 1 — GANCHO frame 1: folha nas mãos, rã já transparente, coração batendo visível.
scenes.coracao = (S) => {
  S.look('morning');
  S.draw((c, t) => forestBg(c, t, 'day'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => stream(c, t, 118), { depth: 0.75, blur: 1 });
  handsHold(S, heldLeaf({ transp: 0.82, liver: 0.9 }), 'folha');
  S.callout('CORAÇÃO VISÍVEL', { at: 'coração!', y: 0.13, size: 0.082 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -24, h: 196 }, to: { x: 0, y: -28, h: 182 } });
};

// 2 — dormindo de dia: olhos fechando, corpo sumindo na folha (macro).
scenes.folha = (S) => {
  S.look('morning');
  S.draw((c, t) => forestBg(c, t, 'day'), { depth: 0.55, blur: 4 });
  S.draw((c, t) => {
    bigLeaf(c, 0, 34, 190, t);
    frog(c, 0, -16, 47, t, { transp: lerp(0.45, 0.85, span(t, 0.2, 2.4)), liver: 0.9, sleep: span(t, 0.4, 1.6) });
  });
  S.subject([-52, -78, 52, 52], { name: 'ra dormindo na folha' });
  S.fx('shafts', { x: -90, y: -150, angle: 22, amt: 0.3 });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: -4, h: 172 }, to: { x: 0, y: -8, h: 160 } });
};

// 2b — quase some: vista contra a luz, sombra fraquíssima sob a folha.
scenes.sombra = (S) => {
  S.look('golden');
  S.draw((c, t) => { forestBg(c, t, 'dawn'); glow(c, 0, -40, 150, '#ffe9a8', 0.65); }, { depth: 0.55, blur: 3 });
  S.draw((c, t) => {
    bigLeaf(c, 0, 30, 196, t, 1);
    frog(c, 0, -18, 46, t, { transp: 0.92, liver: 0.92, sleep: 1 });
    flat(c, ellipse(0, 66, 44, 8), { fill: 'rgba(10,40,30,0.16)' });
  });
  S.subject([-52, -80, 52, 56], { name: 'ra quase invisivel' });
  S.callout('QUASE SOME', { at: 'some', y: 0.14, size: 0.085 });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 2, y: -2, h: 176 }, to: { x: 0, y: -6, h: 164 } });
};

// 3 — o segredo no sangue: macro do corpo, vasos/glóbulos vermelhos acesos.
scenes.segredo = (S) => {
  S.look('night');
  S.draw((c, t) => forestBg(c, t, 'night'), { depth: 0.55, blur: 4 });
  S.draw((c, t) => {
    bigLeaf(c, 0, 40, 186, t, 1);
    frog(c, 0, -12, 48, t, { transp: 0.25, liver: 0.15, sleep: 0 });
    // vasos pulsando do coração para o corpo
    for (const dir of [-1, 1]) {
      line(c, [[0, -20], [dir * 26, -2], [dir * 34, 26]],
        { color: rgba('#ff6a6a', 0.55 + 0.3 * Math.abs(Math.sin(t * 6.2))), width: 2.6 });
      line(c, [[0, -20], [dir * 20, -38]], { color: 'rgba(255,106,106,0.6)', width: 2.2 });
    }
  });
  S.subject([-54, -76, 54, 56], { name: 'sangue vermelho' });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: -2, h: 170 }, to: { x: 0, y: -6, h: 158 } });
};

// 4 — esconde 89%: POV folha nas mãos, contador de glóbulos caindo.
scenes.oitenta = (S) => {
  S.look('morning');
  S.draw((c, t) => forestBg(c, t, 'day'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => stream(c, t, 118), { depth: 0.75, blur: 1 });
  handsHold(S, (c, t, info) => {
    const k = span(t, 0.3, 3.4);
    heldLeaf({ transp: lerp(0.3, 0.88, k), liver: lerp(0.15, 0.92, k) })(c, t, info);
  }, 'folha');
  S.callout('89%', { at: '89%', y: 0.13, size: 0.11 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -24, h: 198 }, to: { x: 0, y: -28, h: 184 } });
};

// 4b — glóbulos migrando: partículas vermelhas fluindo para o fígado (macro).
scenes.globulos = (S) => {
  S.look('night');
  S.draw((c, t) => { forestBg(c, t, 'night'); glow(c, 0, -20, 120, '#7ae0a8', 0.3); }, { depth: 0.55, blur: 4 });
  S.draw((c, t) => {
    bigLeaf(c, 0, 44, 182, t, 1);
    frog(c, 0, -10, 47, t, { transp: lerp(0.55, 0.9, span(t, 0.1, 2.2)), liver: lerp(0.55, 0.95, span(t, 0.1, 2.2)), sleep: 1 });
    const R = RNG('flow', 12);
    for (let i = 0; i < 30; i++) {
      const ph = (t * 0.45 + R.r(0, 1)) % 1;
      const a = R.r(0, 6.28);
      const sx = Math.cos(a) * 40, sy = -14 + Math.sin(a) * 34;
      const px = lerp(sx, 0, ph), py = lerp(sy, 6, ph);
      flat(c, circle(px, py, 2.4 - ph), { fill: rgba('#ff5a5a', 0.95 - ph * 0.5) });
    }
  });
  S.subject([-54, -74, 54, 58], { name: 'globulos migrando' });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: 0, h: 166 }, to: { x: 0, y: -4, h: 155 } });
};

// 5 — fígado espelhado: close no saco prateado cheio, brilho espelhando a folha.
scenes.figado = (S) => {
  S.look('morning');
  S.draw((c, t) => forestBg(c, t, 'day'), { depth: 0.55, blur: 5 });
  S.draw((c, t) => {
    bigLeaf(c, 0, 52, 200, t);
    frog(c, 0, -6, 52, t, { transp: 0.9, liver: 0.97, sleep: 1 });
    glow(c, 0, 12, 46, '#ffffff', 0.35 + 0.15 * Math.sin(t * 2.4));
  });
  S.subject([-56, -72, 56, 62], { name: 'figado espelhado' });
  S.callout('FÍGADO ESPELHADO', { at: 'fígado', y: 0.14, size: 0.078 });
  S.fx('glints', { area: [-40, -6, 40, 34], count: 12 });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: 2, h: 162 }, to: { x: 0, y: -2, h: 150 } });
};

// 6 — até 3x mais transparente: POV, medidor de transparência subindo.
scenes.vidro = (S) => {
  S.look('morning');
  S.draw((c, t) => forestBg(c, t, 'day'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => {
    stream(c, t, 118);
    // medidor contável: 1x -> 3x
    const k = span(t, 0.3, 2.2);
    paint(c, rrect(-58, -128, 116, 15, 7), { fill: 'rgba(8,40,34,0.72)', ink: 0.4, shade: 0.2 });
    flat(c, rrect(-55, -125, 110 * lerp(0.33, 1, k), 9, 4), { fill: '#7ae0a8' });
    text(c, `${lerp(1, 3, k).toFixed(1).replace('.', ',')}x`, 0, -138, { size: 15, color: '#eaffea', weight: 900 });
  }, { depth: 0.8 });
  handsHold(S, heldLeaf({ transp: 0.94, liver: 0.97, sleep: 1 }), 'folha');
  S.callout('3x MAIS TRANSPARENTE', { at: 'três', y: 0.2, size: 0.072 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -26, h: 202 }, to: { x: 0, y: -30, h: 188 } });
};

// 6b — corpo de vidro sobre o rio: dá pra ver a água através dela.
scenes.rio = (S) => {
  S.look('golden');
  S.draw((c, t) => forestBg(c, t, 'dawn'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => stream(c, t, 64), { depth: 0.78, blur: 1 });
  S.draw((c, t) => {
    bigLeaf(c, 0, 26, 188, t);
    frog(c, 0, -22, 46, t, { transp: 0.95, liver: 0.97, sleep: 1 });
  });
  S.subject([-52, -84, 52, 50], { name: 'corpo de vidro' });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: -2, y: -6, h: 178 }, to: { x: 0, y: -10, h: 166 } });
};

// 7 — acordando: noite cai, olhos abrem, cor voltando.
scenes.acorda = (S) => {
  S.look('night');
  S.draw((c, t) => forestBg(c, t, 'night'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => stream(c, t, 118), { depth: 0.75, blur: 1 });
  handsHold(S, (c, t, info) => {
    const k = span(t, 0.4, 2.6);
    heldLeaf({ transp: lerp(0.92, 0.4, k), liver: lerp(0.95, 0.25, k), sleep: 1 - span(t, 0.2, 1.0) })(c, t, info);
  }, 'folha');
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -24, h: 196 }, to: { x: 0, y: -28, h: 182 } });
};

// 7b — payoff: pula para outra folha, verde de novo, atrás do inseto.
scenes.pulo = (S) => {
  S.look('night');
  S.draw((c, t) => forestBg(c, t, 'night'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => {
    stream(c, t, 104);
    bigLeaf(c, -64, 44, 128, t, 1);
    bigLeaf(c, 68, 30, 138, t);
    const k = span(t, 0.15, 1.15, 'out3');
    const jx = lerp(-64, 62, k), jy = lerp(-2, -16, k) - Math.sin(k * Math.PI) * 52;
    frog(c, jx, jy, 34, t, { transp: 0.3, liver: 0.15, sleep: 0 });
    // insetinho fugindo na folha de destino
    const ix = 96 + Math.sin(t * 9) * 3;
    paint(c, ellipse(ix, 6, 7, 5), { fill: '#8a5a2a', ink: 0.5, shade: 0.3 });
    flat(c, circle(ix + 8, 3, 3.6), { fill: '#5e3c1a' });
    line(c, [[ix - 2, 2], [ix - 12, -8]], { color: 'rgba(230,248,255,0.8)', width: 2 });
    line(c, [[ix + 2, 2], [ix + 12, -9]], { color: 'rgba(230,248,255,0.8)', width: 2 });
  });
  S.subject([-96, -70, 110, 70], { name: 'pulo noturno' });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: -4, h: 184 }, to: { x: 4, y: -8, h: 172 } });
};

// 8 — fecho: folha nas mãos ao amanhecer, pergunta de uma palavra.
scenes.voto = (S) => {
  S.look('golden');
  S.draw((c, t) => forestBg(c, t, 'dawn'), { depth: 0.55, blur: 3 });
  S.draw((c, t) => stream(c, t, 118), { depth: 0.75, blur: 1 });
  handsHold(S, heldLeaf({ transp: 0.85, liver: 0.9 }), 'folha');
  S.callout('TRANSPARENTE x CAMUFLA', { at: 'TRANSPARENTE', y: 0.14, size: 0.068 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -22, h: 200 }, to: { x: 0, y: -28, h: 184 } });
};
