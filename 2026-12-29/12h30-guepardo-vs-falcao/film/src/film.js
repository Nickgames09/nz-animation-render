// NZ animações — 2026-12-29 12h30: "Guepardo vs Falcão: quem é mais rápido?"
// X_VS_Y, toonshorts roundfolk (sannatkrdev-art/toonshorts-skill, MIT, commit
// 7d6d0cf9154a4eb5a5037a30d80e40e0e0557886). Só film.js/film.html são nossos.
// Identidade NZ: savana/penhasco próprios, guepardo e falcão-peregrino originais
// grandes em quadro, velocímetro km/h subindo (sem barra de progresso no topo).
// DUR = soma real da Voz C (voz/timings.json). Tudo função pura de t.
import * as THREE from 'three';
import { clamp, lerp, sstep, easeOut, track, outline, toon, mesh } from './util.js';
import { makePost } from './post.js';

const W = 1080, H = 1920;
window.DUR = 27.694;
export const T = {
  l1: [0.12, 3.189], l2: [3.329, 7.088], l3: [7.228, 10.369], l4: [10.509, 13.433],
  l5: [13.573, 16.496], l6: [16.636, 19.632], l7: [19.772, 24.004], l8: [24.144, 26.994],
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
scene.background = new THREE.Color('#8fd8f2');
scene.fog = new THREE.Fog('#aee3f5', 18, 46);
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 200);
const SUN_DIR = new THREE.Vector3(-0.4, 0.85, 0.45).normalize();
scene.add(new THREE.HemisphereLight('#fff6d8', '#8a6a3a', 1.7));
const sun = new THREE.DirectionalLight('#fff3d0', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 1; c.far = 60; }
sun.target.position.set(0, -1, 0); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 30);
scene.add(sun, sun.target);

