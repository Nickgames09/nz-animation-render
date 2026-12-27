// NZ animações — 2026-12-27 12h30: "Polvo vs Golfinho: quem é mais inteligente?"
// Formato X_VS_Y, modelo toonshorts roundfolk (sannatkrdev-art/toonshorts-skill, MIT,
// commit 7d6d0cf9154a4eb5a5037a30d80e40e0e0557886). Só film.js/film.html são nossos: o
// workflow clona o repo pinned e sobrescreve estes dois arquivos sobre examples/roundfolk.
// Identidade NZ por cima do motor: arena submarina própria (areia, corais, ilha ao fundo),
// polvo e golfinho originais grandes em quadro — nada do teste da borboleta (sem menina/
// maçã/velho; nem folk.js nem world.js são importados).
//
// DURAÇÃO: window.DUR = 27.985 s = soma real da Voz C (voz/timings.json: lead 0,12 +
// 8 falas + gaps 0,14 + tail 0,7). Beats abaixo casam com os tempos das falas.
// O cues.json do exemplo tem 12 s fixos: o workflow gera a trilha dele e faz loop com
// ffmpeg até DUR (ver workflow-job.yml / README-entrega.md), sem mexer no schema do cues.
// Tudo é função pura de t; window.seek(t) desenha o frame (contrato do render.js).
import * as THREE from 'three';
import { clamp, lerp, sstep, easeOut, easeIn, track, outline, toon, mesh } from './util.js';
import { makePost } from './post.js';

const W = 1080, H = 1920;
window.DUR = 27.985;
// Tempos das falas (voz/timings.json) e dos pontos do placar:
export const T = {
  l1: [0.12, 3.37], l2: [3.51, 7.743], l3: [7.883, 10.988], l4: [11.128, 14.269],
  l5: [14.409, 17.041], l6: [17.181, 20.25], l7: [20.39, 23.131], l8: [23.271, 27.285],
  lidPop: 6.7,          // tampa do pote voa (round 1)
  p1: 7.4,              // placar 1x0
  p2: 13.9,             // placar 1x1 (espelho)
  p3: 19.9,             // placar 2x1 (coco-ferramenta)
  p4: 22.8,             // placar 2x2 (cooperação) — empate, sem vencedor científico
};
const kf = (keys, t) => track(keys, t);            // [[t, valor], ...]
const pulse = (t, t0, dur) => { const u = (t - t0) / dur; return (u > 0 && u < 1) ? Math.sin(u * Math.PI) : 0; };

// ---------------------------------------------------------------- renderer, luz
const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
const ov = document.createElement('canvas'); ov.width = W; ov.height = H; ov.style.zIndex = 2; document.body.appendChild(ov);
const octx = ov.getContext('2d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#0e7d99');
scene.fog = new THREE.Fog('#0e7d99', 16, 42);
const camera = new THREE.PerspectiveCamera(42, W / H, 0.1, 200);
const SUN_DIR = new THREE.Vector3(-0.35, 0.85, 0.45).normalize();   // luz filtrada pela superfície
scene.add(new THREE.HemisphereLight('#bfeaff', '#1a5a66', 1.6));
const sun = new THREE.DirectionalLight('#fff3d0', 2.8);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3;   // 2048: render CPU no Actions (ver REGISTRO do teste)
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
{ const c = sun.shadow.camera; c.left = -7; c.right = 7; c.top = 7; c.bottom = -7; c.near = 1; c.far = 60; }
sun.target.position.set(0, -0.5, 0); sun.position.copy(sun.target.position).addScaledVector(SUN_DIR, 30);
scene.add(sun, sun.target);

