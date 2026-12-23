// NZ animações — teste Sprite Stacking (ply2d, MIT, danielwh2/ply2d).
// "A tartaruga que não cabe no casco" — ANIMAL_ACAO, 1080x1920, 22 s, 30 fps.
//
// Determinístico por construção:
//  - NADA de autoSpin/relógio: o giro é função pura de t, aplicado com
//    ctrl.setPose({ yaw, pitch, roll }) (que renderiza síncrono no controller)
//    + ctrl.render() explícito. interactive:false, paused:true.
//  - Fundo, bolhas, peixes e partículas são funções puras de t com semente fixa.
//  - window.renderFrame(t) desenha exatamente o frame do instante t.
//  - window.DUR / window.FPS dizem à captura quantos frames gerar.
//
// A tartaruga é um Volume original montado voxel a voxel com createVolume.
// Partes sempre >= 2 voxels de espessura (1px some ao girar) e conectadas:
// nadadeiras nascem dentro do casco, pescoço grosso, cabeça sobreposta ao
// pescoço, olhos 2x2x2. Sem asset de terceiros, sem texto na tela (a legenda
// limpa NZ entra na finalização, fora daqui).

import { createSpriteStack, createVolume } from "ply2d";

export const DUR = 22; // = voz/timings.json (Voz C, 6 linhas)
export const FPS = 30;
const W = 1080;
const H = 1920;

// Se o primeiro contact sheet mostrar a cabeça apontando para o lado errado
// no frame 1, girar só esta constante (múltiplos de Math.PI / 2) — o resto
// da coreografia é relativo a ela.
const YAW_OFFSET = 0;

// ---------------------------------------------------------------- tartaruga
// Eixos do volume: x = largura, y = comprimento (cabeça em +y, cauda em -y),
// z = altura. Casco achatado (domo baixo), como o de tartaruga marinha.
function buildTurtle() {
  const b = createVolume(48, 42, 15, { name: "nz-tartaruga-marinha" });
  const CX = 23.5; // centro x (espelho: 47 - x)
  const CY = 20; // centro y do casco

  const shellA = [74, 116, 62]; // verde-oliva
  const shellB = [96, 128, 66]; // verde claro (placas alternadas)
  const shellCore = [58, 92, 52]; // faixa central mais escura
  const rim = [176, 138, 78]; // borda âmbar do casco
  const plastron = [232, 214, 160]; // barriga creme
  const skin = [88, 148, 104]; // pele verde
  const skinDark = [62, 116, 82];
  const spot = [214, 226, 170]; // manchas claras
  const eye = [24, 28, 30];

  // Corpo + casco: elipsoide achatado, só da metade para cima (z >= 4);
  // a barriga creme fecha por baixo (z 3-4, elipse menor).
  for (let z = 3; z <= 11; z++) {
    for (let y = 0; y < 42; y++) {
      for (let x = 0; x < 48; x++) {
        const dx = (x - CX) / 13.5;
        const dy = (y - CY) / 15.5;
        const dz = (z - 5.5) / 5.5;
        const q = dx * dx + dy * dy + dz * dz;
        if (q > 1) continue;
        if (z <= 4 && dx * dx + dy * dy <= 0.72) {
          b.set(x, y, z, z === 3 ? plastron : skinDark);
        } else if (z >= 4) {
          let c;
          if (q > 0.8 && z <= 6) c = rim;
          else if (x >= 21 && x <= 26 && z >= 8) c = shellCore;
          else c = (Math.floor(x / 6) + Math.floor(y / 7)) % 2 === 0 ? shellA : shellB;
          b.set(x, y, z, c);
        }
      }
    }
  }
  b.bevel(1); // arredonda só o casco; cabeça/nadadeiras entram depois, intactas

  // Pescoço grosso (6x6) saindo da frente do casco + cabeça sobreposta.
  b.fillBox(21, 32, 5, 26, 37, 8, skin);
  b.fillSphere(CX, 37.5, 7, 3.4, skin);
  b.fillBox(22, 39, 5, 25, 41, 6, skinDark); // focinho
  // Olhos 2x2x2 nas laterais da cabeça (nunca 1px).
  for (const ex of [19, 27]) {
    for (let dx = 0; dx < 2; dx++)
      for (let dy = 0; dy < 2; dy++)
        for (let dz = 0; dz < 2; dz++) b.set(ex + dx, 38 + dy, 7 + dz, eye);
  }
  // Manchas claras no topo da cabeça/pescoço.
  for (let y = 33; y <= 39; y++)
    for (let x = 21; x <= 26; x++)
      if ((x * 7 + y * 13) % 11 === 0) b.set(x, y, 9, spot);

  // Nadadeiras dianteiras: remos longos e planos (2 de espessura em z,
  // >= 3 de largura em y), raiz dentro do casco, varrendo para trás.
  // Traseiras menores, mesma construção. Espelhadas nos dois lados.
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 13; i++) {
      const x = Math.round(CX + s * (9 + i));
      const yc = 29 - i * 0.55;
      const half = Math.max(1.6, 3.4 - i * 0.14);
      for (let y = Math.round(yc - half); y <= Math.round(yc + half); y++) {
        const c = (x * 5 + y * 11) % 13 === 0 ? spot : skin;
        b.set(x, y, 4, skinDark);
        b.set(x, y, 5, c);
      }
    }
    for (let i = 0; i <= 9; i++) {
      const x = Math.round(CX + s * (9 + i * 0.9));
      const yc = 10.5 - i * 0.35;
      const half = Math.max(1.5, 2.6 - i * 0.12);
      for (let y = Math.round(yc - half); y <= Math.round(yc + half); y++) {
        b.set(x, y, 4, skinDark);
        b.set(x, y, 5, skin);
      }
    }
  }

  // Cauda curta e grossa (4x4x2), colada no casco.
  b.fillBox(22, 2, 4, 25, 5, 5, skinDark);

  return b.build({ normals: true });
}

