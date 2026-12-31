// NZ animações — 2026-12-31 12h30: "Lobo vs Hiena: quem morde mais forte?"
// X_VS_Y, toonshorts roundfolk (sannatkrdev-art/toonshorts-skill, MIT, commit
// 7d6d0cf9154a4eb5a5037a30d80e40e0e0557886). Só film.js/film.html são nossos.
// Savana ao entardecer própria, animais grandes articulados (mandíbula com
// dobradiça), placar LOBO x HIENA mudando por rodada, sem pill/barra no topo.
// v2 (QA 2026-12-31): encenação VS em 3/4 — lobo à esquerda e hiena à direita
// ESPELHADA, de frente um pro outro, silhuetas inteiras separadas em todas as
// cenas (corpo compacto roundfolk + ângulo p/ caber no vertical sem encolher);
// osso ancorado na boca da hiena; alcateia = 3 lobos articulados na crista de
// pedra; troféu junto à hiena; mandíbula curta com abertura limitada.
// Números: Christiansen & Wroe 2007 (canino: lobo 493,5 N; hiena-malhada 565,7 N).
// DUR = soma real da voz oficial (voz/timings.json). Tudo função pura de t.
import * as THREE from 'three';
import { clamp, lerp, sstep, easeOut, track, outline, toon, mesh } from './util.js';
import { makePost } from './post.js';

const W = 1080, H = 1920;
window.DUR = 29.562;
export const T = {
  l1: [0.12, 3.638], l2: [3.778, 8.591], l3: [8.731, 12.096], l4: [12.236, 15.335],
  l5: [15.475, 18.917], l6: [19.057, 22.461], l7: [22.601, 25.547], l8: [25.687, 28.862],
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
scene.background = new THREE.Color('#f2994a');
scene.fog = new THREE.Fog('#f2a65a', 18, 46);
const camera = new THREE.PerspectiveCamera(44, W / H, 0.1, 200);
const SUN_DIR = new THREE.Vector3(-0.55, 0.5, 0.45).normalize();
scene.add(new THREE.HemisphereLight('#ffe3c2', '#7a4a2a', 1.6));
const sun = new THREE.DirectionalLight('#ffb36b', 2.9);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -8; c.right = 8; c.top = 8; c.bottom = -8; c.near = 1; c.far = 60; }
sun.target.position.set(0, -1, 0); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 30);
scene.add(sun, sun.target);