// ---------------------------------------------------------------- cenário: arena submarina NZ
const sandY = -2.25;
{
  const sand = mesh(new THREE.CircleGeometry(16, 40), toon('#e8d29a'), { parent: scene, pos: [0, sandY, -2], rot: [-Math.PI / 2, 0, 0], shadow: false });
  sand.userData.noOutline = true;
  // fundo em gradiente simples: parede distante mais clara no topo (superfície)
  const back = mesh(new THREE.PlaneGeometry(60, 30), toon('#35a7c4'), { parent: scene, pos: [0, 4, -14], shadow: false, receive: false });
  back.userData.noOutline = true;
  // ilha NZ ao fundo, acima da linha d'água: morro de areia + palmeira
  const isle = new THREE.Group(); isle.position.set(-4.6, 3.4, -9); scene.add(isle);
  mesh(new THREE.SphereGeometry(2.6, 20, 14), toon('#eed9a0'), { parent: isle, scale: [1.25, 0.42, 1], shadow: false });
  const trunk = mesh(new THREE.CylinderGeometry(0.09, 0.14, 2.2, 8), toon('#8a5a33'), { parent: isle, pos: [0.4, 1.4, 0], rot: [0, 0, -0.22], shadow: false });
  trunk.userData.noOutline = true;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const leaf = mesh(new THREE.ConeGeometry(0.16, 1.9, 6), toon('#2fae5f'),
      { parent: isle, pos: [0.65 + Math.cos(a) * 0.8, 2.62, Math.sin(a) * 0.8], rot: [Math.sin(a) * 1.15, 0, -Math.cos(a) * 1.15 - 0.2], scale: [1, 1, 0.35], shadow: false });
    leaf.userData.noOutline = true;
  }
  // raios de luz (planos translúcidos inclinados)
  const rayMat = new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.10, depthWrite: false, side: THREE.DoubleSide });
  for (const [x, w] of [[-2.6, 1.5], [-0.4, 2.2], [2.0, 1.3]]) {
    const ray = new THREE.Mesh(new THREE.PlaneGeometry(w, 11), rayMat);
    ray.position.set(x, 1.6, -3.5); ray.rotation.z = 0.32; scene.add(ray);
  }
}
// pedras, corais, algas, conchas (profundidades: frente / meio / fundo)
const swayers = [];
function coral(x, z, s, col) {
  const g = new THREE.Group(); g.position.set(x, sandY, z); g.scale.setScalar(s); scene.add(g);
  const m = toon(col);
  for (const [dx, h, rz] of [[0, 0.85, 0], [-0.22, 0.6, 0.4], [0.22, 0.68, -0.38], [-0.1, 0.45, 0.7], [0.12, 0.5, -0.65]]) {
    mesh(new THREE.CylinderGeometry(0.055, 0.09, h, 7), m, { parent: g, pos: [dx, h / 2, 0], rot: [0, 0, rz] });
    mesh(new THREE.SphereGeometry(0.085, 10, 8), m, { parent: g, pos: [dx - Math.sin(rz) * h * 0.92, Math.cos(rz) * h + 0.03, 0] });
  }
  return g;
}
coral(-2.5, -1.6, 1.15, '#ff7d9c'); coral(2.6, -1.9, 1.3, '#ff9e57'); coral(-3.4, -3.4, 1.7, '#e86a92');
coral(3.6, -3.8, 1.9, '#ff8a5c'); coral(1.9, 1.7, 0.8, '#ff7d9c'); coral(-2.1, 1.9, 0.7, '#ffb35c');
for (const [x, z, s] of [[-3.1, -0.6, 1.0], [3.2, -0.4, 1.25], [-1.7, -3.2, 1.6], [2.2, -3.0, 1.4], [3.0, 1.6, 0.8]]) {
  mesh(new THREE.SphereGeometry(0.55, 14, 10), toon('#7d8fa3'), { parent: scene, pos: [x, sandY + 0.18 * s, z], scale: [s, s * 0.62, s * 0.8] });
}
for (let i = 0; i < 14; i++) {   // algas que balançam
  const x = -3.6 + i * 0.55 + Math.sin(i * 7.3) * 0.18, z = -2.8 + (i % 3) * 0.9, h = 1.0 + (i % 4) * 0.35;
  const pivot = new THREE.Group(); pivot.position.set(x, sandY, z); scene.add(pivot);
  const blade = mesh(new THREE.ConeGeometry(0.09, h, 6), toon(i % 2 ? '#2e9e6b' : '#37b878'),
    { parent: pivot, pos: [0, h / 2, 0], scale: [1, 1, 0.32], shadow: false });
  blade.userData.noOutline = true;
  swayers.push({ pivot, phase: i * 1.37 });
}
for (const [x, z, col] of [[-1.5, 1.2, '#ffd9e8'], [1.4, 1.4, '#fff1c9'], [0.2, -1.8, '#ffd9e8'], [-2.8, 0.6, '#fff1c9']]) {
  mesh(new THREE.SphereGeometry(0.17, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(col),
    { parent: scene, pos: [x, sandY + 0.02, z], scale: [1, 0.75, 1] });
}
// bolhas subindo (loop por função de t)
const bubbles = [];
{
  const bm = new THREE.MeshBasicMaterial({ color: '#eaf9ff', transparent: true, opacity: 0.4 });
  for (let i = 0; i < 34; i++) {
    const r = 0.03 + (i % 5) * 0.016;
    const b = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), bm);
    b.userData = { x: Math.sin(i * 12.9) * 3.4, z: -2.6 + (i % 6) * 0.75, off: (i * 0.618) % 1, sp: 0.10 + (i % 4) * 0.025 };
    scene.add(b); bubbles.push(b);
  }
}

