// NZ animações — 2026-12-27 17h, toon-pov: "O animal que sobrevive no espaço: tardígrado"
// Motor original haiderfarooq3/toon-pov (MIT) como base; identidade NZ por cima:
// paleta azul-noite/teal + tardígrado âmbar, cápsula de vidro com faixa teal,
// luvas brancas de manga teal em POV de verdade (mãos presas nos grips).
// Uma cena por linha de voice/script.json + cortes internos (split) = 11 planos.
// Sem barra no topo; texto extra só nos callouts numéricos/curtos.
// Unidades em cm, y para baixo.
const { scenes, split, core } = TOON;
const { paint, flat, ellipse, circle, rrect, rect, poly, capsule, line, glow, vgrad, text, RNG, noise1, lerp, span, rgba } = core;

split('tardigrado', 'menor', 1, 'macro');
split('dez', 'radiação', 1, 'radiacao');
split('segredo', 'desliga', 1, 'tun');
split('volta', 'andou', 1, 'acordou');

// ---------- tardígrado NZ: corpo segmentado âmbar, 8 perninhas presas ao corpo ----------
// (x, y) = centro do corpo; s = meia-largura. k: 0 = ativo andando, 1 = tun (seco, encolhido).
function tardigrade(c, x, y, s, t, k = 0, seed = 0) {
  const walk = 1 - k;
  const bob = Math.sin(t * 7 + seed) * 0.03 * s * walk;
  const bodyRx = s * lerp(1, 0.66, k), bodyRy = s * lerp(0.36, 0.52, k);
  const legLen = s * lerp(0.34, 0.1, k);
  c.save(); c.translate(x, y + bob);
  // sombra de contato
  flat(c, ellipse(0, bodyRy + legLen + 0.06 * s, bodyRx * 0.95, 0.09 * s), { fill: 'rgba(10,16,40,0.35)' });
  const pairX = [-0.62, -0.22, 0.18, 0.55];
  const leg = (lx, side, i) => {
    const ph = t * 7 + seed + i * 1.7 + (side > 0 ? 0 : Math.PI);
    const swing = Math.sin(ph) * 0.13 * s * walk;
    const lift = Math.max(0, Math.cos(ph)) * 0.09 * s * walk;
    const hipX = lx * bodyRx, hipY = bodyRy * 0.55;
    const footX = hipX + swing + side * 0.05 * s * k;
    const footY = bodyRy + legLen - lift;
    // perna nasce dentro do corpo (sem vão) e termina em garra
    paint(c, capsule(hipX, hipY - 0.1 * s, footX, footY, 0.085 * s, 0.06 * s),
      { fill: side > 0 ? '#d98e3a' : '#b06f28', ink: 0.5, shade: 0.3 });
    line(c, [[footX, footY], [footX + 0.09 * s, footY + 0.05 * s]], { color: '#7a4a1c', width: 0.035 * s });
    line(c, [[footX, footY], [footX - 0.02 * s, footY + 0.08 * s]], { color: '#7a4a1c', width: 0.035 * s });
  };
  pairX.forEach((lx, i) => leg(lx - 0.07, -1, i));           // 4 pernas de trás
  // corpo: 4 segmentos sobrepostos + cabeça com focinho
  const segCols = ['#e8a24c', '#f0ac54', '#e8a24c', '#f4b45e'];
  for (let i = 0; i < 4; i++) {
    const cx = lerp(-0.66, 0.42, i / 3) * bodyRx;
    paint(c, ellipse(cx, 0, bodyRx * 0.42, bodyRy), { fill: segCols[i], ink: 0.45, shade: 0.28, gloss: 0.35 });
  }
  const headX = bodyRx * lerp(0.86, 0.55, k);
  paint(c, ellipse(headX, 0.02 * s, bodyRx * 0.34, bodyRy * 0.88), { fill: '#f4b45e', ink: 0.45, shade: 0.25, gloss: 0.4 });
  if (k < 0.6) { // focinho-tubo e olhos somem ao encolher
    paint(c, ellipse(headX + bodyRx * 0.34, 0.06 * s, 0.11 * s, 0.1 * s), { fill: '#e8a24c', ink: 0.5, shade: 0.3 });
    flat(c, circle(headX + bodyRx * 0.3, 0.06 * s, 0.045 * s), { fill: '#8a5420' });
    flat(c, circle(headX + bodyRx * 0.12, -bodyRy * 0.42, 0.05 * s), { fill: '#2a1c10' });
    flat(c, circle(headX + bodyRx * 0.14, -bodyRy * 0.48, 0.018 * s), { fill: '#fff6e8' });
  }
  if (k > 0.15) { // rugas do tun
    c.save(); c.globalAlpha = k * 0.55; c.strokeStyle = '#9a6224'; c.lineWidth = 0.03 * s;
    for (let i = 0; i < 5; i++) {
      const ax = lerp(-0.7, 0.7, i / 4) * bodyRx;
      c.beginPath(); c.arc(ax, 0, bodyRy * 0.92, -1.15, 1.15); c.stroke();
    }
    c.restore();
  }
  pairX.forEach((lx, i) => leg(lx, 1, i));                    // 4 pernas da frente, sobre o corpo
  c.restore();
}