// ------------------------------------------------ cenário: savana ao entardecer
const groundY = -2.35;
const skyMats = [];
{
  const ground = mesh(new THREE.CircleGeometry(18, 40), toon('#d9903f'), { parent: scene, pos: [0, groundY, -2], rot: [-Math.PI / 2, 0, 0], shadow: false });
  ground.userData.noOutline = true;
  const backM = toon('#f2994a'); skyMats.push(backM);
  const back = mesh(new THREE.PlaneGeometry(70, 34), backM, { parent: scene, pos: [0, 5, -15], shadow: false, receive: false });
  back.userData.noOutline = true;
  // sol baixo grande com halo (entardecer, diferente da savana diurna de ontem)
  const sunBall = mesh(new THREE.SphereGeometry(1.25, 24, 16), toon('#ffdf6b', { emissive: '#ff9a3a', emissiveIntensity: 1.0 }),
    { parent: scene, pos: [0, 0.9, -10], shadow: false });
  sunBall.userData.noOutline = true;
  const halo = mesh(new THREE.SphereGeometry(1.75, 24, 16),
    new THREE.MeshBasicMaterial({ color: '#ffb36b', transparent: true, opacity: 0.35 }),
    { parent: scene, pos: [0, 0.9, -10.4], shadow: false, receive: false });
  halo.userData.noOutline = true;
  for (const [x, s, col] of [[-5.5, 3.0, '#b06a35'], [5.8, 3.4, '#a35f30'], [0.5, 2.2, '#c07a3e']]) {
    const hill = mesh(new THREE.SphereGeometry(s, 18, 12), toon(col), { parent: scene, pos: [x, groundY - s * 0.5, -8.5], scale: [1.35, 0.6, 1], shadow: false });
    hill.userData.noOutline = true;
  }
}
function acacia(x, z, s, dark) {
  const g = new THREE.Group(); g.position.set(x, groundY, z); g.scale.setScalar(s); scene.add(g);
  const trunkM = toon(dark ? '#4a2c18' : '#6b3d20');
  mesh(new THREE.CylinderGeometry(0.09, 0.17, 1.8, 8), trunkM, { parent: g, pos: [0, 0.9, 0], rot: [0, 0, 0.16] });
  mesh(new THREE.CylinderGeometry(0.06, 0.10, 1.15, 8), trunkM, { parent: g, pos: [0.45, 1.95, 0], rot: [0, 0, -0.7] });
  mesh(new THREE.CylinderGeometry(0.06, 0.10, 1.05, 8), trunkM, { parent: g, pos: [-0.4, 1.9, 0.1], rot: [0, 0, 0.75] });
  for (const [dx, dy, r] of [[0, 2.6, 1.3], [0.9, 2.4, 0.85], [-0.85, 2.45, 0.8]]) {
    const top = mesh(new THREE.SphereGeometry(r, 16, 10), toon(dark ? '#5a4a22' : '#7a6a2e'), { parent: g, pos: [dx, dy, 0], scale: [1.3, 0.36, 1] });
    top.userData.noOutline = true;
  }
  return g;
}
acacia(-3.6, -3.4, 1.35, true); acacia(3.8, -4.4, 1.6, true); acacia(-4.0, 1.4, 0.6, false); acacia(4.1, 1.7, 0.52, false);
// kopje de pedras (fundo, esquerda) + pedras soltas
const kopje = new THREE.Group(); kopje.position.set(-4.3, groundY, -3.6); kopje.scale.setScalar(0.9); scene.add(kopje);
for (const [x, y, s, col] of [[0, 0.8, 1.3, '#9a6a4a'], [0.5, 1.7, 1.0, '#8a5c3e'], [-0.2, 2.5, 0.75, '#a97a55']]) {
  mesh(new THREE.SphereGeometry(s, 14, 10), toon(col), { parent: kopje, pos: [x, y, 0], scale: [1, 0.85, 0.85] });
}
for (const [x, z, s] of [[-2.6, 0.6, 0.7], [2.5, 0.9, 0.55], [1.7, -3.2, 1.1], [-1.5, -3.4, 1.0]]) {
  mesh(new THREE.SphereGeometry(0.5, 14, 10), toon('#9a7350'), { parent: scene, pos: [x, groundY + 0.14 * s, z], scale: [s, s * 0.6, s * 0.8] });
}
// crista de pedra (kopje baixo, fundo esquerdo-centro): palco da alcateia,
// topo ≈ y -1,0 em z -3,15 — lobos extras uivam dali, atrás do lobo principal
for (const [x, y, s, col] of [[-2.5, -1.85, 1.15, '#8a5c3e'], [-1.35, -1.78, 1.25, '#9a6a4a'], [-0.25, -1.88, 1.05, '#8a5c3e'], [0.65, -2.0, 0.8, '#a97a55']]) {
  mesh(new THREE.SphereGeometry(s, 16, 12), toon(col), { parent: scene, pos: [x, y, -3.15], scale: [1.45, 0.72, 0.95] });
}
const swayers = [];
for (let i = 0; i < 26; i++) {
  const x = -4.2 + i * 0.35 + Math.sin(i * 7.3) * 0.14, z = -2.8 + (i % 4) * 1.15, h = 0.6 + (i % 4) * 0.18;
  const pivot = new THREE.Group(); pivot.position.set(x, groundY, z); scene.add(pivot);
  const blade = mesh(new THREE.ConeGeometry(0.07, h, 6), toon(i % 2 ? '#c98a3c' : '#8a7a34'),
    { parent: pivot, pos: [0, h / 2, 0], scale: [1, 1, 0.35], shadow: false });
  blade.userData.noOutline = true; swayers.push({ pivot, phase: i * 1.37 });
}
// nuvens rosadas em profundidades distintas
const clouds = [];
for (let i = 0; i < 5; i++) {
  const g = new THREE.Group(); scene.add(g);
  const m = toon(i % 2 ? '#ffd9b8' : '#ffb8a0');
  for (const [dx, dy, r] of [[0, 0, 0.55], [0.55, -0.08, 0.42], [-0.55, -0.06, 0.45], [0.15, 0.2, 0.4]]) {
    const b = mesh(new THREE.SphereGeometry(r, 14, 10), m, { parent: g, pos: [dx, dy, 0], scale: [1.35, 0.55, 0.8], shadow: false });
    b.userData.noOutline = true;
  }
  g.userData = { x: -5 + i * 2.4, y: 3.4 + (i % 3) * 0.8, z: -6 - (i % 2) * 2.2, sp: 0.08 + (i % 3) * 0.04 };
  clouds.push(g);
}
// poeira dourada do entardecer
const dust = [];
{
  const dm = new THREE.MeshBasicMaterial({ color: '#ffd9a0', transparent: true, opacity: 0.5 });
  for (let i = 0; i < 22; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.05 + (i % 4) * 0.03, 8, 6), dm);
    b.userData = { off: (i * 0.618) % 1, y: -1.8 + (i % 6) * 0.55, z: -1 + (i % 4) * 0.7 };
    scene.add(b); dust.push(b);
  }
}

