// NZ animações — 2026-12-28 12h30 ANIMAL_ACAO, sprite-stacking / ply2d
// (danielwh2/ply2d, MIT, npm 0.1.1). "Esse peixe sobe em árvore e respira
// fora d'água!" — peixe-saltador (mudskipper, Periophthalmus) no manguezal.
//
// Motor original ply2d como base (mesma API do teste aprovado de 2026-12-23:
// createVolume/createSpriteStack/setPose/render), identidade NZ por cima:
// peixe voxel original, 8 microcenas de manguezal com cortes, sujeito GRANDE,
// HUD contador legível em 720p, sem barra de progresso no topo.
// Correções do defeito do teste (cena única 89%, sujeito pequeno): corte a
// cada linha da voz, cenário/paleta/câmera próprios por microcena, peixe
// ocupando ~75-90% da largura, giro sprite-stacking como prova em vários
// planos (frente 3/4, lado, frente olhos, lado bracinhos, giro na poça).
//
// Determinístico: nada de autoSpin/relógio. window.renderFrame(t) é função
// pura de t (semente fixa). DUR = voz/timings.json (Voz C speed 110).

import { createSpriteStack, createVolume } from "ply2d";

export const DUR = 28.821; // = voz/timings.json
export const FPS = 30;
const W = 1080;
const H = 1920;

// Se o contact sheet mostrar a cabeça para o lado errado no frame 1, girar só
// esta constante (múltiplos de Math.PI/2); a coreografia é relativa a ela.
const YAW_OFFSET = 0;

// Início de cada microcena = t0 de cada linha da voz (timings.json).
const SCENE_T = [0, 2.383, 5.192, 8.873, 13.027, 16.527, 20.681, 23.526];

