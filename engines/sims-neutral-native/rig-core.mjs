import * as THREE from "three";
const W = 1080, H = 1920, D2R = Math.PI / 180;

// ------------------------------------------------------------ numbers
let seed = 2004;                                    // random numbers are drawn once, while building
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const hash2 = (i, j, s) => { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
const vnoise = (x, y, s) => { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return lerp(lerp(hash2(i, j, s), hash2(i + 1, j, s), u), lerp(hash2(i, j + 1, s), hash2(i + 1, j + 1, s), u), v); };
const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1b2c3a); scene.fog = new THREE.Fog(0x1b2c3a, 20, 46);
const camera = new THREE.PerspectiveCamera(40, W / H, .3, 90);
const FPX = H / 2 / Math.tan(20 * D2R);              // pixels per metre at 1 m
// the game camera: it looks down at `target`; `zoom` is how many pixels one metre fills there
function gameCam({ target, az, pitch, zoom, shake = [0, 0] }) {
  const d = FPX / zoom, a = az * D2R, p = pitch * D2R;
  camera.position.set(target[0] + d * Math.cos(p) * Math.sin(a), target[1] + d * Math.sin(p), target[2] + d * Math.cos(p) * Math.cos(a));
  camera.lookAt(target[0], target[1], target[2]); camera.translateX(shake[0]); camera.translateY(shake[1]); camera.updateMatrixWorld();
}
const hemi = new THREE.HemisphereLight(0xdde4f0, 0x94806c, 1.6); scene.add(hemi);
const fill = new THREE.DirectionalLight(0xc4d4f2, .75); fill.position.set(7, 4, 6); scene.add(fill);      // keeps the shadow side readable, like baked light
const sun = new THREE.DirectionalLight(0xffecd0, 1.3); sun.position.set(-5, 10, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072);
Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 }); sun.shadow.bias = -.0008; sun.shadow.normalBias = .02; sun.shadow.radius = 4;
scene.add(sun, sun.target);
const rgb = (h) => { const n = typeof h === 'number' ? h : parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const tone = (h, k = 1, a = 1) => { const c = rgb(h); return `rgba(${c.map((v) => clamp(Math.round(v * k), 0, 255)).join(',')},${a})`; };
function paint(w, h, draw, { repeat = null } = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true }); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); } return t;
}
// cloudy brush marks over what is already painted
function mottle(g, w, h, amt = .1, cx = 18, cy = cx, s = 1) {
  const d = g.getImageData(0, 0, w, h), p = d.data;
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) { const k = 1 + amt * 2 * (vnoise(x / cx, y / cy, s) * .6 + vnoise(x / cx * 3.1, y / cy * 3.1, s + 1) * .4 - .5); p[i] *= k; p[i + 1] *= k; p[i + 2] *= k; }
  g.putImageData(d, 0, 0);
}
function fade(g, x0, y0, x1, y1, stops, rect) { const G = g.createLinearGradient(x0, y0, x1, y1); stops.forEach(([o, c]) => G.addColorStop(o, c)); g.fillStyle = G; g.fillRect(...rect); }
function glow(g, x, y, r, c, a) { const G = g.createRadialGradient(x, y, 0, x, y, r); G.addColorStop(0, tone(c, 1, a)); G.addColorStop(1, tone(c, 1, 0)); g.fillStyle = G; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
function stroke(g, pts, c, w) { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(...pts[0]); for (let i = 1; i + 1 < pts.length; i++) g.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); g.lineTo(...pts[pts.length - 1]); g.stroke(); }
const matte = (o) => new THREE.MeshLambertMaterial(o);
function add(parent, geo, mat, x = 0, y = 0, z = 0, o = {}) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (o.r) m.rotation.set(...o.r); m.castShadow = o.cast !== false; m.receiveShadow = o.recv !== false; parent.add(m); return m; }
const box = (p, w, h, d, mat, x, y, z, o) => add(p, new THREE.BoxGeometry(w, h, d), mat, x, y, z, o);
const group = (p, x = 0, y = 0, z = 0, ry = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; (p || scene).add(g); return g; };
const softTex = paint(64, 64, (g) => { const G = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.45, .62], [.8, .14], [1, 0]].forEach(([o, a]) => G.addColorStop(o, `rgba(255,255,255,${a})`)); g.fillStyle = G; g.fillRect(0, 0, 64, 64); });
// the painted dark patch under furniture and feet
function blob(p, w, d, x, z, a = .5, y = .012) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: softTex, color: 0x0c0608, transparent: true, opacity: a, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.renderOrder = 1; p.add(m); return m; }
// ------------------------------------------------------------ the Sim: one skinned body, painted clothes, two-bone arms and legs
// a tube surface: u goes round (0..1, closed), v goes along; skin(x, y, z, v) -> [[bone, weight], ...]
function tube(nu, nv, pos, uv, skin) {
  const Q = [], P = [], N = [], U = [], SI = [], SW = [], I = [], at = (i, j) => Q[j * nu + ((i % nu) + nu) % nu];
  for (let j = 0; j <= nv; j++) for (let i = 0; i < nu; i++) Q.push(new THREE.Vector3(...pos(i / nu, j / nv)));
  const cen = []; for (let j = 0; j <= nv; j++) { const c = new THREE.Vector3(); for (let i = 0; i < nu; i++) c.add(at(i, j)); cen.push(c.multiplyScalar(1 / nu)); }
  const du = new THREE.Vector3(), dv = new THREE.Vector3(), n = new THREE.Vector3(), o = new THREE.Vector3(), mid = cen[nv >> 1];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const p = at(i, j); du.subVectors(at(i + 1, j), at(i - 1, j)); dv.subVectors(at(i, Math.min(nv, j + 1)), at(i, Math.max(0, j - 1))); n.crossVectors(du, dv); o.subVectors(p, cen[j]);
    if (n.lengthSq() < 1e-14 || o.lengthSq() < 1e-8) n.subVectors(cen[j], mid); else if (n.dot(o) < 0) n.negate(); n.normalize();
    P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(...uv(i / nu, j / nv, p));
    if (skin) { const s = skin(p.x, p.y, p.z, j / nv).filter((q) => q[1] > .001), t = s.reduce((a, q) => a + q[1], 0); for (let k = 0; k < 4; k++) { SI.push(s[k] ? s[k][0] : 0); SW.push(s[k] ? s[k][1] / t : 0); } }
  }
  const a = at(1, nv >> 1).clone().sub(at(0, nv >> 1)), b = at(0, (nv >> 1) + 1).clone().sub(at(0, nv >> 1)), flip = a.cross(b).dot(at(0, nv >> 1).clone().sub(mid)) < 0, w = nu + 1;
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const p = j * w + i, q = p + 1, r = p + w, s = r + 1; flip ? I.push(p, r, q, q, r, s) : I.push(p, q, r, q, s, r); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
  if (skin) { g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(SI, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(SW, 4)); } return g;
}
const sect = (K, v) => { let i = 0; while (i < K.length - 2 && v > K[i + 1][0]) i++; const a = K[i], b = K[i + 1], k = clamp((v - a[0]) / (b[0] - a[0]), 0, 1), p = K[Math.max(0, i - 1)], q = K[Math.min(K.length - 1, i + 2)]; return a.slice(1).map((x, c) => { c++; const m0 = (b[c] - p[c]) / 2, m1 = (q[c] - a[c]) / 2, k2 = k * k, k3 = k2 * k; return (2 * k3 - 3 * k2 + 1) * x + (k3 - 2 * k2 + k) * m0 + (3 * k2 - 2 * k3) * b[c] + (k3 - k2) * m1; }); };
const sup = (c, p) => Math.sign(c) * Math.pow(Math.abs(c), 2 / p);