// ------------------------------------------------ quadrúpede articulado (base comum)
function makeQuad(o) {
  // o: fur, pale, dark, slope (frente mais alta = hiena), earRound, snoutLen, spots, mane
  const g = new THREE.Group(); scene.add(g);
  const fur = toon(o.fur), pale = toon(o.pale), dark = toon(o.dark);
  const body = new THREE.Group(); g.add(body);
  // corpo compacto roundfolk (v2): comprimento total focinho→cauda ≈ 2,8, p/
  // os dois animais caberem inteiros, de frente um pro outro, no vertical
  mesh(new THREE.CapsuleGeometry(0.44, 0.62, 6, 18), fur, { parent: body, pos: [0, 0, 0], rot: [0, 0, Math.PI / 2 - o.slope], scale: [1, 1, 0.82], outlineW: 0.02 });
  mesh(new THREE.CapsuleGeometry(0.34, 0.52, 6, 16), pale, { parent: body, pos: [0.02, -0.22, 0.08], rot: [0, 0, Math.PI / 2 - o.slope], scale: [1, 1, 0.7], shadow: false });
  if (o.mane) { // juba/gola do lobo colada ao pescoço, atrás da cabeça
    mesh(new THREE.SphereGeometry(0.42, 16, 12), toon(o.mane), { parent: body, pos: [0.48, 0.20, 0], scale: [0.8, 1, 0.78], outlineW: 0.018 });
  }
  // pescoço grosso e legível + cabeça presos ao tronco
  const neckY = 0.30 + o.slope * 1.2;
  mesh(new THREE.CapsuleGeometry(0.27, 0.30, 5, 14), fur, { parent: body, pos: [0.56, neckY - 0.10, 0], rot: [0, 0, -0.80], outlineW: 0.018 });
  const head = new THREE.Group(); head.position.set(0.84, neckY + 0.16, 0); body.add(head);
  mesh(new THREE.SphereGeometry(0.36, 20, 14), fur, { parent: head, scale: [1.02, 0.96, 0.88], outlineW: 0.02 });
  // focinho superior curto/proporcional + nariz
  mesh(new THREE.CapsuleGeometry(0.165, o.snoutLen, 5, 12), pale, { parent: head, pos: [0.28 + o.snoutLen * 0.28, -0.09, 0.02], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.85], shadow: false });
  mesh(new THREE.SphereGeometry(0.07, 10, 8), dark, { parent: head, pos: [0.44 + o.snoutLen * 0.5, -0.03, 0.03], shadow: false });
  // mandíbula inferior curta e grossa, dobradiça na bochecha (raiz na cabeça);
  // abertura limitada em poseQuad (≤0,45 rad) — nunca pende como aba
  const jaw = new THREE.Group(); jaw.position.set(0.0, -0.20, 0.01); head.add(jaw);
  mesh(new THREE.CapsuleGeometry(0.13, o.snoutLen + 0.04, 5, 12), pale, { parent: jaw, pos: [0.26 + o.snoutLen * 0.28, -0.02, 0.01], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.82], outlineW: 0.014 });
  // dentes: canino curto e cônico + fileira de dentes menores (sem espinho
  // único), superiores descem, inferiores sobem, presos às mandíbulas
  const toothM = toon('#ffffff');
  for (const side of [1, -1]) {
    const up = mesh(new THREE.ConeGeometry(0.055, 0.15, 8), toothM, { parent: head, pos: [0.40 + o.snoutLen * 0.35, -0.235, side * 0.09], rot: [0, 0, Math.PI], shadow: false });
    up.userData.noOutline = true;
    const lo = mesh(new THREE.ConeGeometry(0.05, 0.12, 8), toothM, { parent: jaw, pos: [0.38 + o.snoutLen * 0.35, 0.075, side * 0.08], shadow: false });
    lo.userData.noOutline = true;
    for (const dx of [0.16, 0.27]) {
      const mu = mesh(new THREE.ConeGeometry(0.035, 0.09, 6), toothM, { parent: head, pos: [dx + o.snoutLen * 0.2, -0.22, side * 0.10], rot: [0, 0, Math.PI], shadow: false });
      mu.userData.noOutline = true;
      const ml = mesh(new THREE.ConeGeometry(0.032, 0.08, 6), toothM, { parent: jaw, pos: [dx + o.snoutLen * 0.2, 0.06, side * 0.09], shadow: false });
      ml.userData.noOutline = true;
    }
    // orelhas presas à cabeça (pontudas = lobo, redondas = hiena)
    if (o.earRound) {
      mesh(new THREE.SphereGeometry(0.14, 12, 10), fur, { parent: head, pos: [-0.16, 0.30, side * 0.20], scale: [1, 1, 0.5] });
      const inn = mesh(new THREE.SphereGeometry(0.075, 8, 6), dark, { parent: head, pos: [-0.14, 0.30, side * 0.27], scale: [1, 1, 0.4], shadow: false });
      inn.userData.noOutline = true;
    } else {
      mesh(new THREE.ConeGeometry(0.13, 0.34, 10), fur, { parent: head, pos: [-0.12, 0.40, side * 0.19], rot: [side * 0.15, 0, 0.12], scale: [1, 1, 0.55] });
      const inn = mesh(new THREE.ConeGeometry(0.07, 0.20, 8), toon('#e88a7a'), { parent: head, pos: [-0.10, 0.38, side * 0.25], rot: [side * 0.15, 0, 0.12], scale: [1, 1, 0.4], shadow: false });
      inn.userData.noOutline = true;
    }
    mesh(new THREE.SphereGeometry(0.085, 12, 10), toon('#ffffff'), { parent: head, pos: [0.20, 0.12, side * 0.26], shadow: false });
    const pupil = mesh(new THREE.SphereGeometry(0.042, 10, 8), dark, { parent: head, pos: [0.235, 0.12, side * 0.315], shadow: false });
    pupil.userData.noOutline = true;
    // sobrancelha de competição colada
    const brow = mesh(new THREE.CapsuleGeometry(0.028, 0.14, 4, 8), dark, { parent: head, pos: [0.24, 0.26, side * 0.27], rot: [0, 0, Math.PI / 2 - 0.45], shadow: false });
    brow.userData.noOutline = true;
  }
  if (o.spots) {
    const spots = [[-0.48, 0.30, 0.22], [-0.20, 0.38, 0.16], [0.10, 0.36, 0.22], [0.38, 0.30, 0.20], [-0.38, 0.02, 0.32],
      [-0.02, 0.06, 0.34], [0.28, 0.0, 0.31], [-0.58, 0.08, 0.24], [0.46, 0.08, 0.26], [-0.28, -0.18, 0.30]];
    for (const [x, y, z] of spots) {
      const s = mesh(new THREE.SphereGeometry(0.07, 8, 6), dark, { parent: body, pos: [x, y + o.slope * x * 0.8, z], scale: [1, 1, 0.4], shadow: false });
      s.userData.noOutline = true;
    }
  }
  // 4 patas: raiz dentro do tronco, 2 segmentos + pata (frente mais alta na
  // hiena); sola ≈ 1,25 abaixo do centro do corpo (contato: y = chão + 1,25·s)
  const legs = [];
  for (const [hx, hz, front] of [[0.42, 0.24, 1], [0.42, -0.24, 1], [-0.44, 0.24, 0], [-0.44, -0.24, 0]]) {
    const hip = new THREE.Group(); hip.position.set(hx, -0.24 + (front ? o.slope * 0.55 : -o.slope * 0.3), hz); body.add(hip);
    mesh(new THREE.CapsuleGeometry(front ? 0.125 : 0.16, 0.34, 5, 12), fur, { parent: hip, pos: [0, -0.26, 0], outlineW: 0.016 });
    const knee = new THREE.Group(); knee.position.y = -0.48; hip.add(knee);
    mesh(new THREE.CapsuleGeometry(0.09, 0.32, 5, 12), fur, { parent: knee, pos: [0, -0.23, 0], outlineW: 0.014 });
    mesh(new THREE.SphereGeometry(0.11, 10, 8), pale, { parent: knee, pos: [0.05, -0.46, 0], scale: [1.35, 0.65, 1] });
    legs.push({ hip, knee, front, side: hz > 0 ? 1 : -1 });
  }
  // cauda articulada curta, raiz no quadril (espessa = lobo, fina = hiena)
  const tail = [];
  let parent = body;
  for (let i = 0; i < 3; i++) {
    const seg = new THREE.Group(); seg.position.set(i === 0 ? -0.62 : -0.30, i === 0 ? 0.16 - o.slope * 0.4 : 0.0, 0); parent.add(seg);
    mesh(new THREE.CapsuleGeometry((o.tailThick || 0.09) - i * 0.016, 0.24, 5, 10), i === 2 ? pale : fur,
      { parent: seg, pos: [-0.15, 0, 0], rot: [0, 0, Math.PI / 2], outlineW: 0.014 });
    tail.push(seg); parent = seg;
  }
  return { g, body, head, jaw, legs, tail };
}
const wolf = makeQuad({ fur: '#8a93a6', pale: '#e8ecf2', dark: '#2e3442', slope: 0.0, earRound: false, snoutLen: 0.24, spots: false, mane: '#6b7488', tailThick: 0.13 });
wolf.g.name = 'lobo';
const hyena = makeQuad({ fur: '#c9a05e', pale: '#f2e2c2', dark: '#4a3418', slope: 0.16, earRound: true, snoutLen: 0.12, spots: true, mane: null, tailThick: 0.07 });
hyena.g.name = 'hiena';
// hiena espelhada (scale.x negativo em poseQuad) p/ encarar o lobo mantendo o
// lado das manchas/olho p/ a câmera; rotação dela é +ângulo (ver poseQuad)

