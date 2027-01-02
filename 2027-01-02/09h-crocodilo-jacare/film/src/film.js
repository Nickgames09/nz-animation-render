// NZ animações — 2027-01-02 09h: "Crocodilo vs Jacaré: quem morde mais forte?"
// X_VS_Y de animais, toonshorts roundfolk (sannatkrdev-art/toonshorts-skill,
// MIT, commit 7d6d0cf9154a4eb5a5037a30d80e40e0e0557886). Só film.js/film.html
// são nossos; motor/base original via GitHub Actions, nunca local.
// v3 (QA 2027-01-02): correção SÓ de cenário/composição — 14 planos de
// <=2,92s com enquadramento/luminância/fundo reais diferentes por plano
// (aberto, close focinhos na sombra, close lateral bayou escuro, aberto
// baixo na água, close casco, close manguezal claro, aberto alto, halo
// dourado, recorde aberto, V/U close split, V/U aberto, troféu close,
// checklist aberto, CTA entardecer, CTA close). Tint sozinho não contava:
// céu/chão/água mudam de LUMINÂNCIA e as massas claro/escuro invertem de
// lado/altura entre planos; câmera com push/pan dentro de cada plano e
// corte seco entre eles. Checklist/título/medidores/placar/casco/legenda
// do v2 intactos. Margem de rio/manguezal própria,
// animais grandes articulados (mandíbula com dobradiça, dentes assentados,
// focinho fino em V x largo em U), placar mudando, vencedor só no fim,
// checklist fotografável no veredito/CTA, sem pill/barra no topo.
// Números (Erickson et al. 2012, PLOS ONE, mesmo estudo p/ os dois):
// jacaré-americano 9.452 N; crocodilo-de-água-salgada 16.414 N (recorde
// medido em animal vivo). DUR = soma real da voz (voz/timings.json).
import * as THREE from 'three';
import { clamp, lerp, sstep, easeOut, track, outline, toon, mesh } from './util.js';
import { makePost } from './post.js';

const W = 1080, H = 1920;
window.DUR = 33.029;
export const T = {
  l1: [0.12, 4.057], l2: [4.197, 9.467], l3: [9.607, 12.211], l4: [12.351, 17.926],
  l5: [18.066, 21.165], l6: [21.305, 25.356], l7: [25.496, 28.709], l8: [28.849, 32.329],
};
const kf = (keys, t) => track(keys, t);
const pulse = (t, t0, dur) => { const u = (t - t0) / dur; return (u > 0 && u < 1) ? Math.sin(u * Math.PI) : 0; };

const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; ov.style.zIndex = 2; document.body.appendChild(ov);
const octx = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#8fd8c8');
scene.fog = new THREE.Fog('#8fd8c8', 18, 46);
const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 200);
const SUN_DIR = new THREE.Vector3(-0.55, 0.5, 0.45).normalize();
scene.add(new THREE.HemisphereLight('#e8fff2', '#3a5a3a', 1.6));
const sun = new THREE.DirectionalLight('#fff2c2', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 1; c.far = 60; }
sun.target.position.set(0, -1, 0); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 30);
scene.add(sun, sun.target);

// ------------------------------------------------ cenário: margem de rio
const groundY = -1.55;
const skyMats = [], groundMats = [];
const setRefs = { hills: [] }; // dressing por plano (v3)
{
  const gm = toon('#c9b078'); groundMats.push(gm);
  const ground = mesh(new THREE.CircleGeometry(18, 40), gm, { parent: scene, pos: [0, groundY, -2], rot: [-Math.PI / 2, 0, 0], shadow: false });
  ground.userData.noOutline = true;
  const backM = toon('#8fd8c8'); skyMats.push(backM);
  const back = mesh(new THREE.PlaneGeometry(70, 34), backM, { parent: scene, pos: [0, 5, -15], shadow: false, receive: false });
  back.userData.noOutline = true;
  // água em primeiro plano (faixa inferior, ondulação por anéis em draw)
  const waterMat = toon('#2e8a7a');
  const water = mesh(new THREE.PlaneGeometry(30, 7), waterMat,
    { parent: scene, pos: [0, groundY - 0.04, 4.6], rot: [-Math.PI / 2, 0, 0], shadow: false });
  water.userData.noOutline = true;
  setRefs.water = water; setRefs.waterMat = waterMat;
  // sol da manhã com halo
  const sunBall = mesh(new THREE.SphereGeometry(1.05, 24, 16), toon('#fff3a0', { emissive: '#ffd94a', emissiveIntensity: 1.0 }),
    { parent: scene, pos: [-2.6, 3.1, -10], shadow: false });
  sunBall.userData.noOutline = true;
  setRefs.sunBall = sunBall;
  const halo = mesh(new THREE.SphereGeometry(1.5, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#ffe98a', transparent: true, opacity: 0.35 }),
    { parent: scene, pos: [-2.6, 3.1, -10.4], shadow: false, receive: false });
  halo.userData.noOutline = true;
  setRefs.halo = halo;
  for (const [x, s, col] of [[-5.5, 3.0, '#3f7a52'], [5.8, 3.4, '#356b48'], [0.5, 2.2, '#4a8a5c']]) {
    const hill = mesh(new THREE.SphereGeometry(s, 18, 12), toon(col), { parent: scene, pos: [x, groundY - s * 0.35, -8.5], scale: [1.35, 0.6, 1], shadow: false });
    hill.userData.noOutline = true; setRefs.hills.push(hill);
  }
}
// árvores de margem (fundo) + juncos que balançam (frente): 3 profundidades
function marginTree(x, z, s, dark) {
  const g = new THREE.Group(); g.position.set(x, groundY, z); g.scale.setScalar(s); scene.add(g);
  mesh(new THREE.CylinderGeometry(0.13, 0.24, 2.6, 8), toon(dark ? '#4a3420' : '#6b4a2c'), { parent: g, pos: [0, 1.3, 0], rot: [0, 0, 0.10] });
  mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.4, 8), toon(dark ? '#4a3420' : '#6b4a2c'), { parent: g, pos: [0.55, 2.7, 0], rot: [0, 0, -0.65] });
  mesh(new THREE.CylinderGeometry(0.07, 0.12, 1.3, 8), toon(dark ? '#4a3420' : '#6b4a2c'), { parent: g, pos: [-0.5, 2.65, 0.1], rot: [0, 0, 0.7] });
  for (const [dx, dy, r] of [[0, 3.5, 1.25], [0.95, 3.15, 0.85], [-0.9, 3.25, 0.8], [0.2, 2.9, 0.7]]) {
    const top = mesh(new THREE.SphereGeometry(r, 16, 10), toon(dark ? '#2e6b42' : '#3f8a52'), { parent: g, pos: [dx, dy, 0], scale: [1.25, 0.72, 1] });
    top.userData.noOutline = true;
  }
  return g;
}
const marginTrees = [marginTree(-3.9, -3.8, 1.25, true), marginTree(4.0, -4.2, 1.45, true),
  marginTree(-4.3, 0.9, 0.62, false), marginTree(4.4, 1.1, 0.55, false)];