// ------------------------------------------------------------- palco ply2d
// Canvas próprio transparente: a tartaruga é composta sobre o fundo NZ.
// size 84x84 art-px comporta a diagonal do volume (48x42) girando sem cortar;
// scale 13 => 1092px, desenhado ~1:1 no quadro (pixel art nítida).
const turtleCanvas = document.createElement("canvas");
const ctrl = createSpriteStack(turtleCanvas, {
  volume: buildTurtle(),
  size: [84, 84],
  scale: 13,
  squash: 0.68,
  interactive: false,
  autoSpin: false,
  paused: true,
  pauseOffscreen: false,
  reducedMotion: false,
  outline: true,
  shadow: false, // sombra própria sobre a areia, no canvas principal
});

// ------------------------------------------------------------------ helpers
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => {
  const u = clamp01(v);
  return u * u * (3 - 2 * u);
};
// Interpola chaves [t, valor] com smoothstep entre elas (dwell nos extremos).
function track(keys, t) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    if (t <= keys[i][0]) {
      const [t0, v0] = keys[i - 1];
      const [t1, v1] = keys[i];
      return v0 + (v1 - v0) * smooth((t - t0) / (t1 - t0));
    }
  }
  return keys[keys.length - 1][1];
}
// RNG com semente fixa: partículas idênticas em toda renderização.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20261223);
const plankton = Array.from({ length: 90 }, () => ({
  x: rng() * W, y: rng() * H, r: 2 + rng() * 4, sp: 6 + rng() * 16, ph: rng() * 6.28,
}));
const bubbles = Array.from({ length: 46 }, () => ({
  x: rng() * W, y: rng() * H, r: 4 + rng() * 13, sp: 55 + rng() * 90, ph: rng() * 6.28,
}));
const fish = Array.from({ length: 9 }, (_, i) => ({
  y: 260 + rng() * 900, sp: 26 + rng() * 40, off: rng() * 1600,
  s: 0.7 + rng() * 0.9, dir: i % 3 === 0 ? 1 : -1, depth: rng(),
}));
const sandDots = Array.from({ length: 130 }, () => ({
  x: rng() * W, y: rng(), r: 2 + rng() * 5,
}));

// Coreografia do giro (uma volta completa, pausas nos ângulos da narração):
// 3/4 -> frente/cabeça (linha 2) -> lado/nadadeira (3) -> trás/topo do casco
// achatado (4) -> outro lado/remos (5) -> 3/4 final nadando (6).
const YAW_KEYS = [
  [0, -0.65], [3.6, 0], [7.6, Math.PI / 2], [12.2, Math.PI],
  [16.4, (3 * Math.PI) / 2], [21.4, 2 * Math.PI - 0.65], [22, 2 * Math.PI - 0.65],
];
// Câmera: zoom lento + tartaruga avança para a direita no fim.
const ZOOM_KEYS = [[0, 0.94], [8, 1.0], [16, 1.07], [22, 1.03]];
const SWIM_X_KEYS = [[0, -30], [14, 0], [19, 55], [22, 105]];
// Anéis de plâncton: progresso contável 1 -> 2 -> 3 (sem número na tela).
const RINGS = [
  { t: 6.2, x: 790, y: 780, r: 190 },
  { t: 13.2, x: 300, y: 950, r: 215 },
  { t: 19.6, x: 800, y: 830, r: 200 },
];

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

