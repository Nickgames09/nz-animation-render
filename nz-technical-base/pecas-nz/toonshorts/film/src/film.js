// NZ animações — teste toonshorts roundfolk: "A borboleta que enxerga o invisível" (12 s, 3 planos).
// Adaptado de examples/roundfolk/src/film.js de sannatkrdev-art/toonshorts-skill (MIT,
// commit 7d6d0cf9154a4eb5a5037a30d80e40e0e0557886). Os demais src/ (util, folk, world, pops, post)
// NÃO são copiados para cá: o workflow os obtém do clone pinned e só sobrescreve este film.js.
//
// DECISÃO DE DURAÇÃO: manter os 12 s originais, sem fator de tempo 2x.
// Reescalar tudo para ~24 s deixaria a ação em câmera lenta estranha: o pulo da menina duraria
// ~0,84 s flutuando, a queda da maçã ~0,9 s (gravidade de Lua), a caminhada cairia para ~0,5 m/s
// e piscadas/folhas também desacelerariam (tudo é função do mesmo t). Em vez disso a narração
// pt-BR foi escrita curta (6 linhas, ~29 palavras) para caber nos 12 s — ver ../roteiro.md.
// Bônus: metade dos frames (360 a 30 fps) para renderizar em CPU no Actions.
//
// Novidade em relação ao exemplo: uma borboleta 3D (corpo cápsula, 4 asas planas coloridas que
// batem, antenas com pontas) voa ao redor da menina/maçã durante os três planos e pousa na maçã
// depois que ela cai nas mãos da menina. Tudo é função pura de t; window.seek(t) desenha o frame.
import * as THREE from 'three';
import { clamp, lerp, sstep, easeOut, easeIn, track, outline, toon, mesh } from './util.js';
import { person, act, faceAll, handPos, headPos } from './folk.js';
import { buildWorld, APPLE_HANG } from './world.js';
import { makePost } from './post.js';
import { drawPop } from './pops.js';

const W = 1080, H = 1920;
window.DUR = 15.5; // NZ: narracao Voz C 15.4s; beats originais 0-12s, fecho segura o pouso
export const SHOTS = [0, 4.2, 8.2];        // shot start times (A walk-in, B the problem, C the fix)
export const T = { stop: 3.2, spot: 3.35, hops: [4.55, 5.05, 5.55], sweat: 6.05, gStop: 6.9, think: 7.3, idea: 7.75, tap: 8.45, drop: 8.75, catch: 9.2, laugh: 9.55, heart: 10.0, land: 10.75 };
export const POPS = [
  { at: T.spot, icon: '!', who: 'girl' },
  { at: T.sweat, icon: 'sweat', who: 'girl', dur: 1.1 },
  { at: T.think, icon: '?', who: 'gramps', dur: 0.8 },
  { at: T.catch, icon: '!', who: 'girl', dur: 0.6 },
  { at: T.heart, icon: 'heart', who: 'girl', dur: 1.6 },
];

// ---------------------------------------------------------------- renderer, light, set
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; ov.style.zIndex = 2; document.body.appendChild(ov);
const octx = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#e6dcc0', 30, 170);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.1, 500);
const SUN_DIR = new THREE.Vector3(-0.5, 0.72, 0.55).normalize();      // light comes from front-left, high
scene.add(new THREE.HemisphereLight('#b8d8ff', '#a08850', 1.5));
const sun = new THREE.DirectionalLight('#fff0d0', 3.0);
sun.castShadow = true;
// 2048 (exemplo usa 4096): no Actions o render é CPU (SwiftShader, sem GPU) e o shadow pass
// rasteriza a cena inteira de novo; 2048 corta esse custo ~4x. O frustum da sombra tem 20 m,
// então 2048 ≈ 1 cm/texel com radius 3 — a borda fica um pouco mais macia, sem perda visível
// num vídeo toon 1080x1920. Se um dia renderizar com GPU, voltar para 4096.
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -10; c.right = 10; c.top = 10; c.bottom = -10; c.near = 1; c.far = 80; }
sun.target.position.set(0, 0, -1); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 40);
scene.add(sun, sun.target);