// ------------------------------------------------------------ peixe-saltador
// Eixos do volume: x largura, y comprimento (cabeça em +y, cauda em -y),
// z altura. Partes >= 2 voxels, tudo com raiz dentro do corpo: olhos em
// pedúnculos grossos no topo da cabeça, barbatanas peitorais como "braços"
// articulados nascendo dentro do tronco, dorsal/caudal com base enterrada.
function buildMudskipper() {
  const b = createVolume(44, 62, 32, { name: "nz-peixe-saltador" });
  const CX = 21.5;

  const back = [96, 104, 62]; // oliva
  const backDark = [70, 80, 48];
  const flank = [128, 134, 84];
  const belly = [226, 216, 178]; // creme
  const band = [58, 66, 44]; // faixas escuras
  const speckle = [120, 200, 210]; // pintas azuladas (Periophthalmus)
  const finTeal = [34, 150, 150];
  const finEdge = [244, 150, 60]; // borda laranja da dorsal
  const arm = [110, 116, 70];
  const armDark = [82, 90, 54];
  const eyeDark = [22, 26, 28];
  const eyeHi = [245, 250, 250];

  // Corpo alongado: cabeça larga e rombuda na frente, cauda afilando.
  // Perfil de largura/altura por y (função suave, sem degrau solto).
  const profile = (y) => {
    if (y < 10) return 0.34 + (y / 10) * 0.34; // pedúnculo caudal
    if (y < 26) return 0.68 + ((y - 10) / 16) * 0.32; // tronco
    if (y < 44) return 1.0; // tronco/cabeça
    return 1.0 - ((y - 44) / 12) * 0.38; // focinho rombudo
  };
  for (let y = 6; y <= 56; y++) {
    const p = profile(y);
    const rx = 9.5 * p;
    const rz = 7.5 * (0.55 + 0.45 * p);
    const cz = 13;
    for (let z = 2; z <= 24; z++) {
      for (let x = 0; x < 44; x++) {
        const dx = (x - CX) / rx;
        const dz = (z - cz) / rz;
        if (dx * dx + dz * dz > 1) continue;
        let c;
        if (z <= cz - rz * 0.45) c = belly;
        else if (z >= cz + rz * 0.35) c = (y % 9 < 3 && y > 14 && y < 44) ? band : back;
        else c = flank;
        if (c !== belly && (x * 11 + y * 17 + z * 7) % 23 === 0) c = speckle;
        if (c === back && (x * 5 + y * 13) % 17 === 0) c = backDark;
        b.set(x, y, z, c);
      }
    }
  }
  b.bevel(1); // arredonda só o corpo; apêndices entram depois, intactos

  // Bochechas das guelras (câmaras grandes) sobrepostas aos flancos da cabeça.
  b.fillSphere(CX - 8.5, 45, 12, 4.6, flank);
  b.fillSphere(CX + 8.5, 45, 12, 4.6, flank);
  // Boca larga na frente, escura, 2 de altura.
  b.fillBox(16, 54, 10, 27, 56, 11, [52, 48, 40]);

  // Olhos NO TOPO da cabeça, em pedúnculos grossos (5x5) com raiz enterrada
  // no crânio; globo esférico sobreposto + brilho. Nunca 1px, nunca solto.
  for (const s of [-1, 1]) {
    const ex = CX + s * 5.5;
    b.fillBox(Math.round(ex - 2), 44, 16, Math.round(ex + 2), 48, 22, backDark);
    b.fillSphere(ex, 46, 24.5, 3.6, eyeDark);
    b.fillBox(Math.round(ex - 1), 48, 26, Math.round(ex), 49, 27, eyeHi);
    // pálpebra oliva na base do globo (fecha o encontro pedúnculo/olho)
    b.fillBox(Math.round(ex - 3), 43, 20, Math.round(ex + 3), 49, 21, back);
  }

  // Dorsal em vela (2 de espessura em x), base enterrada no dorso, borda
  // laranja no topo. Segunda dorsal menor atrás.
  for (let y = 30; y <= 46; y++) {
    const hTop = 21 + Math.round(5 * Math.sin(((y - 30) / 16) * Math.PI));
    for (let z = 16; z <= hTop; z++) {
      const c = z >= hTop - 1 ? finEdge : finTeal;
      b.set(21, y, z, c);
      b.set(22, y, z, c);
    }
  }
  for (let y = 14; y <= 28; y++) {
    const hTop = 18 + Math.round(3 * Math.sin(((y - 14) / 14) * Math.PI));
    for (let z = 15; z <= hTop; z++) {
      b.set(21, y, z, finTeal);
      b.set(22, y, z, finTeal);
    }
  }
  // Anal pequena embaixo, mesma construção.
  for (let y = 14; y <= 26; y++)
    for (let z = 5; z <= 8; z++) { b.set(21, y, z, finTeal); b.set(22, y, z, finTeal); }

  // Barbatanas peitorais = "bracinhos": ombro grosso saindo de dentro do
  // tronco, antebraço descendo, "mão" em leque plantada. Raiz sempre dentro.
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 11; i++) {
      const x = Math.round(CX + s * (6 + i));
      const yc = 42 - i * 0.35; // levemente para trás ao descer
      const zc = 11 - i * 0.62; // desce até plantar na lama
      const halfY = i > 8 ? 3.2 : 2.2; // leque da mão mais largo
      for (let y = Math.round(yc - halfY); y <= Math.round(yc + halfY); y++) {
        for (let z = Math.round(zc - 1); z <= Math.round(zc + 1); z++) {
          const c = i > 8 ? finTeal : (z === Math.round(zc - 1) ? armDark : arm);
          b.set(x, y, Math.max(2, z), c);
        }
      }
    }
    // "cotovelo": bloco grosso no meio do braço (articulação legível)
    const exx = Math.round(CX + s * 12);
    b.fillBox(Math.min(exx, exx + s * 2), 38, 6, Math.max(exx, exx + s * 2), 42, 9, armDark);
  }
  // Ventosas pélvicas fundidas embaixo da frente (disco achatado, colado).
  for (let y = 34; y <= 42; y++)
    for (let x = 16; x <= 27; x++) {
      const dx = (x - CX) / 5.5, dy = (y - 38) / 4.5;
      if (dx * dx + dy * dy <= 1) { b.set(x, y, 4, belly); b.set(x, y, 5, flank); }
    }

  // Cauda: pedúnculo grosso + leque vertical (2 de espessura) abrindo atrás.
  b.fillBox(19, 4, 10, 24, 10, 16, backDark);
  for (let y = 0; y <= 7; y++) {
    const half = 3 + (7 - y) * 0.85;
    for (let z = Math.round(13 - half); z <= Math.round(13 + half); z++) {
      const c = (y + z) % 4 === 0 ? finEdge : finTeal;
      b.set(21, y, z, c);
      b.set(22, y, z, c);
    }
  }
  return b.build({ normals: true });
}

// Palco ply2d transparente, composto sobre o fundo NZ. Volume 44x62 girando:
// diagonal ~76; palco 92 comporta sem cortar, scale 15 => canvas 1380px,
// desenhado ~1250-1450px (sujeito grande, correção do teste).
const fishCanvas = document.createElement("canvas");
const ctrl = createSpriteStack(fishCanvas, {
  volume: buildMudskipper(),
  size: [92, 92],
  scale: 15,
  squash: 0.72,
  interactive: false,
  autoSpin: false,
  paused: true,
  pauseOffscreen: false,
  reducedMotion: false,
  outline: true,
  shadow: false, // sombra própria no cenário (contato com lama/tronco)
});