// ---------- cenários pintados (camadas próprias, sem set genérico) ----------
function spaceBg(c, t, warm = 0) {
  vgrad(c, -320, -340, 640, 680, warm ? ['#0a1230', '#1d2a5e', '#4a3a6e'] : ['#050a24', '#101c4a', '#1c2f66']);
  const R = RNG('stars', 7);
  for (let i = 0; i < 130; i++) {
    const sx = R.r(-300, 300), sy = R.r(-330, 300), tw = 0.45 + 0.55 * Math.abs(Math.sin(t * 1.4 + i * 2.3));
    c.save(); c.globalAlpha = tw * R.r(0.35, 1); c.fillStyle = i % 9 ? '#e8f0ff' : '#ffe2a8';
    c.beginPath(); c.arc(sx, sy, R.r(0.5, 1.7), 0, 7); c.fill(); c.restore();
  }
}
function earth(c, x, y, r, t) {
  glow(c, x, y, r * 1.35, '#4a9ae8', 0.4);
  paint(c, circle(x, y, r), { fill: '#2a6ec4', ink: 0.3, shade: 0.35, gloss: 0.5 });
  c.save(); c.beginPath(); c.arc(x, y, r * 0.99, 0, 7); c.clip();
  const R = RNG('earth', 3);
  for (let i = 0; i < 9; i++) {
    const gx = x + R.r(-0.75, 0.75) * r, gy = y + R.r(-0.7, 0.7) * r;
    paint(c, ellipse(gx, gy, R.r(0.16, 0.34) * r, R.r(0.1, 0.2) * r), { fill: i % 3 ? '#3f9e6e' : '#c9b06a', ink: 0.15, shade: 0.2 });
  }
  for (let i = 0; i < 12; i++) { // nuvens à deriva
    const cx = x + ((R.r(-1, 1) * r + t * 2.2) % (2.2 * r)) - 0.1 * r, cy = y + R.r(-0.8, 0.8) * r;
    flat(c, ellipse(cx, cy, R.r(0.14, 0.3) * r, 0.05 * r), { fill: 'rgba(255,255,255,0.75)' });
  }
  flat(c, ellipse(x - r * 0.45, y - r * 0.5, r * 0.5, r * 0.34), { fill: 'rgba(180,220,255,0.28)' });
  c.restore();
}
function labBg(c, t, warm = 0) {
  vgrad(c, -320, -340, 640, 680, warm ? ['#2e4a56', '#4a7a84', '#8ab8ae'] : ['#16303e', '#24505e', '#3a7a84']);
  // prateleiras com frascos ao fundo (desfocadas pela profundidade)
  const R = RNG('lab', 5);
  for (const sy of [-150, -70]) {
    flat(c, rect(-300, sy + 34, 600, 5), { fill: 'rgba(10,30,40,0.65)' });
    for (let i = 0; i < 11; i++) {
      const fx = -280 + i * 56 + R.r(-8, 8), fh = R.r(22, 34), fw = R.r(11, 17);
      paint(c, rrect(fx, sy + 34 - fh, fw, fh, 3), { fill: ['#7ac4b8', '#e8b45e', '#7aa8e8', '#c47a9e'][i % 4], ink: 0.3, shade: 0.3, gloss: 0.6 });
      flat(c, rect(fx + fw * 0.3, sy + 28 - fh, fw * 0.4, 7), { fill: 'rgba(240,248,250,0.85)' });
    }
  }
  glow(c, 90, -190, 190, warm ? '#ffd9a0' : '#a8e0d8', 0.4 + noise1(t * 2, 'lab') * 0.04);
}
function moss(c, x, y, w, seed = 1) {
  const R = RNG('moss', seed);
  for (let i = 0; i < 26; i++) {
    const mx = x + R.r(-0.5, 0.5) * w, my = y + R.r(-0.06, 0.1) * w;
    paint(c, ellipse(mx, my, R.r(0.07, 0.15) * w, R.r(0.04, 0.08) * w),
      { fill: ['#3f9e5e', '#57b874', '#2e7a4a'][i % 3], ink: 0.25, shade: 0.3 });
  }
  for (let i = 0; i < 16; i++) { // folhinhas em pé
    const lx = x + R.r(-0.48, 0.48) * w, lh = R.r(0.08, 0.2) * w;
    line(c, [[lx, y + 4], [lx + R.r(-6, 6), y - lh]], { color: '#57b874', width: 1.6 });
  }
}