const world = buildWorld(scene, SUN_DIR);
const girl = person({ body: 'child', outfit: { kind: 'dress', top: '#f2b23a', bottom: '#d8822a', stripe: '#f8d27a' }, hair: { style: 'bun', col: '#3a2418' }, shoes: '#c84a3a', seed: 3 });
const gramps = person({ body: 'elder', outfit: { kind: 'coat', top: '#3f6aa8', buttons: '#f2d27a' }, hair: { style: 'bald', col: '#e8e4dc' }, hat: 'beanie', hatCol: '#d24a3a', seed: 8 });
scene.add(girl, gramps);

// ---------------------------------------------------------------- a borboleta (ultravioleta)
// Grupo com frente em +Z. As 4 asas nascem em pivôs colados no tórax (raiz da forma em x=0,
// coberta pela esfera do tórax) e giram em torno do eixo Z do corpo para bater — nenhuma parte
// flutua: manchas são filhas do mesmo pivô, a 3 mm acima da asa; antenas/pernas saem do corpo.
const butterfly = new THREE.Group();
butterfly.name = 'borboleta-uv';
butterfly.rotation.order = 'YXZ';           // yaw, depois pitch, depois roll
const wingPivots = [];                      // { pivot, side, fore }

function wingGeo(side, fore) {
  // forma no plano XY (x = para fora, y = para a frente); rotateX(PI/2) deita no plano XZ com +Y -> +Z
  const s = new THREE.Shape();
  if (fore) {                               // asa dianteira: maior, ponta arredondada para a frente
    s.moveTo(0, 0.045);
    s.bezierCurveTo(side * 0.10, 0.17, side * 0.22, 0.21, side * 0.27, 0.13);
    s.bezierCurveTo(side * 0.30, 0.07, side * 0.24, -0.015, side * 0.13, -0.035);
    s.bezierCurveTo(side * 0.07, -0.045, side * 0.02, -0.03, 0, -0.02);
  } else {                                  // asa traseira: menor e redonda, para trás
    s.moveTo(0, 0.01);
    s.bezierCurveTo(side * 0.12, 0.03, side * 0.21, -0.02, side * 0.22, -0.09);
    s.bezierCurveTo(side * 0.23, -0.17, side * 0.13, -0.24, side * 0.06, -0.20);
    s.bezierCurveTo(side * 0.02, -0.17, 0, -0.08, 0, 0.01);
  }
  s.closePath();
  const g = new THREE.ShapeGeometry(s, 24);
  g.rotateX(Math.PI / 2);
  return g;
}