function drawBackground(t, camX) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#1b7f9e");
  g.addColorStop(0.45, "#0d5d7d");
  g.addColorStop(1, "#06384a");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Raios de luz inclinados vindos da superfície.
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 5; i++) {
    const x = 60 + i * 230 - camX * 0.25 + Math.sin(t * 0.35 + i * 1.7) * 26;
    const a = 0.05 + 0.035 * (0.5 + 0.5 * Math.sin(t * 0.5 + i * 2.1));
    ctx.fillStyle = `rgba(190,240,255,${a.toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, -40);
    ctx.lineTo(x + 110, -40);
    ctx.lineTo(x + 330, 1250);
    ctx.lineTo(x + 90, 1250);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Peixinhos-silhueta em parallax (fundo, sem competir com a tartaruga).
  for (const f of fish) {
    const span = W + 320;
    let x = (f.off + t * f.sp * f.dir) % span;
    if (x < 0) x += span;
    x -= 160 + camX * (0.15 + f.depth * 0.3);
    const y = f.y + Math.sin(t * 1.3 + f.off) * 14;
    const s = f.s * (0.75 + f.depth * 0.5);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(f.dir * s, s);
    ctx.fillStyle = `rgba(6,44,60,${0.35 + f.depth * 0.3})`;
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 13, 0, 0, 6.29);
    ctx.moveTo(-30, 0);
    ctx.lineTo(-52, -16 + Math.sin(t * 6 + f.off) * 4);
    ctx.lineTo(-52, 16 - Math.sin(t * 6 + f.off) * 4);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Areia no fundo com ondulações e brilhos de cáustica.
  const sandY = 1605;
  ctx.fillStyle = "#c9b183";
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.lineTo(0, sandY + 30);
  for (let x = 0; x <= W; x += 60) {
    ctx.lineTo(x, sandY + Math.sin(x * 0.008 + 1.2) * 26 - camX * 0.05);
  }
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "rgba(120,96,58,0.35)";
  for (const d of sandDots) {
    const x = (((d.x - camX * 0.6) % W) + W) % W;
    ctx.beginPath();
    ctx.arc(x, sandY + 55 + d.y * 250, d.r, 0, 6.29);
    ctx.fill();
  }
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 7; i++) {
    const x = ((i * 173 + t * 22 - camX * 0.6) % (W + 240)) - 120;
    ctx.fillStyle = "rgba(255,246,200,0.10)";
    ctx.beginPath();
    ctx.ellipse(x, sandY + 90 + (i % 3) * 70, 95, 17, 0, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();

  // Corais e algas nas bordas inferiores (contexto, fora da legenda central).
  drawCoral(95 - camX * 0.5, 1660, 1.15, "#e2703a", t);
  drawCoral(985 - camX * 0.5, 1690, 0.95, "#d94f70", t + 2);
  drawCoral(210 - camX * 0.5, 1760, 0.7, "#f2a65a", t + 4);
  drawSeaweed(45 - camX * 0.45, H, 520, "#1e7a52", t);
  drawSeaweed(120 - camX * 0.45, H, 380, "#27a06b", t + 1.3);
  drawSeaweed(1035 - camX * 0.45, H, 560, "#1e7a52", t + 0.6);
  drawSeaweed(955 - camX * 0.45, H, 340, "#27a06b", t + 2.1);

  // Plâncton em suspensão.
  ctx.fillStyle = "rgba(210,245,255,0.5)";
  for (const p of plankton) {
    const y = (((p.y - t * p.sp) % H) + H) % H;
    const x = p.x + Math.sin(t * 0.7 + p.ph) * 12 - camX * 0.35;
    ctx.beginPath();
    ctx.arc(((x % W) + W) % W, y, p.r, 0, 6.29);
    ctx.fill();
  }
}

function drawCoral(x, y, s, color, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  const branches = [[0, 0, -14, -95, 17], [0, 0, 26, -78, 14], [0, 0, 4, -125, 15],
    [-14, -80, -46, -118, 10], [22, -64, 52, -96, 10], [4, -108, -18, -150, 9]];
  for (const [x0, y0, x1, y1, w] of branches) {
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo((x0 + x1) / 2 + Math.sin(t * 0.9 + x1) * 3, (y0 + y1) / 2, x1, y1);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x1, y1, w * 0.62, 0, 6.29);
    ctx.fill();
  }
  ctx.restore();
}

function drawSeaweed(x, baseY, height, color, t) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineCap = "round";
  for (let i = 0; i < 4; i++) {
    const bx = x + (i - 1.5) * 26;
    const sway = Math.sin(t * 1.1 + i * 1.4 + x * 0.01) * 34;
    ctx.lineWidth = 17 - i * 2;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(bx, baseY);
    ctx.bezierCurveTo(bx + sway * 0.3, baseY - height * 0.4,
      bx - sway * 0.5, baseY - height * 0.72, bx + sway, baseY - height);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRings(t, camX) {
  for (const ring of RINGS) {
    const x = ring.x - camX * 0.55;
    const near = Math.exp(-Math.pow(t - ring.t, 2) / 1.4); // brilha ao atravessar
    const pulse = 1 + 0.03 * Math.sin(t * 2.2 + ring.t);
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.strokeStyle = `rgba(140,255,220,${(0.16 + near * 0.5).toFixed(3)})`;
    ctx.lineWidth = 7 + near * 7;
    ctx.beginPath();
    ctx.ellipse(x, ring.y, ring.r * pulse, ring.r * 0.82 * pulse, 0, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = `rgba(190,255,235,${(0.35 + near * 0.6).toFixed(3)})`;
    for (let i = 0; i < 22; i++) {
      const a = (i / 22) * Math.PI * 2 + t * 0.25;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * ring.r * pulse,
        ring.y + Math.sin(a) * ring.r * 0.82 * pulse, 4 + near * 3, 0, 6.29);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBubbles(t, front) {
  for (const b of bubbles) {
    if ((b.r > 10) !== front) continue; // grandes na frente, pequenas atrás
    const y = (((b.y - t * b.sp) % (H + 80)) + H + 80) % (H + 80) - 40;
    const x = b.x + Math.sin(t * 1.6 + b.ph) * 16;
    ctx.strokeStyle = "rgba(220,248,255,0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x, y, b.r, 0, 6.29);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.65)";
    ctx.beginPath();
    ctx.arc(x - b.r * 0.35, y - b.r * 0.35, Math.max(1.6, b.r * 0.2), 0, 6.29);
    ctx.fill();
  }
}

// ------------------------------------------------------------------- frame
function renderFrame(t) {
  const time = Math.min(Math.max(t, 0), DUR);
  const camX = track([[0, 0], [22, 150]], time); // câmera acompanha o nado

  drawBackground(time, camX);
  drawRings(time, camX);
  drawBubbles(time, false);

  // Pose determinística do sprite stack neste instante.
  const yaw = YAW_OFFSET + track(YAW_KEYS, time);
  const roll = Math.sin(time * 1.45) * 0.045; // balanço do nado
  ctrl.setPose({ yaw, pitch: 0, roll });
  ctrl.render();

  const zoom = track(ZOOM_KEYS, time);
  const size = 1092 * zoom;
  const cx = W / 2 + track(SWIM_X_KEYS, time);
  const cy = 885 + Math.sin(time * 1.45 + 0.6) * 20;

  // Sombra suave sobre a areia (contato com o cenário, segue a tartaruga).
  ctx.save();
  ctx.fillStyle = "rgba(38,52,44,0.30)";
  ctx.beginPath();
  ctx.ellipse(cx + 26, 1648, 300 * zoom, 44 * zoom, 0, 0, 6.29);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.imageSmoothingEnabled = false; // pixel art nítida
  ctx.drawImage(turtleCanvas, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();

  drawBubbles(time, true);

  // Vinheta leve para fechar o quadro.
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.32, W / 2, H * 0.52, H * 0.78);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(2,24,34,0.42)");
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
}

window.DUR = DUR;
window.FPS = FPS;
window.renderFrame = renderFrame;
renderFrame(0);
window.__ready = true;