// ---------- props presos nas mãos POV (grip space: origem entre os grips) ----------
// Cápsula de vidro: as bordas laterais ficam nos grips (pinch), corpo acima das mãos.
function heldCapsule(mode, frost = 0) {
  return (c, t, info) => {
    const w = Math.max(34, info.span || 34), h = w * 1.18, top = -h * 0.74;
    glow(c, 0, top + h * 0.45, w * 0.72, '#7ae0d0', 0.3);
    paint(c, rrect(-w / 2, top, w, h, w * 0.16), { fill: 'rgba(168,224,232,0.34)', ink: 0.55, shade: 0.12, gloss: 0.7 });
    // tampas metálicas com faixa teal NZ
    paint(c, rrect(-w / 2, top, w, h * 0.13, w * 0.1), { fill: '#8a9aa8', ink: 0.55, shade: 0.35, gloss: 0.5 });
    paint(c, rrect(-w / 2, top + h * 0.87, w, h * 0.13, w * 0.1), { fill: '#8a9aa8', ink: 0.55, shade: 0.35, gloss: 0.5 });
    flat(c, rect(-w / 2, top + h * 0.1, w, h * 0.045), { fill: '#14b8a6' });
    flat(c, rect(-w / 2, top + h * 0.855, w, h * 0.045), { fill: '#14b8a6' });
    for (const sx of [-0.38, -0.13, 0.13, 0.38]) {
      flat(c, circle(sx * w, top + h * 0.065, w * 0.022), { fill: '#5a6a78' });
      flat(c, circle(sx * w, top + h * 0.935, w * 0.022), { fill: '#5a6a78' });
    }
    // musgo no fundo + tardígrado grande e legível
    moss(c, 0, top + h * 0.82, w * 0.8, 2);
    const k = mode === 'tun' ? 1 : mode === 'dry' ? span(t, 0.15, 1.5) : 0;
    tardigrade(c, 0, top + h * 0.58, w * 0.36, t, k, 1);
    // reflexo do vidro por cima
    flat(c, ellipse(-w * 0.27, top + h * 0.34, w * 0.09, h * 0.24), { fill: 'rgba(255,255,255,0.35)' });
    if (frost) { // cristais de gelo nas bordas
      const R = RNG('frost', 4);
      for (let i = 0; i < 34; i++) {
        const fx = R.r(-0.48, 0.48) * w, fy = top + (i % 2 ? R.r(0, 0.3) : R.r(0.66, 0.97)) * h;
        line(c, [[fx - 3, fy], [fx + 3, fy]], { color: 'rgba(230,248,255,0.9)', width: 1.1 });
        line(c, [[fx, fy - 3], [fx, fy + 3]], { color: 'rgba(230,248,255,0.9)', width: 1.1 });
      }
    }
  };
}
// Placa de Petri com musgo, segurada pelas bordas.
function heldDish(mode) {
  return (c, t, info) => {
    const w = Math.max(36, (info.span || 36) * 1.04);
    paint(c, ellipse(0, 2, w / 2, w * 0.17), { fill: 'rgba(168,224,232,0.4)', ink: 0.55, shade: 0.15, gloss: 0.7 });
    moss(c, 0, -w * 0.02, w * 0.82, 3);
    const k = mode === 'tun' ? 1 : mode === 'dry' ? span(t, 0.1, 1.4) : 0;
    tardigrade(c, 0, -w * 0.2, w * 0.34, t, k, 2);
    paint(c, ellipse(0, w * 0.06, w / 2, w * 0.13), { fill: 'rgba(200,240,248,0.28)', ink: 0.4, shade: 0.1, gloss: 0.6 });
  };
}
const GLOVES = { kind: 'hands', pose: 'hold', size: 0.21, skin: '#eef2f5', outfit: 'shirt', colors: { shirt: '#0f766e' } };
function handsHold(S, draw, name, y = 0.64) {
  const h = S.char({ ...GLOVES, poseOpts: { w: 0.3, y } });
  h.hold(draw, { hand: 'both', grip: 'pinch', name });
  return h;
}