// ---------------------------------------------------------------- POLVO (8 braços presos ao corpo)
const octo = new THREE.Group(); octo.name = 'polvo'; scene.add(octo);
const octoArms = [];       // {pivot, seg2, seg3, base, phase, neuronMats[]}
const OCTO_COL = '#ff7a59', OCTO_DARK = '#e85d3d', OCTO_PALE = '#ffd9c4';
{
  const body = toon(OCTO_COL), dark = toon(OCTO_DARK);
  // manto (cabeça) grande e redondo + saia de onde nascem os braços
  mesh(new THREE.SphereGeometry(0.60, 24, 18), body, { parent: octo, pos: [0, 0.62, 0], scale: [1, 1.12, 0.94], outlineW: 0.02 });
  mesh(new THREE.CylinderGeometry(0.52, 0.68, 0.42, 24), body, { parent: octo, pos: [0, 0.10, 0], outlineW: 0.02 });
  // manchas do manto coladas na superfície
  for (const [x, y, z, r] of [[-0.34, 1.02, 0.34, 0.10], [0.30, 1.12, 0.28, 0.08], [0.05, 1.24, 0.18, 0.07], [-0.48, 0.72, 0.26, 0.08], [0.47, 0.80, 0.24, 0.09]]) {
    const s = mesh(new THREE.SphereGeometry(r, 10, 8), dark, { parent: octo, pos: [x, y, z], scale: [1, 1, 0.45], shadow: false });
    s.userData.noOutline = true;
  }
  // olhos grandes na frente do manto (leitura em miniatura)
  for (const side of [1, -1]) {
    mesh(new THREE.SphereGeometry(0.145, 16, 12), toon('#ffffff'), { parent: octo, pos: [side * 0.255, 0.66, 0.47], shadow: false });
    const pupil = mesh(new THREE.SphereGeometry(0.072, 12, 10), toon('#20242e'), { parent: octo, pos: [side * 0.255, 0.66, 0.585], shadow: false });
    pupil.userData.noOutline = true;
    const glint = mesh(new THREE.SphereGeometry(0.026, 8, 6), toon('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.8 }),
      { parent: octo, pos: [side * 0.23, 0.71, 0.645], shadow: false });
    glint.userData.noOutline = true;
    // bochecha
    const cheek = mesh(new THREE.SphereGeometry(0.085, 10, 8), toon('#ff9d8a'), { parent: octo, pos: [side * 0.42, 0.44, 0.42], scale: [1, 0.8, 0.4], shadow: false });
    cheek.userData.noOutline = true;
  }
  // boquinha
  const mouth = mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 16, Math.PI), toon('#8a3324'),
    { parent: octo, pos: [0, 0.40, 0.545], rot: [0, 0, Math.PI], shadow: false });
  mouth.userData.noOutline = true;
  // 8 braços: base dentro da saia (sobreposta, nunca flutuando), 3 segmentos articulados
  for (let i = 0; i < 8; i++) {
    const f = i / 7;                                   // 0 = esquerda ... 1 = direita
    const bx = lerp(-0.52, 0.52, f);
    const bz = 0.34 - Math.abs(f - 0.5) * 0.85;        // braços do meio mais à frente
    const pivot = new THREE.Group(); pivot.position.set(bx, -0.02, bz); octo.add(pivot);
    const neuronMats = [];
    let parent = pivot, r = 0.115;
    const segs = [];
    for (let s = 0; s < 3; s++) {
      const len = 0.42 - s * 0.07;
      const seg = new THREE.Group(); if (s > 0) seg.position.y = -(0.42 - (s - 1) * 0.07);
      parent.add(seg); segs.push(seg);
      mesh(new THREE.CapsuleGeometry(r, len, 4, 12), body, { parent: seg, pos: [0, -len / 2, 0], outlineW: 0.016 });
      // ventosas claras na frente do braço
      for (let k = 0; k < 3; k++) {
        const su = mesh(new THREE.SphereGeometry(r * 0.42, 8, 6), toon(OCTO_PALE),
          { parent: seg, pos: [0, -len * (0.25 + k * 0.28), r * 0.82], scale: [1, 1, 0.5], shadow: false });
        su.userData.noOutline = true;
      }
      // ponto de neurônio (acende no round dos braços, l3)
      const nm = toon('#ffe45c', { emissive: '#ffd23a', emissiveIntensity: 0 });
      const dot = mesh(new THREE.SphereGeometry(0.045, 8, 6), nm, { parent: seg, pos: [r * 0.75, -len * 0.5, r * 0.55], shadow: false });
      dot.userData.noOutline = true; neuronMats.push(nm);
      parent = seg; r *= 0.78;
    }
    octoArms.push({ pivot, segs, base: lerp(-0.95, 0.95, f), phase: i * 0.9, neuronMats });
  }
}

