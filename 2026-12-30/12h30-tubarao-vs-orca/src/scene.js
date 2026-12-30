// NZ animações — 2026-12-30 12h30 X_VS_Y, sprite-stacking / ply2d
// (danielwh2/ply2d, MIT, npm 0.1.1). "Tubarão-branco vs Orca: quem manda
// no mar?" — dois voxel originais NZ já competindo no frame 1, placar
// visível mudando rodada a rodada (0x0 -> 1x0 -> 1x1 -> 2x1 -> 2x2 ->
// 2x3 só no fim), voto TUBARÃO ou ORCA. Motor original ply2d como base
// (mesma API do teste aprovado de 2026-12-23 e do pacote de 2026-12-28:
// createVolume/createSpriteStack/setPose/render), identidade NZ por cima:
// tubarão/orca/cenas/roteiro originais, nada copiado do teste (tartaruga)
// nem do peixe-saltador (manguezal). Sujeitos GRANDES, ação clara, 8
// microcenas oceânicas com parallax, sem barra de progresso no topo.
// Determinístico: nada de autoSpin/relógio. DUR = voz/timings.json.

import { createSpriteStack, createVolume } from "ply2d";

export const DUR = 30.385; // = voz/timings.json (Voz C speed 110)
export const FPS = 30;
const W = 1080;
const H = 1920;

// v2 (QA REPROVADO 2026-12-30): a convenção real do ply2d é oposta à
// assumida — yaw POSITIVO = perfil p/ ESQUERDA, negativo = p/ DIREITA
// (confirmado no frame 1 renderizado). Todos os yaw de poses() tiveram o
// sinal invertido e o pitch acompanhou (pitch é relativo ao rumo: sem
// inverter, a emboscada mergulharia subindo). Margens conferidas cena a
// cena, pois focinho/cauda trocam de lado.
const YAW_OFFSET = 0;

// Início de cada microcena = t0 de cada linha da voz (timings.json).
const SCENE_T = [0, 3.292, 6.755, 11.128, 15.245, 19.181, 22.463, 25.926];