// ------------------------------------------------ cenário: savana + penhasco NZ
const groundY = -2.35;
{
  const ground = mesh(new THREE.CircleGeometry(18, 40), toon('#e8c26a'), { parent: scene, pos: [0, groundY, -2], rot: [-Math.PI / 2, 0, 0], shadow: false });
  ground.userData.noOutline = true;
  const back = mesh(new THREE.PlaneGeometry(70, 34), toon('#8fd8f2'), { parent: scene, pos: [0, 5, -15], shadow: false, receive: false });
  back.userData.noOutline = true;
  // sol com halo
  const sunBall = mesh(new THREE.SphereGeometry(0.85, 20, 14), toon('#ffd23a', { emissive: '#ffb52a', emissiveIntensity: 0.9 }),
    { parent: scene, pos: [-3.6, 4.6, -9], shadow: false });
  sunBall.userData.noOutline = true;
  // colinas distantes
  for (const [x, s, col] of [[-5.5, 3.2, '#c9a24e'], [0.5, 2.4, '#d9b45c'], [5.8, 3.6, '#c9a24e']]) {
    const hill = mesh(new THREE.SphereGeometry(s, 18, 12), toon(col), { parent: scene, pos: [x, groundY - s * 0.55, -8.5], scale: [1.3, 0.62, 1], shadow: false });
    hill.userData.noOutline = true;
  }
}
function acacia(x, z, s) {
  const g = new THREE.Group(); g.position.set(x, groundY, z); g.scale.setScalar(s); scene.add(g);
  const trunkM = toon('#7a4a26');
  mesh(new THREE.CylinderGeometry(0.09, 0.16, 1.7, 8), trunkM, { parent: g, pos: [0, 0.85, 0], rot: [0, 0, 0.14] });
  mesh(new THREE.CylinderGeometry(0.06, 0.10, 1.1, 8), trunkM, { parent: g, pos: [0.42, 1.85, 0], rot: [0, 0, -0.65] });
  mesh(new THREE.CylinderGeometry(0.06, 0.10, 1.0, 8), trunkM, { parent: g, pos: [-0.38, 1.8, 0.1], rot: [0, 0, 0.7] });
  for (const [dx, dy, r] of [[0, 2.45, 1.25], [0.85, 2.25, 0.85], [-0.8, 2.3, 0.8]]) {
    const top = mesh(new THREE.SphereGeometry(r, 16, 10), toon('#4d9e4d'), { parent: g, pos: [dx, dy, 0], scale: [1.25, 0.38, 1] });
    top.userData.noOutline = true;
  }
  return g;
}
acacia(-3.4, -3.2, 1.25); acacia(3.7, -4.2, 1.5); acacia(-3.7, 1.6, 0.62); acacia(3.9, 1.8, 0.55);
// penhasco à direita (poleiro do falcão / mergulho)
const cliff = new THREE.Group(); cliff.position.set(4.35, groundY, -3.4); cliff.scale.setScalar(0.85); scene.add(cliff);
for (const [x, y, s, col] of [[0, 1.1, 1.5, '#b08968'], [0.35, 2.2, 1.25, '#a67c5c'], [0.1, 3.25, 1.0, '#b08968'], [-0.25, 4.05, 0.72, '#c09a76']]) {
  mesh(new THREE.SphereGeometry(s, 14, 10), toon(col), { parent: cliff, pos: [x, y, 0], scale: [1, 0.85, 0.85] });
}
for (const [x, z, s] of [[-3.2, -0.5, 0.8], [2.4, 0.8, 0.6], [-1.6, -3.0, 1.1], [1.8, -3.4, 1.2]]) {
  mesh(new THREE.SphereGeometry(0.55, 14, 10), toon('#a98a68'), { parent: scene, pos: [x, groundY + 0.16 * s, z], scale: [s, s * 0.6, s * 0.8] });
}
const swayers = [];
for (let i = 0; i < 22; i++) {  // capim da savana balançando
  const x = -4 + i * 0.38 + Math.sin(i * 7.3) * 0.15, z = -2.6 + (i % 4) * 1.1, h = 0.55 + (i % 4) * 0.16;
  const pivot = new THREE.Group(); pivot.position.set(x, groundY, z); scene.add(pivot);
  const blade = mesh(new THREE.ConeGeometry(0.07, h, 6), toon(i % 2 ? '#c9a83c' : '#8fae3c'),
    { parent: pivot, pos: [0, h / 2, 0], scale: [1, 1, 0.35], shadow: false });
  blade.userData.noOutline = true; swayers.push({ pivot, phase: i * 1.37 });
}
// nuvens (profundidades distintas)
const clouds = [];
for (let i = 0; i < 6; i++) {
  const g = new THREE.Group(); scene.add(g);
  const m = toon('#ffffff');
  for (const [dx, dy, r] of [[0, 0, 0.55], [0.55, -0.08, 0.42], [-0.55, -0.06, 0.45], [0.15, 0.22, 0.4]]) {
    const b = mesh(new THREE.SphereGeometry(r, 14, 10), m, { parent: g, pos: [dx, dy, 0], scale: [1.25, 0.62, 0.8], shadow: false });
    b.userData.noOutline = true;
  }
  g.userData = { x: -5 + i * 2.1, y: 3.1 + (i % 3) * 0.85, z: -5.5 - (i % 2) * 2.2, sp: 0.10 + (i % 3) * 0.05 };
  clouds.push(g);
}
// poeira da corrida + linhas de velocidade do mergulho
const dust = [];
{
  const dm = new THREE.MeshBasicMaterial({ color: '#f2d492', transparent: true, opacity: 0.55 });
  for (let i = 0; i < 26; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09 + (i % 4) * 0.05, 10, 8), dm);
    b.userData = { off: (i * 0.618) % 1, lane: (i % 5 - 2) * 0.16 };
    scene.add(b); dust.push(b);
  }
}
const streaks = [];
{
  const sm = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 });
  for (let i = 0; i < 18; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.85 + (i % 3) * 0.35, 0.035), sm);
    b.userData = { off: (i * 0.37) % 1, dx: (i % 6 - 2.5) * 0.55, dz: -0.4 + (i % 3) * 0.4 };
    b.visible = false; scene.add(b); streaks.push(b);
  }
}