function buildButterfly() {
  const bodyMat = toon('#3a2a5e');
  const darkMat = toon('#241a3e');
  // abdômen (cápsula deitada no eixo Z), tórax e cabeça
  mesh(new THREE.CapsuleGeometry(0.027, 0.12, 4, 12), bodyMat,
    { parent: butterfly, pos: [0, 0, -0.045], rot: [Math.PI / 2, 0, 0], outlineW: 0.016 });
  mesh(new THREE.SphereGeometry(0.042, 16, 12), bodyMat,
    { parent: butterfly, pos: [0, 0.005, 0.035], scale: [0.9, 0.95, 1.25], outlineW: 0.018 });
  mesh(new THREE.SphereGeometry(0.036, 16, 12), bodyMat,
    { parent: butterfly, pos: [0, 0.014, 0.115], outlineW: 0.015 });
  // olhos
  for (const side of [1, -1]) {
    const eye = mesh(new THREE.SphereGeometry(0.013, 10, 8), toon('#14101f'),
      { parent: butterfly, pos: [side * 0.02, 0.024, 0.14], shadow: false });
    eye.userData.noOutline = true;
  }
  // antenas curvas com pontinha ciano (o "ultravioleta" dela)
  const tipMat = toon('#37e0ff', { emissive: '#37e0ff', emissiveIntensity: 0.55 });
  for (const side of [1, -1]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.012, 0.04, 0.13),
      new THREE.Vector3(side * 0.035, 0.085, 0.17),
      new THREE.Vector3(side * 0.07, 0.11, 0.20),
    ]);
    const ant = mesh(new THREE.TubeGeometry(curve, 12, 0.0035, 6), darkMat,
      { parent: butterfly, shadow: false });
    ant.userData.noOutline = true;
    const tip = mesh(new THREE.SphereGeometry(0.011, 10, 8), tipMat,
      { parent: butterfly, pos: [side * 0.07, 0.11, 0.20], shadow: false });
    tip.userData.noOutline = true;
  }
  // perninhas: saem do tórax para baixo/fora; no pouso encostam na maçã
  for (const side of [1, -1]) {
    for (const [z0, z1] of [[0.06, 0.09], [0.02, 0.02], [-0.02, -0.05]]) {
      const a = new THREE.Vector3(side * 0.025, -0.025, z0);
      const b = new THREE.Vector3(side * 0.075, -0.085, z1);
      const leg = mesh(new THREE.CylinderGeometry(0.0032, 0.004, a.distanceTo(b), 5), darkMat,
        { parent: butterfly, shadow: false });
      leg.position.copy(a).add(b).multiplyScalar(0.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      leg.userData.noOutline = true;
    }
  }
  // asas: camada escura 6% maior por baixo (vira a borda/verso), cor por cima, manchas UV brilhantes
  const foreMat = toon('#7c4dff', { side: THREE.DoubleSide, emissive: '#5a2ee0', emissiveIntensity: 0.28 });
  const hindMat = toon('#b04dff', { side: THREE.DoubleSide, emissive: '#8a2ee0', emissiveIntensity: 0.28 });
  const underMat = toon('#2a1c4e', { side: THREE.DoubleSide });
  const spotCyan = toon('#37e0ff', { emissive: '#37e0ff', emissiveIntensity: 0.7 });
  const spotGold = toon('#ffd23a', { emissive: '#ffb52a', emissiveIntensity: 0.45 });
  for (const side of [1, -1]) {
    for (const fore of [true, false]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * (fore ? 0.018 : 0.016), fore ? 0.025 : 0.018, fore ? 0.035 : -0.03);
      butterfly.add(pivot);
      const geo = wingGeo(side, fore);
      mesh(geo, underMat, { parent: pivot, pos: [0, -0.0025, 0], scale: [1.06, 1, 1.06], receive: false });
      mesh(geo, fore ? foreMat : hindMat, { parent: pivot, receive: false });
      const spots = fore
        ? [[0.19, 0.10, 0.035, spotCyan], [0.115, 0.045, 0.021, spotGold]]
        : [[0.13, -0.13, 0.03, spotCyan], [0.065, -0.075, 0.017, spotGold]];
      for (const [x, z, r, mat] of spots) {
        const sg = new THREE.CircleGeometry(r, 20);
        sg.rotateX(-Math.PI / 2);           // deitada, virada para cima, colada na asa
        mesh(sg, mat, { parent: pivot, pos: [side * x, 0.003, z], shadow: false, receive: false });
      }
      wingPivots.push({ pivot, side, fore });
    }
  }
}
buildButterfly();
scene.add(butterfly);
outline(scene);                             // corpo/cabeça ganham contorno; asas DoubleSide são puladas pelo util
const post = makePost(renderer, W, H);
post.finalMat.uniforms.uSat.value = 1.12;