const swayers = [];
for (let i = 0; i < 30; i++) {
  const x = -4.4 + i * 0.31 + Math.sin(i * 7.3) * 0.13, z = -2.6 + (i % 4) * 1.5, h = 0.75 + (i % 4) * 0.22;
  const pivot = new THREE.Group(); pivot.position.set(x, groundY, z); scene.add(pivot);
  const blade = mesh(new THREE.ConeGeometry(0.06, h, 6), toon(i % 2 ? '#4a9a52' : '#2e7a5c'),
    { parent: pivot, pos: [0, h / 2, 0], scale: [1, 1, 0.35], shadow: false });
  blade.userData.noOutline = true; swayers.push({ pivot, phase: i * 1.37 });
  if (i % 5 === 0) { // taboa (cattail) nos juncos da frente
    const tip = mesh(new THREE.CapsuleGeometry(0.055, 0.22, 4, 8), toon('#7a4a22'),
      { parent: pivot, pos: [0.05, h + 0.1, 0], shadow: false });
    tip.userData.noOutline = true;
  }
}
// vitórias-régias + anéis de ondulação na água da frente
const ripples = [];
for (const [x, z, s] of [[-2.4, 3.1, 0.5], [2.2, 3.4, 0.62], [0.4, 4.2, 0.44], [-3.6, 4.4, 0.7]]) {
  const pad = mesh(new THREE.CircleGeometry(s, 18), toon('#3f9a52'),
    { parent: scene, pos: [x, groundY + 0.03, z], rot: [-Math.PI / 2, 0, x], shadow: false });
  pad.userData.noOutline = true;
  mesh(new THREE.SphereGeometry(0.11, 10, 8), toon('#ffb8d8'), { parent: scene, pos: [x + s * 0.3, groundY + 0.09, z], scale: [1, 0.7, 1], shadow: false });
}
for (let i = 0; i < 6; i++) {
  const r = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 28),
    new THREE.MeshBasicMaterial({ color: '#b8f2e2', transparent: true, opacity: 0.5, side: THREE.DoubleSide }));
  r.rotation.x = -Math.PI / 2; r.position.set(-3 + i * 1.25, groundY + 0.02, 2.9 + (i % 3) * 0.8);
  r.userData = { off: (i * 0.37) % 1 }; scene.add(r); ripples.push(r);
}
const clouds = [];
for (let i = 0; i < 5; i++) {
  const g = new THREE.Group(); scene.add(g);
  const m = toon(i % 2 ? '#ffffff' : '#e2f7ee');
  for (const [dx, dy, r] of [[0, 0, 0.55], [0.55, -0.08, 0.42], [-0.55, -0.06, 0.45], [0.15, 0.2, 0.4]]) {
    const b = mesh(new THREE.SphereGeometry(r, 14, 10), m, { parent: g, pos: [dx, dy, 0], scale: [1.35, 0.55, 0.8], shadow: false });
    b.userData.noOutline = true;
  }
  g.userData = { x: -5 + i * 2.4, y: 3.9 + (i % 3) * 0.8, z: -6 - (i % 2) * 2.2, sp: 0.08 + (i % 3) * 0.04 };
  clouds.push(g);
}
// libélulas (partículas vivas do rio)
const dragonflies = [];
for (let i = 0; i < 10; i++) {
  const g = new THREE.Group(); scene.add(g);
  mesh(new THREE.CapsuleGeometry(0.03, 0.22, 4, 8), toon(i % 2 ? '#3ab8d8' : '#7ad85c'),
    { parent: g, rot: [0, 0, Math.PI / 2], shadow: false });
  for (const side of [1, -1]) {
    const wing = mesh(new THREE.SphereGeometry(0.16, 10, 6),
      new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.45 }),
      { parent: g, pos: [0.02, 0.05, side * 0.17], scale: [0.55, 0.12, 1.1], shadow: false, receive: false });
    wing.userData.noOutline = true;
  }
  g.userData = { off: (i * 0.618) % 1, y: 0.4 + (i % 4) * 0.55, z: -0.5 + (i % 3) * 0.9 };
  dragonflies.push(g);
}
// --- props por microcena (cenário muda de verdade entre atos) ---
// pântano do jacaré (l2-l3): ciprestes com joelhos e musgo pendurado
const bayou = new THREE.Group(); scene.add(bayou);
for (const [x, z, s] of [[2.9, -3.1, 1.3], [4.3, -2.2, 1.0], [-3.4, -3.4, 1.1]]) {
  const g = new THREE.Group(); g.position.set(x, groundY, z); g.scale.setScalar(s); bayou.add(g);
  mesh(new THREE.CylinderGeometry(0.16, 0.34, 3.4, 9), toon('#5a4630'), { parent: g, pos: [0, 1.7, 0] });
  for (const [dx, dz] of [[0.7, 0.3], [-0.65, 0.45], [0.25, 0.8]]) {
    mesh(new THREE.ConeGeometry(0.17, 0.85, 8), toon('#6b5638'), { parent: g, pos: [dx, 0.42, dz] });
  }
  for (let i = 0; i < 7; i++) {
    const mx = Math.sin(i * 2.4) * 0.95, mz = Math.cos(i * 1.9) * 0.5;
    const moss = mesh(new THREE.CapsuleGeometry(0.09, 0.85 + (i % 3) * 0.3, 4, 8), toon('#7a9a62'),
      { parent: g, pos: [mx, 2.75 - (i % 3) * 0.18, mz], shadow: false });
    moss.userData.noOutline = true;
  }
  const top = mesh(new THREE.SphereGeometry(1.3, 16, 10), toon('#2e6b42'), { parent: g, pos: [0, 3.9, 0], scale: [1.3, 0.6, 1] });
  top.userData.noOutline = true;
}
// manguezal do crocodilo (l4): raízes em arco saindo da lama/água
const mangrove = new THREE.Group(); scene.add(mangrove);
for (const [x, z, s] of [[-3.1, -2.9, 1.25], [-4.4, -1.6, 0.95], [3.6, -3.3, 1.05]]) {
  const g = new THREE.Group(); g.position.set(x, groundY, z); g.scale.setScalar(s); mangrove.add(g);
  mesh(new THREE.CylinderGeometry(0.15, 0.26, 2.9, 9), toon('#6b4a30'), { parent: g, pos: [0, 2.2, 0], rot: [0, 0, 0.08] });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const root = mesh(new THREE.TorusGeometry(0.85, 0.075, 7, 14, Math.PI * 0.62), toon('#7a5636'),
      { parent: g, pos: [Math.cos(a) * 0.55, 0.15, Math.sin(a) * 0.55], rot: [0, -a + Math.PI / 2, 0.5] });
    root.userData.noOutline = true;
  }
  for (const [dx, dy, r] of [[0, 4.0, 1.3], [1.0, 3.6, 0.85], [-0.95, 3.7, 0.8]]) {
    const top = mesh(new THREE.SphereGeometry(r, 16, 10), toon('#2e7a4a'), { parent: g, pos: [dx, dy, 0], scale: [1.25, 0.68, 1] });
    top.userData.noOutline = true;
  }
}
// caranguejo cômico da margem (aparece no manguezal e no veredito)
const crab = new THREE.Group(); scene.add(crab);
{
  mesh(new THREE.SphereGeometry(0.21, 14, 10), toon('#e85c3a'), { parent: crab, scale: [1.25, 0.62, 0.9] });
  for (const side of [1, -1]) {
    mesh(new THREE.SphereGeometry(0.13, 10, 8), toon('#f27a52'), { parent: crab, pos: [side * 0.34, 0.16, 0.14], scale: [0.8, 1.1, 0.55] });
    mesh(new THREE.SphereGeometry(0.045, 8, 6), toon('#ffffff'), { parent: crab, pos: [side * 0.10, 0.20, 0.16], shadow: false });
    for (let i = 0; i < 3; i++) {
      mesh(new THREE.CapsuleGeometry(0.03, 0.24, 4, 6), toon('#c94a2e'),
        { parent: crab, pos: [side * (0.28 + i * 0.05), -0.10, -0.08 + i * 0.11], rot: [0.5 - i * 0.4, 0, side * 0.9], shadow: false });
    }
  }
}