// ------------------------------------------------------------------ helpers
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3);
// Arco de salto: 0 nas pontas, 1 no meio.
const hop = (u) => Math.sin(clamp01(u) * Math.PI);
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261228);
const mudDots = Array.from({ length: 170 }, () => ({ x: rng() * W, y: rng(), r: 3 + rng() * 9, d: rng() }));
const leaves = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng() * 900, r: 16 + rng() * 42, ph: rng() * 6.28 }));
const drops = Array.from({ length: 70 }, () => ({ x: rng() * W, y: rng() * H, r: 3 + rng() * 7, sp: 30 + rng() * 70, ph: rng() * 6.28 }));
const reeds = Array.from({ length: 26 }, (_, i) => ({ x: (i / 25) * W + rng() * 30, h: 260 + rng() * 420, ph: rng() * 6.28 }));

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

// ------------------------------------------------------------- cenário NZ
// Cada microcena: paleta, chão e props próprios + câmera (camX/camY/zoom de
// fundo em parallax). Nada de fundo repetido entre cenas.
const PALETTES = [
  ["#bfe3d8", "#5fae94", "#2e6b57"], // 1 amanhecer na raiz
  ["#d8efc8", "#6db877", "#2c6e46"], // 2 tronco/copa clara
  ["#cfe8ef", "#7fb8a8", "#3d7a68"], // 3 lamaçal aberto
  ["#f2dfae", "#b98d54", "#6e4f2c"], // 4 lama quente close
  ["#a8d8c0", "#3f8a66", "#1f5138"], // 5 arco de raízes
  ["#b8e2ea", "#4d9db0", "#256b74"], // 6 poça
  ["#9fd0c4", "#35705e", "#173f34"], // 7 sombra das raízes
  ["#ffd9a3", "#e08a52", "#7a4a34"], // 8 pôr do sol / fuga
];

function canopy(x, y, s, color, t, alpha = 1) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    const sway = Math.sin(t * 0.9 + i * 1.7 + x * 0.01) * 7;
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(a) * 120 * s + sway, y + Math.sin(a) * 52 * s,
      (95 + (i % 3) * 30) * s, (58 + (i % 2) * 20) * s, a * 0.3, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}