// trajetória de voo: pontos-chave [t, [x,y,z]] interpolados com Catmull-Rom (velocidade contínua,
// sem as paradas do ease cúbico). Ela acompanha a menina, orbita a maçã, assusta com a batida,
// desce atrás da maçã e paira na frente da menina antes de pousar.
const BF_KEYS = [
  [0.0, [-2.55, 1.30, 0.95]],   // já em quadro no frame 1, à frente da menina (hook)
  [1.4, [-1.95, 1.62, 0.60]],
  [2.6, [-1.20, 1.92, 0.40]],
  [3.35, [-0.82, 2.20, 0.32]],  // menina avista a maçã; borboleta ao lado dela
  [4.4, [-0.02, 2.30, 0.38]],   // contorna a maçã pelo outro lado
  [5.6, [-0.88, 2.02, 0.58]],   // volta observando os pulos
  [6.8, [-0.20, 1.78, 0.78]],
  [7.75, [0.34, 1.90, 0.55]],   // perto do velho pensando
  [8.45, [0.02, 2.28, 0.42]],   // susto com a batida no tronco: sobe
  [8.9, [-0.38, 1.85, 0.62]],   // desce atrás da maçã que cai
  [9.4, [-0.72, 1.35, 0.85]],   // paira na frente da menina
  [10.0, [-0.68, 1.12, 0.80]],  // aproxima para pousar
];
const _p0 = new THREE.Vector3(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _p3 = new THREE.Vector3();
function bfPath(t, out) {
  const K = BF_KEYS;
  if (t <= K[0][0]) return out.set(...K[0][1]);
  if (t >= K[K.length - 1][0]) return out.set(...K[K.length - 1][1]);
  let i = 0;
  while (t > K[i + 1][0]) i++;
  const u = (t - K[i][0]) / (K[i + 1][0] - K[i][0]);
  _p0.set(...K[Math.max(0, i - 1)][1]); _p1.set(...K[i][1]);
  _p2.set(...K[i + 1][1]); _p3.set(...K[Math.min(K.length - 1, i + 2)][1]);
  const u2 = u * u, u3 = u2 * u;
  for (const ax of ['x', 'y', 'z']) {
    out[ax] = 0.5 * ((2 * _p1[ax]) + (-_p0[ax] + _p2[ax]) * u
      + (2 * _p0[ax] - 5 * _p1[ax] + 4 * _p2[ax] - _p3[ax]) * u2
      + (-_p0[ax] + 3 * _p1[ax] - 3 * _p2[ax] + _p3[ax]) * u3);
  }
  return out;
}
const _bf = new THREE.Vector3(), _bfA = new THREE.Vector3(), _bfB = new THREE.Vector3(), _bfT = new THREE.Vector3();
const angLerp = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
function placeButterfly(t) {
  const landK = sstep(9.9, T.land, t);                    // 0 voando -> 1 pousada na maçã
  bfPath(t, _bf);
  _bf.y += Math.sin(t * 6.3) * 0.028 * (1 - landK);       // balancinho de voo, some no pouso
  _bf.x += Math.sin(t * 2.1) * 0.02 * (1 - landK);
  // destino do pouso: topo da maçã onde ela estiver (nas mãos da menina, com o quique dela)
  _bfT.copy(world.apple.position).add(_bfA.set(0.01, 0.135, 0.03));
  _bf.lerp(_bfT, landK);
  if (landK > 0 && landK < 1) _bf.y += Math.sin(landK * Math.PI) * 0.08;   // arquinho da descida
  butterfly.position.copy(_bf);
  // orientação: rumo da velocidade em voo; no pouso vira para a câmera (asas bem visíveis)
  bfPath(Math.max(0, t - 0.06), _bfA); bfPath(Math.min(window.DUR, t + 0.06), _bfB);
  const vx = _bfB.x - _bfA.x, vy = _bfB.y - _bfA.y, vz = _bfB.z - _bfA.z;
  const flightYaw = Math.atan2(vx, vz);
  const faceK = sstep(9.2, 10.4, t);
  butterfly.rotation.y = angLerp(flightYaw, 0.45, faceK);
  const horiz = Math.max(0.02, Math.hypot(vx, vz));
  const flightPitch = clamp(-Math.atan2(vy, horiz) * 0.6, -0.45, 0.45);
  butterfly.rotation.x = lerp(flightPitch, -0.08, faceK);
  butterfly.rotation.z = Math.sin(t * 1.7) * 0.08 * (1 - landK);
  // batida das asas: ~5 Hz em voo (legível a 30 fps, sem strobo), abrir/fechar lento pousada.
  // Mistura dois sinais em vez de mudar a frequência dentro do seno (sem salto de fase).
  const flapFlight = 0.38 + 0.62 * Math.sin(t * Math.PI * 2 * 5.0);
  const flapHind = 0.34 + 0.55 * Math.sin(t * Math.PI * 2 * 5.0 - 0.55);   // traseira atrasada
  const flapRest = 0.42 + 0.38 * Math.sin((t - T.land) * Math.PI * 2 * 0.75);
  for (const w of wingPivots) {
    const flap = lerp(w.fore ? flapFlight : flapHind, flapRest * (w.fore ? 1 : 0.92), landK);
    w.pivot.rotation.z = w.side * flap;     // lado +1 sobe com +z, lado -1 sobe com -z
  }
}

// ---------------------------------------------------------------- acting (where, which pose, which face)
// girl: walks in along the path at a steady pace, eases to a stop under the apple
const V0 = 1.0, X0 = -3.32;      // she stops at X0 + V0 * 2.9 = -0.42, right under the apple
function girlX(t) {
  const tc = 2.6;
  if (t < tc) return X0 + V0 * t;
  const u = clamp((t - tc) / 0.6);
  return X0 + V0 * tc + V0 * 0.6 * (u - u * u / 2);
}
function hopAt(t) { let h = 0; for (const h0 of T.hops) { const u = (t - h0) / 0.42; if (u > 0 && u < 1) h = 0.3 * Math.sin(Math.PI * u); } return h; }
function poseGirl(t) {
  girl.position.set(girlX(t), 0, 0.35);
  girl.rotation.y = track([[T.stop - 0.1, Math.PI / 2], [T.stop + 0.4, 0.35], [8.5, 0.35], [8.8, 0.1]], t);
  if (t < T.stop) return act(girl, { pose: 'walk', speed: 1.0 * (t < 2.6 ? 1 : 1 - (t - 2.6) / 0.6 * 0.6), expr: 'calm', look: [0.4, 0] }, t);
  if (t < T.spot) return act(girl, { expr: 'calm', nod: -0.1, look: [0.2, 0.4] }, t);
  if (t < 4.4) return act(girl, { pose: 'up', poseL: 'stand', expr: t < 3.6 ? 'shock' : 'happy', nod: -0.35, look: [0.2, 0.9], poseK: easeOut((t - T.spot) / 0.25) }, t);
  if (t < 6.0) return act(girl, { pose: 'up', expr: 'determined', nod: -0.3, look: [0.1, 0.9], hop: hopAt(t) }, t);
  if (t < 6.5) return act(girl, { expr: 'worried', nod: -0.15, look: [0, 0.5] }, t);
  if (t < 7.75) return act(girl, { expr: 'worried', turn: track([[6.5, 0], [6.8, 0.75]], t), look: [0.9, 0] }, t);
  if (t < 8.5) return act(girl, { expr: 'confused', turn: 0.75, look: [0.9, 0.1], tilt: 0.12 }, t);
  if (t < T.catch) return act(girl, { pose: 'hold', poseL: 'hold', expr: 'shock', nod: -0.35, look: [0, 0.9], poseK: 0.8 * easeOut((t - 8.5) / 0.25) }, t);
  if (t < T.laugh) return act(girl, { pose: 'hold', poseL: 'hold', poseK: 0.8, expr: 'shock', nod: -0.05 }, t);
  return act(girl, { pose: 'hold', poseL: 'hold', poseK: 0.8, expr: t < 10.8 ? 'laugh' : 'happy', hop: 0.12 * Math.max(0, Math.sin(Math.PI * clamp((t - T.laugh) / 0.35))), look: [0.3, 0] }, t);
}
// the old man: strolls in from the right, stops, looks at the girl, then at the apple, taps the trunk
function poseGramps(t) {
  const walkEnd = T.gStop;
  const x = t < walkEnd ? lerp(4.0, 0.62, clamp((t - 4.4) / (walkEnd - 4.4))) : track([[8.2, 0.62], [8.42, 0.42, easeOut], [9.0, 0.42], [9.5, 0.58]], t);
  gramps.position.set(x, 0, -0.35);
  gramps.visible = t > 4.2;
  gramps.rotation.y = track([[walkEnd - 0.1, -Math.PI / 2], [walkEnd + 0.3, -0.55], [8.2, -0.55], [8.35, -1.75], [9.3, -1.75], [9.6, -0.6]], t);
  if (t < walkEnd) return act(gramps, { pose: 'walk', speed: 0.85, expr: 'calm', look: [-0.6, 0] }, t);
  if (t < T.think) return act(gramps, { expr: 'calm', turn: -0.3, look: [-0.9, -0.2] }, t);
  if (t < T.idea) return act(gramps, { pose: 'chin', poseL: 'stand', expr: 'think', nod: -0.25, look: [-0.2, 0.9] }, t);
  if (t < 8.2) return act(gramps, { pose: 'point', poseL: 'stand', expr: 'smug', turn: -0.2, look: [-0.8, 0] }, t);
  if (t < 9.3) return act(gramps, { pose: 'point', poseL: 'stand', expr: t < 8.6 ? 'determined' : 'smug', lean: track([[8.25, 0], [8.45, 0.28, easeIn], [8.7, 0.05]], t), look: [-0.4, 0.3] }, t);
  return act(gramps, { expr: t < 10.8 ? 'laugh' : 'calm', look: [-0.8, 0], lean: -0.06, nod: t < 10.8 ? -0.12 : 0.05 }, t);
}
// the hero apple: hangs and jiggles after the tap, drops at T.drop, lands in her hands at T.catch
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
function placeApple(t) {
  const ap = world.apple;
  if (t < T.drop) {
    const a = t - T.tap, jig = a > 0 ? Math.exp(-a * 4) * Math.sin(a * 30) * 0.06 : 0;
    ap.position.copy(APPLE_HANG).add(_a.set(jig, Math.abs(jig) * 0.3, 0));
    ap.rotation.set(0, 0, -jig * 2);
  } else {
    handPos(girl, 0, _a); handPos(girl, 1, _b); _a.add(_b).multiplyScalar(0.5); _a.y += 0.0; _a.z += 0.1;
    const u = clamp((t - T.drop) / (T.catch - T.drop));
    const p = APPLE_HANG.clone().lerp(_a, easeIn(u));
    p.y = lerp(APPLE_HANG.y, _a.y, u * u);                                  // falls with gravity
    if (t > T.catch) p.y += Math.max(0, Math.sin((t - T.catch) * 18)) * Math.exp(-(t - T.catch) * 8) * 0.05;   // small bounce in the hands
    ap.position.copy(p);
    ap.rotation.set(u * 2.5, 0, u * 1.5);
  }
  // the twig from the crown to the apple; it is gone once the apple drops
  const tw = world.twig, top = new THREE.Vector3(APPLE_HANG.x - 0.03, APPLE_HANG.y + 0.42, APPLE_HANG.z - 0.08);
  tw.visible = t < T.drop;
  const from = ap.position.clone().add(new THREE.Vector3(0, 0.12, 0));
  tw.position.copy(from).add(top).multiplyScalar(0.5);
  tw.scale.set(1, from.distanceTo(top), 1);
  tw.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(from).normalize());
}