// --- fundos de plano (v3): massas claro/escuro que invertem entre planos ---
// dossel de sombra p/ o close dos focinhos: painel escuro + copas por cima
const canopy = new THREE.Group(); scene.add(canopy);
{
  const panel = mesh(new THREE.PlaneGeometry(20, 11), toon('#1e4636'),
    { parent: canopy, pos: [0, 1.8, -4.6], shadow: false, receive: false });
  panel.userData.noOutline = true;
  for (const [x, y, r, col] of [[-3.4, 4.6, 2.2, '#17382a'], [3.4, 4.6, 2.2, '#17382a'],
      [0, 5.4, 2.6, '#1c4030'], [-4.6, 2.2, 1.7, '#1c4030'], [4.6, 2.2, 1.7, '#1c4030'],
      [-1.8, 5.0, 1.6, '#26503c'], [1.9, 5.1, 1.5, '#26503c']]) {
    const blob = mesh(new THREE.SphereGeometry(r, 16, 10), toon(col),
      { parent: canopy, pos: [x, y, -4.2], scale: [1.3, 0.62, 0.7], shadow: false });
    blob.userData.noOutline = true;
  }
  canopy.visible = false;
}
// split de comparacao V/U: metade escura (crocodilo) x metade clara (jacare)
const splitBg = new THREE.Group(); scene.add(splitBg);
{
  const left = mesh(new THREE.PlaneGeometry(9, 12), toon('#23483c'),
    { parent: splitBg, pos: [-4.5, 1.9, -5.5], shadow: false, receive: false });
  left.userData.noOutline = true;
  const right = mesh(new THREE.PlaneGeometry(9, 12), toon('#f2e8c8'),
    { parent: splitBg, pos: [4.5, 1.9, -5.5], shadow: false, receive: false });
  right.userData.noOutline = true;
  for (const [x, y, r, col] of [[-3.6, 5.2, 1.9, '#17382a'], [3.8, 5.3, 1.8, '#d8c898'],
      [-4.4, 3.4, 1.3, '#1c4030'], [4.5, 3.2, 1.25, '#e2d4a8']]) {
    const blob = mesh(new THREE.SphereGeometry(r, 16, 10), toon(col),
      { parent: splitBg, pos: [x, y, -5.1], scale: [1.3, 0.6, 0.7], shadow: false });
    blob.userData.noOutline = true;
  }
  splitBg.visible = false;
}
// disco dourado do recorde (halo atras do crocodilo, S8a)
const goldenDisc = new THREE.Group(); scene.add(goldenDisc);
{
  const disc = mesh(new THREE.CircleGeometry(2.45, 36),
    new THREE.MeshBasicMaterial({ color: '#ffe98a' }),
    { parent: goldenDisc, pos: [0, 0, 0], shadow: false, receive: false });
  disc.userData.noOutline = true;
  const ring = mesh(new THREE.TorusGeometry(2.45, 0.09, 8, 40), toon('#ffb52a'),
    { parent: goldenDisc, pos: [0, 0, 0.05], shadow: false });
  ring.userData.noOutline = true;
  goldenDisc.position.set(-1.6, 0.9, -6);
  goldenDisc.visible = false;
}

// ------------------------------------------------ crocodiliano articulado
function makeCroc(o) {
  // o: skin, pale, dark, snoutR (raio), snoutLen, snoutZ (largura), pointed (V)
  const g = new THREE.Group(); scene.add(g);
  const skin = toon(o.skin), pale = toon(o.pale), dark = toon(o.dark);
  const body = new THREE.Group(); g.add(body);
  // tronco baixo e comprido, barriga clara colada embaixo
  mesh(new THREE.CapsuleGeometry(0.43, 0.92, 6, 18), skin, { parent: body, pos: [0, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 0.88, 0.92], outlineW: 0.02 });
  mesh(new THREE.CapsuleGeometry(0.36, 0.80, 6, 16), pale, { parent: body, pos: [0.04, -0.20, 0.06], rot: [0, 0, Math.PI / 2], scale: [1, 0.8, 0.8], shadow: false });
  // fileiras de escudos no dorso (presas ao tronco, acompanham a respiração)
  for (let i = 0; i < 6; i++) {
    const x = -0.72 + i * 0.27;
    for (const side of [1, -1]) {
      const sc = mesh(new THREE.ConeGeometry(0.085, 0.17, 6), dark,
        { parent: body, pos: [x, 0.40 - Math.abs(i - 2.5) * 0.018, side * 0.17], scale: [1.15, 1, 0.7], shadow: false });
      sc.userData.noOutline = true;
    }
  }
  // manchas laterais assentadas na pele
  for (const [x, y, z] of [[-0.55, 0.16, 0.36], [-0.15, 0.24, 0.34], [0.28, 0.18, 0.36], [-0.35, -0.08, 0.40], [0.10, -0.04, 0.41]]) {
    const s = mesh(new THREE.SphereGeometry(0.075, 8, 6), dark, { parent: body, pos: [x, y, z], scale: [1.2, 1, 0.35], shadow: false });
    s.userData.noOutline = true;
  }
  // pescoço grosso + cabeça presos ao tronco
  mesh(new THREE.CapsuleGeometry(0.30, 0.34, 5, 14), skin, { parent: body, pos: [0.78, 0.08, 0], rot: [0, 0, Math.PI / 2 - 0.18], outlineW: 0.018 });
  const head = new THREE.Group(); head.position.set(1.02, 0.16, 0); body.add(head);
  mesh(new THREE.SphereGeometry(0.37, 20, 14), skin, { parent: head, scale: [1.12, 0.74, 0.98], outlineW: 0.02 });
  // focinho superior: fino e pontudo (crocodilo, V) x largo e redondo (jacaré, U)
  mesh(new THREE.CapsuleGeometry(o.snoutR, o.snoutLen, 5, 14), skin,
    { parent: head, pos: [0.34 + o.snoutLen * 0.30, -0.06, 0.01], rot: [0, 0, Math.PI / 2], scale: [1, 0.72, o.snoutZ], outlineW: 0.016 });
  if (o.pointed) {
    const tip = mesh(new THREE.ConeGeometry(o.snoutR * 0.92, 0.34, 12), skin,
      { parent: head, pos: [0.62 + o.snoutLen * 0.62, -0.06, 0.01], rot: [0, 0, -Math.PI / 2], scale: [1, 1, o.snoutZ], outlineW: 0.014 });
    tip.scale.y = 1; tip.scale.x = 0.72;
  }
  const noseX = o.pointed ? 0.80 + o.snoutLen * 0.62 : 0.58 + o.snoutLen * 0.62;
  for (const side of [1, -1]) {
    const n = mesh(new THREE.SphereGeometry(0.038, 8, 6), dark, { parent: head, pos: [noseX, 0.045, side * o.snoutR * 0.55], shadow: false });
    n.userData.noOutline = true;
    // olhos em relevo no topo da cabeça, assentados, com sobrancelha de competição
    mesh(new THREE.SphereGeometry(0.13, 12, 10), skin, { parent: head, pos: [0.22, 0.24, side * 0.23], scale: [1, 0.8, 1] });
    mesh(new THREE.SphereGeometry(0.085, 12, 10), toon('#ffffff'), { parent: head, pos: [0.26, 0.30, side * 0.25], shadow: false });
    const pupil = mesh(new THREE.SphereGeometry(0.042, 10, 8), dark, { parent: head, pos: [0.30, 0.31, side * 0.30], shadow: false });
    pupil.userData.noOutline = true;
    const brow = mesh(new THREE.CapsuleGeometry(0.03, 0.15, 4, 8), dark, { parent: head, pos: [0.28, 0.42, side * 0.26], rot: [0, 0, Math.PI / 2 - 0.45], shadow: false });
    brow.userData.noOutline = true;
    // aba de ouvido atrás do olho
    const ear = mesh(new THREE.SphereGeometry(0.09, 10, 8), dark, { parent: head, pos: [-0.08, 0.20, side * 0.30], scale: [1, 0.85, 0.4], shadow: false });
    ear.userData.noOutline = true;
  }
  // mandíbula inferior com dobradiça na bochecha (raiz na cabeça)
  const jaw = new THREE.Group(); jaw.position.set(-0.02, -0.20, 0.01); head.add(jaw);
  mesh(new THREE.CapsuleGeometry(o.snoutR * 0.82, o.snoutLen + 0.06, 5, 12), pale,
    { parent: jaw, pos: [0.34 + o.snoutLen * 0.30, -0.03, 0], rot: [0, 0, Math.PI / 2], scale: [1, 0.66, o.snoutZ * 0.92], outlineW: 0.014 });
  // dentes assentados nas duas mandíbulas, intercalados (superiores descem,
  // inferiores sobem); o 4º dente inferior grande é assinatura do crocodilo
  const toothM = toon('#ffffff');
  const toothXs = [0.30, 0.48, 0.66, 0.84].map((v) => v * (0.55 + o.snoutLen * 0.75));
  for (const side of [1, -1]) {
    toothXs.forEach((tx, i) => {
      const up = mesh(new THREE.ConeGeometry(0.042, 0.15 - i * 0.012, 7), toothM,
        { parent: head, pos: [tx, -0.20, side * o.snoutR * o.snoutZ * 0.88], rot: [0, 0, Math.PI], shadow: false });
      up.userData.noOutline = true;
      const big = o.pointed && i === 3;
      const lo = mesh(new THREE.ConeGeometry(big ? 0.055 : 0.038, big ? 0.24 : 0.12, 7), toothM,
        { parent: jaw, pos: [tx + 0.07, 0.055, side * o.snoutR * o.snoutZ * (big ? 1.02 : 0.82)], shadow: false });
      lo.userData.noOutline = true;
    });
  }
  // 4 patas curtas e abertas (postura de crocodiliano), 2 segmentos + pé com dedos;
  // sola ≈ 0,85 abaixo do centro do corpo (contato: y = chão + 0,85·s)
  const legs = [];
  for (const [hx, hz, front] of [[0.52, 0.34, 1], [0.52, -0.34, 1], [-0.56, 0.34, 0], [-0.56, -0.34, 0]]) {
    const hip = new THREE.Group(); hip.position.set(hx, -0.22, hz); body.add(hip);
    mesh(new THREE.CapsuleGeometry(front ? 0.13 : 0.165, 0.26, 5, 12), skin,
      { parent: hip, pos: [0, -0.20, (hz > 0 ? 1 : -1) * 0.10], rot: [(hz > 0 ? -1 : 1) * 0.5, 0, front ? -0.15 : 0.18], outlineW: 0.016 });
    const knee = new THREE.Group(); knee.position.set(0, -0.40, (hz > 0 ? 1 : -1) * 0.20); hip.add(knee);
    mesh(new THREE.CapsuleGeometry(0.095, 0.24, 5, 12), skin, { parent: knee, pos: [0, -0.17, 0], outlineW: 0.014 });
    mesh(new THREE.SphereGeometry(0.115, 10, 8), pale, { parent: knee, pos: [0.06, -0.36, 0], scale: [1.45, 0.55, 1.05] });
    for (const dz of [-0.07, 0, 0.07]) {
      const toe = mesh(new THREE.ConeGeometry(0.032, 0.13, 6), pale,
        { parent: knee, pos: [0.20, -0.38, dz], rot: [0, 0, -Math.PI / 2 + 0.25], shadow: false });
      toe.userData.noOutline = true;
    }
    legs.push({ hip, knee, front, side: hz > 0 ? 1 : -1 });
  }
  // cauda longa segmentada e afilada, raiz no quadril, escudos no topo
  const tail = [];
  let parent = body;
  for (let i = 0; i < 4; i++) {
    const seg = new THREE.Group(); seg.position.set(i === 0 ? -0.80 : -0.42, i === 0 ? 0.02 : 0, 0); parent.add(seg);
    const r = 0.30 - i * 0.055;
    mesh(new THREE.CapsuleGeometry(r, 0.30, 5, 12), skin,
      { parent: seg, pos: [-0.21, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 0.92, 0.78], outlineW: 0.016 });
    const sc = mesh(new THREE.ConeGeometry(0.09 - i * 0.012, 0.20 - i * 0.02, 6), dark,
      { parent: seg, pos: [-0.21, r * 0.95, 0], scale: [1.2, 1, 0.55], shadow: false });
    sc.userData.noOutline = true;
    tail.push(seg); parent = seg;
  }
  return { g, body, head, jaw, legs, tail };
}
const croc = makeCroc({ skin: '#5f7a3a', pale: '#d8dfa8', dark: '#2e4020', snoutR: 0.20, snoutLen: 0.58, snoutZ: 0.74, pointed: true });
croc.g.name = 'crocodilo';
const jac = makeCroc({ skin: '#46584a', pale: '#cfd4b8', dark: '#24302a', snoutR: 0.26, snoutLen: 0.44, snoutZ: 1.30, pointed: false });
jac.g.name = 'jacare';
// jacaré espelhado (scale.x negativo em poseCroc) p/ encarar o crocodilo

