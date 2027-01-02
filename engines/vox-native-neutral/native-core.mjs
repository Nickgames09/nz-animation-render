import * as THREE from './node_modules/three/build/three.module.js';
const W=720,H=1280,RAD=Math.PI/180,V3=THREE.Vector3;
const PAPER='#f6f0e3',INK='#1c1a19',YELLOW='#c99542',RED='#a85d44';
// ---------------------------------------------------------------- time and small maths
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (n) => { const s = Math.sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
/** stop motion: paper moves 12 times a second, the camera moves on every frame */
const SM = 12, stepOf = (t) => Math.floor(t * SM + 1e-4), onTwos = (t) => stepOf(t) / SM;
/** jitter(id, t, amount): the tiny shift a hand leaves behind, new on every step. Values in -amount..amount */
const jitter = (id, t, amt) => (hash(id * 17.3 + stepOf(t) * 3.71) * 2 - 1) * amt;
/** poses(list, t, t0): reads one value per stop-motion step from a hand-written list (0 before t0, the last value after) */
const poses = (list, t, t0) => { const i = stepOf(t) - stepOf(t0); return i < 0 ? 0 : list[Math.min(i, list.length - 1)]; };
const POP = [.36, .80, 1.09, .95, 1.03, .985, 1.01, 1];           // a hinge that snaps open, overshoots and settles
/** keys([[t, v], ...], t): smooth curve through keys without overshoot */
function keys(K, t) {
  const n = K.length; if (t <= K[0][0]) return K[0][1]; if (t >= K[n - 1][0]) return K[n - 1][1];
  let i = 0; while (t > K[i + 1][0]) i++;
  const d = (a) => (K[a + 1][1] - K[a][1]) / (K[a + 1][0] - K[a][0]);
  const m = (a) => { if (a === 0 || a === n - 1) return 0; const p = d(a - 1), q = d(a); return p * q <= 0 ? 0 : 2 * p * q / (p + q); };
  const h = K[i + 1][0] - K[i][0], u = (t - K[i][0]) / h, u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * K[i][1] + (u3 - 2 * u2 + u) * h * m(i) + (-2 * u3 + 3 * u2) * K[i + 1][1] + (u3 - u2) * h * m(i + 1);
}
const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); const g = c.getContext('2d', { willReadFrequently: true }); if (draw) draw(g, c.width, c.height); return c; };

// ---------------------------------------------------------------- shadows: contact-hardening (sharp where paper touches, soft where it lifts)
const DEPTH = 24;                                                // every light uses far - near = DEPTH
{
  let s = THREE.ShaderChunk.shadowmap_pars_fragment;
  s = s.replace('#ifdef USE_SHADOWMAP', `#ifdef USE_SHADOWMAP
  float vIgn(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
  vec2 vVog(int i,float n,float f){ float r=sqrt((float(i)+.5)/n), a=float(i)*2.39996323+f; return r*vec2(cos(a),sin(a)); }
  float vPcss(sampler2D sm, vec4 sc, float R, vec2 G){
    float f=vIgn(gl_FragCoord.xy)*6.2831853, sr=R*2.6, sum=0., n=0.;
    for(int i=0;i<24;i++){ vec2 o=vVog(i,24.,f)*sr; float z=unpackRGBAToDepth(texture2D(sm,sc.xy+o))-dot(G,o); if(z<sc.z-.0004){ sum+=z; n+=1.; } }
    if(n<1.) return 1.;
    float pr=max(R*(sc.z-sum/n)*${DEPTH.toFixed(1)}, .00035), lit=0.;
    for(int i=0;i<36;i++) { vec2 o=vVog(i,36.,f+1.7)*pr; lit+=step(sc.z,unpackRGBAToDepth(texture2D(sm,sc.xy+o))-dot(G,o)+.0002); }
    return lit/36.;
  }`);
  s = s.replace('float shadow = 1.0;', 'float shadow = 1.0; vec3 sdx = dFdx( shadowCoord.xyz ), sdy = dFdy( shadowCoord.xyz ); float sdt = sdx.x * sdy.y - sdx.y * sdy.x; vec2 sG = abs( sdt ) < 1e-14 ? vec2( 0. ) : clamp( vec2( sdy.y * sdx.z - sdx.y * sdy.z, sdx.x * sdy.z - sdy.x * sdx.z ) / sdt, -2.5, 2.5 );');
  s = s.replace('#if defined( SHADOWMAP_TYPE_PCF )', 'shadow = vPcss( shadowMap, shadowCoord, shadowRadius, sG );\n#elif defined( SHADOWMAP_TYPE_PCF )').replace('#elif defined( SHADOWMAP_TYPE_PCF )', '#if 1\n#elif 0');
  THREE.ShaderChunk.shadowmap_pars_fragment = s;
}
/** lamp(scene, {dir, color, intensity, size, span, at}): a lamp that casts paper shadows. size = how soft (0.1 crisp, 0.8 cloudy) */
function lamp(scene, { dir, color = 0xffffff, intensity = 2, size = .2, span = 8, at = [0, 0, 0], map = 4096, bias = -.0006 }) {
  const l = new THREE.DirectionalLight(color, intensity), d = new V3(...dir).normalize();
  l.target.position.set(...at); l.position.set(...at).addScaledVector(d, DEPTH / 2); l.castShadow = true; l.shadow.mapSize.set(map, map);
  const c = l.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 0; c.far = DEPTH; c.updateProjectionMatrix();
  l.shadow.radius = size / (2 * span); l.shadow.bias = bias; l.shadow.normalBias = .004; l.userData.dir = d; scene.add(l, l.target); return l;
}
function moveLamp(l, x, z, span) { l.target.position.set(x, 0, z); l.position.set(x, 0, z).addScaledVector(l.userData.dir, DEPTH / 2); const c = l.shadow.camera, k = c.right / span; c.left = c.bottom = -span; c.right = c.top = span; c.updateProjectionMatrix(); l.shadow.radius *= k; }