// ------------------------------------------------ GUEPARDO (4 patas presas ao corpo)
const cheetah = new THREE.Group(); cheetah.name = 'guepardo'; scene.add(cheetah);
const chLegs = []; let chTail = [], chHead = null;
{
  const fur = toon('#f2b544'), pale = toon('#fff1d6'), dark = toon('#3a2a1a');
  // tronco alongado ao longo de X (cabeça em +X), perfil 3/4
  mesh(new THREE.CapsuleGeometry(0.40, 0.95, 6, 18), fur, { parent: cheetah, pos: [0, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.8], outlineW: 0.02 });
  mesh(new THREE.CapsuleGeometry(0.32, 0.75, 6, 16), pale, { parent: cheetah, pos: [0.02, -0.20, 0.08], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.7], shadow: false });
  // pescoço + cabeça presos ao tronco
  mesh(new THREE.CapsuleGeometry(0.24, 0.34, 5, 14), fur, { parent: cheetah, pos: [0.72, 0.22, 0], rot: [0, 0, -0.8], outlineW: 0.018 });
  chHead = new THREE.Group(); chHead.position.set(1.02, 0.46, 0); cheetah.add(chHead);
  mesh(new THREE.SphereGeometry(0.34, 20, 14), fur, { parent: chHead, scale: [1, 0.95, 0.88], outlineW: 0.02 });
  mesh(new THREE.SphereGeometry(0.20, 14, 10), pale, { parent: chHead, pos: [0.20, -0.14, 0.06], scale: [1.05, 0.8, 0.85], shadow: false }); // focinho
  mesh(new THREE.SphereGeometry(0.07, 10, 8), dark, { parent: chHead, pos: [0.38, -0.06, 0.08], shadow: false }); // nariz
  for (const side of [1, -1]) {
    mesh(new THREE.SphereGeometry(0.115, 12, 10), fur, { parent: chHead, pos: [-0.10, 0.30, side * 0.20], scale: [1, 1, 0.55] }); // orelha presa
    const inner = mesh(new THREE.SphereGeometry(0.06, 8, 6), toon('#e88a7a'), { parent: chHead, pos: [-0.08, 0.30, side * 0.26], scale: [1, 1, 0.4], shadow: false });
    inner.userData.noOutline = true;
    mesh(new THREE.SphereGeometry(0.085, 12, 10), toon('#ffffff'), { parent: chHead, pos: [0.20, 0.10, side * 0.24], shadow: false });
    const pupil = mesh(new THREE.SphereGeometry(0.045, 10, 8), dark, { parent: chHead, pos: [0.26, 0.10, side * 0.30], shadow: false });
    pupil.userData.noOutline = true;
    // lágrima preta do guepardo (olho -> boca), colada na face
    const tear = mesh(new THREE.CapsuleGeometry(0.022, 0.20, 4, 8), dark,
      { parent: chHead, pos: [0.24, -0.08, side * 0.285], rot: [0, 0, 0.25], shadow: false });
    tear.userData.noOutline = true;
  }
  // manchas coladas no tronco/pescoço
  const spots = [[-0.55, 0.28, 0.24], [-0.25, 0.36, 0.18], [0.1, 0.34, 0.24], [0.42, 0.26, 0.22], [-0.42, 0.02, 0.32],
    [-0.05, 0.05, 0.34], [0.3, -0.02, 0.32], [0.62, 0.36, 0.16], [-0.68, 0.05, 0.26], [0.55, 0.02, 0.28]];
  for (const [x, y, z] of spots) {
    const s = mesh(new THREE.SphereGeometry(0.065, 8, 6), dark, { parent: cheetah, pos: [x, y, z], scale: [1, 1, 0.4], shadow: false });
    s.userData.noOutline = true;
  }
  // 4 patas: raiz (ombro/quadril) DENTRO do tronco, 2 segmentos + pata
  for (const [hx, hz, front] of [[0.52, 0.24, 1], [0.52, -0.24, 1], [-0.55, 0.24, 0], [-0.55, -0.24, 0]]) {
    const hip = new THREE.Group(); hip.position.set(hx, -0.22, hz); cheetah.add(hip);
    mesh(new THREE.CapsuleGeometry(front ? 0.115 : 0.155, 0.42, 5, 12), fur, { parent: hip, pos: [0, -0.30, 0], outlineW: 0.016 });
    const knee = new THREE.Group(); knee.position.y = -0.58; hip.add(knee);
    mesh(new THREE.CapsuleGeometry(0.085, 0.40, 5, 12), fur, { parent: knee, pos: [0, -0.27, 0], outlineW: 0.014 });
    mesh(new THREE.SphereGeometry(0.105, 10, 8), pale, { parent: knee, pos: [0.05, -0.56, 0], scale: [1.35, 0.65, 1] }); // pata
    const s1 = mesh(new THREE.SphereGeometry(0.05, 8, 6), dark, { parent: hip, pos: [0.02, -0.32, hz > 0 ? 0.10 : -0.10], scale: [1, 1, 0.4], shadow: false });
    s1.userData.noOutline = true;
    chLegs.push({ hip, knee, front, side: hz > 0 ? 1 : -1 });
  }
  // cauda articulada com ponta clara, raiz no quadril
  let parent = cheetah, px = -0.78, py = 0.18;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group(); seg.position.set(i === 0 ? px : -0.42, i === 0 ? py : 0.02, 0); parent.add(seg);
    mesh(new THREE.CapsuleGeometry(0.085 - i * 0.016, 0.34, 5, 10), i === 2 ? pale : fur,
      { parent: seg, pos: [-0.21, 0, 0], rot: [0, 0, Math.PI / 2], outlineW: 0.014 });
    chTail.push(seg); parent = seg;
  }
}