// barra-sensor da mordida (frame 1: prova entre os dois) em suporte de madeira
const sensor = new THREE.Group(); scene.add(sensor);
{
  mesh(new THREE.CylinderGeometry(0.07, 0.10, 1.5, 8), toon('#7a5636'), { parent: sensor, pos: [0, -0.75, 0] });
  mesh(new THREE.CapsuleGeometry(0.09, 0.85, 5, 12), toon('#9aa4ae'), { parent: sensor, pos: [0, 0.08, 0], rot: [0, 0, Math.PI / 2], outlineW: 0.016 });
  mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.10, 20), toon('#ffffff'), { parent: sensor, pos: [0, 0.52, 0.06], rot: [Math.PI / 2, 0, 0] });
  mesh(new THREE.TorusGeometry(0.30, 0.045, 8, 24), toon('#e85c3a'), { parent: sensor, pos: [0, 0.52, 0.12] });
}
const needle = mesh(new THREE.CapsuleGeometry(0.025, 0.20, 4, 8), toon('#c92e2e'),
  { parent: sensor, pos: [0, 0.52, 0.14], shadow: false });
needle.userData.noOutline = true;
// casco de tartaruga vazio sobre tronco (rodada do jacaré, sem gore)
const shell = new THREE.Group(); scene.add(shell);
const shellHalves = [];
{
  mesh(new THREE.CylinderGeometry(0.30, 0.34, 1.7, 12), toon('#7a5636'), { parent: shell, pos: [0, -0.42, -0.1], rot: [0, 0.3, Math.PI / 2] });
  for (const dir of [1, -1]) {
    const half = new THREE.Group(); shell.add(half);
    mesh(new THREE.SphereGeometry(0.52, 18, 12), toon('#8a6b3a'), { parent: half, pos: [dir * 0.13, 0, 0], scale: [0.68, 0.50, 1.0], outlineW: 0.018 });
    for (const [dx, dy, dz] of [[0.05, 0.26, 0.2], [0.16, 0.20, -0.22], [-0.08, 0.28, -0.05]]) {
      const spot = mesh(new THREE.SphereGeometry(0.14, 8, 6), toon('#5a4020'),
        { parent: half, pos: [dir * 0.13 + dx * dir, dy, dz], scale: [1, 0.45, 1], shadow: false });
      spot.userData.noOutline = true;
    }
    shellHalves.push(half);
  }
}
// troféu do veredito
const trophy = new THREE.Group(); scene.add(trophy);
{
  mesh(new THREE.CylinderGeometry(0.34, 0.20, 0.5, 14), toon('#ffd23a', { emissive: '#ffb52a', emissiveIntensity: 0.4 }), { parent: trophy, pos: [0, 0.25, 0] });
  mesh(new THREE.CylinderGeometry(0.09, 0.13, 0.28, 10), toon('#e8a81c'), { parent: trophy, pos: [0, -0.12, 0] });
  mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.10, 12), toon('#8a5a10'), { parent: trophy, pos: [0, -0.30, 0] });
  for (const side of [1, -1]) {
    const handle = mesh(new THREE.TorusGeometry(0.20, 0.05, 8, 16, Math.PI), toon('#ffd23a'),
      { parent: trophy, pos: [side * 0.34, 0.32, 0], rot: [0, 0, side > 0 ? -Math.PI / 2 : Math.PI / 2] });
    handle.userData.noOutline = true;
  }
}
const confetti = [];
{
  const cols = ['#ffe45c', '#ff8a5c', '#7ad0ff', '#b8f26b', '#ff7ab8'];
  for (let i = 0; i < 40; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.02),
      new THREE.MeshBasicMaterial({ color: cols[i % 5] }));
    b.userData = { x: -2.0 + (i % 10) * 0.36, off: (i * 0.37) % 1, z: -0.6 + (i % 4) * 0.45, spin: 2 + (i % 5) };
    b.visible = false; scene.add(b); confetti.push(b);
  }
}
function contactShadow() {
  const s = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24),
    new THREE.MeshBasicMaterial({ color: '#4a3a16', transparent: true, opacity: 0.34 }));
  s.rotation.x = -Math.PI / 2; s.position.y = groundY + 0.02; s.scale.set(1.55, 0.55, 1); scene.add(s);
  return s;
}
const crocShadow = contactShadow(), jacShadow = contactShadow();
outline(scene);
const post = makePost(renderer, W, H);
post.finalMat.uniforms.uSat.value = 1.16;