const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
const MAXA = renderer.capabilities.getMaxAnisotropy();
const texture = (cv, srgb = true) => { const t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MAXA; t.needsUpdate = true; return t; };

// ---------------------------------------------------------------- paper: fibres you can see in the raking light
const FIBRE = (() => {
  const N = 1024, r = rng(5), c = canvas(N, N, (g) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 5200; i++) {
      const x = r() * N, y = r() * N, a = r() * 6.283, l = 8 + r() * r() * 70, b = (r() - .5) * .9, w = .5 + r() * 1.3, up = r() > .42;
      g.strokeStyle = `rgba(${up ? '255,255,255' : '0,0,0'},${(.05 + r() * .20).toFixed(3)})`; g.lineWidth = w;
      for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { if (x + ox < -90 || x + ox > N + 90 || y + oy < -90 || y + oy > N + 90) continue; g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + ox + Math.cos(a) * l * .5, y + oy + Math.sin(a) * l * .5, x + ox + Math.cos(a + b) * l, y + oy + Math.sin(a + b) * l); g.stroke(); }
    }
  });
  const d = c.getContext('2d').getImageData(0, 0, N, N).data, h = new Float32Array(N * N), out = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) h[i] = d[i * 4] / 255 + (r() - .5) * .16;
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const a = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], b = h[((y + 1) % N) * N + x] - h[((y + N - 1) % N) * N + x], k = 1 / Math.hypot(a * 1.5, b * 1.5, 1), o = (y * N + x) * 4;
    out[o] = (-a * 1.5 * k * .5 + .5) * 255; out[o + 1] = (-b * 1.5 * k * .5 + .5) * 255; out[o + 2] = (k * .5 + .5) * 255; out[o + 3] = 255;
  }
  const t = new THREE.DataTexture(out, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = MAXA; t.channel = 1; t.needsUpdate = true; return t;
})();
const FIBRE_UNITS = 2.1;                                          // one fibre tile covers this many world units
/** paperMat({map, color, rough}): matte paper stock */
const paperMat = ({ map = null, color = PAPER, rough = .55, glow = color === YELLOW || color === RED ? .22 : 0 } = {}) => new THREE.MeshStandardMaterial({ map, color: map ? '#ffffff' : color, roughness: .95, metalness: 0, normalMap: FIBRE, normalScale: new THREE.Vector2(rough, rough), emissive: glow ? (map ? '#ffffff' : color) : '#000000', emissiveMap: glow ? map : null, emissiveIntensity: glow });

/** sheet(poly, {tex, box, color, back, thick, folds, fold}): a flat piece of paper with real thickness, cut along poly [[x, y], ...].
    Lies in its own x/y plane facing +z. folds = x positions of accordion creases, fold = how deep they go. */