// 1 — GANCHO frame 1: cápsula já no espaço aberto, Terra atrás, tardígrado andando dentro.
scenes.espaco = (S) => {
  S.look('night');
  S.draw((c, t) => { spaceBg(c, t); earth(c, -78, 58, 86, t); }, { depth: 0.55, blur: 2 });
  S.draw((c) => { // aro da janela da estação
    c.save(); c.strokeStyle = '#2a3a52'; c.lineWidth = 13;
    c.beginPath(); c.arc(6, -34, 96, 0, 7); c.stroke();
    c.strokeStyle = '#14b8a6'; c.lineWidth = 2.4;
    c.beginPath(); c.arc(6, -34, 89, 0, 7); c.stroke(); c.restore();
  }, { depth: 0.8 });
  handsHold(S, heldCapsule('walk'), 'capsula');
  S.callout('ESPAÇO ABERTO', { at: 'espaço', y: 0.13, size: 0.085 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -26, h: 196 }, to: { x: 0, y: -30, h: 182 } });
};

// 2 — laboratório: placa de Petri nas luvas, microscópio ao lado, régua embaixo.
scenes.tardigrado = (S) => {
  S.look('indoor');
  S.draw((c, t) => labBg(c, t), { depth: 0.6, blur: 3 });
  S.draw((c) => { // microscópio pintado à direita
    paint(c, rrect(38, 6, 44, 8, 3), { fill: '#33424f', ink: 0.55, shade: 0.35 });
    paint(c, capsule(48, 6, 58, -52, 7, 6), { fill: '#46586a', ink: 0.55, shade: 0.3, gloss: 0.4 });
    c.save(); c.translate(62, -58); c.rotate(0.5);
    paint(c, rrect(-9, -34, 18, 52, 6), { fill: '#5a7186', ink: 0.55, shade: 0.3, gloss: 0.5 });
    paint(c, rrect(-6, -44, 12, 12, 3), { fill: '#33424f', ink: 0.5, shade: 0.3 });
    paint(c, ellipse(0, 22, 6, 4), { fill: '#a8e0e8', ink: 0.4, gloss: 0.7 });
    c.restore();
    flat(c, circle(52, -16, 6), { fill: '#22303c' });
  }, { depth: 0.9 });
  handsHold(S, heldDish('walk'), 'placa', 0.66);
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: -6, y: -24, h: 200 }, to: { x: -4, y: -27, h: 188 } });
};