function trunk(x, topY, botY, wdt, color, lean = 0) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x - wdt / 2, botY);
  ctx.quadraticCurveTo(x - wdt / 2 + lean * 0.4, (topY + botY) / 2, x - wdt * 0.32 + lean, topY);
  ctx.lineTo(x + wdt * 0.32 + lean, topY);
  ctx.quadraticCurveTo(x + wdt / 2 + lean * 0.4, (topY + botY) / 2, x + wdt / 2, botY);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.18)";
  ctx.lineWidth = 5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath();
    ctx.moveTo(x + i * wdt * 0.24, botY);
    ctx.quadraticCurveTo(x + i * wdt * 0.2 + lean * 0.5, (topY + botY) / 2, x + i * wdt * 0.16 + lean, topY + 30);
    ctx.stroke();
  }
  ctx.restore();
}
function rootArch(x, baseY, s, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = -2; i <= 2; i++) {
    ctx.lineWidth = (26 - Math.abs(i) * 4) * s;
    ctx.beginPath();
    ctx.moveTo(x + i * 90 * s, baseY);
    ctx.quadraticCurveTo(x + i * 46 * s, baseY - 330 * s, x + i * 12 * s, baseY - 520 * s);
    ctx.stroke();
  }
  ctx.restore();
}
function mudGround(groundY, camX, base, dark, wet) {
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, groundY + 26);
  for (let x = 0; x <= W; x += 60)
    ctx.lineTo(x, groundY + Math.sin(x * 0.007 + 1.4) * 24);
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  for (const d of mudDots) {
    const x = (((d.x - camX * (0.5 + d.d * 0.5)) % W) + W) % W;
    ctx.fillStyle = d.d > 0.6 ? wet : dark;
    ctx.beginPath();
    ctx.ellipse(x, groundY + 46 + d.y * (H - groundY - 90), d.r * 2.1, d.r * 0.8, 0, 0, 6.29);
    ctx.fill();
  }
  // brilho de lama molhada
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(255,250,220,0.10)";
  for (let i = 0; i < 6; i++) {
    const x = ((i * 211 - camX * 0.7) % (W + 300) + W + 300) % (W + 300) - 150;
    ctx.beginPath();
    ctx.ellipse(x, groundY + 90 + (i % 3) * 96, 130, 20, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}
function puddle(cx, cy, rx, ry, t) {
  const g = ctx.createRadialGradient(cx, cy, 20, cx, cy, rx);
  g.addColorStop(0, "rgba(120,190,205,0.95)");
  g.addColorStop(0.75, "rgba(55,130,150,0.92)");
  g.addColorStop(1, "rgba(60,130,150,0.55)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, 6.29);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.55)";
  for (let i = 0; i < 3; i++) {
    const u = (t * 0.35 + i / 3) % 1;
    ctx.lineWidth = 4 - u * 2;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx * (0.25 + u * 0.7), ry * (0.25 + u * 0.7), 0, 0, 6.29);
    ctx.stroke();
  }
}
function drawReeds(t, camX, groundY, color, front) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (const r of reeds) {
    if ((r.h > 480) !== front) continue;
    const x = (((r.x - camX * (front ? 0.9 : 0.45)) % (W + 120)) + W + 120) % (W + 120) - 60;
    const sway = Math.sin(t * 1.2 + r.ph) * 26;
    ctx.lineWidth = front ? 13 : 8;
    ctx.beginPath();
    ctx.moveTo(x, groundY + 190);
    ctx.quadraticCurveTo(x + sway * 0.4, groundY + 190 - r.h * 0.6, x + sway, groundY + 190 - r.h);
    ctx.stroke();
  }
  ctx.restore();
}
function lightShafts(t, camX, strength = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const x = 40 + i * 250 - camX * 0.2 + Math.sin(t * 0.4 + i * 1.9) * 30;
    ctx.fillStyle = `rgba(255,248,200,${(0.07 * strength).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, -40); ctx.lineTo(x + 120, -40);
    ctx.lineTo(x + 360, 1300); ctx.lineTo(x + 110, 1300);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function dragonfly(x, y, t, s = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const flap = Math.sin(t * 42) * 0.5;
  ctx.fillStyle = "rgba(220,245,255,0.75)";
  for (const sd of [-1, 1]) {
    ctx.save(); ctx.rotate(sd * (0.5 + flap * 0.3));
    ctx.beginPath(); ctx.ellipse(sd * 34, -8, 38, 10, sd * 0.35, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = "#1d7a8c";
  ctx.beginPath(); ctx.ellipse(0, 0, 9, 34, 0.5, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(14, -30, 11, 0, 6.29); ctx.fill();
  ctx.restore();
}
function heronSilhouette(x, y, s, flap, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.ellipse(0, 0, 120, 34, -0.15, 0, 6.29); ctx.fill(); // corpo
  ctx.beginPath(); // pescoço + cabeça + bico longo apontando p/ baixo-direita
  ctx.moveTo(90, -18); ctx.quadraticCurveTo(150, -70, 185, -38);
  ctx.lineTo(300, 26); ctx.lineTo(178, -8);
  ctx.quadraticCurveTo(140, 6, 96, 16); ctx.closePath(); ctx.fill();
  for (const sd of [-1, 1]) { // asas batendo
    ctx.save(); ctx.rotate(sd * flap);
    ctx.beginPath();
    ctx.ellipse(-20, sd * -72, 122, 27, sd * -0.42, 0, 6.29);
    ctx.fill(); ctx.restore();
  }
  ctx.strokeStyle = color; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(-105, 12); ctx.lineTo(-215, 58); ctx.stroke(); // pernas
  ctx.restore();
}

// Fundo por microcena (props e composição mudam de verdade entre cortes).
function drawBackground(scene, t, p) {
  const pal = PALETTES[scene];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  const camX = [140 * p, 60 * p, -120 * p, 200 * p, 160 * p, -80 * p, 70 * p, 220 * p][scene];
  const camY = [0, 260 * p, 0, 40 * p, 150 * p, 0, 60 * p, 190 * p][scene]; // mundo desce = câmera sobe
  const groundY = [1330, 1460, 1280, 1240, 1400, 1300, 1380, 1480][scene] + camY * 0.55;

  // sol / brilho
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  const sun = ctx.createRadialGradient(830 - camX * 0.15, 300, 10, 830 - camX * 0.15, 300, 420);
  sun.addColorStop(0, "rgba(255,246,200,0.55)");
  sun.addColorStop(1, "rgba(255,246,200,0)");
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, 900);
  ctx.restore();

  // manguezal distante (parallax lento)
  for (let i = 0; i < 5; i++) {
    const x = ((i * 300 - camX * 0.3) % (W + 500) + W + 500) % (W + 500) - 250;
    trunk(x, 430 + camY * 0.3, groundY + 60, 54, "rgba(38,74,58,0.55)", (i % 3 - 1) * 26);
    canopy(x, 400 + camY * 0.3, 1.15, "rgba(46,104,72,0.55)", t + i, 0.8);
  }
  lightShafts(t, camX, scene === 6 ? 0.5 : 1);

  // props da microcena
  if (scene === 0) { // raiz diagonal grande (o peixe pousa nela)
    rootArch(150 - camX * 0.6, groundY + 120, 1.1, "#5a4630");
    ctx.save();
    ctx.strokeStyle = "#6e5638"; ctx.lineCap = "round"; ctx.lineWidth = 92;
    ctx.beginPath(); ctx.moveTo(-60, groundY + 210);
    ctx.quadraticCurveTo(430, groundY - 160, 880, groundY - 560); ctx.stroke();
    ctx.strokeStyle = "rgba(255,235,200,0.25)"; ctx.lineWidth = 26;
    ctx.beginPath(); ctx.moveTo(-60, groundY + 172);
    ctx.quadraticCurveTo(430, groundY - 198, 880, groundY - 598); ctx.stroke();
    ctx.restore();
    canopy(940, 330 + camY, 1.2, "#2f7a4e", t);
  } else if (scene === 1) { // tronco vertical central + copa
    trunk(660 - camX * 0.5, -60 + camY, groundY + 240, 300, "#6a5136", 30);
    trunk(150 - camX * 0.7, 240 + camY, groundY + 160, 130, "#59422c", -40);
    canopy(660, 190 + camY, 1.7, "#2e7d4c", t);
    canopy(120, 300 + camY, 1.1, "#37955c", t + 2);
    rootArch(660 - camX * 0.5, groundY + 260, 1.5, "#5a4630");
  } else if (scene === 2) { // lamaçal aberto + poças ao fundo
    puddle(250 - camX * 0.5, groundY + 120, 300, 62, t);
    puddle(860 - camX * 0.5, groundY + 210, 340, 72, t + 1);
    rootArch(980 - camX * 0.6, groundY + 130, 0.95, "#5a4630");
  } else if (scene === 3) { // close da lama, pegadas aparecem com o avanço
    for (let i = 0; i < 7; i++) {
      const u = i / 6;
      if (p < u * 0.92) continue;
      ctx.fillStyle = "rgba(62,42,24,0.55)";
      ctx.beginPath();
      ctx.ellipse(210 + u * 620, groundY + 215 + (i % 2) * 44, 44, 17, 0.2, 0, 6.29);
      ctx.fill();
    }
  } else if (scene === 4) { // arco de raízes + galho baixo
    rootArch(300 - camX * 0.6, groundY + 170, 1.45, "#4e3b28");
    rootArch(840 - camX * 0.6, groundY + 190, 1.25, "#5a4630");
    ctx.save();
    ctx.strokeStyle = "#63492e"; ctx.lineCap = "round"; ctx.lineWidth = 74;
    ctx.beginPath(); ctx.moveTo(-40, 760 + camY);
    ctx.quadraticCurveTo(520, 640 + camY, 1120, 700 + camY); ctx.stroke();
    ctx.restore();
    canopy(180, 560 + camY, 1.25, "#2c7048", t);
    canopy(920, 540 + camY, 1.35, "#34855a", t + 3);
  } else if (scene === 5) { // poça grande em primeiro plano
    puddle(540, groundY + 210, 520, 150, t);
    rootArch(120 - camX * 0.6, groundY + 130, 1.0, "#4e3b28");
    rootArch(970 - camX * 0.6, groundY + 140, 1.05, "#4e3b28");
  } else if (scene === 6) { // raízes em sombra, feixes de luz
    rootArch(240 - camX * 0.6, groundY + 220, 1.6, "#3c2f22");
    rootArch(860 - camX * 0.6, groundY + 230, 1.5, "#443625");
    trunk(560 - camX * 0.5, -40 + camY, groundY + 200, 190, "#4c3a28", 18);
    puddle(540, groundY + 250, 380, 84, t);
  } else { // 7 fuga: galho + copa baixa, garça entrando
    ctx.save();
    ctx.strokeStyle = "#5e4630"; ctx.lineCap = "round"; ctx.lineWidth = 84;
    ctx.beginPath(); ctx.moveTo(-60, 1080 + camY * 0.6);
    ctx.quadraticCurveTo(480, 930 + camY * 0.6, 1140, 820 + camY * 0.6); ctx.stroke();
    ctx.restore();
    canopy(900, 620 + camY * 0.6, 1.6, "#3a7a44", t);
    canopy(150, 480 + camY * 0.6, 1.2, "#2f6e3e", t + 2);
    const hx = lerp(-200, 250, easeOut(Math.min(1, p * 1.5)));
    const hy = lerp(220, 350, easeOut(Math.min(1, p * 1.5))) + Math.sin(t * 2.2) * 14;
    heronSilhouette(hx, hy, 0.72, Math.sin(t * 5.2) * 0.30, "rgba(52,44,52,0.82)");
  }

  mudGround(groundY, camX, scene === 3 ? "#8a683e" : "#6f5638",
    "rgba(52,38,24,0.4)", "rgba(210,230,220,0.20)");
  if (scene === 5) puddle(540, groundY + 210, 520, 150, t); // poça sobre a lama
  if (scene === 2) { puddle(250 - camX * 0.5, groundY + 120, 300, 62, t); }
  drawReeds(t, camX, groundY, "rgba(34,92,58,0.8)", false);

  // sombra de predador varrendo a cena dos olhos (cena 3)
  if (scene === 2) {
    const sx = lerp(-320, W + 320, smooth(p));
    ctx.save();
    ctx.fillStyle = "rgba(20,34,30,0.30)";
    ctx.beginPath(); ctx.ellipse(sx, groundY + 150, 300, 62, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx - 230, groundY + 110, 170, 40, -0.5, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.ellipse(sx + 230, groundY + 110, 170, 40, 0.5, 0, 6.29); ctx.fill();
    ctx.restore();
    dragonfly(540 + Math.cos(t * 1.7) * 330, 560 + Math.sin(t * 2.6) * 90, t, 1.15);
  }
  if (scene === 0 || scene === 4) dragonfly(240 + Math.sin(t * 1.3) * 120, 470 + Math.cos(t * 2.1) * 60, t, 0.9);

  // gotas/partículas em suspensão (umidade do manguezal)
  ctx.fillStyle = "rgba(235,255,250,0.5)";
  for (const d of drops) {
    const y = (((d.y - t * d.sp * 0.4) % H) + H) % H;
    const x = d.x + Math.sin(t * 0.8 + d.ph) * 14 - camX * 0.3;
    ctx.beginPath(); ctx.arc(((x % W) + W) % W, y, d.r * 0.55, 0, 6.29); ctx.fill();
  }
  drawReeds(t, camX, groundY, "rgba(26,78,48,0.95)", true);
  // folhas em primeiro plano nos cantos (profundidade, fora da legenda)
  canopy(-60, 150, 1.05, "rgba(30,96,58,0.92)", t + 1);
  canopy(W + 70, 120, 1.15, "rgba(26,88,52,0.92)", t + 4);
  return groundY;
}

// ------------------------------------------------------- pose por microcena
// Retorna posição/tamanho/orientação do peixe + sombra de contato.
// Frame 1: já no ar, subindo na raiz (gancho ANIMAL_ACAO, nunca parado).
function fishPose(scene, t, lt, p) {
  const wig = Math.sin(t * 7) * 0.05; // ondulação do corpo
  switch (scene) {
    case 0: { // salto para a raiz diagonal, pousa e sobe um trecho
      const u = easeOut(Math.min(1, p * 1.25));
      return {
        x: lerp(410, 620, u), y: lerp(1040, 830, u) - hop(Math.min(1, p * 1.25)) * 190,
        size: lerp(1180, 1270, p), yaw: lerp(1.25, 0.78, u),
        pitch: -0.30 + p * 0.18, roll: wig,
        shadowY: 1420, shadowW: lerp(430, 300, hop(Math.min(1, p * 1.25))), shadowA: 0.34,
      };
    }
    case 1: { // escalando o tronco, giro frente->3/4 (prova sprite-stacking)
      const u = smooth(p);
      return {
        x: 630 + Math.sin(p * 9) * 22, y: lerp(1180, 830, u),
        size: lerp(1220, 1300, p), yaw: lerp(0.55, -0.45, u),
        pitch: -0.42, roll: Math.sin(p * 9) * 0.07,
        shadowY: lerp(1180, 830, u) + 300, shadowW: 250, shadowA: 0.30, shadowXOff: 190,
      };
    }
    case 2: { // frente, olhos no topo vigiando; giro curto esquerda-direita
      return {
        x: 540 + Math.sin(t * 1.1) * 26, y: 1060 - Math.abs(Math.sin(t * 2.4)) * 40,
        size: 1360, yaw: Math.sin(t * 0.95) * 0.52,
        pitch: 0.06, roll: wig * 0.6,
        shadowY: 1420, shadowW: 470, shadowA: 0.36,
      };
    }
    case 3: { // lado: "flexão" nas barbatanas-braço atravessando a lama
      const u = smooth(p);
      const push = Math.abs(Math.sin(t * 3.4));
      return {
        x: lerp(410, 680, u), y: 1030 - push * 52,
        size: 1300, yaw: lerp(1.62, 1.28, u),
        pitch: Math.sin(t * 3.4) * 0.10, roll: wig,
        shadowY: 1380, shadowW: 500 - push * 60, shadowA: 0.38,
      };
    }
    case 4: { // três pulos subindo raízes/galho
      const seg = Math.min(2, Math.floor(p * 3));
      const su = clamp01(p * 3 - seg);
      const xs = [340, 540, 740], ys = [1120, 960, 810];
      const x0 = seg === 0 ? 300 : xs[seg - 1], y0 = seg === 0 ? 1240 : ys[seg - 1];
      return {
        x: lerp(x0, xs[seg], easeOut(su)),
        y: lerp(y0, ys[seg], easeOut(su)) - hop(su) * 170,
        size: 1240, yaw: [1.2, 0.62, 1.05][seg] + wig,
        pitch: -0.22 + su * 0.2, roll: wig,
        shadowY: 1440, shadowW: 360 - hop(su) * 110, shadowA: 0.32,
      };
    }
    case 5: { // rolando na poça p/ molhar a pele, giro completo parcial
      return {
        x: 540 + Math.sin(t * 1.4) * 50, y: 1120 - Math.abs(Math.sin(t * 2.8)) * 60,
        size: 1260, yaw: lerp(-0.85, 0.85, smooth(p)),
        pitch: 0.10, roll: Math.sin(t * 2.8) * 0.16,
        shadowY: 1480, shadowW: 480, shadowA: 0.30,
      };
    }
    case 6: { // close 3/4 respirando (pulso de escala), gotas nas guelras
      const breath = 1 + Math.sin(t * 3.1) * 0.028;
      return {
        x: 540, y: 1040 + Math.sin(t * 1.6) * 16,
        size: 1340 * breath, yaw: lerp(-0.6, 0.18, smooth(p)),
        pitch: 0.04, roll: wig * 0.5,
        shadowY: 1440, shadowW: 460, shadowA: 0.34,
      };
    }
    default: { // 7 fuga: espera no galho, salta p/ a copa e posa p/ o voto
      const jump = clamp01((p - 0.30) / 0.42);
      const u = easeOut(jump);
      return {
        x: lerp(460, 660, u), y: lerp(1080, 810, u) - hop(jump) * 230,
        size: lerp(1220, 1290, u), yaw: lerp(1.3, 0.66, u) + (jump >= 1 ? Math.sin(t * 2) * 0.06 : 0),
        pitch: -0.28 + jump * 0.24, roll: wig,
        shadowY: 1500, shadowW: 380 - hop(jump) * 140, shadowA: 0.30,
      };
    }
  }
}

// HUD: contador de altura (pontos) + rótulo curto. Fonte grande (legível a
// 720p), sem barra no topo. Voto final em pílula grande acima da legenda.
const HUD = [
  ["SOBE EM ÁRVORE!", 1], ["FORA D'ÁGUA", 2], ["OLHOS NO TOPO", 2],
  ["BRACINHOS!", 3], ["ESCALA RAÍZES", 4], ["PELE ÚMIDA RESPIRA", 4],
  ["ÁGUA NAS GUELRAS", 5], ["FUGIU!", 5],
];
function pill(cx, cy, text, fontPx, fill, fg) {
  ctx.save();
  ctx.font = `800 ${fontPx}px "DejaVu Sans", sans-serif`;
  const wdt = ctx.measureText(text).width + fontPx * 1.1;
  const hgt = fontPx * 1.55;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(cx - wdt / 2, cy - hgt / 2, wdt, hgt, hgt / 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 3);
  ctx.restore();
}
function drawHUD(scene, t, p) {
  const [label, altura] = HUD[scene];
  const pop = 1 + Math.exp(-p * 14) * 0.12; // pulso no corte
  ctx.save();
  ctx.translate(W / 2, 196);
  ctx.scale(pop, pop);
  ctx.translate(-W / 2, -196);
  pill(W / 2, 196, label, 57, "rgba(16,52,44,0.82)", "#ffffff");
  ctx.restore();
  // contador de altura 1..5 (pontos contáveis, não barra)
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(W / 2 + (i - 2) * 58, 292, i < altura ? 19 : 14, 0, 6.29);
    ctx.fillStyle = i < altura ? "#ffd23e" : "rgba(255,255,255,0.45)";
    ctx.fill();
    ctx.strokeStyle = "rgba(16,52,44,0.8)";
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  if (scene === 7 && p > 0.52) {
    const u = easeOut((p - 0.52) / 0.18);
    ctx.save();
    ctx.globalAlpha = u;
    ctx.translate(W / 2, 1175);
    ctx.scale(0.8 + u * 0.2, 0.8 + u * 0.2);
    ctx.translate(-W / 2, -1175);
    pill(W / 2, 1175, "PEIXE ou LAGARTO?", 74, "rgba(122,52,20,0.90)", "#ffe9a8");
    ctx.restore();
  }
}

// respingos de lama/água nos pousos e na poça (contato físico legível)
function splashes(scene, t, pose) {
  const events = { 0: [0.62], 3: [0.25, 0.55, 0.85], 4: [0.33, 0.66, 0.97], 5: [0.2, 0.5, 0.8], 7: [0.72] }[scene] || [];
  const p = sceneProgress(t);
  for (const ev of events) {
    const age = (p - ev) * sceneDur(scene);
    if (age < 0 || age > 0.55) continue;
    const u = age / 0.55;
    ctx.save();
    ctx.strokeStyle = scene === 5 ? `rgba(220,250,255,${0.8 * (1 - u)})` : `rgba(92,66,40,${0.75 * (1 - u)})`;
    ctx.lineWidth = 7 * (1 - u) + 2;
    ctx.beginPath();
    ctx.ellipse(pose.x, pose.shadowY - 30, 90 + u * 240, 26 + u * 52, 0, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI - Math.PI;
      const r = 60 + u * 230;
      ctx.beginPath();
      ctx.arc(pose.x + Math.cos(a) * r, pose.shadowY - 40 + Math.sin(a) * r * 0.42 - u * 60,
        9 * (1 - u) + 3, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }
}
function sceneIndex(t) {
  let s = 0;
  for (let i = 0; i < SCENE_T.length; i++) if (t >= SCENE_T[i]) s = i;
  return s;
}
function sceneDur(s) {
  return (s + 1 < SCENE_T.length ? SCENE_T[s + 1] : DUR) - SCENE_T[s];
}
function sceneProgress(t) {
  const s = sceneIndex(t);
  return clamp01((t - SCENE_T[s]) / sceneDur(s));
}

// bolhas de O2 subindo da pele na cena da poça / gotas nas guelras
function breathFx(scene, t, pose) {
  if (scene !== 5 && scene !== 6) return;
  ctx.save();
  for (let i = 0; i < 16; i++) {
    const u = (t * 0.45 + i / 16) % 1;
    const x = pose.x + Math.sin(i * 2.4 + t) * 300 * (0.4 + u * 0.6);
    const y = pose.y + 120 - u * 430;
    ctx.strokeStyle = `rgba(225,252,255,${0.75 * (1 - u)})`;
    ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(x, y, 12 + u * 20, 0, 6.29); ctx.stroke();
    ctx.fillStyle = `rgba(255,255,255,${0.8 * (1 - u)})`;
    ctx.beginPath(); ctx.arc(x - 6, y - 6, 4, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

// ------------------------------------------------------------------- frame
function renderFrame(t) {
  const time = Math.min(Math.max(t, 0), DUR);
  const scene = sceneIndex(time);
  const lt = time - SCENE_T[scene];
  const p = clamp01(lt / sceneDur(scene));

  drawBackground(scene, time, p);
  const pose = fishPose(scene, time, lt, p);

  // sombra de contato (lama/raiz/tronco conforme a cena)
  ctx.save();
  ctx.fillStyle = `rgba(28,36,26,${pose.shadowA})`;
  ctx.beginPath();
  ctx.ellipse(pose.x + (pose.shadowXOff || 24), pose.shadowY,
    pose.shadowW * 0.62, pose.shadowW * 0.13, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();

  ctrl.setPose({ yaw: YAW_OFFSET + pose.yaw, pitch: pose.pitch, roll: pose.roll });
  ctrl.render();
  ctx.save();
  ctx.imageSmoothingEnabled = false; // pixel art nítida
  ctx.drawImage(fishCanvas, pose.x - pose.size / 2, pose.y - pose.size / 2, pose.size, pose.size);
  ctx.restore();

  splashes(scene, time, pose);
  breathFx(scene, time, pose);
  drawHUD(scene, time, p);

  // flash curto no corte (mascara a troca de cenário, 4 frames)
  if (scene > 0 && lt < 0.13) {
    ctx.fillStyle = `rgba(255,252,235,${0.35 * (1 - lt / 0.13)})`;
    ctx.fillRect(0, 0, W, H);
  }
  // vinheta leve
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.52, H * 0.80);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(10,30,24,0.36)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

window.DUR = DUR;
window.FPS = FPS;
window.renderFrame = renderFrame;
renderFrame(0);
window.__ready = true;