let sheetId = 0;
function sheet(poly, { tex = null, box = null, color = PAPER, back = PAPER, thick = .014, folds = [], fold = 0, rough, glow } = {}) {
  let A = 0; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; A += a[0] * b[1] - b[0] * a[1]; } if (A < 0) poly = poly.slice().reverse();
  const xs = poly.map((p) => p[0]), x0 = Math.min(...xs), x1 = Math.max(...xs), ys = poly.map((p) => p[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), b = box || [x0, y0, x1, y1];
  const cuts = [x0 - 1e-6, ...folds.filter((f) => f > x0 + .01 && f < x1 - .01), x1 + 1e-6], zc = cuts.map((_, i) => i === 0 || i === cuts.length - 1 ? 0 : (i % 2 ? fold : -fold));
  const zAt = (x) => { if (cuts.length < 3) return 0; let i = 0; while (i < cuts.length - 2 && x > cuts[i + 1]) i++; return lerp(zc[i], zc[i + 1], clamp((x - cuts[i]) / (cuts[i + 1] - cuts[i]))); };
  const clipX = (P, c, s) => { const o = []; for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length], a = (p[0] - c) * s >= 0, d = (q[0] - c) * s >= 0; if (a) o.push(p); if (a !== d) { const k = (c - p[0]) / (q[0] - p[0]); o.push([c, lerp(p[1], q[1], k)]); } } return o; };
  const F = [], R = [], ox = hash(++sheetId) * 5, oy = hash(sheetId + 50) * 5, T = thick / 2;
  const push = (arr, x, y, z) => arr.push(x, y, z);
  for (let i = 0; i < cuts.length - 1; i++) {
    let P = cuts.length > 2 ? clipX(clipX(poly, cuts[i], 1), cuts[i + 1], -1) : poly; P = P.filter((p, k) => { const q = P[(k + 1) % P.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-6; }); if (P.length < 3) continue;
    const V = P.map((p) => new THREE.Vector2(p[0], p[1]));
    for (const [a, c, d] of THREE.ShapeUtils.triangulateShape(V, [])) { for (const k of [a, c, d]) push(F, P[k][0], P[k][1], zAt(P[k][0]) + T); for (const k of [a, d, c]) push(R, P[k][0], P[k][1], zAt(P[k][0]) - T); }
    for (let k = 0; k < P.length; k++) { const p = P[k], q = P[(k + 1) % P.length]; if ([i, i + 1].some((n) => n > 0 && n < cuts.length - 1 && Math.abs(p[0] - cuts[n]) < 1e-5 && Math.abs(q[0] - cuts[n]) < 1e-5)) continue;
      const zp = zAt(p[0]), zq = zAt(q[0]); push(R, p[0], p[1], zp - T); push(R, q[0], q[1], zq - T); push(R, q[0], q[1], zq + T); push(R, p[0], p[1], zp - T); push(R, q[0], q[1], zq + T); push(R, p[0], p[1], zp + T); }
  }
  const pos = new Float32Array([...F, ...R]), n = pos.length / 3, uv = new Float32Array(n * 2), uv1 = new Float32Array(n * 2), g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1]; uv[i * 2] = (x - b[0]) / (b[2] - b[0]); uv[i * 2 + 1] = (y - b[1]) / (b[3] - b[1]); uv1[i * 2] = x / FIBRE_UNITS + ox; uv1[i * 2 + 1] = y / FIBRE_UNITS + oy; }
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('uv1', new THREE.BufferAttribute(uv1, 2)); g.computeVertexNormals();
  g.addGroup(0, F.length / 3, 0); g.addGroup(F.length / 3, R.length / 3, 1);
  const m = new THREE.Mesh(g, [paperMat({ map: tex, color, rough, glow }), paperMat({ color: back })]); m.castShadow = m.receiveShadow = true; m.userData.size = [x1 - x0, y1 - y0]; return m;
}
/** flat(mesh): lays a sheet on the desk, face up, top edge away from the camera. Returns a group you can move and turn (rotation.y) */
function flat(mesh) { const g = new THREE.Group(); mesh.rotation.x = -Math.PI / 2; g.add(mesh); return g; }
const simplify = (p, eps) => {                                    // Douglas-Peucker on a closed outline: turns a traced edge into scissor cuts
  const run = (a, b, out) => { let m = 0, k = -1; const [x0, y0] = p[a], [x1, y1] = p[b % p.length], L = Math.hypot(x1 - x0, y1 - y0) || 1e-9; for (let i = a + 1; i < b; i++) { const [x, y] = p[i], d = Math.abs((x1 - x0) * (y - y0) - (y1 - y0) * (x - x0)) / L; if (d > m) { m = d; k = i; } } if (m > eps) { run(a, k, out); run(k, b, out); } else out.push(p[a]); };
  const o = [], h = p.length >> 1; run(0, h, o); run(h, p.length, o); return o;
};
/** trace(canvas, grow, res): outline of everything that isn't transparent, grown by grow px */
function trace(cv, grow, res = 460) {
  const k = Math.min(1, res / Math.max(cv.width, cv.height)), pad = Math.ceil(grow * k) + 3, w = Math.ceil(cv.width * k) + pad * 2, h = Math.ceil(cv.height * k) + pad * 2;
  const m = canvas(w, h, (g) => { const r = grow * k; for (let i = 0; i < 40; i++) { const a = i / 40 * 6.2832; g.drawImage(cv, pad + Math.cos(a) * r, pad + Math.sin(a) * r, cv.width * k, cv.height * k); } g.drawImage(cv, pad, pad, cv.width * k, cv.height * k); });
  const d = m.getContext('2d').getImageData(0, 0, w, h).data, on = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 127, E = new Map();
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (on(x, y)) {
    if (!on(x, y - 1)) E.set(y * 4096 + x, [x + 1, y, E.get(y * 4096 + x)]); if (!on(x + 1, y)) E.set(y * 4096 + x + 1, [x + 1, y + 1, E.get(y * 4096 + x + 1)]);
    if (!on(x, y + 1)) E.set((y + 1) * 4096 + x + 1, [x, y + 1, E.get((y + 1) * 4096 + x + 1)]); if (!on(x - 1, y)) E.set((y + 1) * 4096 + x, [x, y, E.get((y + 1) * 4096 + x)]);
  }
  let best = [];
  while (E.size) { let id = E.keys().next().value; const loop = []; while (E.has(id)) { const e = E.get(id); if (e[2]) E.set(id, e[2]); else E.delete(id); loop.push([e[0], e[1]]); id = e[1] * 4096 + e[0]; } if (loop.length > best.length) best = loop; }
  const n = best.length, S = best.map((_, i) => { let x = 0, y = 0; for (let j = -2; j <= 2; j++) { const q = best[(i + j + n) % n]; x += q[0]; y += q[1]; } return [x / 5, y / 5]; });
  return simplify(S, 1.05).map(([x, y]) => [(x - pad) / k, (y - pad) / k]);
}