// 2b — macro: o tardígrado andando no musgo, 8 perninhas legíveis, régua de 1 mm.
scenes.macro = (S) => {
  S.look('indoor');
  S.draw((c, t) => { labBg(c, t); }, { depth: 0.55, blur: 5 });
  S.draw((c, t) => {
    moss(c, 0, 26, 150, 6);
    tardigrade(c, -2, -8, 44, t, 0, 3);
    // régua milimétrica sob o musgo
    paint(c, rrect(-52, 40, 104, 13, 2), { fill: '#e8ddc0', ink: 0.5, shade: 0.2 });
    for (let i = 0; i <= 10; i++) flat(c, rect(-50 + i * 10, 40, 0.9, i % 5 ? 5 : 8), { fill: '#4a3c28' });
    text(c, 'mm', 44, 47, { size: 7, color: '#4a3c28', weight: 800 });
  });
  S.subject([-50, -34, 50, 54], { name: 'tardigrado macro' });
  S.callout('MENOR QUE 1 MM', { at: 'milímetro', y: 0.14, size: 0.08 });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: 2, h: 168 }, to: { x: 0, y: 0, h: 156 } });
};

// 3 — 2007: cápsula fora da nave, painel solar e Terra ao fundo.
scenes.vacuo = (S) => {
  S.look('night');
  S.draw((c, t) => { spaceBg(c, t); earth(c, 84, 96, 104, t); }, { depth: 0.5, blur: 2 });
  S.draw((c, t) => { // corpo do satélite + painel solar à esquerda
    paint(c, rrect(-118, -96, 62, 150, 10), { fill: '#7a8a9a', ink: 0.55, shade: 0.4, gloss: 0.45 });
    flat(c, rect(-118, -40, 62, 7), { fill: '#14b8a6' });
    for (let i = 0; i < 4; i++) flat(c, circle(-104 + i * 15, -78, 3.4), { fill: '#33424f' });
    c.save(); c.translate(-122, -118); c.rotate(-0.16);
    paint(c, rrect(-96, -30, 96, 60, 4), { fill: '#1d3a8a', ink: 0.55, shade: 0.3, gloss: 0.6 });
    for (let i = 1; i < 6; i++) flat(c, rect(-96 + i * 16, -30, 1.4, 60), { fill: 'rgba(168,200,255,0.7)' });
    for (let i = 1; i < 4; i++) flat(c, rect(-96, -30 + i * 15, 96, 1.4), { fill: 'rgba(168,200,255,0.7)' });
    c.restore();
    glow(c, -87, -108, 16, '#ff5a4a', 0.5 + 0.5 * Math.abs(Math.sin(t * 2.4))); // luz de navegação
  }, { depth: 0.78 });
  handsHold(S, heldCapsule('tun'), 'capsula');
  S.callout('2007', { at: '2007,', y: 0.13, size: 0.11 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 4, y: -22, h: 214 }, to: { x: 2, y: -26, h: 200 } });
};

// 4 — dez dias: Sol forte à direita, cápsula em tun tomando radiação.
scenes.dez = (S) => {
  S.look('golden');
  S.draw((c, t) => {
    spaceBg(c, t, 1); earth(c, -96, 110, 96, t);
    glow(c, 118, -118, 120, '#ffb661', 0.85);
    paint(c, circle(118, -118, 34), { fill: '#ffd98a', ink: 0.25, shade: 0.1, gloss: 0.6 });
  }, { depth: 0.5, blur: 1 });
  S.draw((c, t) => { // raios UV batendo na cápsula
    for (let i = 0; i < 7; i++) {
      const a = 2.45 + i * 0.14 + Math.sin(t * 3 + i) * 0.012;
      line(c, [[118 + Math.cos(a) * 40, -118 + Math.sin(a) * 40],
               [118 + Math.cos(a) * 150, -118 + Math.sin(a) * 150]],
        { color: rgba('#ffd98a', 0.5), width: 2.2 });
    }
  }, { depth: 0.85 });
  handsHold(S, heldCapsule('tun'), 'capsula');
  S.callout('10 DIAS', { at: '10', y: 0.13, size: 0.1 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -24, h: 202 }, to: { x: 0, y: -28, h: 190 } });
};