// ---------------------------------------------------------------- GOLFINHO (nadadeiras presas ao corpo)
function finGeo(len, wid) {   // forma de nadadeira no plano XY, raiz na origem
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(len * 0.35, wid, len * 0.8, wid * 0.75, len, 0);
  s.bezierCurveTo(len * 0.75, -wid * 0.4, len * 0.3, -wid * 0.35, 0, 0);
  return new THREE.ShapeGeometry(s, 16);
}
function buildDolphin(scale, col, bellyCol) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  const body = toon(col), fin = toon(col, { side: THREE.DoubleSide });
  // corpo fusiforme ao longo de X (cabeça em -X, cauda em +X), perfil para a câmera
  const torso = mesh(new THREE.CapsuleGeometry(0.42, 1.05, 6, 18), body,
    { parent: g, pos: [0.05, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.82], outlineW: 0.02 });
  torso.rotation.z = Math.PI / 2 - 0.06;
  mesh(new THREE.SphereGeometry(0.40, 20, 14), body, { parent: g, pos: [-0.72, 0.10, 0], scale: [1.05, 0.95, 0.85], outlineW: 0.02 }); // melão/cabeça
  // focinho (rostro) preso à cabeça, apontando para a esquerda e levemente para baixo
  mesh(new THREE.CylinderGeometry(0.085, 0.17, 0.62, 12), body,
    { parent: g, pos: [-1.22, -0.02, 0], rot: [0, 0, Math.PI / 2 + 0.10], outlineW: 0.016 });
  mesh(new THREE.SphereGeometry(0.09, 10, 8), body, { parent: g, pos: [-1.52, -0.05, 0], shadow: false });
  // barriga clara colada embaixo do corpo
  mesh(new THREE.CapsuleGeometry(0.34, 0.85, 6, 16), toon(bellyCol),
    { parent: g, pos: [-0.02, -0.20, 0.10], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.72], shadow: false });
  // olho logo atrás/acima da base do focinho, dos dois lados
  for (const side of [1, -1]) {
    mesh(new THREE.SphereGeometry(0.075, 12, 10), toon('#ffffff'), { parent: g, pos: [-0.88, 0.16, side * 0.30], shadow: false });
    const pupil = mesh(new THREE.SphereGeometry(0.042, 10, 8), toon('#20242e'), { parent: g, pos: [-0.90, 0.16, side * 0.365], shadow: false });
    pupil.userData.noOutline = true;
  }
  // nadadeira dorsal: raiz dentro do corpo, ponta para trás
  const dorsal = mesh(finGeo(0.62, 0.34), fin, { parent: g, pos: [0.18, 0.34, 0], rot: [0, 0, 2.05] });
  dorsal.userData.noOutline = true;
  // nadadeiras peitorais: raiz no peito, batem (pivot)
  const pecs = [];
  for (const side of [1, -1]) {
    const pivot = new THREE.Group(); pivot.position.set(-0.52, -0.28, side * 0.26); g.add(pivot);
    const f = mesh(finGeo(0.58, 0.20), fin, { parent: pivot, rot: [side * 0.5, side * -0.35, -0.55] });
    f.userData.noOutline = true; pecs.push({ pivot, side });
  }
  // pedúnculo + cauda (fluke horizontal, duas metades presas ao pedúnculo)
  const tail = new THREE.Group(); tail.position.set(0.78, 0.02, 0); g.add(tail);
  mesh(new THREE.CapsuleGeometry(0.17, 0.42, 5, 12), body, { parent: tail, pos: [0.22, 0, 0], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.7], outlineW: 0.016 });
  for (const side of [1, -1]) {
    const fluke = mesh(finGeo(0.55, 0.24), fin, { parent: tail, pos: [0.48, 0, side * 0.02], rot: [-Math.PI / 2, 0, side * 0.5] });
    fluke.userData.noOutline = true;
  }
  return { group: g, tail, pecs };
}
const dolph = buildDolphin(1.0, '#4aa8d8', '#e8f6ff'); dolph.group.name = 'golfinho'; scene.add(dolph.group);
const friend = buildDolphin(0.62, '#6fc3e8', '#eef9ff'); friend.group.name = 'golfinho-amigo'; scene.add(friend.group);
// marca amarela na testa (teste do espelho, l4) — colada no melão
const mark = mesh(new THREE.SphereGeometry(0.085, 10, 8), toon('#ffd23a', { emissive: '#ffb52a', emissiveIntensity: 0.5 }),
  { parent: dolph.group, pos: [-0.80, 0.42, 0.20], scale: [1, 1, 0.5], shadow: false });
mark.userData.noOutline = true;

