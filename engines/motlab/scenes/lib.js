// NZ — cena própria "Uma vida por uma gota" para motlab (canvas renderAt).
// Contrato lido do README/docs do repo: <canvas id="c">, window.renderAt(t),
// window.TOTAL, window.ready. Vertical 1080x1920 (x ?scale=). Sem assets externos.
const q = new URLSearchParams(location.search);
const S = parseFloat(q.get('scale') || '1'), W = 1080, H = 1920;
const cv = document.getElementById('c'); cv.width = W * S; cv.height = H * S;
const ctx = cv.getContext('2d');
const FONT = '"Segoe UI", system-ui, -apple-system, sans-serif';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const prog = (t, a, b) => clamp((t - a) / (b - a));
const ease = x => 1 - Math.pow(1 - clamp(x), 3);
const easeIO = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerp = (a, b, p) => a + (b - a) * p;
const rnd = i => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

function scene(total, draw) {
  window.TOTAL = total;
  window.renderAt = t => { ctx.setTransform(S, 0, 0, S, 0, 0); ctx.globalAlpha = 1; draw(t); };
  window.ready = document.fonts.ready.then(() => window.renderAt(parseFloat(q.get('t') || '0')));
}

function bg(top, mid, bot) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(.55, mid); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function glow(x, y, r, color, a) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.restore();
}
function hexPath(x, y, r) {
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = Math.PI / 3 * i + Math.PI / 6, px = x + r * Math.cos(a), py = y + r * Math.sin(a);
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
}
function combWall(t, fillWave) { // fundo de favos com parallax leve + onda de mel
  for (let row = -1; row < 12; row++) for (let col = -1; col < 7; col++) {
    const r = 105, x = col * r * 1.74 + (row % 2 ? r * .87 : 0) + Math.sin(t * .4 + row) * 6;
    const y = row * r * 1.5 - (t * 14 % (r * 1.5));
    const d = Math.hypot(x - W / 2, y - H * .42) / 900;
    const filled = fillWave !== undefined && d < fillWave;
    hexPath(x, y, r - 7);
    ctx.fillStyle = filled ? 'rgba(245,166,35,.92)' : 'rgba(255,196,64,.16)';
    ctx.fill(); ctx.strokeStyle = 'rgba(120,62,0,.35)'; ctx.lineWidth = 5; ctx.stroke();
    if (filled) { hexPath(x - 18, y - 22, (r - 7) * .45); ctx.fillStyle = 'rgba(255,230,160,.5)'; ctx.fill(); }
  }
}
function pollen(t, n, seed) {
  for (let i = 0; i < n; i++) {
    const x = (rnd(seed + i) * W + Math.sin(t * .7 + i) * 30 + W) % W;
    const y = (rnd(seed + i * 3) * H - t * (18 + rnd(i) * 30) % H + H) % H;
    ctx.globalAlpha = .25 + .45 * rnd(i * 7); ctx.fillStyle = '#ffe9a8';
    ctx.beginPath(); ctx.arc(x, y, 3 + rnd(i * 5) * 6, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}
// Abelha articulada própria: corpo listrado, cabeça, antenas, pernas, asas batendo.
function bee(x, y, s, t, flip = 1, mood = 0) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s * flip, s);
  ctx.rotate(Math.sin(t * 2.2) * .06);
  const flap = Math.sin(t * 42) * .55; // asa rápida mas com amplitude legível a 30fps
  for (const side of [-1, 1]) { // asas atrás do corpo
    ctx.save(); ctx.translate(-6, -52); ctx.rotate(side * (.5 + flap * side));
    ctx.globalAlpha = .55; ctx.fillStyle = '#dff4ff';
    ctx.beginPath(); ctx.ellipse(side * 62, -34, 78, 30, side * -.5, 0, 7); ctx.fill();
    ctx.globalAlpha = .9; ctx.strokeStyle = 'rgba(90,140,180,.6)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
  }
  ctx.strokeStyle = '#3a2410'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { // pernas com follow-through
    const sw = Math.sin(t * 6 + i * 1.4) * 10;
    ctx.beginPath(); ctx.moveTo(-34 + i * 34, 48);
    ctx.quadraticCurveTo(-44 + i * 34 + sw, 92, -30 + i * 36 + sw * 1.6, 128); ctx.stroke();
  }
  const body = ctx.createLinearGradient(0, -80, 0, 80);
  body.addColorStop(0, '#ffd94d'); body.addColorStop(.6, '#f5a623'); body.addColorStop(1, '#d97e06');
  ctx.fillStyle = body; ctx.beginPath(); ctx.ellipse(0, 0, 112, 82, 0, 0, 7); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.ellipse(0, 0, 112, 82, 0, 0, 7); ctx.clip();
  ctx.fillStyle = '#33200c';
  for (const sx of [-58, -6, 46]) { ctx.beginPath(); ctx.ellipse(sx, 0, 21, 86, .12, 0, 7); ctx.fill(); }
  ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.ellipse(-30, -46, 66, 26, -.3, 0, 7); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#33200c'; // ferrão
  ctx.beginPath(); ctx.moveTo(-108, -12); ctx.lineTo(-148, 2); ctx.lineTo(-108, 18); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#4a2c10'; ctx.beginPath(); ctx.arc(104, -18, 52, 0, 7); ctx.fill(); // cabeça
  ctx.strokeStyle = '#33200c'; ctx.lineWidth = 7; // antenas
  for (const a of [-1, 1]) {
    const wob = Math.sin(t * 5 + a) * 8;
    ctx.beginPath(); ctx.moveTo(118, -58); ctx.quadraticCurveTo(140 + a * 16, -104, 162 + a * 26 + wob, -118);
    ctx.stroke(); ctx.fillStyle = '#f5a623';
    ctx.beginPath(); ctx.arc(162 + a * 26 + wob, -118, 11, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(122, -30, 17, 22, 0, 0, 7); ctx.fill();
  ctx.fillStyle = '#1c1005'; ctx.beginPath(); ctx.arc(128, -28 + mood * 4, 9, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(131, -33, 3.5, 0, 7); ctx.fill();
  ctx.strokeStyle = '#1c1005'; ctx.lineWidth = 6; // boca (mood: 0 neutra, 1 surpresa, -1 sorriso)
  ctx.beginPath();
  if (mood === 1) ctx.arc(138, 8, 10, 0, 7);
  else ctx.arc(130, -2, 16, .25, Math.PI * .75);
  ctx.stroke();
  ctx.restore();
}
function shadow(x, y, w, a = .35) {
  ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * .22, 0, 0, 7); ctx.fill(); ctx.restore();
}
function jar(x, y, s, fill, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  shadow(0, 330, 250, .3);
  ctx.fillStyle = 'rgba(255,244,214,.28)'; // vidro
  ctx.beginPath(); ctx.roundRect(-230, -300, 460, 620, 70); ctx.fill();
  ctx.save(); ctx.beginPath(); ctx.roundRect(-230, -300, 460, 620, 70); ctx.clip();
  const top = lerp(320, -190, fill);
  const g = ctx.createLinearGradient(0, top, 0, 320);
  g.addColorStop(0, '#ffc93c'); g.addColorStop(1, '#e07b00');
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-230, 320); ctx.lineTo(-230, top + 24);
  for (let px = -230; px <= 230; px += 46) ctx.lineTo(px, top + Math.sin(px * .02 + t * 2.4) * 14);
  ctx.lineTo(230, 320); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 14; i++) { // bolhas subindo
    const bx = -190 + rnd(i * 3) * 380, by = 300 - ((t * (26 + rnd(i) * 30) + rnd(i * 9) * 480) % 480);
    if (by > top + 30) { ctx.globalAlpha = .35; ctx.fillStyle = '#fff3c4';
      ctx.beginPath(); ctx.arc(bx, by, 5 + rnd(i * 5) * 9, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
  }
  ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.beginPath(); ctx.roundRect(-196, -270, 52, 540, 26); ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(120,62,0,.55)'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.roundRect(-230, -300, 460, 620, 70); ctx.stroke();
  ctx.fillStyle = '#8a4b12'; ctx.beginPath(); ctx.roundRect(-252, -392, 504, 104, 34); ctx.fill(); // tampa
  ctx.fillStyle = 'rgba(255,255,255,.25)'; ctx.fillRect(-252, -392, 504, 22);
  ctx.fillStyle = '#fff8e6'; ctx.beginPath(); ctx.roundRect(-150, -60, 300, 210, 28); ctx.fill(); // rótulo
  ctx.fillStyle = '#33200c'; ctx.font = `900 92px ${FONT}`; ctx.textAlign = 'center';
  ctx.fillText('MEL', 0, 52);
  ctx.font = `800 44px ${FONT}`; ctx.fillStyle = '#b96a00'; ctx.fillText('NZ animações', 0, 118);
  ctx.restore();
}
function caption(t, lines, keyword) { // legenda limpa NZ: sem caixa, contorno fino, 2 blocos
  const block = t < 1.45 ? 0 : 1, lt = block ? t - 1.45 : t;
  const p = ease(prog(lt, 0, .28)), text = lines[block];
  ctx.save(); ctx.globalAlpha = p;
  ctx.translate(W / 2, 1560 + (1 - p) * 36); ctx.textAlign = 'center';
  ctx.font = `900 ${text.length > 22 ? 64 : 78}px ${FONT}`;
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(40,20,0,.85)'; ctx.lineJoin = 'round';
  const parts = keyword && text.includes(keyword)
    ? [text.slice(0, text.indexOf(keyword)), keyword, text.slice(text.indexOf(keyword) + keyword.length)]
    : [text];
  const widths = parts.map(s2 => ctx.measureText(s2).width);
  let x = -widths.reduce((a, b) => a + b, 0) / 2;
  parts.forEach((s2, i) => {
    ctx.strokeText(s2, x + widths[i] / 2, 0);
    ctx.fillStyle = s2 === keyword ? '#ffd94d' : '#ffffff';
    ctx.fillText(s2, x + widths[i] / 2, 0); x += widths[i];
  });
  ctx.restore();
}
function camera(t, zoomTo, panX = 0, panY = 0) { // push-in subpixel com easing
  const p = easeIO(prog(t, 0, 3)), z = lerp(1, zoomTo, p);
  ctx.translate(W / 2 + panX * p, H / 2 + panY * p); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
}
function vignette() {
  const g = ctx.createRadialGradient(W / 2, H * .45, H * .32, W / 2, H * .5, H * .78);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(30,12,0,.42)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
const CAPS = [
  [['ESSE POTE DE MEL', 'custou uma VIDA INTEIRA?'], 'VIDA INTEIRA?'],
  [['UMA ABELHA FAZ SÓ', '1/12 DE COLHER DE CHÁ'], '1/12'],
  [['EM CADA VIAGEM', '50 A 100 FLORES'], '50 A 100 FLORES'],
  [['ELA VENTILA COM AS ASAS', 'pra água EVAPORAR'], 'EVAPORAR'],
  [['A COLMEIA INTEIRA', 'até virar MEL'], 'MEL'],
  [['CADA COLHERADA', 'é trabalho de MILHARES'], 'MILHARES'],
];
function flower(x, y, s, petal, t, sway = 1) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 1.6 + x * .01) * .07 * sway); ctx.scale(s, s);
  ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(14, 130, 0, 260); ctx.stroke();
  ctx.fillStyle = '#43a047'; ctx.beginPath(); ctx.ellipse(-44, 150, 52, 20, -.6, 0, 7); ctx.fill();
  ctx.fillStyle = petal;
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 + t * .05;
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * 58, Math.sin(a) * 58, 52, 34, a, 0, 7); ctx.fill();
  }
  ctx.fillStyle = '#ffca28'; ctx.beginPath(); ctx.arc(0, 0, 42, 0, 7); ctx.fill();
  ctx.fillStyle = '#f59e0b';
  for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.arc((rnd(i * 3 + x) - .5) * 56, (rnd(i * 7 + x) - .5) * 56, 6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawScene(n, t) {
  if (n === 1) {
    bg('#3a1c00', '#7a3c00', '#2a1200'); combWall(t); glow(W / 2, 760, 720, '#ffb300', .5);
    camera(t, 1.12, 0, -30);
    jar(W / 2, 900, 1.05, ease(prog(t, .2, 2.6)) * .92, t);
    const p = easeIO(prog(t, 0, 1.6));
    for (let i = 0; i < 12; i++) { // rastro pontilhado
      const pp = clamp(p - i * .045);
      ctx.globalAlpha = .7 - i * .05; ctx.fillStyle = '#ffe9a8';
      ctx.beginPath(); ctx.arc(lerp(-140, 760, pp), lerp(420, 560, pp) + Math.sin(pp * 9) * 70, 9 - i * .5, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    bee(lerp(-140, 790, p), lerp(420, 540, p) + Math.sin(t * 3) * 16, 1.15, t, 1, t > 2 ? 1 : 0);
    pollen(t, 26, 11);
  } else if (n === 2) {
    bg('#fff3d6', '#ffe0a3', '#f7b955'); glow(760, 420, 620, '#ffffff', .65);
    camera(t, 1.1, -24, 0);
    ctx.save(); ctx.translate(430, 980); ctx.rotate(-.32 + Math.sin(t * 1.4) * .015); // colher gigante
    shadow(60, 430, 330, .25);
    const sg = ctx.createLinearGradient(-260, 0, 260, 0);
    sg.addColorStop(0, '#cfd8dc'); sg.addColorStop(.5, '#ffffff'); sg.addColorStop(1, '#90a4ae');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.ellipse(0, 0, 300, 205, 0, 0, 7); ctx.fill();
    ctx.fillStyle = '#eceff1'; ctx.beginPath(); ctx.ellipse(0, -8, 252, 162, 0, 0, 7); ctx.fill();
    ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(240, -42, 640, 84, 42); ctx.fill();
    const dp = easeIO(prog(t, .7, 1.9)); // gotinha caindo
    if (dp < 1) {
      const dy = lerp(-560, -40, dp * dp);
      ctx.fillStyle = '#f5a623'; ctx.beginPath();
      ctx.moveTo(0, dy - 74); ctx.quadraticCurveTo(52, dy + 6, 40, dy + 44);
      ctx.quadraticCurveTo(0, dy + 84, -40, dy + 44); ctx.quadraticCurveTo(-52, dy + 6, 0, dy - 74); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.65)'; ctx.beginPath(); ctx.ellipse(-16, dy + 18, 11, 24, .3, 0, 7); ctx.fill();
    } else {
      const rp = prog(t, 1.9, 2.7);
      ctx.strokeStyle = 'rgba(245,166,35,.8)'; ctx.lineWidth = 8;
      ctx.beginPath(); ctx.ellipse(0, -6, 40 + rp * 150, 26 + rp * 96, 0, 0, 7); ctx.stroke();
      ctx.fillStyle = '#f5a623'; ctx.beginPath(); ctx.ellipse(0, -8, 62, 34, 0, 0, 7); ctx.fill();
      glow(0, -20, 190, '#ffd94d', .8 * (1 - rp * .5));
    }
    ctx.restore();
    bee(800, 620 + Math.sin(t * 2.6) * 14, .92, t, -1, t > 1.9 ? 1 : 0);
    ctx.fillStyle = '#7a3c00'; ctx.font = `900 190px ${FONT}`; ctx.textAlign = 'center';
    ctx.globalAlpha = ease(prog(t, 1.5, 2.1)); ctx.fillText('1/12', 540, 420); ctx.globalAlpha = 1;
    pollen(t, 18, 23);
  } else if (n === 3) {
    bg('#8ed6ff', '#c8f0ff', '#7ec850'); glow(880, 300, 420, '#fff9c4', .9);
    ctx.fillStyle = '#fff59d'; ctx.beginPath(); ctx.arc(880, 300, 105, 0, 7); ctx.fill();
    camera(t, 1.06, -70, 10);
    for (let i = 0; i < 7; i++) flower(60 + i * 165, 1180 + (i % 2) * 130, .62, ['#f48fb1', '#ba68c8', '#fff176'][i % 3], t); // fundo
    ctx.fillStyle = '#43a047'; ctx.beginPath(); ctx.ellipse(540, 2050, 900, 430, 0, 0, 7); ctx.fill();
    const stops = [[210, 1010], [540, 820], [860, 1010]];
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 9; ctx.setLineDash([4, 30]); ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(60, 640);
    ctx.quadraticCurveTo(330, 760, stops[0][0], stops[0][1] - 150);
    ctx.quadraticCurveTo(380, 620, stops[1][0], stops[1][1] - 150);
    ctx.quadraticCurveTo(700, 620, stops[2][0], stops[2][1] - 150); ctx.stroke(); ctx.setLineDash([]);
    stops.forEach((s2, i) => flower(s2[0], s2[1], 1.15, ['#ec407a', '#ab47bc', '#ff7043'][i], t));
    for (let i = 0; i < 5; i++) flower(40 + i * 260, 1460 + (i % 2) * 90, 1.35, ['#f06292', '#9575cd', '#ffb74d'][i % 3], t); // frente
    const seg = Math.min(2, Math.floor(t / 1.05)), lp = easeIO(prog(t, seg * 1.05, seg * 1.05 + .95));
    const from = seg === 0 ? [60, 640] : [stops[seg - 1][0], stops[seg - 1][1] - 170];
    const to = [stops[seg][0], stops[seg][1] - 170];
    const bx = lerp(from[0], to[0], lp), by = lerp(from[1], to[1], lp) - Math.sin(lp * Math.PI) * 190 + Math.sin(t * 7) * 8;
    shadow(bx, 1330, 90, .18);
    bee(bx, by, .95, t, 1, 0);
    pollen(t, 30, 37);
  } else if (n === 4) {
    bg('#4a2400', '#8a4b00', '#331600'); combWall(t); glow(W / 2, 820, 760, '#ff8f00', .55);
    camera(t, 1.13, 0, -20);
    for (let i = 0; i < 16; i++) { // gotículas evaporando
      const x = 140 + rnd(i * 3) * 800, y = 1250 - ((t * (90 + rnd(i) * 80) + rnd(i * 9) * 900) % 900);
      ctx.globalAlpha = .75; ctx.fillStyle = '#b3e5fc';
      ctx.beginPath(); ctx.arc(x + Math.sin(t * 3 + i) * 22, y, 7 + rnd(i * 5) * 11, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 3; i++) { // vento das asas
      ctx.strokeStyle = `rgba(255,236,179,${.5 - i * .13})`; ctx.lineWidth = 13; ctx.lineCap = 'round';
      const off = (t * 260 + i * 130) % 390;
      ctx.beginPath(); ctx.moveTo(300 + off, 640 + i * 190);
      ctx.quadraticCurveTo(480 + off, 590 + i * 190, 640 + off, 650 + i * 190); ctx.stroke();
    }
    shadow(400, 1180, 190, .4); bee(400, 900 + Math.sin(t * 3.2) * 12, 1.45, t, 1, 0);
    shadow(790, 1240, 130, .35); bee(790, 1080 + Math.sin(t * 3.2 + 2) * 10, 1.0, t, -1, 0);
    pollen(t, 14, 41);
  } else if (n === 5) {
    bg('#331600', '#6d3400', '#240e00');
    camera(t, .94, 0, 26); // zoom-out lento
    combWall(t, easeIO(prog(t, .25, 2.5)) * 1.25);
    glow(W / 2, 800, 680, '#ffb300', .45);
    bee(300 + Math.sin(t * 1.7) * 60, 620 + Math.cos(t * 2.3) * 46, 1.0, t, 1, 0);
    bee(800 + Math.cos(t * 1.5) * 54, 980 + Math.sin(t * 2.1) * 42, .86, t, -1, 0);
    bee(560 + Math.sin(t * 1.3 + 2) * 70, 1180 + Math.cos(t * 1.9) * 36, .74, t, 1, 0);
    pollen(t, 34, 53);
  } else {
    bg('#2a1200', '#7a3c00', '#1c0a00'); combWall(t); glow(W / 2, 820, 780, '#ffb300', .6);
    camera(t, 1.1, 0, -16);
    jar(W / 2, 920, 1.02, .94, t);
    for (let i = 0; i < 3; i++) { // órbita
      const a = t * .9 + i * Math.PI * 2 / 3;
      bee(W / 2 + Math.cos(a) * 430, 760 + Math.sin(a) * 300, .72, t, Math.cos(a + .4) > 0 ? 1 : -1, 0);
    }
    ctx.save(); ctx.translate(880, 300); // selo NZ próprio (texto, sem copiar logo)
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, 104, 0, 7); ctx.fill();
    ctx.strokeStyle = '#33200c'; ctx.lineWidth = 8; ctx.stroke();
    ctx.fillStyle = '#111'; ctx.font = `900 92px ${FONT}`; ctx.textAlign = 'center'; ctx.fillText('NZ', 0, 34);
    ctx.restore();
    const p = ease(prog(t, 2.1, 2.7));
    ctx.globalAlpha = p; ctx.fillStyle = '#fff'; ctx.font = `900 66px ${FONT}`; ctx.textAlign = 'center';
    ctx.lineWidth = 9; ctx.strokeStyle = 'rgba(40,20,0,.85)';
    ctx.strokeText('Segue pra próxima!', W / 2, 300 + (1 - p) * 30);
    ctx.fillText('Segue pra próxima!', W / 2, 300 + (1 - p) * 30); ctx.globalAlpha = 1;
    pollen(t, 30, 67);
  }
  vignette();
  caption(t, CAPS[n - 1][0], CAPS[n - 1][1]);
}