// ---------------------------------------------------------------- camera: one designed angle per shot, always drifting
function shotCam(t) {
  if (t < SHOTS[1]) {
    // A: low three-quarter tracking shot beside the girl; at the stop it tilts up to find the apple
    const gx = girlX(t), up = sstep(3.0, 4.0, t);
    return { pos: [gx + 1.35, 0.85 + up * 0.1, 4.4 - t * 0.08], tgt: [gx + 0.2, lerp(0.8, 1.25, up), 0.2], fov: 40, focus: [gx, 0.95, 0.35] };
  }
  if (t < SHOTS[2]) {
    // B: wider eye-level two-shot; the tree, the girl and the empty space the old man walks into
    const u = (t - SHOTS[1]) / (SHOTS[2] - SHOTS[1]);
    return { pos: [lerp(0.55, 0.4, u), lerp(1.15, 1.25, u), lerp(5.6, 5.1, u)], tgt: [0.08, 1.15, -0.3], fov: 38, focus: [0.0, 1.0, 0.0] };
  }
  // C: low angle close two-shot; empurra um pouco mais perto no fim para o pouso da borboleta
  // na maçã (T.land) ficar grande no quadro, com foco nela/menina.
  const u = (t - SHOTS[2]) / (window.DUR - SHOTS[2]);
  return {
    pos: [lerp(0.2, 0.05, u), lerp(1.0, 1.02, u), lerp(4.3, 3.6, u)],
    tgt: [lerp(0.05, -0.08, u), lerp(1.16, 1.05, u), -0.15],
    fov: 46, focus: [lerp(-0.2, -0.38, u), 0.95, 0.3],
  };
}
function camShake(t) {   // a short hand-held kick on the tap and on the catch
  let s = 0;
  for (const [t0, amp] of [[T.tap, 0.035], [T.catch, 0.02]]) { const a = t - t0; if (a > 0 && a < 0.5) s += Math.sin(a * 55) * amp * (1 - a / 0.5); }
  return s;
}