// ------------------------------------------------------------ tubarão-branco
// Eixos: x largura, y comprimento (focinho em +y, cauda em -y), z altura.
// Partes >= 2 voxels, tudo com raiz dentro do corpo: dorsal triangular,
// peitorais grossas nascendo no tronco, caudal heterocerca (lobo superior
// maior), guelras embutidas, dentes dentro da boca. Dorso cinza, barriga
// branca (countershading real da espécie).
function buildShark() {
  const b = createVolume(48, 70, 36, { name: "nz-tubarao-branco" });
  const CX = 23.5;
  const back = [96, 112, 124]; // cinza-azulado
  const backDark = [66, 82, 96];
  const flank = [140, 154, 164];
  const belly = [242, 246, 244]; // branco
  const fin = [82, 98, 112];
  const mouth = [70, 44, 48];
  const tooth = [250, 250, 246];
  const eye = [16, 20, 24];

  const profile = (y) => {
    if (y < 12) return 0.30 + (y / 12) * 0.36; // pedúnculo caudal
    if (y < 30) return 0.66 + ((y - 12) / 18) * 0.34; // tronco
    if (y < 52) return 1.0;
    return 1.0 - ((y - 52) / 14) * 0.72; // focinho cônico pontudo
  };
  for (let y = 8; y <= 66; y++) {
    const p = profile(y);
    const rx = 10.5 * p;
    const rz = 9.5 * (0.5 + 0.5 * p);
    const cz = 16;
    for (let z = 3; z <= 29; z++) {
      for (let x = 0; x < 48; x++) {
        const dx = (x - CX) / rx;
        const dz = (z - cz) / rz;
        if (dx * dx + dz * dz > 1) continue;
        let c;
        if (z <= cz - rz * 0.25) c = belly;
        else if (z >= cz + rz * 0.30) c = (x * 7 + y * 11) % 19 === 0 ? backDark : back;
        else c = flank;
        b.set(x, y, z, c);
      }
    }
  }
  b.bevel(1); // arredonda só o corpo; apêndices entram depois, intactos

  // Boca recuada na frente inferior, DENTRO do contorno do focinho (v2:
  // a caixa antiga y60-65/z10-13 projetava para fora como bloco marrom).
  // Caixa y58-61/z11-12 fica dentro da elipse do corpo nesses y; dentes
  // em y60-61, também dentro — nunca além da ponta do focinho (y66).
  b.fillBox(20, 58, 11, 27, 61, 12, mouth);
  for (let i = 0; i < 4; i++) {
    const x = 20 + i * 2;
    b.set(x, 61, 12, tooth); b.set(x + 1, 61, 12, tooth);
    b.set(x, 60, 11, tooth);
  }
  // Olhos laterais pretos com brilho, embutidos no crânio.
  for (const s of [-1, 1]) {
    const ex = Math.round(CX + s * 8);
    b.fillSphere(ex, 56, 19, 2.2, eye);
    b.set(ex, 57, 21, [245, 250, 250]); b.set(ex + s, 57, 21, [245, 250, 250]);
  }
  // Fendas branquiais: 4 sulcos escuros verticais embutidos nos flancos.
  for (const s of [-1, 1])
    for (let i = 0; i < 4; i++) {
      const x = Math.round(CX + s * 10);
      b.fillBox(x, 46 - i * 3, 11, x, 47 - i * 3, 21, backDark);
    }

  // Dorsal triangular clássica (2 de espessura), base enterrada no dorso,
  // ponta para trás. Segunda dorsal + anal pequenas atrás.
  for (let y = 32; y <= 48; y++) {
    const hTop = 24 + Math.round(9 * Math.sin(((y - 32) / 16) * Math.PI * 0.85));
    for (let z = 20; z <= hTop; z++) { b.set(23, y, z, fin); b.set(24, y, z, fin); }
  }
  for (let y = 16; y <= 24; y++)
    for (let z = 19; z <= 23; z++) { b.set(23, y, z, fin); b.set(24, y, z, fin); }
  for (let y = 16; y <= 24; y++)
    for (let z = 9; z <= 13; z++) { b.set(23, y, z, fin); b.set(24, y, z, fin); }

  // Peitorais longas e grossas: raiz dentro do tronco, descendo e para
  // trás, ponta afilando — nadadeira ligada em toda a extensão. Cor
  // SÓLIDA cinza (v2: a barriga branca nas camadas de baixo lia como
  // listras/escada no perfil).
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 15; i++) {
      const x = Math.round(CX + s * (7 + i));
      const yc = 44 - i * 0.55;
      const zc = 13 - i * 0.42;
      const halfY = Math.max(1.4, 3.4 - i * 0.13);
      for (let y = Math.round(yc - halfY); y <= Math.round(yc + halfY); y++)
        for (let z = Math.round(zc - 1); z <= Math.round(zc + 1); z++)
          b.set(x, y, Math.max(3, z), fin);
    }
  }
  // Caudal heterocerca: pedúnculo grosso + lobo superior bem maior que o
  // inferior (assinatura do tubarão), 2 de espessura, base enterrada.
  b.fillBox(20, 4, 12, 27, 12, 20, back);
  for (let y = 0; y <= 8; y++) {
    const up = 4 + (8 - y) * 1.15; // lobo superior cresce para trás
    const dn = 3 + (8 - y) * 0.55;
    for (let z = Math.round(16 - dn); z <= Math.round(16 + up); z++) {
      b.set(23, y, z, fin); b.set(24, y, z, fin);
    }
  }
  return b.build({ normals: true });
}