// 4b — close da radiação: ondas UV sobre o vidro, tun imóvel.
scenes.radiacao = (S) => {
  S.look('golden');
  S.draw((c, t) => { spaceBg(c, t, 1); glow(c, 130, -130, 150, '#ffb661', 0.9); }, { depth: 0.5, blur: 2 });
  S.draw((c, t) => {
    for (let i = 0; i < 5; i++) { // arcos de radiação descendo do Sol
      const r = 26 + ((t * 34 + i * 26) % 130);
      c.save(); c.strokeStyle = rgba('#ffd98a', Math.max(0, 0.75 - r / 190)); c.lineWidth = 3;
      c.beginPath(); c.arc(96, -108, r, 1.9, 2.9); c.stroke(); c.restore();
    }
  }, { depth: 0.85 });
  handsHold(S, heldCapsule('tun'), 'capsula', 0.66);
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 6, y: -30, h: 176 }, to: { x: 4, y: -32, h: 166 } });
};

// 5 — o segredo: na placa, ele seca e encolhe (morfose ativo -> tun).
scenes.segredo = (S) => {
  S.look('indoor');
  S.draw((c, t) => labBg(c, t), { depth: 0.6, blur: 3 });
  S.draw((c, t) => { // gotinhas evaporando do musgo
    for (let i = 0; i < 9; i++) {
      const ph = (t * 0.55 + i * 0.37) % 1;
      flat(c, circle(-38 + i * 9.5 + Math.sin(t * 2 + i) * 2, -6 - ph * 56, 2.6 - ph * 1.4),
        { fill: rgba('#a8e0e8', 0.85 - ph * 0.7) });
    }
  }, { depth: 0.9 });
  handsHold(S, heldDish('dry'), 'placa', 0.66);
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -22, h: 192 }, to: { x: 0, y: -25, h: 182 } });
};

// 5b — tun fechado: barrilzinho imóvel, respiro quase zero (pulso lentíssimo).
scenes.tun = (S) => {
  S.look('night');
  S.draw((c, t) => { labBg(c, t); glow(c, 0, -30, 130, '#7ae0d0', 0.32); }, { depth: 0.6, blur: 3 });
  S.draw((c, t) => {
    moss(c, 0, 30, 140, 8);
    const pulse = 1 + Math.sin(t * 1.1) * 0.012;
    c.save(); c.translate(0, -6); c.scale(pulse, pulse); tardigrade(c, 0, 0, 46, t, 1, 4); c.restore();
  });
  S.subject([-46, -36, 46, 48], { name: 'tun' });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 0, y: 0, h: 164 }, to: { x: 0, y: -2, h: 154 } });
};

// 6 — frio extremo: cápsula com gelo, neve, termômetro despencando.
scenes.frio = (S) => {
  S.look('night');
  S.draw((c, t) => { spaceBg(c, t); earth(c, -92, 104, 92, t); }, { depth: 0.5, blur: 2 });
  S.draw((c, t) => { // termômetro à esquerda, coluna caindo
    paint(c, rrect(-84, -104, 13, 118, 6), { fill: 'rgba(220,242,250,0.9)', ink: 0.5, shade: 0.15, gloss: 0.6 });
    const lvl = lerp(0.72, 0.08, span(t, 0.2, 2.6));
    flat(c, rrect(-80.5, 8 - lvl * 104, 6, lvl * 104, 3), { fill: '#38bdf8' });
    paint(c, circle(-77.5, 16, 11), { fill: '#38bdf8', ink: 0.5, shade: 0.25, gloss: 0.5 });
    for (let i = 0; i < 6; i++) flat(c, rect(-68, -96 + i * 19, i % 2 ? 6 : 10, 1.6), { fill: 'rgba(220,242,250,0.9)' });
  }, { depth: 0.85 });
  handsHold(S, heldCapsule('tun', 1), 'capsula');
  S.fx('snow', { count: 60 });
  S.callout('-272°C', { at: '-272', y: 0.13, size: 0.1 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 2, y: -24, h: 200 }, to: { x: 0, y: -28, h: 188 } });
};