// ---------------------------------------------------------------- props dos rounds
// Round 1: pote com tampa + estrela dentro; labirinto de conchas atrás
const jar = new THREE.Group(); scene.add(jar);
const jarLid = new THREE.Group();
{
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.30, 0.62, 20, 1, true),
    new THREE.MeshBasicMaterial({ color: '#dff4ff', transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
  glass.position.y = 0.31; jar.add(glass);
  mesh(new THREE.CylinderGeometry(0.30, 0.28, 0.06, 20), toon('#bfe6f5'), { parent: jar, pos: [0, 0.03, 0] });
  jarLid.position.y = 0.66; jar.add(jarLid);
  mesh(new THREE.CylinderGeometry(0.37, 0.37, 0.13, 20), toon('#e84a4a'), { parent: jarLid, outlineW: 0.016 });
  mesh(new THREE.SphereGeometry(0.09, 10, 8), toon('#c73a3a'), { parent: jarLid, pos: [0, 0.10, 0] });
}
const star = new THREE.Group(); jar.add(star);   // estrela-do-mar prêmio dentro do pote
for (let i = 0; i < 5; i++) {
  const a = (i / 5) * Math.PI * 2;
  mesh(new THREE.ConeGeometry(0.085, 0.30, 8), toon('#ffb35c'),
    { parent: star, pos: [Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0], rot: [0, 0, a - Math.PI / 2], scale: [1, 1, 0.55] });
}
mesh(new THREE.SphereGeometry(0.11, 12, 10), toon('#ff9e57'), { parent: star, scale: [1, 1, 0.6] });
const maze = new THREE.Group(); scene.add(maze);  // paredes curvas do labirinto de conchas
for (const [r, arc, rot] of [[1.15, 2.4, 0.4], [0.78, 2.8, 2.6], [0.45, 2.2, 5.2]]) {
  const wall = mesh(new THREE.TorusGeometry(r, 0.09, 8, 28, arc), toon('#f2c9d8'),
    { parent: maze, rot: [Math.PI / 2, 0, rot], scale: [1, 1, 2.6] });
  wall.userData.noOutline = true;
}
// Round 2: espelho com moldura de coral + reflexo simplificado do golfinho
const mirror = new THREE.Group(); scene.add(mirror);
{
  mesh(new THREE.BoxGeometry(1.15, 1.5, 0.09), toon('#ff8a5c'), { parent: mirror, outlineW: 0.018 });
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.3),
    new THREE.MeshBasicMaterial({ color: '#cfeeff' }));
  glass.position.z = 0.055; mirror.add(glass);
  mesh(new THREE.CylinderGeometry(0.07, 0.10, 0.7, 8), toon('#e86a92'), { parent: mirror, pos: [0, -1.05, -0.05] });
}
const reflection = buildDolphin(0.52, '#9fd4ee', '#ffffff');   // reflexo chapado no espelho
reflection.group.scale.z = 0.18; mirror.add(reflection.group);
reflection.group.position.set(0.05, 0.05, 0.10); reflection.group.rotation.y = Math.PI; // encara o golfinho
// Round 3: cascas de coco (ferramenta) + concha grande para empurrar juntos
function coconutHalf() {
  const g = new THREE.Group();
  const shell = mesh(new THREE.SphereGeometry(0.46, 18, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2),
    toon('#7a4a26', { side: THREE.DoubleSide }), { parent: g, outlineW: 0.018 });
  shell.rotation.x = Math.PI;   // tigela virada para cima
  mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 24), toon('#a06a38'), { parent: g, rot: [Math.PI / 2, 0, 0] });
  return g;
}
const cocoA = coconutHalf(); scene.add(cocoA);    // a que o polvo carrega
const cocoB = coconutHalf(); scene.add(cocoB);    // a que fica na areia
const bigShell = new THREE.Group(); scene.add(bigShell);
mesh(new THREE.SphereGeometry(0.42, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), toon('#ffd9e8', { side: THREE.DoubleSide }),
  { parent: bigShell, scale: [1, 0.8, 1], outlineW: 0.016 });
// anéis de assobio (l5/l7)
const rings = [];
for (let i = 0; i < 4; i++) {
  const m = new THREE.MeshBasicMaterial({ color: '#ffe45c', transparent: true, opacity: 0 });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 28), m);
  ring.visible = false; scene.add(ring); rings.push(ring);
}
outline(scene);
const post = makePost(renderer, W, H);
post.finalMat.uniforms.uSat.value = 1.14;