// ---------------------------------------------------------------- halftone
/** halftone(grey canvas, {pitch, angle, gamma, lift, keep, spot, ink, paper}): prints a greyscale picture as dots. pitch in px, keep = how much smooth grey stays */
function halftone(src, { pitch = 14, angle = 35, keep = .22, gamma = 1, lift = 0, ink = INK, paper = PAPER, spot = null } = {}) {
  const w = src.width, h = src.height, g = src.getContext('2d'), im = g.getImageData(0, 0, w, h), d = im.data, ca = Math.cos(angle * RAD) * 6.2832 / pitch, sa = Math.sin(angle * RAD) * 6.2832 / pitch, wd = Math.min(.45, 2.2 / pitch);
  const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), I = hex(ink), P = hex(paper), S = spot && hex(spot), sp = src.spot && src.spot.getContext('2d').getImageData(0, 0, w, h).data;
  for (let y = 0, o = 0; y < h; y++) for (let x = 0; x < w; x++, o += 4) {
    if (!d[o + 3]) continue;
    const v = clamp(Math.pow(d[o] / 255, gamma) + lift), s = (Math.cos(x * ca + y * sa) + Math.cos(-x * sa + y * ca)) * .25 + .5, t = clamp((v * 1.12 - .06 - s) / wd + .5), k = lerp(t, v, keep), q = sp ? sp[o] / 255 : 0;
    for (let c = 0; c < 3; c++) { let p = P[c]; if (S && q > 0) p = lerp(p, S[c], q); d[o + c] = lerp(I[c], p, k); }
  }
  const out = canvas(w, h); out.getContext('2d').putImageData(im, 0, 0); return out;
}
/** photo((scene) => camera, {w, h}): takes a black-and-white studio photo of any three.js model, transparent background.
    Meshes whose material has userData.spot = true are printed in the spot colour. */