// ------------------------------------------------ FALCÃO-PEREGRINO (asas presas aos ombros)
function wingGeo(len, wid) {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(len * 0.3, wid, len * 0.75, wid * 0.8, len, wid * 0.12);
  s.bezierCurveTo(len * 0.8, -wid * 0.35, len * 0.35, -wid * 0.42, 0, 0);
  return new THREE.ShapeGeometry(s, 16);
}
const falcon = new THREE.Group(); falcon.name = 'falcao'; scene.add(falcon);
const faWings = []; let faTail = null, faHead = null;
{
  const slate = toon('#4a5a6e'), darkM = toon('#2e3a4a'), cream = toon('#f5ead2');
  const wingM = toon('#4a5a6e', { side: THREE.DoubleSide });
  // corpo em gota ao longo de X (cabeça em +X)
  mesh(new THREE.CapsuleGeometry(0.34, 0.72, 6, 18), slate, { parent: falcon, pos: [0, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.85], outlineW: 0.02 });
  mesh(new THREE.CapsuleGeometry(0.27, 0.55, 6, 16), cream, { parent: falcon, pos: [0.08, -0.18, 0.07], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.72], shadow: false });
  // barrinhas do peito coladas
  for (let i = 0; i < 5; i++) {
    const b = mesh(new THREE.CapsuleGeometry(0.018, 0.10, 4, 6), darkM,
      { parent: falcon, pos: [0.38 - i * 0.17, -0.30 + (i % 2) * 0.07, 0.26], rot: [0, 0, Math.PI / 2], shadow: false });
    b.userData.noOutline = true;
  }
  faHead = new THREE.Group(); faHead.position.set(0.68, 0.24, 0); falcon.add(faHead);
  mesh(new THREE.SphereGeometry(0.30, 20, 14), darkM, { parent: faHead, scale: [1, 0.95, 0.9], outlineW: 0.02 }); // capuz escuro
  mesh(new THREE.SphereGeometry(0.21, 14, 10), cream, { parent: faHead, pos: [0.10, -0.13, 0.05], scale: [1, 0.85, 0.85], shadow: false }); // garganta
  // bico curvo amarelo+preto preso à face
  mesh(new THREE.ConeGeometry(0.11, 0.30, 10), toon('#f2b544'), { parent: faHead, pos: [0.34, -0.02, 0.04], rot: [0, 0, -Math.PI / 2 - 0.35] });
  mesh(new THREE.ConeGeometry(0.065, 0.20, 10), darkM, { parent: faHead, pos: [0.44, -0.13, 0.04], rot: [0, 0, Math.PI + 0.5] });
  for (const side of [1, -1]) {
    const ring = mesh(new THREE.SphereGeometry(0.095, 12, 10), toon('#f2b544'), { parent: faHead, pos: [0.16, 0.10, side * 0.22], shadow: false });
    ring.userData.noOutline = true;
    const eye = mesh(new THREE.SphereGeometry(0.062, 12, 10), darkM, { parent: faHead, pos: [0.19, 0.10, side * 0.28], shadow: false });
    eye.userData.noOutline = true;
    // bigode escuro do peregrino, colado sob o olho
    const malar = mesh(new THREE.CapsuleGeometry(0.035, 0.16, 4, 8), darkM,
      { parent: faHead, pos: [0.18, -0.10, side * 0.24], rot: [0, 0, 0.2], shadow: false });
    malar.userData.noOutline = true;
  }
  // asas: ombro dentro do corpo, 2 segmentos (braço + ponta afilada)
  for (const side of [1, -1]) {
    // asa no plano da tela (leitura toon): ombro dentro do corpo, ponta varrendo
    // para trás/cima; asa de trás menor e mais escura em profundidade.
    const shoulder = new THREE.Group(); shoulder.position.set(0.26, 0.26, side * 0.17); falcon.add(shoulder);
    const sc = side > 0 ? 1 : 0.78; shoulder.scale.setScalar(sc);
    const inner = mesh(wingGeo(0.95, 0.44), side > 0 ? wingM : toon('#3c4c60', { side: THREE.DoubleSide }), { parent: shoulder });
    inner.userData.noOutline = true;
    const elbow = new THREE.Group(); elbow.position.set(0.92, 0.10, 0); shoulder.add(elbow);
    const outer = mesh(wingGeo(1.02, 0.30), side > 0 ? wingM : toon('#3c4c60', { side: THREE.DoubleSide }), { parent: elbow });
    outer.userData.noOutline = true;
    faWings.push({ shoulder, elbow, side });
  }
  // cauda em leque presa ao corpo
  faTail = new THREE.Group(); faTail.position.set(-0.62, 0.02, 0); falcon.add(faTail);
  for (let i = -2; i <= 2; i++) {
    const f = mesh(wingGeo(0.72, 0.16), wingM, { parent: faTail, rot: [0, 0, Math.PI + i * 0.18] });
    f.userData.noOutline = true;
  }
  // pernas amarelas recolhidas + garras, raízes no ventre
  for (const side of [1, -1]) {
    mesh(new THREE.CapsuleGeometry(0.06, 0.22, 5, 10), toon('#f2b544'), { parent: falcon, pos: [-0.05, -0.42, side * 0.14], rot: [0, 0, 1.1] });
    mesh(new THREE.SphereGeometry(0.085, 10, 8), toon('#f2b544'), { parent: falcon, pos: [-0.24, -0.50, side * 0.14], scale: [1.3, 0.7, 1] });
  }
}
// coroa do rei da terra (l7) — pousa na cabeça do guepardo
const crown = new THREE.Group(); scene.add(crown);
{
  mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 12), toon('#ffd23a', { emissive: '#ffb52a', emissiveIntensity: 0.35 }), { parent: crown });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    mesh(new THREE.ConeGeometry(0.07, 0.20, 6), toon('#ffd23a'), { parent: crown, pos: [Math.cos(a) * 0.20, 0.16, Math.sin(a) * 0.20] });
  }
}
const chShadow = new THREE.Mesh(new THREE.CircleGeometry(1.15, 24),
  new THREE.MeshBasicMaterial({ color: '#8a6a2a', transparent: true, opacity: 0.30 }));
