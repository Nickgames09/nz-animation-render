// NZ animações — 2027-01-01 17h ANIMAL_ACAO, sprite-stacking (ply2d MIT).
// "Seu cachorro ouve o foguete ANTES de você" — 1080x1920, 30fps, 36.4s.
// Cachorro voxel ORIGINAL (3 poses: orelhas em pé / orelhas baixas / deitado),
// 7 microcenas sincronizadas às 7 linhas da voz oficial. Determinístico:
// tudo é função pura de t. Sem texto na tela (legenda limpa entra depois).
import { createSpriteStack, createVolume } from "ply2d";

export const DUR = 36.4;
export const FPS = 30;
const W = 1080, H = 1920;
// Inícios das linhas da voz (= cortes de cena)
const CUTS = [0, 5.14, 9.94, 16.38, 21.03, 26.02, 31.32, DUR];

// ---------------------------------------------------------------- cachorro
// Eixos: x largura, y comprimento (cabeça +y), z altura. Partes >=2 voxels,
// tudo conectado: pernas nascem no corpo, orelhas na cabeça, cauda no quadril.
function buildDog(pose) {
  const b = createVolume(56, 68, 48, { name: "nz-cachorro-" + pose });
  const fur = [196, 128, 66], furDark = [150, 92, 44], cream = [246, 226, 188];
  const patch = [110, 66, 38], dark = [34, 26, 22], pink = [238, 150, 150];
  const collar = [214, 48, 60], gold = [250, 200, 70];
  const lying = pose === "deitado";
  const bodyZ = lying ? 13 : 21, headZ = lying ? 21 : 31;

  // Corpo (elipsoide) + mancha escura no dorso/lateral
  for (let z = 0; z < 48; z++) for (let y = 0; y < 68; y++) for (let x = 0; x < 56; x++) {
    const dx = (x - 27.5) / 11, dy = (y - 30) / 20, dz = (z - bodyZ) / 10;
    if (dx * dx + dy * dy + dz * dz > 1) continue;
    let c = fur;
    if (z > bodyZ + 5 && y > 16 && y < 34 && x > 30) c = patch;
    if (z < bodyZ - 6) c = cream;
    b.set(x, y, z, c);
  }
  // Pescoço grosso + cabeça + focinho + nariz
  b.fillBox(21, 42, headZ - 9, 34, 52, headZ + 3, fur);
  b.fillSphere(27.5, 54, headZ, 9.5, fur);
  b.fillBox(23, 60, headZ - 5, 32, 66, headZ, cream);
  b.fillBox(25, 65, headZ - 3, 30, 67, headZ + 1, dark); // nariz
  b.fillBox(26, 62, headZ - 7, 29, 65, headZ - 6, pink); // língua p/ fora
  // Olhos 2x2x2 com brilho, nas laterais da cabeça
  for (const ex of [18, 35]) {
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) for (let k = 0; k < 2; k++)
      b.set(ex + i, 56 + j, headZ + 2 + k, dark);
    b.set(ex, 57, headZ + 4, [255, 255, 255]);
  }
  // Orelhas
  if (pose === "alerta") { // em pé, triangulares, raiz dentro da cabeça
    for (const ex of [19, 32]) for (let dz = 0; dz <= 11; dz++) {
      const half = Math.max(0, 3 - Math.floor(dz / 3));
      for (let dx = -half; dx <= half; dx++) for (let dy = 0; dy < 3; dy++)
        b.set(ex + 2 + dx, 49 + dy, headZ + 6 + dz, dy === 2 && dz > 2 ? pink : furDark);
    }
  } else if (pose === "assustado") { // baixas, coladas para trás
    for (const ex of [17, 34]) for (let i = 0; i <= 8; i++)
      b.fillBox(ex, 50 - i, headZ + 5 - Math.floor(i / 2), ex + 3, 51 - i, headZ + 7 - Math.floor(i / 2), furDark);
  } else { // deitado: meio erguidas, relaxadas
    for (const ex of [19, 32]) for (let dz = 0; dz <= 6; dz++) {
      const half = Math.max(0, 3 - Math.floor(dz / 2));
      for (let dx = -half; dx <= half; dx++) for (let dy = 0; dy < 3; dy++)
        b.set(ex + 2 + dx, 49 + dy, headZ + 6 + dz, furDark);
    }
  }
  // Coleira vermelha (anel no pescoço) + plaquinha dourada
  for (let x = 15; x <= 40; x++) for (let z = headZ - 14; z <= headZ + 6; z++) {
    const dx = (x - 27.5) / 12, dz = (z - (headZ - 4)) / 10;
    const q = dx * dx + dz * dz;
    if (q > 0.82 && q < 1.18) { b.set(x, 45, z, collar); b.set(x, 46, z, collar); }
  }
  b.fillBox(26, 44, headZ - 15, 29, 47, headZ - 12, gold);
  // Pernas + patas creme
  if (!lying) {
    for (const lx of [20, 31]) for (const ly of [15, 41]) {
      b.fillBox(lx, ly, 2, lx + 4, ly + 4, bodyZ - 2, fur);
      b.fillBox(lx, ly, 0, lx + 4, ly + 7, 2, cream); // pata p/ frente
    }
  } else { // dobradas: dianteiras esticadas à frente, traseiras ao lado
    for (const lx of [19, 32]) {
      b.fillBox(lx, 40, 1, lx + 4, 58, 5, fur);
      b.fillBox(lx, 56, 0, lx + 4, 61, 3, cream);
      b.fillBox(lx - (lx < 27 ? 3 : -3), 12, 1, lx + 4 - (lx < 27 ? 3 : -3), 24, 6, furDark);
    }
  }
  // Cauda grossa subindo do quadril, ponta creme (deitado: no chão ao lado)
  if (!lying) for (let i = 0; i <= 10; i++)
    b.fillBox(25, 11 - i, bodyZ + 4 + i, 29, 14 - i, bodyZ + 7 + i, i > 7 ? cream : fur);
  else for (let i = 0; i <= 9; i++)
    b.fillBox(36 + Math.floor(i / 3), 14 - i, 1, 39 + Math.floor(i / 3), 16 - i, 4, i > 6 ? cream : fur);
  return b.build({ normals: true });
}