// osso grande da disputa (quebra na BOCA da hiena — ancorado em draw())
const bone = new THREE.Group(); bone.scale.setScalar(0.85); scene.add(bone);
const boneHalves = [];
for (const dir of [1, -1]) {
  const half = new THREE.Group(); bone.add(half);
  mesh(new THREE.CapsuleGeometry(0.11, 0.42, 5, 12), toon('#fff6e0'), { parent: half, pos: [dir * 0.26, 0, 0], rot: [0, 0, Math.PI / 2], outlineW: 0.016 });
  for (const dy of [0.13, -0.13]) {
    mesh(new THREE.SphereGeometry(0.17, 12, 10), toon('#fff6e0'), { parent: half, pos: [dir * 0.55, dy, 0], outlineW: 0.016 });
  }
  boneHalves.push(half);
}
// alcateia (v2): 3 lobos articulados de verdade sobre a crista de pedra,
// silhuetas inteiras e distintas atrás/acima do lobo principal, sem tocar a
// hiena (cabeças em x ≈ -1,68/-0,85/+0,02; hiena em x ≥ +0,40 nessa rodada)
const PACK = [
  { q: makeQuad({ fur: '#5f6b82', pale: '#c9d2e2', dark: '#232936', slope: 0, earRound: false, snoutLen: 0.24, spots: false, mane: '#48536a', tailThick: 0.13 }),
    keys: [[0, -2.15, -0.02, 0.82, 0.82], [29.562, -2.15, -0.02, 0.82, 0.82]], z: -2.95, phase: 0.7, feetY: -1.04 },
  { q: makeQuad({ fur: '#76839c', pale: '#dde4f0', dark: '#2e3442', slope: 0, earRound: false, snoutLen: 0.24, spots: false, mane: '#5a657c', tailThick: 0.13 }),
    keys: [[0, -1.25, -0.04, 0.74, 0.85], [29.562, -1.25, -0.04, 0.74, 0.85]], z: -3.25, phase: 2.4, feetY: -0.96 },
  { q: makeQuad({ fur: '#4e5a70', pale: '#b9c4d8', dark: '#1d232f', slope: 0, earRound: false, snoutLen: 0.24, spots: false, mane: '#3c465a', tailThick: 0.13 }),
    keys: [[0, -0.35, -0.28, 0.66, 0.79], [29.562, -0.35, -0.28, 0.66, 0.79]], z: -2.95, phase: 4.1, feetY: -1.10 },
];
for (const p of PACK) { p.q.g.name = 'alcateia'; p.q.g.visible = false; }
// troféu da mordida (veredito)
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
// confetes do veredito/voto
const confetti = [];
{
  const cols = ['#ffe45c', '#ff8a5c', '#7ad0ff', '#b8f26b', '#ff7ab8'];
  for (let i = 0; i < 40; i++) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.02),
      new THREE.MeshBasicMaterial({ color: cols[i % 5] }));
    b.userData = { x: -0.6 + (i % 10) * 0.34, off: (i * 0.37) % 1, z: -0.6 + (i % 4) * 0.45, spin: 2 + (i % 5) };
    b.visible = false; scene.add(b); confetti.push(b);
  }
}
function contactShadow() {
  const s = new THREE.Mesh(new THREE.CircleGeometry(1.05, 24),
    new THREE.MeshBasicMaterial({ color: '#7a4416', transparent: true, opacity: 0.34 }));
  s.rotation.x = -Math.PI / 2; s.position.y = groundY + 0.02; s.scale.set(1.3, 0.5, 1); scene.add(s);
  return s;
}
const wolfShadow = contactShadow(), hyenaShadow = contactShadow();
// sombra de contato de cada lobo da alcateia sobre a crista de pedra
for (const p of PACK) {
  p.shadow = contactShadow();
  p.shadow.position.set(p.keys[0][1], p.feetY + 0.02, p.z);
  p.shadow.scale.set(1.3 * p.keys[0][3], 0.5 * p.keys[0][3], 1);
  p.shadow.visible = false;
}
outline(scene);
const post = makePost(renderer, W, H);
post.finalMat.uniforms.uSat.value = 1.16;