// --------------------------------------------------------------------- orca
// Preto em cima, branco embaixo, mancha branca atrás do olho embutida no
// flanco, sela cinza atrás da dorsal, dorsal alta, peitorais em remo,
// caudal horizontal (larga em x, fina em z) com pedúnculo grosso.
function buildOrca() {
  const b = createVolume(52, 74, 38, { name: "nz-orca" });
  const CX = 25.5;
  const black = [24, 28, 34];
  const blackSoft = [42, 48, 58];
  const white = [246, 248, 248];
  const saddle = [128, 140, 150]; // sela cinza
  const eye = [10, 12, 16];

  const profile = (y) => {
    if (y < 12) return 0.28 + (y / 12) * 0.40;
    if (y < 32) return 0.68 + ((y - 12) / 20) * 0.32;
    if (y < 56) return 1.0;
    return 1.0 - ((y - 56) / 14) * 0.45; // cabeça arredondada (melão)
  };
  for (let y = 8; y <= 70; y++) {
    const p = profile(y);
    const rx = 11.5 * p;
    const rz = 10.5 * (0.5 + 0.5 * p);
    const cz = 17;
    for (let z = 3; z <= 31; z++) {
      for (let x = 0; x < 52; x++) {
        const dx = (x - CX) / rx;
        const dz = (z - cz) / rz;
        if (dx * dx + dz * dz > 1) continue;
        let c;
        if (z <= cz - rz * 0.30) c = white; // barriga/queixo brancos
        else if (y >= 24 && y <= 38 && z >= cz + rz * 0.55) c = saddle;
        else c = (x * 5 + y * 9) % 23 === 0 ? blackSoft : black;
        b.set(x, y, z, c);
      }
    }
  }
  b.bevel(1);

  // Mancha ocular branca oval embutida nos dois flancos, atrás/acima do
  // olho; olho pequeno logo à frente dela, dentro da área preta.
  for (const s of [-1, 1]) {
    const ex = Math.round(CX + s * 10);
    for (let y = 52; y <= 62; y++)
      for (let z = 19; z <= 24; z++) {
        const dy = (y - 57) / 5.2, dz = (z - 21.5) / 2.8;
        if (dy * dy + dz * dz <= 1) b.set(ex, y, z, white);
      }
    b.fillSphere(Math.round(CX + s * 10), 63, 18, 1.8, eye);
    b.set(Math.round(CX + s * 11), 64, 19, white);
  }
  // Boca discreta em arco sob o melão.
  b.fillBox(19, 66, 12, 32, 69, 13, blackSoft);

  // Dorsal alta e ereta (macho), 2 de espessura, base enterrada.
  for (let y = 34; y <= 50; y++) {
    const hTop = 26 + Math.round(11 * Math.sin(((y - 34) / 16) * Math.PI * 0.8));
    for (let z = 21; z <= hTop; z++) { b.set(25, y, z, black); b.set(26, y, z, black); }
  }
  // Peitorais em remo: raiz grossa dentro do tronco, pá larga e fina.
  for (const s of [-1, 1]) {
    for (let i = 0; i <= 13; i++) {
      const x = Math.round(CX + s * (8 + i));
      const yc = 48 - i * 0.35;
      const zc = 13 - i * 0.38;
      const halfY = i < 3 ? 2.4 : 4.2 - Math.max(0, i - 9) * 0.5;
      for (let y = Math.round(yc - halfY); y <= Math.round(yc + halfY); y++)
        for (let z = Math.round(zc - 1); z <= Math.round(zc + 1); z++)
          b.set(x, y, Math.max(3, z), black);
    }
  }
  // Caudal horizontal: pedúnculo grosso + flukes largos em x, finos em z,
  // entalhe central atrás — nunca soltos do pedúnculo.
  b.fillBox(22, 4, 13, 29, 12, 21, black);
  for (let x = 6; x <= 45; x++) {
    const d = Math.abs(x - CX) / 20; // 0 centro, 1 pontas
    const yBack = Math.round(2 + d * 5); // pontas varridas para trás? (y menor = trás)
    const yFront = Math.round(10 - d * 2);
    for (let y = yBack; y <= yFront; y++) {
      if (Math.abs(x - CX) < 2 && y < 5) continue; // entalhe central
      b.set(x, y, 16, black); b.set(x, y, 17, black);
      if (y >= yFront - 1) b.set(x, y, 15, white); // borda inferior clara
    }
  }
  return b.build({ normals: true });
}

// Palcos ply2d transparentes compostos sobre o oceano NZ. Volumes ~70 de
// comprimento; palco 96 scale 14 comporta o giro sem cortar, desenhado
// 820-1240 px (sujeito grande, lição sprite-stacking de 2026-12-23/28).
function makeCtrl(volume) {
  const c = document.createElement("canvas");
  const ctrl = createSpriteStack(c, {
    volume, size: [96, 96], scale: 14, squash: 0.72,
    interactive: false, autoSpin: false, paused: true,
    pauseOffscreen: false, reducedMotion: false,
    outline: true, shadow: false, // sombra própria no cenário
  });
  return { canvas: c, ctrl };
}
const shark = makeCtrl(buildShark());
const orca = makeCtrl(buildOrca());

// ------------------------------------------------------------------ helpers
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, u) => a + (b - a) * u;
const smooth = (v) => { const u = clamp01(v); return u * u * (3 - 2 * u); };
const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3);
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
const rng = mulberry32(20261230);
const bubbles = Array.from({ length: 90 }, () => ({ x: rng() * W, y: rng() * H, r: 3 + rng() * 10, sp: 40 + rng() * 90, ph: rng() * 6.28 }));
const plankton = Array.from({ length: 140 }, () => ({ x: rng() * W, y: rng() * H, r: 2 + rng() * 4, ph: rng() * 6.28 }));
const kelp = Array.from({ length: 22 }, (_, i) => ({ x: (i / 21) * W + rng() * 40, h: 380 + rng() * 520, ph: rng() * 6.28 }));
const school = Array.from({ length: 46 }, () => ({ x: rng(), y: rng(), s: 0.6 + rng() * 0.9, ph: rng() * 6.28 }));