function makeStack(pose) {
  const c = document.createElement("canvas");
  const ctrl = createSpriteStack(c, {
    volume: buildDog(pose), size: [104, 104], scale: 11, squash: 0.82,
    interactive: false, autoSpin: false, paused: true, pauseOffscreen: false,
    reducedMotion: false, outline: true, shadow: false,
  });
  return { c, ctrl };
}
const DOGS = { alerta: makeStack("alerta"), assustado: makeStack("assustado"), deitado: makeStack("deitado") };

// ------------------------------------------------------------------ helpers
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const lerp = (a, b, u) => a + (b - a) * u;
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let r = Math.imul(a ^ (a >>> 15), 1 | a);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const rng = mulberry32(20270101);
const STARS = Array.from({ length: 130 }, () => ({ x: rng() * W, y: rng() * 1050, r: 1 + rng() * 2.6, ph: rng() * 6.28 }));
const SPARKS = Array.from({ length: 70 }, () => ({ x: rng() * W, y: rng() * H, r: 1.5 + rng() * 3, sp: 14 + rng() * 30, ph: rng() * 6.28 }));
const GRASS = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng(), h: 26 + rng() * 60, ph: rng() * 6.28 }));
const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

// Fogos: estouros determinísticos (centro, instante, cor)
const BURSTS = [
  [790, 330, 0.35, "#ffd34d"], [300, 240, 2.4, "#ff6b9d"], [860, 520, 4.2, "#6be3ff"],
  [240, 420, 6.0, "#b28dff"], [820, 300, 8.6, "#ffd34d"], [540, 220, 11.0, "#ff8a5c"],
  [200, 300, 13.4, "#6be3ff"], [880, 380, 15.2, "#ff6b9d"], [330, 260, 17.6, "#ffd34d"],
  [760, 240, 19.8, "#7dff9a"], [500, 340, 22.4, "#ff6b9d"], [850, 460, 24.6, "#ffd34d"],
  [280, 300, 27.8, "#6be3ff"], [700, 260, 30.2, "#ff8a5c"], [420, 200, 32.6, "#ffd34d"],
  [840, 340, 34.8, "#b28dff"],
];
function firework(x, y, t0, t, color, scale = 1) {
  const age = t - t0;
  if (age < -0.55 || age > 1.9) return;
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  if (age < 0) { // foguete subindo com rastro
    const u = 1 + age / 0.55, ry = y + (1 - u) * 620;
    ctx.strokeStyle = "rgba(255,220,150,0.85)"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x, ry + 90); ctx.lineTo(x, ry); ctx.stroke();
    ctx.fillStyle = "#fff3c4"; ctx.beginPath(); ctx.arc(x, ry, 8, 0, 6.29); ctx.fill();
  } else {
    const R = (60 + 300 * (1 - Math.exp(-age * 2.6))) * scale;
    const fade = Math.max(0, 1 - age / 1.9);
    for (let i = 0; i < 42; i++) {
      const a = (i / 42) * 6.283 + (i % 3) * 0.05;
      const rr = R * (0.72 + 0.28 * Math.sin(i * 12.9898));
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr + age * age * 130;
      ctx.strokeStyle = color; ctx.globalAlpha = fade * 0.9; ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * rr * 0.82, y + Math.sin(a) * rr * 0.82 + age * age * 110);
      ctx.lineTo(px, py); ctx.stroke();
      ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(px, py, 3.4, 0, 6.29); ctx.fill();
    }
    const g = ctx.createRadialGradient(x, y, 0, x, y, R * 1.25);
    g.addColorStop(0, color + "55"); g.addColorStop(1, color + "00");
    ctx.globalAlpha = fade; ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, R * 1.25, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