// ------------------------------------------------ coreografia (função pura de t)
// [t, x, y, escala, ângulo] — y = centro do corpo, patas no chão quando
// y = groundY + 0,85·escala. Ângulo ≈ 1,02 rad = corpo em 3/4 de frente um
// pro outro (focinho p/ o centro e p/ a câmera, cauda p/ fora e p/ trás):
// os DOIS inteiros e separados no vertical em todas as cenas. Close de um =
// ele cresce no SEU lado e o outro recua p/ o lado dele.
// QA 2027-01-02: hold keys = corte seco por fala (sem morph gradual entre
// microcenas, que fazia o jacaré crescer durante a abertura e roubava a
// cena do casco). Insere chave de espera 0,03s antes de cada troca.
const holdKeys = (keys) => keys.flatMap((k, i) =>
  i === 0 ? [k] : [[k[0] - 0.03, ...keys[i - 1].slice(1)], k]);
// [t, x, y, escala, angulo, z] por plano (v3); y = groundY + 0,85*escala
// (patas no chao). Posicao/escala/lado mudam a cada corte seco.
const CROC_KEYS = holdKeys([
  [0, -1.28, -0.598, 1.12, 1.02, 0.25], [2.10, -1.22, -0.547, 1.18, 1.12, 0.40],
  [4.20, -1.08, -0.887, 0.78, 0.90, -1.30], [6.90, -1.35, -0.768, 0.92, 1.00, -0.60],
  [9.61, -2.35, -0.955, 0.70, 0.90, -1.00], [12.35, -0.85, -0.462, 1.28, 0.80, 0.30],
  [15.15, -0.75, -0.547, 1.18, 0.85, 0.25], [18.07, -0.55, -0.403, 1.35, 0.90, 0.30],
  [19.70, -1.05, -0.462, 1.28, 0.95, 0.30], [21.31, -1.35, -0.462, 1.28, 1.05, 0.35],
  [23.40, -1.38, -0.683, 1.02, 0.90, 0.25], [25.50, -0.85, -0.428, 1.32, 0.95, 0.30],
  [27.20, -1.25, -0.581, 1.14, 1.00, 0.25], [28.85, -1.28, -0.564, 1.16, 1.02, 0.25],
  [31.00, -1.22, -0.445, 1.30, 1.00, 0.35], [33.029, -1.22, -0.445, 1.30, 1.00, 0.35],
]);
const JAC_KEYS = holdKeys([
  [0, 1.28, -0.598, 1.12, 1.02, 0.25], [2.10, 1.22, -0.547, 1.18, 1.12, 0.40],
  [4.20, 0.85, -0.462, 1.28, 0.80, 0.30], [6.90, 0.95, -0.598, 1.12, 0.95, 0.25],
  [9.61, 0.95, -0.343, 1.42, 0.85, 0.30], [12.35, 1.08, -0.887, 0.78, 0.90, -1.30],
  [15.15, 1.25, -0.743, 0.95, 0.95, -0.40], [18.07, 1.55, -0.828, 0.85, 0.95, -0.80],
  [19.70, 1.45, -0.768, 0.92, 0.98, -0.50], [21.31, 1.35, -0.462, 1.28, 1.05, 0.35],
  [23.40, 1.38, -0.683, 1.02, 0.90, 0.25], [25.50, 1.05, -0.802, 0.88, 0.95, -0.60],
  [27.20, 1.30, -0.683, 1.02, 0.98, -0.20], [28.85, 1.28, -0.564, 1.16, 1.02, 0.25],
  [31.00, 1.22, -0.445, 1.30, 1.00, 0.35], [33.029, 1.22, -0.445, 1.30, 1.00, 0.35],
]);
const at = (keys, t, i) => kf(keys.map(k => [k[0], k[i]]), t);
// 14 planos (v3): camera push/pan dentro do plano, corte seco entre planos.
// sky/ground/water mudam de LUMINANCIA (nao so tint); trees = indices das
// arvores de margem visiveis; sun = [x,y,z,escala] ou null; bayou/mangrove =
// deslocamento x do grupo ou null; bg = 'canopy'|'split'|'disc'|null;
// crab = [x,z] ou null.
const SHOTS = [
  { t0: 0, t1: 2.10, cam0: [0, 0.55, 11.6], cam1: [0, 0.45, 10.7], tgt0: [0, 0.05, 0], tgt1: [0, 0, 0], fov: [46, 46],
    sky: '#8fd8c8', ground: '#c9b078', water: null, trees: [0, 1, 2, 3], hills: true, clouds: true,
    sun: [-2.6, 3.1, -10, 1], bayou: null, mangrove: null, bg: null, crab: null },
  { t0: 2.10, t1: 4.20, cam0: [0, -0.10, 7.2], cam1: [0, -0.20, 6.3], tgt0: [0, -0.35, 0], tgt1: [0, -0.35, 0], fov: [48, 48],
    sky: '#1e4636', ground: '#7a8a5c', water: null, trees: [], hills: false, clouds: false,
    sun: null, bayou: null, mangrove: null, bg: 'canopy', crab: null },
  { t0: 4.20, t1: 6.90, cam0: [0.26, 0, 8.4], cam1: [0.05, -0.10, 7.6], tgt0: [0.45, -0.40, 0], tgt1: [0.35, -0.40, 0], fov: [48, 48],
    sky: '#2e5a48', ground: '#4c5e3a', water: '#1e4a3e', trees: [], hills: false, clouds: false,
    sun: null, bayou: -4.2, mangrove: null, bg: null, crab: null },
  { t0: 6.90, t1: 9.61, cam0: [-0.70, -0.80, 11.0], cam1: [-0.30, -0.65, 10.2], tgt0: [0.25, -0.10, 0], tgt1: [0.25, -0.10, 0], fov: [46, 46],
    sky: '#b8e0cc', ground: '#a8a878', water: '#7ad8c8', trees: [1], hills: true, clouds: true,
    sun: [3.2, 3.4, -10, 0.9], bayou: 2.6, mangrove: null, bg: null, crab: null },
  { t0: 9.61, t1: 12.35, cam0: [0.70, 0.80, 8.2], cam1: [0.55, 0.60, 7.4], tgt0: [0.45, -0.30, 0], tgt1: [0.45, -0.30, 0], fov: [47, 47],
    sky: '#5f9a80', ground: '#c2a878', water: null, trees: [1, 3], hills: false, clouds: false,
    sun: [-3.4, 2.2, -10, 0.95], bayou: 1.2, mangrove: null, bg: null, crab: null },
  { t0: 12.35, t1: 15.15, cam0: [-0.26, 0, 8.4], cam1: [-0.05, -0.10, 7.6], tgt0: [-0.45, -0.40, 0], tgt1: [-0.35, -0.40, 0], fov: [48, 48],
    sky: '#c8e8bc', ground: '#d8bc88', water: '#8ae0d0', trees: [], hills: false, clouds: false,
    sun: [3.6, 3.8, -10, 0.85], bayou: null, mangrove: -0.6, bg: null, crab: [0.95, 1.85] },
  { t0: 15.15, t1: 18.07, cam0: [-1.10, 2.60, 10.6], cam1: [-0.70, 2.30, 9.8], tgt0: [-0.20, -0.75, 0], tgt1: [-0.20, -0.75, 0], fov: [46, 46],
    sky: '#7ab89c', ground: '#8a9a68', water: '#6fc8b2', trees: [], hills: false, clouds: true,
    sun: null, bayou: null, mangrove: 0.4, bg: null, crab: [-2.35, 1.85] },
  { t0: 18.07, t1: 19.70, cam0: [-0.50, 0.30, 8.6], cam1: [-0.35, 0.20, 7.9], tgt0: [-0.35, -0.35, 0], tgt1: [-0.35, -0.35, 0], fov: [47, 47],
    sky: '#2a4a42', ground: '#3c4a34', water: null, trees: [], hills: false, clouds: false,
    sun: null, bayou: null, mangrove: null, bg: 'disc', crab: null },
  { t0: 19.70, t1: 21.31, cam0: [-0.45, 0.55, 11.4], cam1: [-0.30, 0.45, 10.6], tgt0: [-0.25, -0.05, 0], tgt1: [-0.25, -0.05, 0], fov: [45, 45],
    sky: '#ffe2a0', ground: '#6b5638', water: null, trees: [0], hills: true, clouds: false,
    sun: [-2.2, 1.6, -9, 1.5], bayou: null, mangrove: null, bg: null, crab: [1.50, 1.85] },
  { t0: 21.31, t1: 23.40, cam0: [0, 0.25, 8.0], cam1: [0, 0.15, 7.3], tgt0: [0, -0.30, 0], tgt1: [0, -0.30, 0], fov: [47, 47],
    sky: '#8aa88e', ground: '#8a9a72', water: null, trees: [], hills: false, clouds: false,
    sun: null, bayou: null, mangrove: null, bg: 'split', crab: null },
  { t0: 23.40, t1: 25.50, cam0: [0, 1.60, 12.4], cam1: [0, 1.40, 11.6], tgt0: [0, -0.10, 0], tgt1: [0, -0.10, 0], fov: [44, 44],
    sky: '#aebfe0', ground: '#4a6b4a', water: null, trees: [0, 1, 2, 3], hills: true, clouds: true,
    sun: null, bayou: null, mangrove: null, bg: null, crab: null },
  { t0: 25.50, t1: 27.20, cam0: [-0.65, 0.75, 9.0], cam1: [-0.50, 0.60, 8.2], tgt0: [-0.35, -0.25, 0], tgt1: [-0.35, -0.25, 0], fov: [46, 46],
    sky: '#f2d894', ground: '#54452e', water: null, trees: [1, 3], hills: false, clouds: false,
    sun: [-3.0, 3.6, -10, 1.1], bayou: null, mangrove: null, bg: null, crab: [-1.55, 0.90] },
  { t0: 27.20, t1: 28.85, cam0: [0.55, 0.95, 11.0], cam1: [0.40, 0.85, 10.3], tgt0: [0.10, -0.15, 0], tgt1: [0.10, -0.15, 0], fov: [46, 46],
    sky: '#92c8b2', ground: '#7d8a5e', water: null, trees: [0, 2], hills: true, clouds: true,
    sun: [3.4, 3.2, -10, 0.9], bayou: null, mangrove: null, bg: null, crab: [1.80, 1.85] },
  { t0: 28.85, t1: 31.00, cam0: [0, 0.80, 11.2], cam1: [0, 0.70, 10.5], tgt0: [0, -0.05, 0], tgt1: [0, -0.05, 0], fov: [45, 45],
    sky: '#2c3a5c', ground: '#e0c898', water: null, trees: [0, 1, 2, 3], hills: true, clouds: false,
    sun: [3.8, 2.6, -10, 0.75], bayou: null, mangrove: null, bg: null, crab: [-1.85, 1.85] },
  { t0: 31.00, t1: 33.029, cam0: [0, 0.15, 8.4], cam1: [0, 0.05, 7.6], tgt0: [0, -0.35, 0], tgt1: [0, -0.35, 0], fov: [47, 47],
    sky: '#5f9a7c', ground: '#9aa878', water: '#82d8c2', trees: [], hills: false, clouds: false,
    sun: null, bayou: null, mangrove: null, bg: null, crab: [-1.05, 0.90] },
];
function shotAt(t) {
  let i = 0; while (i < SHOTS.length - 1 && t >= SHOTS[i + 1].t0) i++;
  return { shot: SHOTS[i], idx: i };
}
const setMatColor = (m, hex) => {
  const c = new THREE.Color(hex);
  if (m.color) m.color.copy(c);
  if (m.uniforms && m.uniforms.uColor) m.uniforms.uColor.value.copy(c);
};
let dressedIdx = -1;
function applyShot(t) {
  const { shot, idx } = shotAt(t);
  if (idx === dressedIdx) return shot;
  dressedIdx = idx;
  const c = new THREE.Color(shot.sky);
  scene.background.copy(c); scene.fog.color.copy(c);
  for (const m of skyMats) setMatColor(m, shot.sky);
  for (const m of groundMats) setMatColor(m, shot.ground);
  if (shot.water) {
    setRefs.water.visible = true;
    setRefs.water.position.y = groundY + 0.014; // margem: agua na frente
    setMatColor(setRefs.waterMat, shot.water);
  } else setRefs.water.visible = false;
  marginTrees.forEach((g, i) => { g.visible = shot.trees.includes(i); });
  for (const h of setRefs.hills) h.visible = shot.hills;
  for (const cl of clouds) cl.visible = shot.clouds;
  if (shot.sun) {
    setRefs.sunBall.visible = true; setRefs.halo.visible = true;
    setRefs.sunBall.position.set(shot.sun[0], shot.sun[1], shot.sun[2]);
    setRefs.sunBall.scale.setScalar(shot.sun[3]);
    setRefs.halo.position.set(shot.sun[0], shot.sun[1], shot.sun[2] - 0.4);
    setRefs.halo.scale.setScalar(shot.sun[3]);
  } else { setRefs.sunBall.visible = false; setRefs.halo.visible = false; }
  bayou.visible = shot.bayou !== null;
  if (shot.bayou !== null) bayou.position.x = shot.bayou;
  mangrove.visible = shot.mangrove !== null;
  if (shot.mangrove !== null) mangrove.position.x = shot.mangrove;
  canopy.visible = shot.bg === 'canopy';
  splitBg.visible = shot.bg === 'split';
  goldenDisc.visible = shot.bg === 'disc';
  return shot;
}
function poseCroc(q, keys, t, opt) {
  const x = at(keys, t, 1), y = at(keys, t, 2), s = at(keys, t, 3), ry = at(keys, t, 4);
  const bounce = Math.abs(Math.sin(t * opt.bounceHz + opt.phase)) * opt.bounceAmp;
  const z = at(keys, t, 5);
  q.g.position.set(x + (opt.lunge || 0), y + bounce, z);
  // crocodilo (sem espelho): rotation.y = -ângulo → focinho p/ direita e p/
  // câmera. jacaré (espelhado scale.x<0): rotation.y = +ângulo → focinho p/
  // esquerda e p/ câmera, lado das manchas visível.
  const mirror = q === jac ? -1 : 1;
  q.g.scale.set(mirror * s, s, s);
  q.g.rotation.y = ry * (mirror < 0 ? 1 : -1);
  q.body.rotation.z = Math.sin(t * 1.8 + opt.phase) * 0.022 + (opt.lean || 0);
  q.body.scale.y = 1 + Math.sin(t * 2.4 + opt.phase) * 0.018; // respiração
  // patas: passinhos de competição no lugar, contato com o chão
  const trot = opt.trot;
  for (const leg of q.legs) {
    const ph = t * 6 + opt.phase + (leg.front ? 0 : Math.PI) + (leg.side < 0 ? Math.PI : 0);
    leg.hip.rotation.z = Math.sin(ph) * 0.34 * trot + (leg.front ? 0.04 : -0.04) * (1 - trot);
    leg.knee.rotation.z = (Math.sin(ph - 1.0) * 0.38 - 0.12) * trot - 0.04 * (1 - trot);
  }
  q.tail.forEach((seg, i) => {
    seg.rotation.y = Math.sin(t * 2.6 + opt.phase - i * 0.85) * (0.16 + i * 0.05);
    seg.rotation.z = 0.04 + Math.sin(t * 2.2 + opt.phase - i * 0.7) * 0.05;
  });
  q.head.rotation.z = (opt.headTilt || 0) + Math.sin(t * 2.2 + opt.phase) * 0.04;
  // mandíbula: abre e fecha na mordida (dobradiça), abertura LIMITADA
  q.jaw.rotation.z = -clamp(opt.jawOpen || 0, 0, 0.42);
  return { x, s, angle: ry, z };
}
function shotCam(t) {
  const { shot } = shotAt(t);
  const u0 = clamp((t - shot.t0) / Math.max(0.001, shot.t1 - shot.t0), 0, 1);
  const u = u0 * u0 * (3 - 2 * u0); // push/pan suave dentro do plano
  const lerp3 = (a, b) => [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * u);
  const pos = lerp3(shot.cam0, shot.cam1);
  pos[0] += Math.sin(t * 0.9) * 0.05; pos[1] += Math.sin(t * 1.3) * 0.035;
  return { pos, tgt: lerp3(shot.tgt0, shot.tgt1),
           fov: shot.fov[0] + (shot.fov[1] - shot.fov[0]) * u };
}