// ---------------------------------------------------------------- coreografia (função pura de t)
// Posições-chave: [t, x, y] — frame 1 os dois já disputando o pote no centro.
const OCTO_KEYS = [[0, -1.05, -0.55], [3.4, -1.0, -0.6], [7.8, -0.95, -0.55], [11, -1.35, -0.7], [14.3, -1.5, -0.75],
  [17.2, -1.15, -0.6], [20.3, -0.95, -0.5], [23.2, -1.0, -0.55], [27.985, -0.95, -0.5]];
const DOLPH_KEYS = [[0, 1.15, 0.55], [3.4, 1.25, 0.6], [7.8, 1.55, 0.85], [11, 1.35, 0.75], [14.3, 0.95, 0.55],
  [17.2, 1.3, 0.8], [20.3, 1.25, 0.7], [23.2, 1.05, 0.55], [27.985, 1.0, 0.6]];
const posAt = (keys, t) => [kf(keys.map(k => [k[0], k[1]]), t), kf(keys.map(k => [k[0], k[2]]), t)];

function poseOctopus(t) {
  const [x, y] = posAt(OCTO_KEYS, t);
  const hop = pulse(t, T.p1, 0.7) * 0.28 + pulse(t, T.p3, 0.7) * 0.28 + pulse(t, T.p4, 0.8) * 0.2;
  octo.position.set(x, y + Math.sin(t * 2.2) * 0.05 + hop, 0);
  octo.rotation.z = Math.sin(t * 1.6) * 0.045;
  octo.rotation.y = kf([[0, 0.25], [3.5, 0.35], [11, 0.1], [17.2, 0.3], [23.2, 0.05], [27.985, 0.05]], t);
  const stilt = sstep(17.6, 18.4, t) * (1 - sstep(20.0, 20.6, t));      // carrega o coco "de pernas de pau"
  const reachJar = sstep(4.2, 5.2, t) * (1 - sstep(6.9, 7.6, t));      // braços na tampa do pote
  for (const arm of octoArms) {
    const wave = Math.sin(t * 3.1 + arm.phase) * 0.16;
    const stiff = arm.base * 1.25;                                       // braços rígidos no stilt-walk
    arm.pivot.rotation.z = lerp(arm.base + wave, stiff, stilt);
    arm.pivot.rotation.x = Math.sin(t * 2.4 + arm.phase * 1.7) * 0.10 * (1 - stilt);
    arm.segs[1].rotation.z = lerp(Math.sin(t * 3.4 + arm.phase + 0.8) * 0.34 - arm.base * 0.35, -arm.base * 0.15, stilt);
    arm.segs[2].rotation.z = lerp(Math.sin(t * 3.8 + arm.phase + 1.6) * 0.42, 0.1 * Math.sign(arm.base || 1), stilt);
    // dois braços da frente sobem e giram a tampa (round 1)
    if (Math.abs(arm.base) < 0.3) {
      arm.pivot.rotation.z = lerp(arm.pivot.rotation.z, arm.base * 0.4 - 2.15, reachJar);
      arm.segs[1].rotation.z = lerp(arm.segs[1].rotation.z, 0.9 + Math.sin(t * 7) * 0.25, reachJar);
    }
    // neurônios acendendo em cascata pelos braços (l3)
    const glow = sstep(T.l3[0] + 0.3, T.l3[0] + 1.6, t) * (1 - sstep(T.l3[1] - 0.4, T.l3[1] + 0.5, t));
    arm.neuronMats.forEach((m, s) => { m.emissiveIntensity = glow * (0.55 + 0.45 * Math.sin(t * 6 - arm.phase - s * 1.2)); });
  }
}
function poseDolphin(d, t, x, y, opts = {}) {
  const swim = opts.swim ?? 1;
  d.group.position.set(x, y + Math.sin(t * 2.6 + (opts.phase || 0)) * 0.07 * swim, opts.z || 0);
  d.group.rotation.z = Math.sin(t * 2.6 + (opts.phase || 0) - 0.6) * 0.07 * swim + (opts.tilt || 0);
  d.group.rotation.y = opts.yaw ?? -0.18;              // 3/4 para a câmera, focinho para a esquerda
  d.tail.rotation.z = Math.sin(t * 5.2 + (opts.phase || 0)) * 0.30 * swim;
  d.tail.rotation.y = Math.sin(t * 5.2 + (opts.phase || 0) - 0.7) * 0.12 * swim;
  for (const p of d.pecs) p.pivot.rotation.x = Math.sin(t * 4.4 + (opts.phase || 0)) * 0.35 * swim * p.side;
}
function poseProps(t) {
  // pote + labirinto: centro no hook/round 1, depois recua para o fundo esquerdo
  const jarK = sstep(10.6, 11.6, t);
  jar.position.set(lerp(-0.05, -2.3, jarK), lerp(sandY + 0.95, sandY + 0.02, jarK), lerp(0.55, -1.4, jarK));
  jar.scale.setScalar(lerp(1.15, 0.8, jarK));
  maze.position.set(jar.position.x, sandY + 0.10, jar.position.z - 0.9);
  maze.scale.setScalar(lerp(1.0, 0.75, jarK));
  // tampa gira com os braços e voa no lidPop; estrela sobe comemorando
  const twist = sstep(5.0, T.lidPop, t);
  const fly = clamp((t - T.lidPop) / 0.9);
  jarLid.position.set(fly * fly * 1.5, 0.66 + Math.sin(fly * Math.PI) * 0.85 - fly * fly * 0.35, fly * 0.4);
  jarLid.rotation.set(fly * 4.5, twist * 5.0, fly * 2.5);
  star.position.y = 0.30 + sstep(T.lidPop, T.lidPop + 0.8, t) * 0.55 + Math.sin(t * 3) * 0.03 * sstep(T.lidPop, T.lidPop + 1, t);
  star.rotation.z = Math.sin(t * 2.2) * 0.25 * sstep(T.lidPop, T.lidPop + 1, t);
  // espelho entra no round 2 (l4), sai no l6
  const mirK = sstep(10.8, 11.7, t) * (1 - sstep(16.9, 17.7, t));
  mirror.position.set(lerp(3.4, 0.05, easeOut(mirK)), -0.15, -0.55);
  mirror.rotation.y = 0.28; mirror.visible = mirK > 0.01;
  reflection.group.position.y = 0.05 + Math.sin(t * 2.6) * 0.05;
  reflection.tail.rotation.z = Math.sin(t * 5.2) * 0.3;
  mark.visible = t > T.l4[0] + 0.6 && t < 17.4;
  // cocos: um na areia, outro sobe para cima do polvo e é carregado (l6), depois desce
  const carry = sstep(17.8, 18.6, t) * (1 - sstep(20.0, 20.8, t));
  const [ox, oy] = posAt(OCTO_KEYS, t);
  cocoB.position.set(-0.15, sandY + 0.06, 0.9); cocoB.rotation.z = 0.12;
  cocoA.position.set(lerp(0.75, ox, carry), lerp(sandY + 0.06, oy + 1.62 + Math.sin(t * 2.2) * 0.05, carry), lerp(1.0, 0.15, carry));
  cocoA.rotation.z = lerp(-0.15, Math.sin(t * 3.1) * 0.08, carry);
  cocoA.visible = t > 16.6; cocoB.visible = t > 16.6;
  // concha grande empurrada pelos dois golfinhos (l7) e fica no centro no fecho
  const push = sstep(20.9, 22.7, t);
  bigShell.position.set(lerp(2.6, 0.15, easeOut(push)), sandY + 0.05, 0.75);
  bigShell.rotation.y = push * 1.2; bigShell.visible = t > 20.2;
  // anéis de assobio saindo do focinho (l5: nome; l7: chamando o amigo)
  const [dx, dy] = posAt(DOLPH_KEYS, t);
  const whistle = (t > T.l5[0] + 0.4 && t < T.l5[1] + 0.4) || (t > T.l7[0] + 0.3 && t < T.l7[1]);
  rings.forEach((ring, i) => {
    const u = ((t * 0.85 + i * 0.25) % 1);
    ring.visible = whistle;
    if (!whistle) return;
    ring.position.set(dx - 1.55 - u * 1.5, dy + 0.05 + u * 0.35, 0.35);
    ring.rotation.y = Math.PI / 2 - 0.25;
    const s = 0.6 + u * 2.6; ring.scale.set(s, s, 1);
    ring.material.opacity = 0.85 * (1 - u);
  });
  // amigo entra nadando quando é chamado (l7) e fica para o fecho
  const fk = sstep(21.0, 22.6, t);
  friend.group.visible = fk > 0.01;
  poseDolphin(friend, t, lerp(4.6, 1.75, easeOut(fk)), lerp(1.9, 1.55, fk), { phase: 2.1, yaw: -0.3, z: -0.7 });
}