// 7 — volta à Terra: gota cai na placa e ele acorda (payoff).
scenes.volta = (S) => {
  S.look('morning');
  S.draw((c, t) => labBg(c, t, 1), { depth: 0.6, blur: 3 });
  S.draw((c, t) => { // conta-gotas + gota caindo
    c.save(); c.translate(30, -118); c.rotate(0.35);
    paint(c, rrect(-7, -34, 14, 44, 6), { fill: 'rgba(200,240,248,0.85)', ink: 0.5, gloss: 0.6 });
    flat(c, rect(-5, -16, 10, 24), { fill: '#38bdf8' });
    paint(c, ellipse(0, -42, 9, 11), { fill: '#0f766e', ink: 0.5, shade: 0.3 });
    c.restore();
    const ph = span(t, 0.25, 1.15, 'in');
    if (ph < 1) flat(c, ellipse(14, lerp(-84, -34, ph), 3.4, 5), { fill: 'rgba(56,189,248,0.95)' });
    if (ph >= 1) { // respingo
      for (let i = 0; i < 7; i++) {
        const a = -2.6 + i * 0.42, d = 8 + span(t, 1.15, 1.7, 'out3') * 22;
        flat(c, circle(14 + Math.cos(a) * d, -32 + Math.sin(a) * d * 0.6, 2.2), { fill: 'rgba(56,189,248,0.85)' });
      }
    }
  }, { depth: 0.92 });
  handsHold(S, heldDish('walk'), 'placa', 0.66);
  S.fx('shafts', { x: -90, y: -150, angle: 22, amt: 0.32 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -24, h: 196 }, to: { x: 0, y: -27, h: 184 } });
};

// 7b — acordou: macro andando no musgo molhado + ovinhos/filhotes ao lado.
scenes.acordou = (S) => {
  S.look('morning');
  S.draw((c, t) => labBg(c, t, 1), { depth: 0.55, blur: 5 });
  S.draw((c, t) => {
    moss(c, 0, 28, 160, 9);
    for (let i = 0; i < 8; i++) flat(c, circle(-56 + i * 15, 18 + (i % 3) * 6, 2.4), { fill: 'rgba(168,224,248,0.9)' });
    tardigrade(c, -14, -6, 42, t, 0, 5);
    tardigrade(c, 40, 14, 15, t, 0, 6);   // filhote
    tardigrade(c, 58, 22, 11, t, 0, 7);   // filhote menor
    for (let i = 0; i < 4; i++) paint(c, ellipse(30 + i * 9, 34, 4.4, 3.6), { fill: '#f6e3c0', ink: 0.4, shade: 0.2, gloss: 0.5 });
  });
  S.subject([-58, -32, 70, 44], { name: 'acordou e reproduziu' });
  S.fx('glints', { area: [-70, 8, 70, 40], count: 10 });
  S.captions({ y: 0.76 });
  S.cam.move({ from: { x: 2, y: 0, h: 170 }, to: { x: 0, y: -2, h: 158 } });
};

// 8 — fecho: cápsula contra a Terra ao amanhecer, pergunta VIVO x MORTO.
scenes.vivo = (S) => {
  S.look('golden');
  S.draw((c, t) => {
    spaceBg(c, t, 1); earth(c, 0, 150, 150, t);
    glow(c, -118, -96, 110, '#ffb661', 0.75);
    paint(c, circle(-118, -96, 27), { fill: '#ffd98a', ink: 0.25, shade: 0.1, gloss: 0.6 });
  }, { depth: 0.5, blur: 1 });
  handsHold(S, heldCapsule('walk'), 'capsula');
  S.callout('VIVO x MORTO', { at: 'VIVO', y: 0.14, size: 0.095 });
  S.captions({ y: 0.79 });
  S.cam.move({ from: { x: 0, y: -20, h: 198 }, to: { x: 0, y: -26, h: 184 } });
};