// ------------------------------------------------ overlay: placar/medidor/checklist
function scoreAt(t) {
  // rodadas: medidor do jacaré (jac), medidor do crocodilo (empata),
  // recorde (croc). Casco e focinho são prova/identificação, sem ponto novo.
  if (t < 8.9) return [0, 0];
  if (t < 17.3) return [0, 1];
  if (t < 20.5) return [1, 1];
  return [2, 1];
}
function meterAt(t) {
  if (t >= T.l2[0] && t < T.l3[0]) {
    const u = sstep(5.6, 8.8, t); return ['JACARÉ', Math.round(9452 * Math.min(1, easeOut(u))), '#d8f2e2', '1'];
  }
  if (t >= T.l4[0] && t < T.l5[0]) {
    const u = sstep(13.8, 17.2, t); return ['CROCODILO', Math.round(16414 * Math.min(1, easeOut(u))), '#ffe45c', '2'];
  }
  return null;
}
const fmtN = (n) => n.toLocaleString('pt-BR');
function pillText(txt, cx, cy, size, fg, bg, scale = 1) {
  octx.save(); octx.translate(cx, cy); octx.scale(scale, scale);
  octx.font = `900 ${size}px "DejaVu Sans", sans-serif`;
  let w = octx.measureText(txt).width + size * 1.1; const h = size * 1.55;
  if (w > 920) { const k = 920 / w; octx.scale(k, k); w = 920; }
  octx.fillStyle = bg;
  octx.beginPath(); octx.roundRect(-w / 2, -h / 2, w, h, h / 2); octx.fill();
  octx.fillStyle = fg; octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.fillText(txt, 0, size * 0.04);
  octx.restore();
}
function bigText(txt, cx, cy, size, fill) {
  octx.save();
  octx.font = `900 ${size}px "DejaVu Sans", sans-serif`;
  const tw = octx.measureText(txt).width; // QA: título tocava as bordas
  if (tw > 920) { size = Math.floor(size * 920 / tw); octx.font = `900 ${size}px "DejaVu Sans", sans-serif`; }
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.lineWidth = size * 0.14; octx.strokeStyle = 'rgba(18,52,38,0.92)'; octx.lineJoin = 'round';
  octx.strokeText(txt, cx, cy);
  octx.fillStyle = fill; octx.fillText(txt, cx, cy);
  octx.restore();
}
function badge(num, cx, cy) {
  octx.save();
  octx.fillStyle = '#e85c3a'; octx.beginPath(); octx.arc(cx, cy, 52, 0, Math.PI * 2); octx.fill();
  octx.lineWidth = 7; octx.strokeStyle = '#ffffff'; octx.stroke();
  octx.fillStyle = '#ffffff'; octx.font = '900 62px "DejaVu Sans", sans-serif';
  octx.textAlign = 'center'; octx.textBaseline = 'middle'; octx.fillText(num, cx, cy + 3);
  octx.restore();
}
function checklist(t) {
  // painel fotografável do veredito (l7-l8), no topo, sem cobrir a legenda
  const pop = 1 + pulse(t, T.l7[0] + 0.15, 0.55) * 0.045;
  octx.save(); octx.translate(W / 2, 415); octx.scale(pop, pop); octx.translate(-W / 2, -415);
  octx.fillStyle = 'rgba(16,58,42,0.93)';
  octx.beginPath(); octx.roundRect(70, 252, 940, 326, 36); octx.fill();
  octx.lineWidth = 6; octx.strokeStyle = '#ffe45c'; octx.stroke();
  octx.textAlign = 'left'; octx.textBaseline = 'middle';
  const rows = [
    ['✓ JACARÉ-AMERICANO', '9.452 N', '#d8f2e2'],
    ['✓ CROCODILO-ÁGUA-SALGADA', '16.414 N', '#ffe45c'],
    ['✓ MAIOR MORDIDA MEDIDA', 'ANIMAL VIVO', '#ffffff'],
  ];
  rows.forEach(([a, b, col], i) => {
    const y = 322 + i * 94;
    // QA: rótulo+valor sobrepunham (SALGADA/16.414, MEDIDA/ANIMAL VIVO);
    // fonte encolhe até caber nos 856px úteis com folga de 36px
    let fs = 45;
    octx.font = `900 ${fs}px "DejaVu Sans", sans-serif`;
    const need = octx.measureText(a).width + octx.measureText(b).width + 36;
    if (need > 856) { fs = Math.floor(fs * 856 / need); octx.font = `900 ${fs}px "DejaVu Sans", sans-serif`; }
    octx.fillStyle = col;
    octx.fillText(a, 112, y);
    octx.textAlign = 'right'; octx.fillText(b, 968, y); octx.textAlign = 'left';
  });
  octx.restore();
}
function drawOverlay(t) {
  octx.clearRect(0, 0, W, H);
  if (t < 4.1) {
    bigText('CROCODILO vs JACARÉ', W / 2, 400, 84, '#ffffff');
    bigText('quem morde mais forte?', W / 2, 508, 58, '#ffe45c');
    pillText('16.414 N ?!', W / 2, 648, 76, '#123a26', '#ffe45c', 1 + pulse(t, 0.5, 0.8) * 0.10);
  }
  const m = meterAt(t);
  if (m) {
    const pop = 1 + pulse(t, m[3] === '1' ? 8.8 : 17.2, 0.5) * 0.16;
    pillText(`${m[0]}  ${fmtN(m[1])} N`, W / 2, 1280, 64, '#123a26', m[2], pop);
    badge(m[3], 118, 1120);
  }
  if (t >= T.l3[0] && t < T.l4[0]) pillText('ESMAGA ATÉ CASCO!', W / 2, 1280, 58, '#ffffff', 'rgba(18,72,52,0.94)');
  if (t >= T.l5[0] && t < T.l6[0]) pillText('RECORDE ANIMAL VIVO!', W / 2, 1280, 58, '#123a26', '#ffe45c', 1 + pulse(t, 20.4, 0.6) * 0.12);
  if (t >= T.l6[0] && t < T.l7[0]) {
    const vuClose = t < 23.40; // letras coladas nas cabecas de cada plano
    bigText('V', vuClose ? 400 : 390, vuClose ? 625 : 800, 140, '#ffe45c');
    bigText('U', vuClose ? 680 : 690, vuClose ? 625 : 800, 140, '#d8f2e2');
    pillText('FINO = CROCODILO · LARGO = JACARÉ', W / 2, 1280, 50, '#ffffff', 'rgba(18,72,52,0.94)');
  }
  if (t >= T.l7[0]) checklist(t);
  // placar de madeira no terço inferior, acima da legenda
  const [sc, sj] = scoreAt(t);
  const popS = 1 + pulse(t, 8.9, 0.5) * 0.1 + pulse(t, 17.3, 0.5) * 0.1 + pulse(t, 20.5, 0.6) * 0.14;
  pillText(`CROCODILO ${sc} × ${sj} JACARÉ`, W / 2, 1400, 56, '#ffffff', 'rgba(62,42,18,0.94)', popS);
  if (t > T.l8[0] + 0.6) {
    pillText('COMENTA UMA PALAVRA!', W / 2, 1520, 54, '#123a26', '#ffe45c', 1 + Math.sin(t * 4) * 0.02);
  }
}