// ------------------------------------------------ coreografia (função pura de t)
// [t, x, y, escala, ângulo] — y = centro do corpo, patas no chão quando
// y = groundY + 1,25·escala. Ângulo ≈ 0,82 rad = corpo em 3/4 de frente um
// pro outro (focinho p/ o centro e p/ a câmera, cauda p/ fora e p/ trás):
// é o que permite os DOIS inteiros e separados no vertical, grandes, em
// todas as cenas. Close de um = ele cresce no SEU lado e o outro recua p/ o
// lado dele (nunca avança sobre o outro — era o bug ALTO da v1).
// Cabeça local x≈0,84, focinho x≈1,24, cauda x≈-1,55 (projeção ×cos(ângulo)).
const WOLF_KEYS = [
  [0, -1.22, -0.90, 1.16, 0.85], [3.78, -1.05, -0.68, 1.34, 0.79],
  [8.73, -1.58, -1.20, 0.92, 0.77], [12.24, -1.62, -1.23, 0.90, 0.77],
  [15.48, -0.78, -0.83, 1.22, 0.82], [19.06, -1.18, -1.00, 1.08, 0.81],
  [22.60, -1.38, -1.13, 0.98, 0.79], [25.69, -1.22, -0.90, 1.16, 0.85],
  [29.562, -1.22, -0.90, 1.16, 0.85],
];
const HYENA_KEYS = [ // y +0,05: traseira mais baixa (slope) não afunda
  [0, 1.22, -0.85, 1.16, 0.85], [3.78, 1.55, -1.15, 0.92, 0.77],
  [8.73, 1.02, -0.60, 1.36, 0.79], [12.24, 0.98, -0.58, 1.38, 0.79],
  [15.48, 1.52, -1.13, 0.94, 0.77], [19.06, 1.18, -0.88, 1.14, 0.81],
  [22.60, 1.12, -0.70, 1.28, 0.81], [25.69, 1.22, -0.85, 1.16, 0.85],
  [29.562, 1.22, -0.85, 1.16, 0.85],
];
const at = (keys, t, i) => kf(keys.map(k => [k[0], k[i]]), t);
// cor do céu por microcena (cenário muda de verdade entre atos)
const SKY = ['#f2994a', '#f7a54e', '#f28a4a', '#e87a4e', '#d96a5e', '#e88a52', '#f7a54e', '#f2994a'];
const SKY_T = [0, 3.78, 8.73, 12.24, 15.48, 19.06, 22.60, 25.69];
function skyAt(t) {
  let i = 0; while (i < SKY_T.length - 1 && t >= SKY_T[i + 1]) i++;
  const c = new THREE.Color(SKY[i]);
  scene.background.copy(c); scene.fog.color.copy(c);
  for (const m of skyMats) { if (m.color) m.color.copy(c); if (m.uniforms && m.uniforms.uColor) m.uniforms.uColor.value.copy(c); }
}
function poseQuad(q, keys, t, opt) {
  const x = at(keys, t, 1), y = at(keys, t, 2), s = at(keys, t, 3), ry = at(keys, t, 4);
  const bounce = Math.abs(Math.sin(t * opt.bounceHz + opt.phase)) * opt.bounceAmp;
  q.g.position.set(x + (opt.lunge || 0), y + bounce, opt.z || 0);
  // lobo (sem espelho): rotation.y = -ângulo → focinho p/ direita e p/ câmera.
  // hiena (espelhada scale.x<0): rotation.y = +ângulo → focinho p/ esquerda e
  // p/ câmera, lado das manchas visível. (Na v1 o sinal dela era invertido:
  // cabeça p/ trás, escondida atrás do lobo.)
  const mirror = q === hyena ? -1 : 1;
  q.g.scale.set(mirror * s, s, s);
  q.g.rotation.y = ry * (mirror < 0 ? 1 : -1);
  q.body.rotation.z = Math.sin(t * 2.2 + opt.phase) * 0.03 + (opt.lean || 0);
  // patas: trote de competição no lugar, contato com o chão
  const trot = opt.trot;
  for (const leg of q.legs) {
    const ph = t * 7 + opt.phase + (leg.front ? 0 : Math.PI) + (leg.side < 0 ? Math.PI : 0);
    leg.hip.rotation.z = Math.sin(ph) * 0.5 * trot + (leg.front ? 0.05 : -0.05) * (1 - trot);
    leg.knee.rotation.z = (Math.sin(ph - 1.0) * 0.55 - 0.18) * trot - 0.06 * (1 - trot);
  }
  q.tail.forEach((seg, i) => { seg.rotation.z = 0.3 + Math.sin(t * 4.5 + opt.phase - i * 0.9) * 0.25; seg.rotation.y = Math.sin(t * 3 + opt.phase - i) * 0.2; });
  q.head.rotation.z = (opt.headTilt || 0) + Math.sin(t * 2.6 + opt.phase) * 0.05;
  // mandíbula: abre e fecha na mordida (dobradiça), abertura LIMITADA a
  // 0,45 rad — nunca pende como aba branca vertical (bug ALTO da v1)
  q.jaw.rotation.z = -clamp(opt.jawOpen || 0, 0, 0.45);
  return { x, s, angle: ry };
}
const CAM_KEYS = [ // corte seco por fala; câmera quase frontal e recuada o
  // bastante p/ os dois animais inteiros (cabeça+pescoço+cauda) em toda cena
  [0, [0, 0.70, 11.6], [0, 0.20, 0], 46],
  [3.78, [-0.35, 0.30, 10.8], [-0.10, 0.15, 0], 47],
  [8.73, [0.35, 0.35, 10.8], [0.10, 0.15, 0], 47],
  [12.24, [0.30, 0.60, 11.0], [0.05, 0.25, 0], 46],
  [15.48, [-0.30, 0.80, 11.8], [-0.05, 0.35, 0], 45],
  [19.06, [0.25, 0.55, 11.4], [0, 0.25, 0], 46],
  [22.60, [0.25, 0.65, 11.4], [0.05, 0.30, 0], 46],
  [25.69, [0, 0.70, 11.6], [0, 0.20, 0], 46],
  [29.562, [0, 0.70, 11.3], [0, 0.20, 0], 46],
];
function shotCam(t) {
  let i = 0; while (i < CAM_KEYS.length - 2 && t >= CAM_KEYS[i + 1][0]) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = clamp((t - a[0]) / Math.max(0.001, b[0] - a[0]), 0, 1);
  return { pos: [a[1][0] + Math.sin(t * 0.9) * 0.08, a[1][1] + Math.sin(t * 1.3) * 0.05, a[1][2] - 0.4 * u], tgt: a[2], fov: a[3] };
}