// ---------------------------------------------------------------- draw
const _h = new THREE.Vector3();
function screenOf(p) { const v = p.clone().project(camera); return [(v.x * 0.5 + 0.5) * W, (0.5 - v.y * 0.5) * H]; }
function draw(t) {
  world.update(t, { shakeAt: T.tap });
  poseGirl(t); poseGramps(t);
  scene.updateMatrixWorld(true);
  placeApple(t);
  placeButterfly(t);                      // depois da maçã: o pouso acompanha a posição dela
  const c = (window.CAM_OVERRIDE && window.CAM_OVERRIDE(t)) || shotCam(t);
  const k = camShake(t);
  camera.fov = c.fov; camera.position.set(c.pos[0] + k, c.pos[1] + k * 0.6, c.pos[2]);
  camera.lookAt(c.tgt[0], c.tgt[1], c.tgt[2]); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
  faceAll(scene, camera);
  const pc = post.common;
  pc.uFocus.value = new THREE.Vector3(...c.focus).applyMatrix4(camera.matrixWorldInverse).z * -1;
  pc.uRange.value = 1.1; pc.uK.value = 7; pc.uTilt.value = 0;
  post.render(scene, camera, t);
  // overlay: emotion pops above heads
  octx.clearRect(0, 0, W, H);
  for (const ev of POPS) {
    const f = ev.who === 'girl' ? girl : gramps;
    if (!f.visible) continue;
    headPos(f, _h); _h.y += 0.62 * f.userData.scale;
    const [x, y] = screenOf(_h);
    drawPop(octx, ev, t - ev.at, clamp(x + 90, 120, 960), clamp(y, 300, 1400));
  }
}

renderer.compile(scene, camera);
window.seek = async (t) => {
  draw(clamp(+t, 0, window.DUR));
  renderer.getContext().finish();
  await new Promise((r) => requestAnimationFrame(() => r()));
};
window.__state = { girl, gramps, world, camera, shotCam, butterfly };