// câmera: um ângulo desenhado por beat, sempre derivando (sujeitos grandes)
const CAM_KEYS = [
  [0,    [0, 0.15, 8.6],    [0, -0.1, 0],    42],   // hook: os dois + pote
  [3.5,  [-0.35, 0.0, 7.6], [-0.35, -0.35, 0], 42], // round 1: polvo e pote
  [7.9,  [-0.75, 0.25, 6.9], [-0.85, -0.2, 0], 44], // neurônios nos braços
  [11.1, [0.55, 0.45, 7.4], [0.55, 0.25, 0], 42],   // espelho + golfinho
  [14.4, [0.75, 0.6, 7.2],  [0.7, 0.4, 0],   42],   // assobio-nome
  [17.2, [-0.45, 0.1, 7.7], [-0.45, -0.25, 0], 42], // coco-ferramenta
  [20.4, [0.35, 0.35, 8.2], [0.3, 0.0, 0],   42],   // cooperação
  [23.3, [0, 0.2, 8.4],     [0, -0.05, 0],   42],   // fecho empate
  [27.985, [0, 0.28, 8.0],  [0, 0.0, 0],     42],
];
function shotCam(t) {
  let i = 0; while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1][0]) i++;
  const a = CAM_KEYS[i], b = CAM_KEYS[i + 1];
  const u = sstep(a[0], b[0], t);
  const mix3 = (p, q) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)];
  return { pos: mix3(a[1], b[1]), tgt: mix3(a[2], b[2]), fov: lerp(a[3], b[3], u) };
}