const _headW = new THREE.Vector3();
function draw(t) {
  const shot = applyShot(t);
  // mordidas sincronizadas às falas (abertura contida, ver poseCroc)
  const jacChomp = (t > 5.4 && t < 12.0) ? (0.5 + 0.5 * Math.sin(t * 8.5)) * 0.40
    : 0.10 + pulse(t, 1.6, 0.7) * 0.26 + pulse(t, 29.6, 0.8) * 0.20;
  const crocChomp = (t > 13.6 && t < 21.0) ? (0.5 + 0.5 * Math.sin(t * 8)) * 0.40
    : 0.10 + pulse(t, 0.6, 0.7) * 0.26 + pulse(t, 26.2, 0.8) * 0.22;
  const snoutUp = sstep(21.6, 22.3, t) * (1 - sstep(24.9, 25.4, t));
  const cp = poseCroc(croc, CROC_KEYS, t, {
    phase: 0, bounceHz: 2.8, bounceAmp: 0.028, trot: 0.55,
    jawOpen: crocChomp, headTilt: snoutUp * 0.30 + pulse(t, 18.6, 1.6) * 0.16,
    lean: pulse(t, 0.5, 1.2) * 0.06,
  });
  const jp = poseCroc(jac, JAC_KEYS, t, {
    phase: 2.1, bounceHz: 3.0, bounceAmp: 0.028, trot: 0.55,
    jawOpen: jacChomp, headTilt: snoutUp * 0.30 + pulse(t, 10.0, 1.4) * 0.12,
    lean: pulse(t, 1.5, 1.2) * 0.06,
  });
  crocShadow.position.set(cp.x, groundY + 0.02, cp.z + 0.10);
  crocShadow.scale.set(1.55 * cp.s, 0.55 * cp.s, 1);
  jacShadow.position.set(jp.x, groundY + 0.02, jp.z + 0.10);
  jacShadow.scale.set(1.55 * jp.s, 0.55 * jp.s, 1);
  // props por plano (bayou/mangrove/fundos em applyShot); caranguejo
  // posicionado dentro do quadro de cada plano (QA: encostava na borda)
  crab.visible = shot.crab !== null;
  if (shot.crab) crab.position.set(shot.crab[0] + Math.sin(t * 1.7) * 0.15,
    groundY + 0.16 + Math.abs(Math.sin(t * 7)) * 0.03, shot.crab[1]);
  crab.rotation.y = Math.cos(t * 1.7) * 0.5;
  // sensor só no frame 1 (prova entre os dois), agulha tremendo no número
  sensor.visible = t < T.l2[0];
  const sensorClose = t >= 2.10; // close dos focinhos: sensor maior/perto
  sensor.position.set(0, groundY + 1.02, sensorClose ? 1.35 : 1.05);
  sensor.scale.setScalar(sensorClose ? 1.30 : 1);
  needle.rotation.z = -0.9 + pulse(t, 0.6, 1.4) * 1.5 + Math.sin(t * 9) * 0.05;
  // casco: descansando no tronco; na rodada do jacaré ele morde a borda e o
  // casco racha em duas metades que caem na margem (sem gore)
  shell.visible = t >= T.l3[0] - 0.4 && t < T.l4[0];
  if (shell.visible) {
    scene.updateMatrixWorld(true);
    jac.head.getWorldPosition(_headW);
    const mouthX = _headW.x - Math.cos(jp.angle) * 0.72 * jp.s;
    const mouthY = _headW.y - 0.24 * jp.s;
    const mouthZ = _headW.z + Math.sin(jp.angle) * 0.72 * jp.s + 0.10;
    const k = sstep(9.9, 10.5, t);
    shell.position.set(lerp(0.55, mouthX + 0.28, k), lerp(groundY + 0.72, mouthY, k), lerp(1.15, mouthZ, k));
    shell.rotation.set(0, lerp(0.25, -0.35, k), lerp(0.05, -0.12, k));
    const crack = sstep(11.15, 11.55, t);
    const fall = sstep(11.35, 12.05, t);
    shellHalves[0].position.set(crack * 0.42, crack * 0.16 - fall * 1.15, crack * 0.18);
    shellHalves[0].rotation.z = crack * 1.15; shellHalves[0].rotation.x = crack * 0.5;
    shellHalves[1].position.set(-crack * 0.42, crack * 0.10 - fall * 1.25, -crack * 0.12);
    shellHalves[1].rotation.z = -crack * 1.3; shellHalves[1].rotation.x = -crack * 0.4;
  }
  // troféu desce JUNTO AO CROCODILO vencedor no veredito e fica no voto
  const trK = sstep(26.0, 27.2, t);
  trophy.visible = trK > 0.02;
  trophy.position.set(cp.x + 0.55 * cp.s, lerp(2.4, groundY + 0.42, easeOut(trK)) + Math.sin(t * 2.6) * 0.04, 1.15);
  trophy.rotation.y = Math.sin(t * 1.8) * 0.35;
  confetti.forEach((b) => {
    b.visible = t > 26.4 || (t > 20.5 && t < T.l6[0]);
    if (!b.visible) return;
    const t0 = t > 26.4 ? 26.4 : 20.5;
    const u = (b.userData.off + (t - t0) * 0.20) % 1;
    b.position.set(b.userData.x + Math.sin(t * 2 + b.userData.off * 9) * 0.15, 2.6 - u * 4.4, b.userData.z);
    b.rotation.set(t * b.userData.spin, t * b.userData.spin * 0.7, 0);
  });
  for (const s of swayers) s.pivot.rotation.z = Math.sin(t * 1.9 + s.phase) * 0.13;
  for (const c of clouds) {
    const span = 13;
    c.position.set(-6.5 + ((c.userData.x + 6.5 + t * c.userData.sp) % span), c.userData.y, c.userData.z);
  }
  dragonflies.forEach((g) => { g.visible = false; // QA: cápsulas liam como artefato
    if (false) {
    const u = (g.userData.off + t * 0.045) % 1;
    g.position.set(-4.5 + u * 9, g.userData.y + Math.sin(t * 3.1 + g.userData.off * 14) * 0.16, g.userData.z);
    g.rotation.y = Math.sin(t * 2 + g.userData.off * 9) * 0.4;
    }
  });
  ripples.forEach((r) => {
    const u = (r.userData.off + t * 0.16) % 1;
    const sc = 0.6 + u * 1.7; r.scale.set(sc, sc, 1);
    r.material.opacity = 0.5 * (1 - u);
  });
  const c = (window.CAM_OVERRIDE && window.CAM_OVERRIDE(t)) || shotCam(t);
  camera.fov = c.fov; camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
  camera.lookAt(c.tgt[0], c.tgt[1], c.tgt[2]); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  const pc = post.common;
  pc.uFocus.value = Math.hypot(c.pos[0] - c.tgt[0], c.pos[1] - c.tgt[1], c.pos[2] - c.tgt[2]);
  pc.uRange.value = 1.6; pc.uK.value = 7; pc.uTilt.value = 0;
  post.render(scene, camera, t);
  drawOverlay(t);
}
renderer.compile(scene, camera);
window.seek = async (t) => {
  draw(clamp(+t, 0, window.DUR));
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__state = { croc, jac, camera, shotCam };