// ------------------------------------------------ overlay: placar + medidor (sem pill no topo)
function scoreAt(t) {
  // rodadas: canino (hiena), osso (hiena), alcateia (lobo), troféu (hiena)
  if (t < 11.4) return [0, 0];
  if (t < 14.6) return [0, 1];
  if (t < 18.2) return [0, 2];
  if (t < 24.6) return [1, 2];
  return [1, 3];
}
function meterAt(t) {
  if (t >= T.l2[0] && t < T.l3[0]) {
    const u = sstep(5.2, 8.0, t); return ['LOBO', Math.round(494 * easeOut(u)), '#dfe6f2'];
  }
  if (t >= T.l3[0] && t < T.l4[0]) {
    const u = sstep(9.4, 11.6, t); return ['HIENA', Math.round(566 * easeOut(u)), '#ffe45c'];
  }
  return null;
}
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
  octx.textAlign = 'center'; octx.textBaseline = 'middle';
  octx.lineWidth = size * 0.14; octx.strokeStyle = 'rgba(74,38,6,0.92)'; octx.lineJoin = 'round';
  octx.strokeText(txt, cx, cy);
  octx.fillStyle = fill; octx.fillText(txt, cx, cy);
  octx.restore();
}
function drawOverlay(t) {
  octx.clearRect(0, 0, W, H);
  if (t < 3.7) {
    bigText('LOBO vs HIENA', W / 2, 430, 92, '#ffffff');
    bigText('quem morde mais forte?', W / 2, 540, 58, '#ffe45c');
  }
  const m = meterAt(t);
  if (m) {
    const pop = 1 + pulse(t, m[0] === 'LOBO' ? 7.9 : 11.5, 0.5) * 0.16;
    pillText(`${m[0]}  ${m[1]} N`, W / 2, 1280, 64, '#4a2c08', m[2], pop);
  }
  if (t >= T.l4[0] && t < T.l5[0]) pillText('QUEBRA ATÉ OSSO!', W / 2, 1280, 58, '#ffffff', 'rgba(122,66,16,0.92)');
  if (t >= T.l5[0] && t < T.l6[0]) pillText('PONTO DA EQUIPE!', W / 2, 1280, 58, '#4a2c08', '#dfe6f2');
  if (t >= T.l6[0] && t < T.l7[0]) pillText('ALCATEIA ≠ MORDIDA', W / 2, 1280, 58, '#ffffff', 'rgba(122,66,16,0.92)');
  if (t >= T.l7[0] && t < T.l8[0]) pillText('HIENA LEVA O TROFÉU!', W / 2, 1280, 58, '#4a2c08', '#ffe45c', 1 + pulse(t, 24.5, 0.6) * 0.12);
  // placar de madeira no terço inferior, acima da legenda
  const [sw, sh] = scoreAt(t);
  const popS = 1 + pulse(t, 11.4, 0.5) * 0.1 + pulse(t, 14.6, 0.5) * 0.1 + pulse(t, 18.2, 0.5) * 0.1 + pulse(t, 24.6, 0.6) * 0.14;
  pillText(`LOBO ${sw} × ${sh} HIENA`, W / 2, 1400, 62, '#ffffff', 'rgba(90,52,18,0.94)', popS);
  if (t > T.l8[0] + 0.6) {
    pillText('COMENTA UMA PALAVRA!', W / 2, 1520, 54, '#4a2c08', '#ffe45c', 1 + Math.sin(t * 4) * 0.02);
  }
}