function photo(setup, { w = 1200, h = 800 } = {}) {
  const sc = new THREE.Scene(), cam = setup(sc), rt = new THREE.WebGLRenderTarget(w, h, { samples: 4 }), buf = new Uint8Array(w * h * 4);
  const grab = () => {
    renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sc, cam); renderer.readRenderTargetPixels(rt, 0, 0, w, h, buf); renderer.setRenderTarget(null);
    return canvas(w, h, (g) => { const im = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = ((h - 1 - y) * w + x) * 4, o = (y * w + x) * 4, a = buf[i + 3], l = a ? (.3 * buf[i] + .59 * buf[i + 1] + .11 * buf[i + 2]) / a : 0, v = Math.pow(clamp(l), 1 / 2.2) * 255; im.data[o] = im.data[o + 1] = im.data[o + 2] = v; im.data[o + 3] = a; } g.putImageData(im, 0, 0); });
  };
  const out = grab(); let any = false; const on = new THREE.MeshBasicMaterial({ color: 0xffffff }), off = new THREE.MeshBasicMaterial({ color: 0 });
  sc.traverse((o) => { if (o.isMesh) { const s = o.material.userData.spot; any = any || s; o.material = s ? on : off; } }); if (any) out.spot = grab();
  rt.dispose(); return out;
}
/** studio(scene, dir): hard key light + fill for photo() */
function studio(sc, { dir = [-1, 1.1, .8], key = 3.6, fill = .55, span = 7 } = {}) { lamp(sc, { dir, intensity: key, size: .05, span, map: 2048 }); sc.add(new THREE.HemisphereLight(0xffffff, 0x404040, fill)); }
/** cutout(canvas, {width, edge, folds, fold, base}): cuts a printed picture out with scissors, leaving a thin white edge.
    Origin in the middle, or at the bottom edge with base: true. */
function cutout(cv, { width = 2, edge = .03, thick = .014, folds = [], fold = 0, base = false, squareBase = false, glow = 0 } = {}) {
  const s = width / cv.width, hh = cv.height * s, px = Math.ceil(edge / s) + 4, c = canvas(cv.width + px * 2, cv.height + px * 2, (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.drawImage(cv, px, px); });
  let P = trace(cv, edge / s).map(([x, y]) => [x * s - width / 2, (base ? hh : hh / 2) - y * s]); if (squareBase) P = P.map(([x, y]) => [x, Math.max(0, y < .06 ? 0 : y)]);
  const y0 = base ? 0 : -hh / 2, e = px * s; return sheet(P, { tex: texture(c), box: [-width / 2 - e, y0 - e, width / 2 + e, y0 + hh + e], thick, folds, fold, glow });
}

/** print(canvas, {width, border, sky, ...halftone options}): a rectangular newspaper photo with a white border */
function print(cv, { width = 2.4, border = .12, sky = ['#8f8f8f', '#e2e2e2'], seed = 2, ...o } = {}) {
  const c = halftone(canvas(cv.width, cv.height, (g, w, h) => { const l = g.createLinearGradient(0, 0, 0, h); l.addColorStop(0, sky[0]); l.addColorStop(1, sky[1]); g.fillStyle = l; g.fillRect(0, 0, w, h); g.drawImage(cv, 0, 0); }), o), b = Math.round(border / width * cv.width), hh = width * (cv.height + 2 * b) / (cv.width + 2 * b);
  return sheet(rectCut(width, hh, seed, .012), { tex: texture(canvas(cv.width + 2 * b, cv.height + 2 * b, (g, w, h) => { g.fillStyle = PAPER; g.fillRect(0, 0, w, h); g.drawImage(c, b, b); })), box: [-width / 2, -hh / 2, width / 2, hh / 2] });
}

const rectCut = (w, h, seed, j = .018) => [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([x, y], i) => [x + (hash(seed + i) - .5) * 2 * j, y + (hash(seed + i + 9) - .5) * 2 * j]);
function desk(color = '#c3b294', size = 60) { const d = new THREE.Mesh(new THREE.PlaneGeometry(size, size), paperMat({ color, rough: 1 })); d.geometry.setAttribute('uv1', d.geometry.attributes.uv.clone()); d.geometry.attributes.uv1.array.forEach((v, i, a) => { a[i] = v * size / FIBRE_UNITS; }); d.rotation.x = -Math.PI / 2; d.receiveShadow = true; return d; }