chShadow.rotation.x = -Math.PI / 2; chShadow.position.y = groundY + 0.02; chShadow.scale.set(1.25, 0.5, 1); scene.add(chShadow);
outline(scene);
const post = makePost(renderer, W, H);
post.finalMat.uniforms.uSat.value = 1.14;

// ------------------------------------------------ coreografia (função pura de t)
// Guepardo: corre no lugar (mundo passa), galope com coluna flexionando.
const CH_KEYS = [ // [t, x, y, escala] v3: cauda dentro do quadro tambem em 10,5s+ e no voto
  [0, -0.30, -1.05, 0.82], [3.3, -0.15, -1.0, 0.90], [7.2, -0.10, -1.02, 0.92],
  [10.4, -0.25, -1.05, 0.88], [13.4, -0.42, -1.25, 0.74], [16.5, -0.42, -1.2, 0.76],
  [19.6, -0.40, -1.15, 0.80], [24.0, -0.35, -1.02, 0.84], [27.694, -0.35, -1.0, 0.84],
];
const FA_KEYS = [ // [t, x, y, escala, rotZ] v3: hook ABAIXO do titulo (inteiro no frame 1); topo livre no sprint
  [0, 0.55, 0.42, 0.80, -0.08], [3.2, 0.65, 0.58, 0.78, -0.05], [3.3, 0.80, 1.42, 0.62, -0.05],
  [7.2, 0.85, 1.48, 0.60, 0], [10.4, 0.78, 1.52, 0.70, 0], [13.4, 0.95, 1.90, 0.80, -0.25],
  [14.6, 0.55, 1.45, 0.88, -0.95],
  [16.5, -0.05, 0.68, 0.92, -1.12], [17.8, 0.45, 0.85, 0.88, -0.30], [19.6, 0.55, 1.25, 0.82, 0.15],
  [24.0, 0.52, 1.22, 0.82, 0.05], [27.694, 0.50, 1.25, 0.82, 0.02],
];
const at = (keys, t, i) => kf(keys.map(k => [k[0], k[i]]), t);