const _headW = new THREE.Vector3();
function draw(t) {
  skyAt(t);
  // mordidas sincronizadas às falas (abertura contida, ver poseQuad)
  const wolfChomp = (t > 4.6 && t < 8.4) ? (0.5 + 0.5 * Math.sin(t * 9)) * 0.40 : 0.10 + pulse(t, 0.6, 0.7) * 0.28;
  const hyenaChomp = (t > 9.2 && t < 15.2) ? (0.5 + 0.5 * Math.sin(t * 9.5)) * 0.42 : 0.10 + pulse(t, 1.4, 0.7) * 0.28;
  const wolfHowl = sstep(16.2, 16.9, t) * (1 - sstep(18.4, 19.0, t));
  const wolfSheep = sstep(19.4, 20.2, t) * (1 - sstep(22.2, 22.6, t));
  const hyenaLaugh = (t > 19.6 && t < 22.4) ? Math.abs(Math.sin(t * 10)) * 0.16 : 0;
  const wp = poseQuad(wolf, WOLF_KEYS, t, {
    phase: 0, bounceHz: 3.4, bounceAmp: 0.05, trot: t < 19 ? 0.75 : 0.25,
    // uivo = focinho p/ CIMA (+tilt); envergonhado = focinho p/ baixo
    jawOpen: wolfChomp + wolfHowl * 0.28, headTilt: wolfHowl * 0.55 - wolfSheep * 0.35,
    lean: pulse(t, 0.5, 1.2) * 0.08, z: 0.25,
  });
  const hp = poseQuad(hyena, HYENA_KEYS, t, {
    phase: 2.1, bounceHz: 3.8, bounceAmp: 0.05 + hyenaLaugh, trot: 0.75,
    jawOpen: hyenaChomp, headTilt: hyenaLaugh * 0.8, lean: pulse(t, 1.3, 1.2) * 0.08, z: 0.25,
  });
  wolfShadow.position.set(wp.x, groundY + 0.02, 0.3);
  wolfShadow.scale.set(1.3 * wp.s, 0.5 * wp.s, 1);
  hyenaShadow.position.set(hp.x, groundY + 0.02, 0.3);
  hyenaShadow.scale.set(1.3 * hp.s, 0.5 * hp.s, 1);
  // osso: descansando no chão entre os dois até a rodada dele; depois
  // ANCORADO NA BOCA DA HIENA (posição real da cabeça dela no mundo, dentes
  // no centro do osso, atravessado na boca) e quebra ali em 14,4s
  scene.updateMatrixWorld(true);
  hyena.head.getWorldPosition(_headW);
  const mouthX = _headW.x - Math.cos(hp.angle) * 0.46 * hp.s;
  const mouthY = _headW.y - 0.17 * hp.s;
  const mouthZ = _headW.z + Math.sin(hp.angle) * 0.46 * hp.s + 0.12;
  const boneK = sstep(12.0, 12.6, t);
  bone.visible = t < 15.4;
  bone.position.set(lerp(0, mouthX, boneK), lerp(groundY + 0.30, mouthY, boneK), lerp(0.75, mouthZ, boneK));
  bone.rotation.set(0, lerp(0.2, 0.6, boneK), lerp(0.12, -0.10, boneK));
  const crack = sstep(14.35, 14.75, t);
  const boneFall = sstep(14.55, 15.15, t);
  boneHalves[0].position.set(crack * 0.50, crack * 0.20 - boneFall * 2.45, 0);
  boneHalves[0].rotation.z = crack * 0.9;
  boneHalves[1].position.set(-crack * 0.50, crack * 0.12 - boneFall * 2.55, 0);
  boneHalves[1].rotation.z = -crack * 1.1;
  // alcateia: 3 lobos na crista durante as rodadas da equipe (15,5–22,6s),
  // uivando junto no ponto da equipe, alertas na rodada seguinte
  const packOn = t >= 15.4 && t < 22.65;
  for (const p of PACK) {
    p.q.g.visible = packOn; p.shadow.visible = packOn;
    if (packOn) poseQuad(p.q, p.keys, t, {
      phase: p.phase, bounceHz: 2.6, bounceAmp: 0.02, trot: 0.12, z: p.z,
      jawOpen: 0.08 + wolfHowl * 0.30, headTilt: 0.12 + wolfHowl * 0.50,
    });
  }
  // troféu desce JUNTO À HIENA vencedora (patas dianteiras dela, lado direito
  // do quadro) no veredito e fica lá no voto — nunca entre as patas do lobo
  const trK = sstep(23.2, 24.4, t);
  trophy.visible = trK > 0.02;
  trophy.position.set(hp.x - 0.45 * hp.s, lerp(2.6, groundY + 0.40, easeOut(trK)) + Math.sin(t * 2.6) * 0.04, 1.0);
  trophy.rotation.y = Math.sin(t * 1.8) * 0.35;
  confetti.forEach((b) => {
    b.visible = t > 23.6;
    const u = (b.userData.off + (t - 23.6) * 0.22) % 1;
    b.position.set(b.userData.x + Math.sin(t * 2 + b.userData.off * 9) * 0.15, 2.6 - u * 4.6, b.userData.z);
    b.rotation.set(t * b.userData.spin, t * b.userData.spin * 0.7, 0);
  });
  for (const s of swayers) s.pivot.rotation.z = Math.sin(t * 1.9 + s.phase) * 0.14;
  for (const c of clouds) {
    const span = 13;
    c.position.set(-6.5 + ((c.userData.x + 6.5 + t * c.userData.sp) % span), c.userData.y, c.userData.z);
  }
  dust.forEach((b) => {
    const u = (b.userData.off + t * 0.05) % 1;
    b.position.set(-4.5 + u * 9, b.userData.y + Math.sin(t * 1.4 + b.userData.off * 12) * 0.12, b.userData.z);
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
window.__state = { wolf, hyena, camera, shotCam };