function allFireworks(t, scale = 1) { for (const [x, y, t0, c] of BURSTS) firework(x, y, t0, t, c, scale); }

function sky(t, top = "#0b1030", mid = "#1b2a5e", bot = "#3a3f7d", camX = 0, moonX = 905, moonY = 205, moonR = 58) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, top); g.addColorStop(0.55, mid); g.addColorStop(1, bot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  for (const s of STARS) {
    ctx.globalAlpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t * 1.7 + s.ph));
    ctx.fillStyle = "#eaf2ff";
    ctx.beginPath(); ctx.arc(((s.x - camX * 0.12) % W + W) % W, s.y, s.r, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  // Lua com halo respirando
  const mx = moonX - camX * 0.1, my = moonY;
  const halo = ctx.createRadialGradient(mx, my, 30, mx, my, 190 + Math.sin(t * 0.8) * 14);
  halo.addColorStop(0, "rgba(240,244,255,0.5)"); halo.addColorStop(1, "rgba(240,244,255,0)");
  ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(mx, my, 210, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#f4f6ff"; ctx.beginPath(); ctx.arc(mx, my, moonR, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#d9deef";
  for (const [cx, cy, r] of [[-18, -10, 12], [16, 14, 9], [4, -26, 7]]) {
    ctx.beginPath(); ctx.arc(mx + cx, my + cy, r, 0, 6.29); ctx.fill();
  }
}
function houses(t, baseY, scale, color, camX, litRatio = 0.75) {
  const r = mulberry32(777);
  ctx.fillStyle = color;
  let x = -140 - (camX % 260);
  while (x < W + 160) {
    const w = (150 + r() * 130) * scale, h = (170 + r() * 190) * scale;
    ctx.fillRect(x, baseY - h, w, h);
    ctx.beginPath(); // telhado
    ctx.moveTo(x - 14 * scale, baseY - h); ctx.lineTo(x + w / 2, baseY - h - 78 * scale);
    ctx.lineTo(x + w + 14 * scale, baseY - h); ctx.closePath(); ctx.fill();
    for (let wy = baseY - h + 42 * scale; wy < baseY - 46 * scale; wy += 62 * scale)
      for (let wx = x + 24 * scale; wx < x + w - 30 * scale; wx += 56 * scale) {
        const lit = r() < litRatio;
        ctx.fillStyle = lit ? `rgba(255,205,110,${0.75 + 0.25 * Math.sin(t * 2.3 + wx)})` : "rgba(20,26,54,0.9)";
        ctx.fillRect(wx, wy, 30 * scale, 38 * scale);
        ctx.fillStyle = color;
      }
    x += w + 34 * scale;
  }
}
function ground(t, y, c1, c2, camX) {
  const g = ctx.createLinearGradient(0, y, 0, H);
  g.addColorStop(0, c1); g.addColorStop(1, c2);
  ctx.fillStyle = g; ctx.fillRect(0, y, W, H - y);
  ctx.fillStyle = "rgba(255,255,255,0.06)";
  for (let i = 0; i < 46; i++) {
    const x = ((i * 173 - camX * 0.8) % (W + 80) + W + 80) % (W + 80) - 40;
    ctx.beginPath(); ctx.ellipse(x, y + 36 + (i % 7) * 62, 42, 9, 0, 0, 6.29); ctx.fill();
  }
}
function grass(t, baseY, camX, color = "#1d4d33") {
  ctx.strokeStyle = color; ctx.lineCap = "round";
  for (const g of GRASS) {
    const x = ((g.x - camX) % (W + 60) + W + 60) % (W + 60) - 30;
    const y = baseY + g.y * 330, sway = Math.sin(t * 1.6 + g.ph) * 9;
    ctx.lineWidth = 6;
    for (let k = -1; k <= 1; k++) {
      ctx.beginPath(); ctx.moveTo(x + k * 9, y);
      ctx.quadraticCurveTo(x + k * 13, y - g.h * 0.6, x + k * 17 + sway, y - g.h);
      ctx.stroke();
    }
  }
}
function sparks(t, camX) {
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (const p of SPARKS) {
    const y = ((p.y + t * p.sp) % (H + 60)) - 30;
    const x = p.x + Math.sin(t * 0.9 + p.ph) * 22 - camX * 0.3;
    ctx.globalAlpha = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.4 + p.ph));
    ctx.fillStyle = "#ffd9a0";
    ctx.beginPath(); ctx.arc(((x % W) + W) % W, y, p.r, 0, 6.29); ctx.fill();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function soundRings(t, x, y, color, n = 3, maxR = 300) {
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < n; i++) {
    const u = ((t * 0.55 + i / n) % 1);
    ctx.strokeStyle = color; ctx.globalAlpha = (1 - u) * 0.85;
    ctx.lineWidth = 9 - u * 5;
    ctx.beginPath(); ctx.arc(x, y, 46 + u * maxR, -0.9, 0.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 46 + u * maxR, Math.PI - 0.9, Math.PI + 0.9); ctx.stroke();
  }
  ctx.restore(); ctx.globalAlpha = 1;
}
function drawDog(pose, cx, cy, size, yaw, pitch, roll, shadowY, shadowW) {
  const d = DOGS[pose];
  d.ctrl.setPose({ yaw, pitch, roll });
  d.ctrl.render();
  ctx.save();
  ctx.fillStyle = "rgba(6,8,24,0.45)";
  ctx.beginPath(); ctx.ellipse(cx + 18, shadowY, shadowW, shadowW * 0.14, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.imageSmoothingEnabled = false;
  ctx.drawImage(d.c, cx - size / 2, cy - size / 2, size, size);
  ctx.restore();
}
function lamp(x, y, t, s = 1) {
  ctx.strokeStyle = "#10142e"; ctx.lineWidth = 13 * s; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 430 * s);
  ctx.quadraticCurveTo(x, y - 478 * s, x + 72 * s, y - 478 * s); ctx.stroke();
  const g = ctx.createRadialGradient(x + 82 * s, y - 468 * s, 6, x + 82 * s, y - 468 * s, 215 * s);
  g.addColorStop(0, `rgba(255,214,140,${0.75 + 0.1 * Math.sin(t * 7)})`);
  g.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x + 82 * s, y - 468 * s, 215 * s, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffe9b8"; ctx.beginPath(); ctx.arc(x + 82 * s, y - 468 * s, 21 * s, 0, 6.29); ctx.fill();
}
function windowScene(t, x, y, w, h, fwScale) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, "#0d1440"); g.addColorStop(1, "#2c356e");
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.translate(x + w / 2 - 540, y - 120);
  allFireworks(t, fwScale);
  ctx.restore();
  ctx.strokeStyle = "#4a2f22"; ctx.lineWidth = 26; ctx.strokeRect(x, y, w, h);
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
}
function vignette(a = 0.4) {
  const v = ctx.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.52, H * 0.78);
  v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, `rgba(4,6,20,${a})`);
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// ------------------------------------------------------------------- cenas
function scene1(t, u) { // quintal, orelhas em pé, foguete sobe e estoura
  const camX = u * 60;
  sky(t, "#0b1030", "#1b2a5e", "#3a3f7d", camX);
  allFireworks(t);
  houses(t, 1240, 0.72, "#141c44", camX * 0.4);
  ground(t, 1230, "#1e5c3a", "#0f3524", camX);
  // cerca em primeiro plano (parallax rápido)
  ctx.fillStyle = "#2a1c12";
  for (let x = -60 - (camX % 118); x < W + 60; x += 118) ctx.fillRect(x, 1175, 26, 190);
  ctx.fillRect(0, 1218, W, 20); ctx.fillRect(0, 1306, W, 20);
  const zoom = lerp(0.92, 1.04, smooth(u));
  drawDog("alerta", 520, 1010 + Math.sin(t * 2.1) * 7, 1010 * zoom,
    1.12 + Math.sin(t * 0.7) * 0.14, -0.06, Math.sin(t * 2.1) * 0.012, 1272, 300 * zoom);
  grass(t, 1400, camX * 1.5);
  sparks(t, camX);
}
function scene2(t, u) { // rua com postes; anéis de som + barras 20k x 45k
  const camX = 40 + u * 90;
  sky(t, "#1a0b33", "#3d1a5e", "#7a3a6e", camX, 185, 265, 44);
  allFireworks(t, 0.9);
  houses(t, 1100, 1.25, "#241243", camX * 0.5);
  ground(t, 1090, "#565a7d", "#343856", camX); // calçada
  ctx.strokeStyle = "rgba(255,255,255,0.13)"; ctx.lineWidth = 6;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(0, 1260 + i * 120); ctx.lineTo(W, 1230 + i * 120); ctx.stroke(); }
  lamp(120 - camX * 0.7, 1330, t); lamp(1010 - camX * 0.7, 1360, t + 2, 0.9);
  drawDog("alerta", 650, 1060 + Math.sin(t * 2.3) * 6, 880,
    1.35 + Math.sin(t * 0.9) * 0.2, -0.04, 0, 1289, 262);
  soundRings(t, 830, 730, "#8be9ff", 3, 260);
  // barras comparativas (sem texto): pessoa curta x cachorro longa
  const bx = 90, by = 300, grow = smooth(Math.min(1, u * 1.6));
  ctx.fillStyle = "rgba(10,14,38,0.55)";
  ctx.beginPath(); ctx.roundRect(bx - 26, by - 66, 620, 238, 34); ctx.fill();
  ctx.fillStyle = "#9fb4d8"; ctx.beginPath(); ctx.arc(bx + 34, by, 30, 0, 6.29); ctx.fill(); // pessoa
  ctx.fillRect(bx + 8, by + 34, 52, 62);
  ctx.fillStyle = "#5f7fb8"; ctx.beginPath(); ctx.roundRect(bx + 92, by - 24, 210 * grow, 46, 23); ctx.fill();
  // cachorrinho-ícone
  ctx.fillStyle = "#e0a458";
  ctx.beginPath(); ctx.ellipse(bx + 40, by + 128, 46, 30, 0, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(bx + 86, by + 104, 26, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.moveTo(bx + 70, by + 88); ctx.lineTo(bx + 78, by + 52); ctx.lineTo(bx + 92, by + 84); ctx.closePath(); ctx.fill();
  ctx.fillRect(bx + 8, by + 140, 14, 34); ctx.fillRect(bx + 58, by + 140, 14, 34);
  ctx.fillStyle = "#ffb84d"; ctx.beginPath(); ctx.roundRect(bx + 92, by + 104, 470 * grow, 46, 23); ctx.fill();
  sparks(t, camX);
}
function scene3(t, u) { // close: sons agudos chegando, cabeça inclinando
  sky(t, "#06222e", "#11485c", "#2a7a8c", u * 30);
  allFireworks(t, 0.8);
  houses(t, 1330, 0.45, "#0d2a33", u * 14);
  ground(t, 1320, "#1a6b5c", "#0d3d36", u * 30);
  const tilt = Math.sin(t * 1.9) * 0.1;
  drawDog("alerta", 430, 930, 1380, 1.45 + Math.sin(t * 0.8) * 0.16, -0.03, tilt, 1289, 400);
  soundRings(t, 800, 620, "#ffd34d", 4, 320);
  soundRings(t + 0.4, 250, 560, "#ff9ecb", 3, 230);
  grass(t, 1440, u * 60);
  sparks(t, u * 30);
}
function scene4(t, u) { // estouro assusta: orelhas baixas, tremendo na rua
  const camX = u * 70, tremor = Math.sin(t * 31) * 2.4;
  sky(t, "#200a18", "#4a1630", "#8a3a4a", camX, 540, 185, 72);
  allFireworks(t, 1.15);
  houses(t, 1150, 0.95, "#2e1024", camX * 0.45);
  ground(t, 1140, "#3a5c2e", "#1c3418", camX);
  lamp(950 - camX * 0.7, 1350, t, 0.95);
  drawDog("assustado", 400 + tremor, 1080, 900, 1.25 + Math.sin(t * 1.4) * 0.12, 0.05,
    Math.sin(t * 27) * 0.008, 1314, 272);
  soundRings(t, 590, 740, "#ff7a6b", 3, 300);
  grass(t, 1420, camX * 1.4, "#173d29");
  sparks(t, camX);
}
function scene5(t, u) { // dentro de casa: janela com fogos, sofá, tapete
  ctx.fillStyle = "#3d2b4f"; ctx.fillRect(0, 0, W, H);
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, "#6e452a"); wg.addColorStop(1, "#3a2418");
  ctx.fillStyle = wg; ctx.fillRect(0, 0, W, 1330);
  windowScene(t, 80, 190, 480, 640, 0.62);
  // quadro + relógio na parede
  ctx.fillStyle = "#8a5f3a"; ctx.beginPath(); ctx.roundRect(700, 300, 150, 190, 16); ctx.fill();
  ctx.fillStyle = "#ffd34d"; ctx.beginPath(); ctx.arc(775, 375, 34, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#3a2418"; ctx.beginPath(); ctx.arc(792, 362, 30, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.arc(940, 360, 62, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#2c1e3e"; ctx.lineWidth = 9; ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(940, 360); ctx.lineTo(940, 318);
  ctx.moveTo(940, 360); ctx.lineTo(968, 372); ctx.stroke();
  // piso + tapete
  ctx.fillStyle = "#5a3a26"; ctx.fillRect(0, 1330, W, H - 1330);
  ctx.strokeStyle = "rgba(0,0,0,0.25)"; ctx.lineWidth = 5;
  for (let x = 0; x <= W; x += 150) { ctx.beginPath(); ctx.moveTo(x, 1330); ctx.lineTo(x - 90, H); ctx.stroke(); }
  ctx.fillStyle = "#8a3b4f"; ctx.beginPath(); ctx.ellipse(540, 1505, 440, 105, 0, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#c96a7d"; ctx.lineWidth = 10;
  ctx.beginPath(); ctx.ellipse(540, 1505, 380, 82, 0, 0, 6.29); ctx.stroke();
  // sofá à esquerda
  ctx.fillStyle = "#2e6b6b";
  ctx.beginPath(); ctx.roundRect(-40, 1010, 360, 330, 46); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-40, 930, 360, 150, 46); ctx.fill();
  ctx.fillStyle = "#3b8585"; ctx.beginPath(); ctx.roundRect(6, 1050, 290, 120, 34); ctx.fill();
  ctx.fillStyle = "#ffd34d"; ctx.beginPath(); ctx.roundRect(60, 990, 110, 110, 26); ctx.fill();
  // luminária quente à direita
  const lg = ctx.createRadialGradient(965, 900, 10, 965, 900, 330);
  lg.addColorStop(0, "rgba(255,205,130,0.8)"); lg.addColorStop(1, "rgba(255,205,130,0)");
  ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(965, 900, 330, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#2a1c12"; ctx.fillRect(958, 920, 14, 430);
  ctx.fillStyle = "#ffb84d";
  ctx.beginPath(); ctx.moveTo(905, 925); ctx.lineTo(1025, 925); ctx.lineTo(995, 820); ctx.lineTo(935, 820); ctx.closePath(); ctx.fill();
  drawDog("alerta", 640, 1105 + Math.sin(t * 2) * 5, 900, 1.05 + Math.sin(t * 0.8) * 0.15, -0.02, 0, 1342, 270);
  sparks(t, 0);
}
function scene6(t, u) { // cantinho seguro: deitado na caminha, luz quente
  const wg = ctx.createLinearGradient(0, 0, 0, H);
  wg.addColorStop(0, "#17424a"); wg.addColorStop(1, "#0c242e");
  ctx.fillStyle = wg; ctx.fillRect(0, 0, W, 1330);
  windowScene(t, 80, 210, 360, 440, 0.45);
  // varal de luzinhas
  ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 150);
  ctx.quadraticCurveTo(540, 300, W, 140); ctx.stroke();
  const cols = ["#ffd34d", "#ff6b9d", "#6be3ff", "#7dff9a", "#b28dff"];
  for (let i = 0; i < 13; i++) {
    const x = 40 + i * 84, y = 158 + Math.sin((i / 12) * Math.PI) * 92;
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = cols[i % 5]; ctx.globalAlpha = 0.55 + 0.4 * Math.sin(t * 2.6 + i * 1.7);
    ctx.beginPath(); ctx.arc(x, y + 20, 15, 0, 6.29); ctx.fill(); ctx.restore();
  }
  ctx.fillStyle = "#5a3a26"; ctx.fillRect(0, 1330, W, H - 1330);
  // caminha redonda + cobertor
  ctx.fillStyle = "#7a4a8c"; ctx.beginPath(); ctx.ellipse(540, 1470, 460, 130, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#9668ad"; ctx.beginPath(); ctx.ellipse(540, 1445, 410, 108, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#c96a7d"; ctx.beginPath(); ctx.ellipse(430, 1468, 250, 74, 0, 0, 6.29); ctx.fill();
  const breathe = Math.sin(t * 1.5) * 10;
  drawDog("deitado", 545 + Math.sin(t * 0.9) * 12, 1175 + breathe, 980 * (1 + 0.022 * Math.sin(t * 1.5)), 1.3 + Math.sin(t * 0.5) * 0.14, 0.02, 0, 1472, 330);
  // lua sonolenta subindo devagar
  const zx = 830, zy = 760 - ((t * 26) % 190), za = 1 - ((t * 26) % 190) / 190;
  ctx.save(); ctx.globalAlpha = za * 0.95; ctx.fillStyle = "#ffe9a8";
  ctx.beginPath(); ctx.arc(zx, zy, 42, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#17424a"; ctx.beginPath(); ctx.arc(zx + 20, zy - 12, 36, 0, 6.29); ctx.fill();
  ctx.restore();
  sparks(t, 0);
}
function scene7(t, u) { // fecho: quintal, orelha x lua (OUVE x DORME)
  const camX = u * 50;
  sky(t, "#2a2a6e", "#6a4a8c", "#d98a5a", camX, 905, 205, 40);
  allFireworks(t, 0.85);
  houses(t, 1240, 0.6, "#2c2450", camX * 0.4);
  ground(t, 1230, "#2e7a4a", "#17402a", camX);
  const bounce = Math.abs(Math.sin(t * 3.4)) * 16;
  drawDog("alerta", 620, 1040 - bounce, 920, 0.95 + Math.sin(t * 1.1) * 0.3, -0.05, 0, 1279, 278);
  // ícone orelha (esquerda) e lua (direita), pulsando alternado
  const pL = 1 + 0.1 * Math.sin(t * 3.2), pR = 1 + 0.1 * Math.sin(t * 3.2 + Math.PI);
  ctx.save(); ctx.translate(215, 560); ctx.scale(pL, pL);
  ctx.fillStyle = "rgba(10,14,38,0.55)"; ctx.beginPath(); ctx.arc(0, 0, 118, 0, 6.29); ctx.fill();
  ctx.strokeStyle = "#8be9ff"; ctx.lineWidth = 17; ctx.lineCap = "round";
  ctx.beginPath(); ctx.arc(0, 0, 62, -1.2, 1.5); ctx.stroke();
  ctx.beginPath(); ctx.arc(6, 4, 34, -1.1, 1.7); ctx.stroke();
  ctx.restore();
  soundRings(t, 215, 560, "#8be9ff", 2, 150);
  ctx.save(); ctx.translate(865, 560); ctx.scale(pR, pR);
  ctx.fillStyle = "rgba(10,14,38,0.55)"; ctx.beginPath(); ctx.arc(0, 0, 118, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#ffe9a8"; ctx.beginPath(); ctx.arc(0, 0, 66, 0, 6.29); ctx.fill();
  ctx.fillStyle = "#232a5e"; ctx.beginPath(); ctx.arc(30, -18, 56, 0, 6.29); ctx.fill();
  ctx.restore();
  grass(t, 1400, camX * 1.5);
  sparks(t, camX);
}
const SCENES = [scene1, scene2, scene3, scene4, scene5, scene6, scene7];

function renderFrame(t) {
  const time = Math.min(Math.max(t, 0), DUR - 0.001);
  let i = 0;
  while (i < 6 && time >= CUTS[i + 1]) i++;
  const u = (time - CUTS[i]) / (CUTS[i + 1] - CUTS[i]);
  // punch-in rápido no corte (câmera assentando)
  ctx.save();
  const punch = 1.0 + 0.14 * u + 0.045 * Math.exp(-u * 9);
  ctx.translate(W / 2 + (u - 0.5) * 130, H / 2 + (u - 0.5) * 70);
  ctx.scale(punch, punch); ctx.translate(-W / 2, -H / 2);
  SCENES[i](time, u);
  ctx.restore();
  vignette(0.38);
}
window.DUR = DUR;
window.FPS = FPS;
window.renderFrame = renderFrame;
renderFrame(0);
window.__ready = true;