function poseCheetah(t) {
  const x = at(CH_KEYS, t, 1), y = at(CH_KEYS, t, 2), s = at(CH_KEYS, t, 3);
  // intensidade da corrida por beat: hook forte, l4-l6 observa, l7/l8 pose
  const run = kf([[0, 1], [10.4, 1], [11.2, 0.25], [19.6, 0.25], [20.4, 0.12], [27.694, 0.12]], t);
  const burst = pulse(t, 8.6, 1.6); // arrancada do 0-72
  const gallop = t * (7.5 + burst * 3);
  const bob = Math.sin(gallop) * 0.13 * run + Math.sin(t * 2.0) * 0.02;
  cheetah.position.set(x + burst * 0.35, y + bob + pulse(t, 24.6, 0.8) * 0.18, 0);
  cheetah.scale.set(s * (1 + Math.sin(gallop - 0.7) * 0.05 * run), s * (1 - Math.sin(gallop - 0.7) * 0.04 * run), s);
  cheetah.rotation.z = Math.sin(gallop - 0.5) * 0.09 * run + kf([[0, 0], [11, 0], [13, 0.16], [19.6, 0.1], [24, 0], [27.694, 0]], t);
  cheetah.rotation.y = -0.16;
  for (const leg of chLegs) {
    const ph = gallop + (leg.front ? 0 : Math.PI * 0.92) + (leg.side < 0 ? 0.35 : 0);
    leg.hip.rotation.z = Math.sin(ph) * 0.85 * run + (leg.front ? 0.06 : -0.06) * (1 - run);
    leg.knee.rotation.z = (Math.sin(ph - 1.1) * 0.7 - 0.25) * run - 0.08 * (1 - run);
  }
  chTail.forEach((seg, i) => { seg.rotation.z = 0.25 + Math.sin(t * 5 - i * 0.9) * 0.22 * (0.4 + run); seg.rotation.y = Math.sin(t * 3.2 - i) * 0.18; });
  chHead.rotation.z = Math.sin(gallop - 1.2) * 0.07 * run + kf([[0, 0], [11, 0], [13.4, 0.35], [16.5, 0.15], [19.6, 0.3], [24, 0], [27.694, 0]], t);
  // coroa só no veredito (l7+), pousada na cabeça
  const ck = sstep(20.6, 21.4, t);
  crown.visible = ck > 0.01;
  crown.position.set(cheetah.position.x + 0.95 * s, cheetah.position.y + (0.86 + (1 - easeOut(ck)) * 0.9) * s, 0.05);
  crown.rotation.z = Math.sin(t * 2.4) * 0.06;
  chShadow.position.x = cheetah.position.x; chShadow.material.opacity = 0.30 - Math.max(0, bob) * 0.5;
  return run;
}
function poseFalcon(t) {
  const x = at(FA_KEYS, t, 1), y = at(FA_KEYS, t, 2), s = at(FA_KEYS, t, 3), rz = at(FA_KEYS, t, 4);
  // mergulho l5-l6: asas fechadas; resto: batendo/planando
  const dive = sstep(13.2, 14.2, t) * (1 - sstep(17.4, 18.6, t));
  const flapAmp = lerp(0.75, 0.04, dive) * kf([[0, 1], [10.4, 0.7], [13.4, 0.5], [19.6, 0.8], [27.694, 0.55]], t);
  falcon.position.set(x, y + Math.sin(t * 3.1) * 0.07 * (1 - dive), 0.25);
  falcon.scale.setScalar(s);
  falcon.rotation.z = rz + Math.sin(t * 2.6) * 0.04 * (1 - dive);
  falcon.rotation.y = -0.22 + dive * 0.1;
  const flap = Math.sin(t * 9.5) * flapAmp;
  for (const w of faWings) {
    // base 2.45 rad = asa varrida para trás/cima; bate em torno do ombro;
    // no mergulho fecha até ~3.0 rad (colada ao corpo, gota aerodinâmica)
    const base = lerp(2.45, 3.02, dive) + (w.side < 0 ? 0.18 : 0);
    w.shoulder.rotation.z = base + flap * 0.55;
    w.elbow.rotation.z = lerp(0.35, 0.05, dive) + Math.sin(t * 9.5 - 0.8) * flapAmp * 0.45;
  }
  faTail.rotation.x = Math.sin(t * 6) * 0.08 * (1 - dive);
  faHead.rotation.z = kf([[0, 0], [13.4, -0.2], [16.5, 0.25], [19.6, 0], [27.694, 0]], t);
  return dive;
}
const CAM_KEYS = [ // v3: corte seco por fala com angulo/distancia BEM distintos (QA v2: so 3 transicoes)
  [0, [0, 0.25, 10.0], [0, -0.05, 0], 42],       // hook: os dois competindo
  [3.3, [-1.15, -0.35, 8.3], [-0.1, -0.4, 0], 42], // sprint: angulo da esquerda, mais perto
  [7.2, [1.05, -0.95, 7.9], [0.1, -0.6, 0], 46],   // arrancada 0-72: baixo, da direita
  [10.5, [0.85, 0.95, 8.7], [0.2, 0.45, 0], 42],   // fecha as asas: alto, da direita
  [13.6, [-0.75, 0.65, 9.1], [0.1, 0.2, 0], 44],   // mergulho: da esquerda
  [16.6, [0.65, -0.05, 8.8], [0, -0.1, 0], 42],    // recorde 389: da direita, perto
  [19.8, [-0.55, 0.4, 9.3], [0, 0, 0], 42],        // rei da terra x mergulho
  [24.1, [0.45, 0.15, 8.9], [0, -0.05, 0], 44],    // voto: perto, da direita
  [27.694, [0.45, 0.15, 8.6], [0, -0.05, 0], 44],
];
function shotCam(t) { // corte seco no beat + push-in de 0.35 dentro dele
  let i = 0; while (i < CAM_KEYS.length - 2 && t >= CAM_KEYS[i + 1][0]) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = clamp((t - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
  return { pos: [a[1][0], a[1][1], a[1][2] - 0.35 * u], tgt: a[2], fov: a[3] };
}

// ------------------------------------------------ overlay: velocímetro + textos
function speedAt(t) {
  // [rótulo, km/h] — número sobe de verdade em cada round
  if (t < T.l2[0]) return ['GUEPARDO × FALCÃO', null];
  if (t < T.l3[0]) { const u = sstep(T.l2[0] + 0.4, T.l2[1] - 0.5, t); return ['GUEPARDO', Math.round(104 * easeOut(u))]; }
  if (t < T.l4[0]) { const u = sstep(8.6, 10.1, t); return ['0 → 72 km/h', Math.round(72 * easeOut(u))]; }
  if (t < T.l5[0]) return ['FALCÃO-PEREGRINO', null];
  if (t < T.l6[0]) { const u = sstep(T.l5[0] + 0.3, T.l5[1] - 0.3, t); return ['MERGULHO', Math.round(lerp(104, 320, easeOut(u)))]; }
  if (t < T.l7[0]) { const u = sstep(T.l6[0] + 0.5, T.l6[1] - 0.4, t); return ['RECORDE', Math.round(lerp(320, 389, easeOut(u)))]; }
  return ['104 × 389 km/h', null];
}
function pillText(txt, cx, cy, size, fg, bg, scale = 1) {
  octx.save(); octx.translate(cx, cy); octx.scale(scale, scale);
  octx.font = `900 ${size}px "DejaVu Sans", sans-serif`;
  let w = octx.measureText(txt).width + size * 1.1; const h = size * 1.55;
  if (w > 900) { const k = 900 / w; octx.scale(k, k); w = 900; } // autofit: nunca corta na borda
  octx.fillStyle = bg;
  octx.beginPath(); octx.roundRect(-w / 2, -h / 2, w, h, h / 2); octx.fill();
  octx.fillStyle = fg; octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.fillText(txt, 0, size * 0.04);
  octx.restore();
}
function bigText(txt, cx, cy, size, fill) {
  octx.save();
  octx.font = `900 ${size}px "DejaVu Sans", sans-serif`;
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.lineWidth = size * 0.14; octx.strokeStyle = 'rgba(58,38,6,0.92)'; octx.lineJoin = 'round';
  octx.strokeText(txt, cx, cy);
  octx.fillStyle = fill; octx.fillText(txt, cx, cy);
  octx.restore();
}
function drawOverlay(t) {
  octx.clearRect(0, 0, W, H);
  const [label, kmh] = speedAt(t);
  const pop = 1 + pulse(t, T.l6[0] + 1.9, 0.5) * 0.14 + pulse(t, T.l2[1] - 0.6, 0.5) * 0.10;
  pillText(kmh === null ? label : `${label}  ${kmh} km/h`, W / 2, 335, 50, '#ffffff', 'rgba(74,44,8,0.85)', pop);
  if (t < 3.2) {
    bigText('GUEPARDO vs', W / 2, 478, 80, '#ffffff');
    bigText('FALCÃO', W / 2, 578, 92, '#ffffff');
    bigText('quem é mais rápido?', W / 2, 672, 54, '#ffe45c');
  }
  if (t > T.l7[0] + 0.3 && t < T.l8[0]) {
    pillText('REI DA TERRA', 300, 1090, 42, '#4a2c08', 'rgba(255,228,92,0.95)');
    pillText('REI DO MERGULHO', 780, 720, 42, '#ffffff', 'rgba(46,58,74,0.9)');
  }
  if (t > T.l8[0] + 0.6) {
    // v3: sem duplicar a legenda (E pra voce? GUEPARDO ou FALCAO? ja esta na legenda)
    pillText('COMENTA UMA PALAVRA!', W / 2, 1305, 58, '#4a2c08', '#ffe45c', 1 + Math.sin(t * 4) * 0.02);
  }
}

function draw(t) {
  const run = poseCheetah(t);
  const dive = poseFalcon(t);
  for (const s of swayers) s.pivot.rotation.z = Math.sin(t * 1.9 + s.phase) * 0.14;
  for (const c of clouds) {
    const span = 13;
    c.position.set(-6.5 + ((c.userData.x + 6.5 + t * c.userData.sp * (1 + dive * 6)) % span), c.userData.y, c.userData.z);
  }
  dust.forEach((b, i) => {
    const u = (b.userData.off + t * 1.4) % 1;
    b.visible = run > 0.4;
    b.position.set(cheetah.position.x - 0.7 - u * 2.6, groundY + 0.12 + u * 0.55 + Math.abs(b.userData.lane), 0.45 + b.userData.lane);
    const sc = 0.6 + u * 1.8; b.scale.set(sc, sc * 0.7, sc);
  });
  streaks.forEach((b) => {
    const u = (b.userData.off + t * 2.6) % 1;
    b.visible = dive > 0.35;
    b.position.set(falcon.position.x + b.userData.dx + u * 1.6, falcon.position.y + 1.7 - u * 3.4, b.userData.dz);
    b.rotation.z = 0.55;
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
window.__state = { cheetah, falcon, camera, shotCam };