// ---------------------------------------------------------------- camera and print
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(38, W / H, .5, 80);
/** aim({x, y, z, dist, el, az, fov}): camera on an arm. el = degrees above the desk, az = degrees around */
function aim({ x, y = 0, z, dist, el, az = 0, fov = 38 }) { const e = el * RAD, a = az * RAD; camera.fov = fov; camera.position.set(x + dist * Math.cos(e) * Math.sin(a), y + dist * Math.sin(e), z + dist * Math.cos(e) * Math.cos(a)); camera.up.set(0, 1, 0); camera.lookAt(x, y, z); camera.updateProjectionMatrix(); camera.updateMatrixWorld(); }
const SS = 1, shot = new THREE.WebGLRenderTarget(W * SS, H * SS, { samples: 4, type: THREE.HalfFloatType }); shot.depthTexture = new THREE.DepthTexture(W * SS, H * SS); shot.depthTexture.type = THREE.UnsignedIntType;
const printU = { uC: { value: shot.texture }, uD: { value: shot.depthTexture }, uN: { value: new THREE.Vector2() }, uFocus: { value: 10 }, uBlur: { value: 1 }, uS: { value: 0 }, uFl: { value: 1 } };
const printer = new THREE.Scene(); printer.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: printU, depthTest: false, vertexShader: `varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }`,
  fragmentShader: `varying vec2 vU; uniform sampler2D uC,uD; uniform vec2 uN; uniform float uFocus,uBlur,uS,uFl;
    float zAt(vec2 u){ float d=texture2D(uD,u).r*2.-1.; return 2.*uN.x*uN.y/(uN.y+uN.x-d*(uN.y-uN.x)); }
    float coc(float z){ return clamp((abs(z-uFocus)-.9)/z*uBlur*60.,0.,11.); }
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 px=1./vec2(${W}.,${H}.); float c0=coc(zAt(vU)), f=h(gl_FragCoord.xy)*6.283; vec3 s=texture2D(uC,vU).rgb; float n=1.;
      for(int i=0;i<40;i++){ float r=sqrt((float(i)+.5)/40.)*11., a=float(i)*2.39996+f; vec2 u=vU+vec2(cos(a),sin(a))*r*px; float c=coc(zAt(u)); if(zAt(u)>zAt(vU)) c=min(c,c0*1.2); float w=smoothstep(r-1.,r+.5,c)/max(1.,c*.35); s+=texture2D(uC,u).rgb*w; n+=w; }
      vec3 c=s/n; vec2 q=vU-vec2(.40,.60); q.x*=.75; c*=mix(1.06,.60,smoothstep(.12,.86,length(q)));            // the desk lamp, upper left
      c*=uFl; c=c/(1.+max(c-.86,0.)*.75);
      c=mix(c*12.92,1.055*pow(max(c,vec3(1e-5)),vec3(1./2.4))-.055,step(.0031308,c));
      float l=dot(c,vec3(.3,.59,.11)); c=mix(vec3(l),c,1.06); c=mix(c,c*c*(3.-2.*c),.22); c+=mix(vec3(.010,.006,.004),vec3(.0,-.002,-.006),l);
      float g=(h(floor(gl_FragCoord.xy*.75)+uS*7.31)+h(floor(gl_FragCoord.xy*.5)+uS*3.17)-1.); c+=g*0.;
      gl_FragColor=vec4(c,1.); }` })));
const flatCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
/** develop(t, focus, blur): renders the set, then depth of field, lamp falloff, grain and a faint exposure flicker */
function develop(t, focus, blur = 1) { printU.uN.value.set(camera.near, camera.far); printU.uFocus.value = camera.position.distanceTo(focus); printU.uBlur.value = blur; printU.uS.value = 0; printU.uFl.value = 1; renderer.setRenderTarget(shot); renderer.setClearColor('#b9ad98', 1); renderer.render(scene, camera); renderer.setRenderTarget(null); renderer.render(printer, flatCam); }

export {THREE,W,H,renderer,canvas,texture,halftone,sheet,flat,lamp,desk,scene,camera,aim,develop,shot};