function clothTex(c, { folds = [], jeans = false } = {}) {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h); mottle(g, w, h, .1, 30, 40, 91); mottle(g, w, h, .07, 4, 4, 92);
    if (jeans) { glow(g, w * .5, h * .34, 70, '#d5e4ee', .5); glow(g, w * .5, h * .72, 44, '#c6d8e6', .28); for (const x of [.25, .75]) { g.fillStyle = 'rgba(20,34,60,.45)'; g.fillRect(w * x - 2, 0, 3, h); g.fillStyle = 'rgba(220,235,245,.25)'; g.fillRect(w * x + 2, 0, 2, h); } fade(g, 0, h * .93, 0, h, [[0, 'rgba(20,30,50,.0)'], [1, 'rgba(20,30,50,.5)']], [0, h * .93, w, h * .07]); }
    fade(g, 0, 0, w, 0, [[0, 'rgba(14,8,12,.42)'], [.25, 'rgba(14,8,12,.2)'], [.4, 'rgba(14,8,12,0)'], [.6, 'rgba(14,8,12,0)'], [.75, 'rgba(14,8,12,.2)'], [1, 'rgba(14,8,12,.42)']], [0, 0, w, h]);
    for (const [y, a, l, s] of folds) for (const q of [-1, 1]) { const x = w * .5 + q * s * w; const P = [[x, y * h], [x - q * l * w * .4, (y + a * .5) * h], [x - q * l * w, (y + a) * h]]; stroke(g, P, 'rgba(14,6,10,.34)', 5); stroke(g, P.map(([u, v]) => [u, v + 5]), 'rgba(255,240,220,.17)', 4); }
  });
}
// the face is one painted picture per expression: calm | curious | panic
function faceTex(skin, hair, mood) {
  return paint(1024, 512, (g, w, h) => {
    const X = (x) => 512 + x * 163, Y = (y) => (1 - y / .235) * 512, sk = (k, a = 1) => tone(skin, k, a);
    g.fillStyle = skin; g.fillRect(0, 0, w, h); mottle(g, w, h, .05, 30, 30, 101);
    for (const s of [-1, 1]) { glow(g, X(s * .5), Y(.075), 62, '#d9583c', .26); glow(g, X(s * .42), Y(.128), 60, '#7a3a24', .3); glow(g, X(s * 1.15), Y(.07), 130, '#5a2a18', .28); }
    glow(g, X(0), Y(.02), 110, '#6b3a24', .3); fade(g, 0, Y(.03), 0, h, [[0, sk(.6, 0)], [1, sk(.5, .7)]], [0, Y(.03), w, h]);
    const panic = mood === 'panic', cur = mood === 'curious', ew = panic ? 50 : 42, eh = panic ? 33 : cur ? 14 : 19;
    for (const s of [-1, 1]) {
      const ex = X(s * .42), ey = Y(.122), k = cur && s < 0 ? .75 : 1; g.save(); g.beginPath(); g.ellipse(ex, ey, ew, eh * k, 0, 0, 7); g.fillStyle = '#fbf8f0'; g.fill(); g.clip();
      g.fillStyle = '#3d6b4a'; g.beginPath(); g.arc(ex, ey + (panic ? 2 : 0), panic ? 15 : 18, 0, 7); g.fill(); g.fillStyle = '#0c0a0a'; g.beginPath(); g.arc(ex, ey + (panic ? 2 : 0), panic ? 8 : 10, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(ex + 6, ey - 5, 4, 0, 7); g.fill(); g.restore();
      g.strokeStyle = '#2b1710'; g.lineWidth = 8; g.beginPath(); g.ellipse(ex, ey, ew + 1, eh * k + 2, 0, Math.PI * 1.04, Math.PI * 1.96); g.stroke(); g.strokeStyle = 'rgba(90,40,26,.6)'; g.lineWidth = 4; g.beginPath(); g.ellipse(ex, ey, ew, eh * k + 2, 0, .3, 2.84); g.stroke();
      const by = Y(.15) - (panic ? 30 : cur && s > 0 ? 20 : cur ? -4 : 0), tl = panic ? -16 : 5;
      stroke(g, [[ex - s * 46, by + tl], [ex, by - 10], [ex + s * 48, by + 10 - tl * .2]], tone(hair, .72), 17);
    }
    stroke(g, [[X(.1), Y(.118)], [X(.13), Y(.1)], [X(.17), Y(.088)]], sk(.72, .7), 7); for (const s of [-1, 1]) { g.fillStyle = 'rgba(70,26,16,.75)'; g.beginPath(); g.ellipse(X(s * .085), Y(.0815), 9, 5, 0, 0, 7); g.fill(); } glow(g, X(0), Y(.094), 24, '#ffe9d6', .5);
    const my = Y(.047);
    if (panic) { g.fillStyle = '#b4523e'; g.beginPath(); g.ellipse(512, my + 6, 60, 62, 0, 0, 7); g.fill(); g.fillStyle = '#3a0d0c'; g.beginPath(); g.ellipse(512, my + 6, 50, 52, 0, 0, 7); g.fill(); g.save(); g.clip(); g.fillStyle = '#fffdf6'; g.fillRect(460, my - 50, 104, 24); g.fillStyle = '#c4574c'; g.beginPath(); g.ellipse(512, my + 56, 36, 24, 0, 0, 7); g.fill(); g.restore(); }
    else { stroke(g, cur ? [[480, my + 6], [512, my - 2], [548, my - 2]] : [[466, my - 8], [512, my + 8], [558, my - 8]], '#6d2a1f', 8); stroke(g, [[484, my + 17], [512, my + 22], [540, my + 17]], 'rgba(190,96,80,.7)', 11); stroke(g, [[490, my + 34], [512, my + 37], [534, my + 34]], sk(.75, .5), 6); }
  });
}
const mixPose = (a, b, k) => k <= 0 ? a : k >= 1 ? b : Object.fromEntries(Object.keys(a).map((n) => [n, Array.isArray(a[n]) ? a[n].map((x, i) => lerp(x, b[n][i], k)) : typeof a[n] === 'number' ? lerp(a[n], b[n], k) : k < .5 ? a[n] : b[n]]));
// a standing pose. Feet, hands and elbows are points in metres in front of the Sim: +x his left, +y up, +z forward. Angles are radians: [nod, turn, tilt].
const STAND = { pos: [0, 0, 0], yaw: 0, hips: [0, 0, 0], drop: 0, sway: [0, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0, 0], head: [0, 0, 0],
  handL: [.25, .84, .06], handR: [-.25, .84, .06], elbowL: [.5, 0, -1], elbowR: [-.5, 0, -1], bendL: 0, bendR: 0, curlL: .5, curlR: .5,
  footL: [.1, 0, .02], footR: [-.1, 0, .02], toeL: [.14, 0], toeR: [-.14, 0] };   // toe = [turn, pitch]
function makeSim({ shirt = '#6a5136', trim = '#d8c49a', jeans = '#6f8fab', skin = '#e8b48c', hair = '#7b3a17', shoes = '#efece4' } = {}) {
  const root = new THREE.Group(); scene.add(root);
  const B = {}, bones = [], mk = (n, p, x, y, z) => { const b = new THREE.Bone(); b.name = n; b.rotation.order = 'YXZ'; b.position.set(x, y, z); (p ? B[p] : root).add(b); B[n] = b; b.userData.i = bones.length; bones.push(b); };
  mk('hips', null, 0, .93, 0); mk('spine', 'hips', 0, .12, -.005); mk('chest', 'spine', 0, .17, 0); mk('neck', 'chest', 0, .255, 0); mk('head', 'neck', 0, .062, .008);
  const UA = .285, FA = .255, TH = .425, SH = .42;
  for (const [n, s] of [['L', 1], ['R', -1]]) { mk('arm' + n, 'chest', s * .172, .175, 0); mk('fore' + n, 'arm' + n, 0, -UA, 0); mk('hand' + n, 'fore' + n, 0, -FA, 0); mk('leg' + n, 'hips', s * .088, -.01, 0); mk('shin' + n, 'leg' + n, 0, -TH, 0); mk('foot' + n, 'shin' + n, 0, -SH, 0); }
  root.updateMatrixWorld(true); const skel = new THREE.Skeleton(bones), id = (n) => B[n].userData.i, I4 = new THREE.Matrix4();
  const skinMesh = (geo, mat) => { const m = new THREE.SkinnedMesh(geo, mat); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; root.add(m); m.bind(skel, I4); return m; };
  const wy = new THREE.Vector3(), at = (n) => B[n].getWorldPosition(wy).clone();
  // torso in a T-shirt
  const shirtM = matte({ map: clothTex(shirt, { folds: [[.9, -.06, .2, .2], [.8, -.07, .24, .22], [.7, -.05, .16, .2], [.36, .06, .16, .22], [.28, .05, .1, .24]] }) }), trimM = matte({ color: trim });
  const TK = [[0, .85, .197, .15], [.1, .92, .186, .137], [.3, 1.06, .16, .112], [.5, 1.19, .166, .116], [.68, 1.3, .186, .126], [.8, 1.375, .19, .118], [.89, 1.43, .155, .094], [.95, 1.468, .1, .078], [1, 1.49, .066, .064]];
  skinMesh(tube(36, 26, (u, v) => { const [y, rx, rz] = sect(TK, v), a = (u - .5) * 2 * Math.PI, f = .0045 * Math.sin(y * 70 + 3 * Math.sin(a * 2)) * smooth(1.2, .95, y), belly = .012 * Math.exp(-Math.pow((y - 1.02) / .1, 2)) * Math.max(0, Math.cos(a)); return [(rx + f) * sup(Math.sin(a), 2.5), y, (rz + f + belly) * sup(Math.cos(a), 2.5) - .005]; }, (u, v) => [u, v],
    (x, y) => [[id('hips'), smooth(1.08, .95, y)], [id('spine'), smooth(.95, 1.08, y) * smooth(1.3, 1.14, y)], [id('chest'), smooth(1.14, 1.3, y)]]), shirtM);
  const ring = (geo, b, y, r, z = 0) => { const m = new THREE.Mesh(geo, trimM); m.rotation.x = Math.PI / 2; m.position.set(0, y, z); m.scale.copy(r); m.castShadow = true; B[b].add(m); return m; };
  ring(new THREE.TorusGeometry(1, .13, 8, 24), 'chest', .27, new THREE.Vector3(.066, .064, .07));
  // neck, jeans, arms, legs
  const skinM = matte({ map: paint(64, 64, (g, w, h) => { g.fillStyle = skin; g.fillRect(0, 0, w, h); mottle(g, w, h, .07, 12, 12, 111); fade(g, 0, 0, w, 0, [[0, 'rgba(90,30,10,.3)'], [.5, 'rgba(90,30,10,0)'], [1, 'rgba(90,30,10,.3)']], [0, 0, w, h]); }) }), jeansM = matte({ map: clothTex(jeans, { jeans: true, folds: [[.04, .05, .2, .24], [.1, .05, .18, .26], [.56, .03, .18, .26], [.61, .02, .16, .25], [.9, .02, .2, .28], [.95, .02, .16, .25]] }) });
  skinMesh(tube(18, 5, (u, v) => { const a = (u - .5) * 2 * Math.PI, r = lerp(.06, .054, v); return [r * Math.sin(a), lerp(1.45, 1.585, v), r * Math.cos(a) - .004 + .012 * v]; }, (u, v) => [u, v], (x, y) => [[id('chest'), smooth(1.5, 1.45, y)], [id('neck'), smooth(1.45, 1.5, y) * smooth(1.58, 1.52, y)], [id('head'), smooth(1.52, 1.58, y)]]), skinM);
  const PK = [[0, .8, .07, .05], [.2, .815, .13, .09], [.5, .87, .168, .116], [1, 1.0, .156, .108]];
  skinMesh(tube(28, 10, (u, v) => { const [y, rx, rz] = sect(PK, v), a = (u - .5) * 2 * Math.PI; return [rx * sup(Math.sin(a), 2.3), y, rz * sup(Math.cos(a), 2.3) - .008]; }, (u, v) => [u, lerp(.92, 1, v)], () => [[id('hips'), 1]]), jeansM);
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const A = at('arm' + n), L = at('leg' + n), SK = [[0, .045, .01], [.12, .04, .046], [.3, .015, .066], [.55, -.06, .064], [.85, -.165, .064], [1, -.185, .062]];
    skinMesh(tube(18, 12, (u, v) => { const [y, r] = sect(SK, v), a = (u - .5) * 2 * Math.PI, f = .003 * Math.sin(y * 90 + a * 2); return [A.x + (r + f) * Math.sin(a) * .95, A.y + y, A.z + (r + f) * Math.cos(a)]; }, (u, v) => [u, 1 - v * .5], (x, y) => { const k = smooth(A.y - .02, A.y + .05, y); return [[id('arm' + n), 1 - k * .5], [id('chest'), k * .5]]; }), shirtM);
    ring(new THREE.TorusGeometry(1, .12, 8, 20), 'arm' + n, -.18, new THREE.Vector3(.06, .063, .08));
    const AK = [[0, -.1, .05], [.25, -.22, .044], [.42, -.285, .04], [.56, -.35, .043], [.8, -.46, .034], [1, -.545, .026]];
    skinMesh(tube(16, 16, (u, v) => { const [y, r] = sect(AK, v), a = (u - .5) * 2 * Math.PI; return [A.x + r * Math.sin(a) * .93, A.y + y, A.z + r * Math.cos(a)]; }, (u, v) => [u, v], (x, y) => { const k = smooth(A.y - UA + .05, A.y - UA - .05, y); return [[id('arm' + n), 1 - k], [id('fore' + n), k]]; }), skinM);
    const LK = [[0, .05, .02, .02], [.06, .035, .05, .06], [.16, -.03, .08, .09], [.32, -.18, .083, .09], [.5, -.36, .066, .072], [.58, -.44, .062, .067], [.7, -.56, .066, .073], [.85, -.7, .064, .07], [1, -.835, .07, .082]];
    skinMesh(tube(20, 26, (u, v) => { const [y, rx, rz] = sect(LK, v), a = (u - .5) * 2 * Math.PI, f = .004 * Math.sin(y * 80 + 2 * Math.sin(a + s)) * (smooth(-.3, -.42, y) * smooth(-.56, -.46, y) + smooth(-.68, -.8, y)); return [L.x + (rx + f) * Math.sin(a), L.y + y, L.z + (rz + f) * Math.cos(a) - .004]; }, (u, v) => [u, 1 - v], (x, y) => { const k = smooth(L.y - TH + .07, L.y - TH - .07, y), q = smooth(L.y - .02, L.y + .05, y); return [[id('leg' + n), (1 - k) * (1 - q * .6)], [id('hips'), q * .6], [id('shin' + n), k]]; }), jeansM);
    // trainers
    const F = new THREE.Group(); B['foot' + n].add(F); const FK = [[0, -.085, .022, .02], [.08, -.082, .034, .05], [.35, 0, .04, .08], [.6, .075, .046, .056], [.85, .15, .044, .04], [.97, .185, .03, .026], [1, .19, .008, .01]];
    add(F, tube(18, 14, (u, v) => { const [z, w, k] = sect(FK, v), a = u * 2 * Math.PI; return [w * sup(Math.cos(a), 2.6), Math.max(-.052, -.048 + k * 1.25 * Math.sin(a)), z]; }, (u, v) => [v, u]), matte({ map: paint(64, 64, (g, w, h) => { g.fillStyle = shoes; g.fillRect(0, 0, w, h); mottle(g, w, h, .06, 14, 14, 121); g.fillStyle = '#b8452f'; for (const y of [8, 46]) { g.save(); g.translate(30, y + 5); g.rotate(.4); g.fillRect(-3, -8, 5, 16); g.fillRect(5, -8, 5, 16); g.restore(); } g.fillStyle = 'rgba(90,90,110,.6)'; for (let i = 0; i < 4; i++) g.fillRect(34 + i * 5, 11, 2, 10); }) }));
    const so = new THREE.Shape(); so.moveTo(-.038, -.08); so.bezierCurveTo(-.05, .02, -.056, .08, -.05, .14); so.bezierCurveTo(-.046, .2, .046, .2, .05, .14); so.bezierCurveTo(.056, .08, .05, .02, .038, -.08); so.bezierCurveTo(.03, -.1, -.03, -.1, -.038, -.08); const sg = new THREE.ExtrudeGeometry(so, { depth: .024, bevelEnabled: false }); sg.rotateX(Math.PI / 2); add(F, sg, matte({ color: 0xd9d5ca }), 0, -.05, 0);
    // a hand with fingers that curl
    const G = new THREE.Group(); G.scale.setScalar(1.12); B['hand' + n].add(G); add(G, tube(14, 8, (u, v) => { const a = (u - .5) * 2 * Math.PI, w = [.02, .027, .036, .04, .041, .04, .037, .03, .004][Math.round(v * 8)], k = [.019, .018, .017, .016, .015, .014, .012, .01, .002][Math.round(v * 8)]; return [k * Math.sin(a), .012 - v * .104, w * Math.cos(a)]; }, (u, v) => [u, v]), skinM);
    const fing = []; for (let i = 0; i < 4; i++) { const p = group(G, 0, -.082 + Math.abs(i - 1.4) * .004, .029 - i * .0195); p.rotation.x = -(.2 - i * .14); const l = [.036, .042, .038, .028][i]; add(p, new THREE.CapsuleGeometry(.0095, l, 3, 8), skinM, 0, -l / 2, 0); const q = group(p, 0, -l, 0); add(q, new THREE.CapsuleGeometry(.0086, l * .7, 3, 8), skinM, 0, -l * .38, 0); fing.push(p, q); }
    const th = group(G, 0, -.03, .03); th.rotation.x = -.75; add(th, new THREE.CapsuleGeometry(.0115, .046, 3, 8), skinM, 0, -.03, 0); B['hand' + n].userData.curl = (c) => { for (const f of fing) f.rotation.z = -s * c; th.rotation.z = -s * c * .5; };
  }
  // head: a sculpted tube with a painted face, ears, and a helmet of painted hair
  const HK = [[0, .012, .062, .03], [.05, .034, .088, .0], [.12, .051, .093, -.038], [.23, .0625, .0895, -.066], [.36, .0705, .087, -.086], [.5, .0755, .0845, -.097], [.63, .0775, .0885, -.1005], [.75, .0745, .083, -.097], [.87, .06, .063, -.082], [.95, .038, .035, -.056], [1, .005, -.01, -.022]], HY = .235;
  const headAt = (a, v, off = 0) => { const [rx, zf, zb] = sect(HK, v), y = v * HY, m = (zf + zb) / 2, h = (zf - zb) / 2, s = Math.sin(a), c = Math.cos(a); let x = (rx + off) * sup(s, 2.25), z = m + (h + off) * sup(c, 2.25), yy = y + off * (v - .5) * 2; if (!off && c > 0) { const g = (w, x0, y0, sy) => Math.exp(-Math.pow((x - x0) / w, 2) - Math.pow((y - y0) / sy, 2)); z += .021 * g(.0125, 0, .09, .011) + .012 * g(.009, 0, .108, .018) - .008 * (g(.016, .03, .123, .012) + g(.016, -.03, .123, .012)) + .004 * g(.03, 0, .148, .008) + .006 * g(.02, 0, .048, .009) - .003 * g(.02, 0, .034, .005) + .005 * g(.018, 0, .012, .012); } return [x, yy, z]; };
  const hg = new THREE.Group(); hg.scale.setScalar(1.2); hg.position.y = -.012; B.head.add(hg);
  const faces = {}; for (const m of ['calm', 'curious', 'panic']) faces[m] = faceTex(skin, hair, m); const faceM = matte({ map: faces.calm });
  add(hg, tube(64, 46, (u, v) => { const s = (u - .5) * 2 * Math.PI, a = s - .5 * Math.sin(s); return headAt(a, v); }, (u, v) => { const s = (u - .5) * 2 * Math.PI; return [(s - .5 * Math.sin(s)) / (2 * Math.PI) + .5, v]; }), faceM);
  for (const s of [-1, 1]) { const e = add(hg, new THREE.SphereGeometry(.024, 12, 10), skinM, s * .079, .112, -.008); e.scale.set(.42, 1.2, .8); e.rotation.y = s * .35; }
  const hairM = matte({ map: paint(256, 128, (g, w, h) => { g.fillStyle = hair; g.fillRect(0, 0, w, h); for (let i = 0; i < 420; i++) { const x = rr(0, w), y = rr(-10, h); stroke(g, [[x, y], [x + rr(-6, 6), y + 16], [x + rr(-9, 9), y + rr(24, 44)]], tone(hair, rr(.5, 1.6), .5), rr(1.2, 3)); } fade(g, 0, 0, 0, h, [[0, 'rgba(255,210,150,.2)'], [.4, 'rgba(0,0,0,0)'], [1, 'rgba(20,6,0,.5)']], [0, 0, w, h]); }) });
  const line = (a) => { const b = Math.abs(a); return b < .95 ? lerp(.82, .74, b / .95) : b < 1.35 ? lerp(.74, .42, (b - .95) / .4) : b < 1.75 ? lerp(.42, .6, smooth(1.35, 1.75, b)) : lerp(.6, .14, smooth(1.75, 2.4, b)); };
  add(hg, tube(72, 30, (u, v) => { const a = (u - .5) * 2 * Math.PI, l = line(a), k = smooth(0, .12, v), q = l + (1 - l) * v, tuft = .008 * Math.abs(Math.sin(a * 5.5 + q * 5)) + .006 * vnoise(a * 4 + 9, q * 9, 7), quiff = .022 * Math.exp(-Math.pow(a / .75, 2)) * smooth(.8, .92, q); const p = headAt(a, q, -.004 + k * (.013 + tuft + quiff * .6)); p[1] += quiff * k + .006 * k + .02 * smooth(.8, 1, q); const cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, v - .86) / .14, 2))); p[0] *= cap; p[2] = -.01 + (p[2] + .01) * cap; return p; }, (u, v) => [u * 2, 1 - v]), hairM);
  for (let i = 0; i < 15; i++) { const a = (i / 15 - .5) * 2.6, t = add(hg, new THREE.ConeGeometry(.017, .052, 5), hairM, Math.sin(a) * .05, .247 - Math.abs(a) * .012, Math.cos(a) * .046 - .004); t.rotation.set(.9 + .25 * Math.sin(i * 4), a * .5, .5 * Math.sin(i * 7)); }

  const q = new THREE.Quaternion(), M = new THREE.Matrix4(), X = new THREE.Vector3(), Yv = new THREE.Vector3(), Z = new THREE.Vector3(), rq = new THREE.Quaternion();
  const aim = (b, dir, fwd) => { Yv.copy(dir).negate().normalize(); Z.copy(fwd).addScaledVector(Yv, -fwd.dot(Yv)).normalize(); X.crossVectors(Yv, Z); M.makeBasis(X, Yv, Z); q.setFromRotationMatrix(M); b.parent.getWorldQuaternion(rq); b.quaternion.copy(rq.invert().multiply(q)); b.updateWorldMatrix(false, true); };
  const ik = (b1, b2, l1, l2, target, pole, sgn) => { const p = b1.getWorldPosition(new THREE.Vector3()), d = target.clone().sub(p), L = clamp(d.length(), Math.abs(l1 - l2) + .02, l1 + l2 - .004); d.normalize(); const c = (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), s = Math.sqrt(Math.max(0, 1 - c * c)), o = pole.clone().addScaledVector(d, -pole.dot(d)).normalize(); const el = p.clone().addScaledVector(d, l1 * c).addScaledVector(o, l1 * s), en = p.clone().addScaledVector(d, L), f = o.multiplyScalar(sgn); aim(b1, el.clone().sub(p), f); aim(b2, en.clone().sub(el), f); return f; };
  const toW = (a) => new THREE.Vector3(...a).applyMatrix4(root.matrixWorld), dirW = (a) => new THREE.Vector3(...a).transformDirection(root.matrixWorld);
  return { root, B,
    face(m) { faceM.map = faces[m]; },
    local(p) { root.updateMatrixWorld(); return root.worldToLocal(new THREE.Vector3(...p)).toArray(); },      // world point -> a hand target (call after place)
    place(pos, yaw) { root.position.set(...pos); root.rotation.y = yaw; root.updateMatrixWorld(true); },
    pose(P) {
      root.position.set(...P.pos); root.rotation.y = P.yaw; B.hips.position.set(P.sway[0], .93 - P.drop, P.sway[1]);
      for (const n of ['hips', 'spine', 'chest', 'neck', 'head']) B[n].rotation.set(...P[n]); root.updateMatrixWorld(true);
      for (const n of ['L', 'R']) {
        const f = ik(B['arm' + n], B['fore' + n], UA, FA, toW(P['hand' + n]), dirW(P['elbow' + n]), -1), hb = B['hand' + n]; hb.rotation.set(P['bend' + n], 0, 0); hb.userData.curl(P['curl' + n]);
        const [x, y, z] = P['foot' + n], [tt, tp] = P['toe' + n], fw = dirW([Math.sin(tt), 0, Math.cos(tt)]);
        ik(B['leg' + n], B['shin' + n], TH, SH, toW([x, y + .075, z]), dirW([Math.sin(tt) * .6, 0, 1]), 1); const c = Math.cos(tp), s = Math.sin(tp); aim(B['foot' + n], new THREE.Vector3(fw.x * s, -c, fw.z * s), new THREE.Vector3(fw.x * c, s, fw.z * c));
      }
      root.updateMatrixWorld(true);
    },
    top(dy = 0) { return B.head.localToWorld(new THREE.Vector3(0, .29 + dy, -.005)); },                      // just above the hair, follows every move
    mouth() { return B.head.localToWorld(new THREE.Vector3(0, .06, .12)); } };
}

export {THREE,renderer,scene,camera,gameCam,matte,add,box,blob,makeSim,STAND};