const canvas = document.getElementById("scene");
const ctx = canvas.getContext("2d");

// ------------------------------------------------------------- oceano NZ
// 8 microcenas, paleta/props/câmera próprios; parallax em 3+ profundidades
// (recife distante lento, feixes/kelp médio, bolhas/kelp frente rápido).
const PALETTES = [
  ["#7fd4e8", "#1e7fa8", "#0b3d5c"], // 1 arena azul (frame 1, os dois)
  ["#9fe0d8", "#2a9d8f", "#0e4d4a"], // 2 recife verde (tubarão)
  ["#a8dcf0", "#2e86c8", "#103a66"], // 3 azul aberto (orca maior)
  ["#cfeef2", "#4aa8c0", "#14506e"], // 4 superfície clara (emboscada)
  ["#8fd0e4", "#2478a8", "#0c3554"], // 5 cerco do grupo
  ["#b8e4dc", "#3a9a8c", "#124a44"], // 6 alvo fígado (sem gore)
  ["#ffd9a3", "#e08a52", "#5c3a4a"], // 7 costa ao pôr do sol (fuga)
  ["#8fe0f0", "#1e8fc0", "#0a4066"], // 8 vitória + voto
];

function lightRays(t, camX, strength = 1) {
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < 6; i++) {
    const x = -60 + i * 220 - camX * 0.2 + Math.sin(t * 0.4 + i * 1.9) * 34;
    ctx.fillStyle = `rgba(255,250,210,${(0.08 * strength).toFixed(3)})`;
    ctx.beginPath();
    ctx.moveTo(x, -40); ctx.lineTo(x + 110, -40);
    ctx.lineTo(x + 380, 1400); ctx.lineTo(x + 130, 1400);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function surfaceBand(t, camX) {
  // superfície ondulante no topo (luz entrando), nunca barra de progresso
  ctx.save();
  ctx.fillStyle = "rgba(240,255,255,0.35)";
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let x = 0; x <= W; x += 40)
    ctx.lineTo(x, 64 + Math.sin(x * 0.012 + t * 1.6 + camX * 0.004) * 22);
  ctx.lineTo(W, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
}
function distantReef(camX, baseY, color, seedOff) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i++) {
    const x = (((i * 280 + seedOff - camX * 0.3) % (W + 560)) + W + 560) % (W + 560) - 280;
    const hgt = 300 + (i % 3) * 130;
    ctx.beginPath();
    ctx.moveTo(x - 190, baseY);
    ctx.quadraticCurveTo(x - 90, baseY - hgt, x, baseY - hgt - 60);
    ctx.quadraticCurveTo(x + 110, baseY - hgt * 0.8, x + 200, baseY);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function sandyFloor(floorY, camX) {
  ctx.fillStyle = "#c9b183";
  ctx.beginPath();
  ctx.moveTo(0, H); ctx.lineTo(0, floorY + 30);
  for (let x = 0; x <= W; x += 60) ctx.lineTo(x, floorY + Math.sin(x * 0.006 + 2) * 26);
  ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  ctx.fillStyle = "rgba(255,250,220,0.12)";
  for (let i = 0; i < 7; i++) {
    const x = (((i * 197 - camX * 0.7) % (W + 300)) + W + 300) % (W + 300) - 150;
    ctx.beginPath(); ctx.ellipse(x, floorY + 110 + (i % 3) * 90, 140, 20, 0, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}
function drawKelp(t, camX, floorY, front) {
  ctx.save();
  ctx.lineCap = "round";
  for (const k of kelp) {
    if ((k.h > 640) !== front) continue;
    const x = (((k.x - camX * (front ? 0.95 : 0.45)) % (W + 140)) + W + 140) % (W + 140) - 70;
    const sway = Math.sin(t * 1.1 + k.ph) * 44;
    ctx.strokeStyle = front ? "rgba(18,92,58,0.92)" : "rgba(24,110,74,0.65)";
    ctx.lineWidth = front ? 17 : 11;
    ctx.beginPath();
    ctx.moveTo(x, floorY + 160);
    ctx.quadraticCurveTo(x + sway * 0.4, floorY + 160 - k.h * 0.55, x + sway, floorY + 160 - k.h);
    ctx.stroke();
    ctx.fillStyle = ctx.strokeStyle;
    for (let i = 1; i <= 4; i++) {
      const u = i / 4;
      ctx.beginPath();
      ctx.ellipse(x + sway * u + (i % 2 ? 30 : -30), floorY + 160 - k.h * u, 34, 15, i % 2 ? 0.6 : -0.6, 0, 6.29);
      ctx.fill();
    }
  }
  ctx.restore();
}
function fishSchool(t, camX, cy, dir) {
  ctx.save();
  ctx.fillStyle = "rgba(16,52,74,0.55)";
  for (const f of school) {
    const x = (((f.x * (W + 400) + t * 60 * dir - camX * 0.55) % (W + 400)) + W + 400) % (W + 400) - 200;
    const y = cy + (f.y - 0.5) * 340 + Math.sin(t * 3 + f.ph) * 12;
    const s = f.s;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir * s, s);
    ctx.beginPath(); ctx.ellipse(0, 0, 26, 9, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(-40, -13); ctx.lineTo(-40, 13); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
function sealSilhouette(x, y, s, t) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2) * 10); ctx.scale(s, s);
  ctx.fillStyle = "rgba(30,44,56,0.85)";
  ctx.beginPath(); ctx.ellipse(0, 0, 95, 34, 0.12, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(96, -16, 27, 0, 6.29); ctx.fill(); // cabeça
  ctx.beginPath(); ctx.moveTo(-88, 6); ctx.lineTo(-150, -22); ctx.lineTo(-142, 30); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(28, 38, 42, 14, 0.5, 0, 6.29); ctx.fill(); // nadadeira
  ctx.restore();
}
function cliffs(camX, horizonY) {
  ctx.save();
  ctx.fillStyle = "rgba(94,58,52,0.9)";
  for (let i = 0; i < 4; i++) {
    const x = (((i * 420 - camX * 0.35) % (W + 700)) + W + 700) % (W + 700) - 350;
    ctx.beginPath();
    ctx.moveTo(x - 260, horizonY + 320);
    ctx.lineTo(x - 170, horizonY - 260 - (i % 2) * 120);
    ctx.lineTo(x + 60, horizonY - 330 - (i % 2) * 90);
    ctx.lineTo(x + 240, horizonY + 320);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function arenaRings(t) {
  // anéis de "arena" atrás do duelo (frame 1) — progresso é o placar
  ctx.save();
  ctx.strokeStyle = "rgba(255,255,255,0.30)";
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 7 - i * 1.5;
    ctx.beginPath();
    ctx.ellipse(W / 2, 980, 380 + i * 110 + Math.sin(t * 2 + i) * 12, 500 + i * 130, 0, 0, 6.29);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBackground(scene, t, p) {
  const pal = PALETTES[scene];
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, pal[0]); g.addColorStop(0.5, pal[1]); g.addColorStop(1, pal[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const camX = [180 * p, 150 * p, -160 * p, 60 * p, 120 * p, -90 * p, 320 * p, 90 * p][scene];
  const floorY = [1560, 1500, 1620, 1700, 1580, 1540, 1500, 1580][scene];

  // sol através da água
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const sun = ctx.createRadialGradient(820 - camX * 0.15, 180, 10, 820 - camX * 0.15, 180, 520);
  sun.addColorStop(0, "rgba(255,248,205,0.5)"); sun.addColorStop(1, "rgba(255,248,205,0)");
  ctx.fillStyle = sun; ctx.fillRect(0, 0, W, 1000); ctx.restore();
  surfaceBand(t, camX);
  lightRays(t, camX, scene === 6 ? 0.55 : 1);
  distantReef(camX, floorY + 120, scene === 6 ? "rgba(70,44,58,0.55)" : "rgba(10,58,84,0.5)", scene * 137);

  if (scene === 0) { arenaRings(t); fishSchool(t, camX, 520, 1); }
  if (scene === 1) { drawKelp(t, camX, floorY, false); fishSchool(t, camX, 620, -1); }
  if (scene === 2) { fishSchool(t, camX, 480, 1); fishSchool(t, camX + 500, 1380, -1); }
  if (scene === 3) sealSilhouette(lerp(240, 820, p), 430, 1.15, t);
  if (scene === 4) { drawKelp(t, camX, floorY, false); fishSchool(t, camX, 560, 1); }
  if (scene === 6) { cliffs(camX, 620); }
  if (scene === 7) { arenaRings(t); fishSchool(t, camX, 540, -1); }

  sandyFloor(floorY, camX);
  if (scene === 1 || scene === 4) drawKelp(t, camX, floorY, true);

  // plâncton + bolhas subindo (frente, parallax rápido)
  ctx.fillStyle = "rgba(235,255,252,0.45)";
  for (const d of plankton) {
    const y = (((d.y - t * 26) % H) + H) % H;
    const x = (((d.x - camX * 0.8 + Math.sin(t + d.ph) * 10) % W) + W) % W;
    ctx.beginPath(); ctx.arc(x, y, d.r * 0.6, 0, 6.29); ctx.fill();
  }
  ctx.strokeStyle = "rgba(240,255,255,0.65)"; ctx.lineWidth = 3;
  for (const bb of bubbles) {
    const y = (((bb.y - t * bb.sp) % H) + H) % H;
    const x = (((bb.x - camX * 0.9 + Math.sin(t * 2 + bb.ph) * 16) % W) + W) % W;
    ctx.beginPath(); ctx.arc(x, y, bb.r, 0, 6.29); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    ctx.beginPath(); ctx.arc(x - bb.r * 0.35, y - bb.r * 0.35, Math.max(2, bb.r * 0.22), 0, 6.29); ctx.fill();
  }
  return floorY;
}

// ------------------------------------------------------- poses por microcena
// yaw +1.35 = perfil p/ ESQUERDA, -1.35 = perfil p/ DIREITA (convenção
// real do ply2d, v2). Pitch com sinal relativo ao rumo (invertido junto).
// Frame 1: os dois JÁ carregando um contra o outro.
function poses(scene, t, p) {
  const wigS = Math.sin(t * 6.2) * 0.045; // natação tubarão (mais rígida)
  const wigO = Math.sin(t * 4.6 + 1) * 0.055; // orca (ondulação vertical)
  switch (scene) {
    case 0: { // duelo: tubarão cima-esq -> dir, orca baixo-dir -> esq
      const u = easeOut(Math.min(1, p * 1.15));
      return {
        shark: { x: lerp(360, 470, u), y: lerp(700, 760, u) + Math.sin(t * 3) * 14, size: 900, yaw: -1.32, pitch: -0.10, roll: wigS, show: true },
        orca: { x: lerp(660, 590, u), y: lerp(1240, 1180, u) + Math.sin(t * 2.6 + 2) * 16, size: 960, yaw: 1.32, pitch: 0.08, roll: wigO, show: true },
      };
    }
    case 1: { // tubarão solo grande no recife, giro 3/4 (prova stacking)
      const u = smooth(p);
      return {
        shark: { x: lerp(430, 600, u), y: 980 + Math.sin(t * 2.4) * 22, size: lerp(1080, 1180, p), yaw: lerp(-1.35, -0.72, u), pitch: -0.03, roll: wigS, show: true },
        orca: { show: false },
      };
    }
    case 2: { // orca solo AINDA maior (escala do fato), giro oposto
      const u = smooth(p);
      return {
        shark: { show: false },
        orca: { x: lerp(610, 480, u), y: 970 + Math.sin(t * 2.1 + 1) * 24, size: lerp(1160, 1260, p), yaw: lerp(1.35, 0.68, u), pitch: 0.02, roll: wigO, show: true },
      };
    }
    case 3: { // emboscada: sobe de baixo em direção à foca-silhueta
      const u = easeOut(Math.min(1, p * 1.3));
      return {
        shark: { x: lerp(380, 620, u), y: lerp(1420, 820, u), size: lerp(980, 1100, u), yaw: lerp(-1.1, -1.35, u), pitch: lerp(0.38, 0.12, u), roll: wigS, show: true },
        orca: { show: false },
      };
    }
    case 4: { // cerco: orca grande em frente + 2 silhuetas do grupo (fundo)
      const u = smooth(p);
      return {
        shark: { x: lerp(700, 600, u), y: 1150 + Math.sin(t * 3) * 16, size: 760, yaw: 1.2, pitch: -0.05, roll: wigS, show: true },
        orca: { x: lerp(410, 485, u), y: 830 + Math.sin(t * 2.4) * 18, size: 1020, yaw: -1.28, pitch: -0.06, roll: wigO, show: true },
        pod: true,
      };
    }
    case 5: { // alvo fígado: tubarão de perfil, brilho âmbar no abdômen
      const u = smooth(p);
      return {
        shark: { x: 540, y: 980 + Math.sin(t * 2.2) * 18, size: 1180, yaw: lerp(-1.35, -1.05, u), pitch: -0.02, roll: wigS * 0.6, show: true },
        orca: { x: lerp(815, 715, u), y: 515, size: 530, yaw: 1.25, pitch: -0.14, roll: wigO, show: true },
        liver: true,
      };
    }
    case 6: { // fuga: tubarão saindo p/ esquerda, costa atrás, orca longe
      const u = easeOut(p);
      return {
        shark: { x: lerp(640, 340, u), y: lerp(900, 780, u) + Math.sin(t * 3.4) * 14, size: lerp(1020, 880, u), yaw: 1.35, pitch: 0.06, roll: wigS, show: true },
        orca: { x: lerp(800, 700, u), y: 1250, size: 700, yaw: 1.15, pitch: -0.04, roll: wigO, show: true },
      };
    }
    default: { // vitória: orca heroína grande, tubarão pequeno fugindo fundo
      const u = easeOut(Math.min(1, p * 1.4));
      return {
        shark: { x: lerp(300, 210, u), y: 560, size: 540, yaw: 1.3, pitch: 0, roll: wigS, show: true },
        orca: { x: 560, y: lerp(1120, 1030, u) + Math.sin(t * 2.2) * 18, size: lerp(1120, 1220, u), yaw: lerp(1.3, 0.55, u), pitch: 0.04, roll: wigO, show: true },
      };
    }
  }
}

// silhuetas do grupo (cena 5): formas simples ao fundo, nunca sujeitos
function podSilhouettes(t, p) {
  ctx.save();
  ctx.fillStyle = "rgba(12,34,52,0.55)";
  const spots = [[210, 520, 1], [880, 600, -1], [820, 1420, -1]];
  for (let i = 0; i < spots.length; i++) {
    const [x0, y0, dir] = spots[i];
    const x = x0 + Math.sin(t * 0.9 + i * 2.1) * 40 + (dir > 0 ? p * 90 : -p * 90);
    const y = y0 + Math.cos(t * 1.3 + i) * 22;
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    ctx.beginPath(); ctx.ellipse(0, 0, 150, 48, 0, 0, 6.29); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-18, -40); ctx.lineTo(26, -118); ctx.lineTo(52, -38); ctx.closePath(); ctx.fill(); // dorsal
    ctx.beginPath(); ctx.moveTo(-140, 0); ctx.lineTo(-210, -34); ctx.lineTo(-204, 30); ctx.closePath(); ctx.fill(); // cauda
    ctx.restore();
  }
  ctx.restore();
}
function liverGlow(pose, t) {
  // brilho âmbar pulsante sobre o abdômen do tubarão (alvo, sem gore)
  const x = pose.x + 100, y = pose.y + 95;
  const r = 120 + Math.sin(t * 5) * 18;
  ctx.save(); ctx.globalCompositeOperation = "lighter";
  const g = ctx.createRadialGradient(x, y, 8, x, y, r);
  g.addColorStop(0, "rgba(255,176,64,0.75)");
  g.addColorStop(0.55, "rgba(255,140,40,0.35)");
  g.addColorStop(1, "rgba(255,140,40,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 0.8, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.strokeStyle = "rgba(255,214,120,0.95)"; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.92, r * 0.6, 0, 0, 6.29); ctx.stroke();
  ctx.restore();
}

// HUD: placar X_VS_Y sempre visível mudando + rótulo da rodada.
// Fonte grande (legível a 720p), SEM barra de progresso no topo.
const SCORE = [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2], [2, 2], [2, 3], [2, 3]];
const LABEL = ["QUEM MANDA NO MAR?", "6 m • 2 t", "QUASE 10 m • 10 t", "EMBOSCADA!",
  "CAÇA EM GRUPO", "ALVO: O FÍGADO", "ELE FOGE!", "ORCA VENCEU!"];
function pill(cx, cy, text, fontPx, fill, fg) {
  ctx.save();
  ctx.font = `800 ${fontPx}px "DejaVu Sans", sans-serif`;
  const wdt = ctx.measureText(text).width + fontPx * 1.1;
  const hgt = fontPx * 1.55;
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.roundRect(cx - wdt / 2, cy - hgt / 2, wdt, hgt, hgt / 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)"; ctx.lineWidth = 4; ctx.stroke();
  ctx.fillStyle = fg; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(text, cx, cy + 3);
  ctx.restore();
  return wdt;
}
function drawHUD(scene, t, p) {
  const [s, o] = SCORE[scene];
  const pop = 1 + Math.exp(-p * 12) * 0.14; // pulso no corte/ponto
  ctx.save();
  ctx.translate(W / 2, 178); ctx.scale(pop, pop); ctx.translate(-W / 2, -178);
  pill(W / 2 - 268, 178, `TUBARÃO ${s}`, 54, "rgba(38,66,84,0.88)", "#ffffff");
  pill(W / 2 + 268, 178, `${o} ORCA`, 54, "rgba(14,20,28,0.90)", "#ffe9a8");
  ctx.restore();
  ctx.save();
  ctx.font = `800 58px "DejaVu Sans", sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.lineWidth = 10; ctx.strokeStyle = "rgba(8,38,58,0.85)";
  ctx.strokeText("×", W / 2, 180);
  ctx.fillStyle = "#ffd23e"; ctx.fillText("×", W / 2, 180);
  ctx.restore();
  pill(W / 2, 286, LABEL[scene], 52, "rgba(10,52,74,0.82)", "#ffffff");
  if (scene === 7 && p > 0.45) {
    const u = easeOut((p - 0.45) / 0.2);
    ctx.save(); ctx.globalAlpha = u;
    // y=1320 (v2): em 1435 a legenda final "TUBARÃO ou ORCA?"
    // (28,29-29,69 s) caía exatamente sobre a pílula.
    ctx.translate(W / 2, 1320); ctx.scale(0.8 + u * 0.2, 0.8 + u * 0.2); ctx.translate(-W / 2, -1320);
    pill(W / 2, 1320, "TUBARÃO ou ORCA?", 72, "rgba(122,52,20,0.92)", "#ffe9a8");
    ctx.restore();
  }
}

function drawAnimal(animal, pose, floorY) {
  if (!pose || !pose.show) return;
  // sombra de contato suave sobre o fundo do mar (peso/presença na água)
  ctx.save();
  ctx.fillStyle = "rgba(8,34,52,0.30)";
  ctx.beginPath();
  ctx.ellipse(pose.x + 30, Math.min(floorY + 130, pose.y + pose.size * 0.42),
    pose.size * 0.34, pose.size * 0.07, 0, 0, 6.29);
  ctx.fill(); ctx.restore();
  animal.ctrl.setPose({ yaw: YAW_OFFSET + pose.yaw, pitch: pose.pitch, roll: pose.roll });
  animal.ctrl.render();
  ctx.save();
  ctx.imageSmoothingEnabled = false; // pixel art nítida
  ctx.drawImage(animal.canvas, pose.x - pose.size / 2, pose.y - pose.size / 2, pose.size, pose.size);
  ctx.restore();
}

function sceneIndex(t) {
  let s = 0;
  for (let i = 0; i < SCENE_T.length; i++) if (t >= SCENE_T[i]) s = i;
  return s;
}
function sceneDur(s) {
  return (s + 1 < SCENE_T.length ? SCENE_T[s + 1] : DUR) - SCENE_T[s];
}

// ------------------------------------------------------------------- frame
function renderFrame(t) {
  const time = Math.min(Math.max(t, 0), DUR);
  const scene = sceneIndex(time);
  const lt = time - SCENE_T[scene];
  const p = clamp01(lt / sceneDur(scene));

  const floorY = drawBackground(scene, time, p);
  const pose = poses(scene, time, p);
  if (pose.pod) podSilhouettes(time, p);
  // ordem: quem está "atrás" primeiro (cena 6 orca atrás; cena 8 tubarão)
  if (scene === 7) { drawAnimal(shark, pose.shark, floorY); drawAnimal(orca, pose.orca, floorY); }
  else if (scene === 5) { drawAnimal(orca, pose.orca, floorY); drawAnimal(shark, pose.shark, floorY); }
  else if (scene === 6) { drawAnimal(orca, pose.orca, floorY); drawAnimal(shark, pose.shark, floorY); }
  else { drawAnimal(shark, pose.shark, floorY); drawAnimal(orca, pose.orca, floorY); }
  if (pose.liver) liverGlow(pose.shark, time);
  drawHUD(scene, time, p);

  if (scene > 0 && lt < 0.13) { // flash curto no corte
    ctx.fillStyle = `rgba(240,252,255,${0.32 * (1 - lt / 0.13)})`;
    ctx.fillRect(0, 0, W, H);
  }
  const v = ctx.createRadialGradient(W / 2, H * 0.46, H * 0.34, W / 2, H * 0.52, H * 0.80);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, "rgba(4,26,44,0.36)");
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

window.DUR = DUR;
window.FPS = FPS;
window.renderFrame = renderFrame;
renderFrame(0);
window.__ready = true;