// ---------------------------------------------------------------- overlay: placar + textos (sem barra no topo)
function scoreAt(t) {
  if (t < T.p1) return [0, 0, 0];
  if (t < T.p2) return [1, 0, T.p1];
  if (t < T.p3) return [1, 1, T.p2];
  if (t < T.p4) return [2, 1, T.p3];
  return [2, 2, T.p4];
}
const ROUNDS = [
  [T.l2[0], T.l4[0] - 0.2, 'ROUND 1 · POTE E LABIRINTO'],
  [T.l4[0], T.l6[0] - 0.2, 'ROUND 2 · ESPELHO E NOME'],
  [T.l6[0], T.l8[0] - 0.2, 'ROUND 3 · FERRAMENTA E AMIGO'],
];
function pillText(txt, cx, cy, size, fg, bg, scale = 1) {
  octx.save(); octx.translate(cx, cy); octx.scale(scale, scale);
  octx.font = `900 ${size}px "DejaVu Sans", sans-serif`;
  const w = octx.measureText(txt).width + size * 1.1, h = size * 1.55;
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
  octx.lineWidth = size * 0.14; octx.strokeStyle = 'rgba(6,40,54,0.9)'; octx.lineJoin = 'round';
  octx.strokeText(txt, cx, cy);
  octx.fillStyle = fill; octx.fillText(txt, cx, cy);
  octx.restore();
}
function drawOverlay(t) {
  octx.clearRect(0, 0, W, H);
  const [a, b, since] = scoreAt(t);
  const pop = 1 + pulse(t, since, 0.45) * 0.16;
  pillText(`POLVO  ${a} × ${b}  GOLFINHO`, W / 2, 168, 56, '#ffffff', 'rgba(6,52,70,0.82)', pop);
  for (const [t0, t1, label] of ROUNDS) {
    if (t >= t0 && t < t1) pillText(label, W / 2, 262, 40, '#ffe45c', 'rgba(6,52,70,0.62)');
  }
  if (t < 3.3) {   // gancho frame 1
    bigText('POLVO vs GOLFINHO', W / 2, 400, 92, '#ffffff');
    bigText('quem é mais inteligente?', W / 2, 500, 58, '#ffe45c');
  }
  if (t > T.l5[0] + 0.4 && t < T.l5[1] + 0.3) bigText('♪', 300 + Math.sin(t * 3) * 18, 640 - (t - T.l5[0]) * 40, 96, '#ffe45c');
  if (t > 24.4) {  // pergunta final aberta (voto de uma palavra)
    bigText('E aí, quem ganha?', W / 2, 1120, 72, '#ffffff');
    pillText('POLVO  ou  GOLFINHO?', W / 2, 1245, 64, '#06344a', '#ffe45c', 1 + Math.sin(t * 4) * 0.02);
  }
}

// ---------------------------------------------------------------- draw
function draw(t) {
  poseOctopus(t);
  const [dx, dy] = posAt(DOLPH_KEYS, t);
  const nod = (t > T.l4[0] && t < T.l4[1]) ? Math.sin((t - T.l4[0]) * 4.2) * 0.10 : 0;  // se olhando no espelho
  poseDolphin(dolph, t, dx, dy, { tilt: nod + pulse(t, T.p2, 0.7) * -0.22 + pulse(t, T.p4, 0.8) * -0.18 });
  poseProps(t);
  for (const s of swayers) s.pivot.rotation.z = Math.sin(t * 1.7 + s.phase) * 0.13;
  for (const b of bubbles) {
    const u = (b.userData.off + t * b.userData.sp) % 1;
    b.position.set(b.userData.x + Math.sin(t * 2 + b.userData.off * 20) * 0.08, sandY + u * 6.4, b.userData.z);
  }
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
window.__state = { octo, dolph, friend, camera, shotCam };
