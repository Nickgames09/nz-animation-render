let seed = 2001;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rr = (a, b) => a + rnd() * (b - a), pick = (a) => a[Math.min(a.length - 1, rnd() * a.length | 0)];
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, mod = (a, n) => ((a % n) + n) % n;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const wob = (t, a, b, c) => Math.sin(t * a) * .5 + Math.sin(t * b + 1.7) * .3 + Math.sin(t * c + 4.1) * .2;
// keyframes [[time, value, ease]]: ease into that key is 's' smooth (default), 'l' linear, 'in', 'out', 'back' (overshoot)
const EASE = { s: (k) => k * k * (3 - 2 * k), l: (k) => k, in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), back: (k) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2) };
function kf(t, K) { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t <= K[i][0]) return lerp(K[i - 1][1], K[i][1], EASE[K[i][2] || 's']((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return K[K.length - 1][1]; }
// distance covered since the first key, for speed keys [[time, metres per second]] (straight lines between keys)
function travel(t, K) { let s = (Math.min(t, K[0][0]) - K[0][0]) * K[0][1]; for (let i = 1; i < K.length; i++) { const [a, va] = K[i - 1], [b, vb] = K[i]; if (t <= a) return s; const u = Math.min(t, b) - a; s += va * u + (vb - va) * u * u / (2 * (b - a)); } const L = K[K.length - 1]; return t > L[0] ? s + (t - L[0]) * L[1] : s; }
// a damped spring that rings after a hit at t0
const ring = (t, t0, freq = 14, damp = 5) => t < t0 ? 0 : Math.exp(-(t - t0) * damp) * Math.sin((t - t0) * freq);
const hex = (h) => { const n = typeof h === 'string' ? parseInt(h.slice(1), 16) : h; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
const css = (h, k = 1, a = 1) => { const c = hex(h).map((v) => clamp(v * k) * 255 | 0); return `rgba(${c},${a})`; };

// ------------------------------------------------------------ painted textures (canvas, filtered soft, like a texture on a memory card budget)
function tex(w, h, draw, o = {}) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter;
  t.minFilter = o.mip === false ? THREE.LinearFilter : THREE.LinearMipmapLinearFilter; t.generateMipmaps = o.mip !== false; t.anisotropy = o.aniso || 4; return t;
}
const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const speckle = (g, x, y, w, h, n, dark = .25, light = .12, s = 2) => { for (let i = 0; i < n; i++) { const d = rnd() < .6; g.fillStyle = d ? `rgba(0,0,10,${rnd() * dark})` : `rgba(255,245,230,${rnd() * light})`; g.fillRect(x + rnd() * w, y + rnd() * h, 1 + rnd() * s, 1 + rnd() * s); } };
const grime = (g, x, y, w, h, n, a = .18) => { for (let i = 0; i < n; i++) { const gx = x + rnd() * w, gw = 1 + rnd() * 5, gh = h * (.2 + rnd() * .7), q = g.createLinearGradient(0, y, 0, y + gh); q.addColorStop(0, `rgba(8,4,16,${a * rnd()})`); q.addColorStop(1, 'rgba(8,4,16,0)'); g.fillStyle = q; g.fillRect(gx, y, gw, gh); } };
const shade = (g, x, y, w, h, top, bot) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, top); q.addColorStop(1, bot); g.fillStyle = q; g.fillRect(x, y, w, h); };
const blot = (g, x, y, r, c, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, css(c, 1, a)); q.addColorStop(1, css(c, 1, 0)); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };

// ------------------------------------------------------------ light: per vertex, worked in screen colours (no gamma step, like the console)
const V3 = THREE.Vector3, NL = 8, ND = 6;
const G = {
  uAmbT: { value: new V3(.30, .30, .52) }, uAmbB: { value: new V3(.17, .12, .26) },               // sky and ground light
  uKeyD: { value: new V3(-.45, .62, -.64).normalize() }, uKeyC: { value: new V3(.22, .26, .52) },  // the moon
  uFill: { value: new V3(.34, .31, .34) }, uEye: { value: new V3() },                              // a weak light on the camera, moving things only
  uLP: { value: [...Array(NL)].map(() => new THREE.Vector4(0, -99, 0, 1)) }, uLC: { value: [...Array(NL)].map(() => new V3()) },   // street lamps near the subject
  uDP: { value: [...Array(ND)].map(() => new THREE.Vector4(0, -99, 0, 1)) }, uDC: { value: [...Array(ND)].map(() => new V3()) },   // flashing lights, hit everything
  uFogC: { value: new V3(.155, .10, .30) }, uFogR: { value: new THREE.Vector2(16, 74) }, uEnv: { value: null },
};
const WHITE = tex(4, 4, (g) => rect(g, 0, 0, 4, 4, '#fff'));
G.uEnv.value=WHITE; // neutral identity texture; omit upstream authored environment artwork
const LIGHT = `uniform vec3 uAmbT,uAmbB,uKeyD,uKeyC,uFill,uEye; uniform vec4 uLP[${NL}]; uniform vec3 uLC[${NL}]; uniform vec4 uDP[${ND}]; uniform vec3 uDC[${ND}];
vec3 pt(vec4 P, vec3 C, vec3 w, vec3 n){ vec3 d = P.xyz - w; float r = length(d) + .001, a = max(0., 1. - r / P.w); return C * a * a * (.28 + .72 * max(0., dot(n, d / r))); }
vec3 flash(vec3 w, vec3 n){ vec3 L = vec3(0.); for (int i = 0; i < ${ND}; i++) L += pt(uDP[i], uDC[i], w, n); return L; }\n`;
const CAP = [.30, .30, .52], CAB = [.17, .12, .26];
// opts: map, glowMap (adds its own light), tint, glow (0-1 self lit), unlit (signs: ignores the lights), env (0-1 chrome), alpha 'cut' | 'blend' | 'add', baked (static light), nofog
function mat(o = {}) {
  const m = new THREE.ShaderMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: o.alpha === 'blend' || o.alpha === 'add', depthWrite: !(o.alpha === 'blend' || o.alpha === 'add'),
    blending: o.alpha === 'add' ? THREE.AdditiveBlending : THREE.NormalBlending, defines: { ...(o.baked ? { BAKED: 1 } : {}), ...(o.unlit ? { UNLIT: 1 } : {}), ...(o.env ? { ENV: 1 } : {}), ...(o.alpha === 'cut' ? { CUT: 1 } : {}), ...(o.alpha === 'add' ? { ADDF: 1 } : {}) },
    uniforms: { ...G, map: { value: o.map || WHITE }, uGlowM: { value: o.glowMap || null }, uTint: { value: new V3(...(o.tint !== undefined ? hex(o.tint) : [1, 1, 1])) }, uGlow: { value: o.glow || 0 }, uEnvK: { value: o.env || 0 }, uEnvO: { value: 0 }, uOp: { value: o.opacity ?? 1 }, uNoFog: { value: o.nofog ? 1 : 0 }, uUvO: { value: new THREE.Vector2() } },
    vertexShader: LIGHT + `uniform vec3 uTint; uniform vec2 uUvO; varying vec2 vUv; varying vec3 vL, vC, vN, vV; varying float vD;
      #ifdef BAKED
      attribute vec3 bake;
      #endif
      void main(){ vec4 p = vec4(position, 1.); vec3 n = normal;
        #ifdef USE_INSTANCING
        p = instanceMatrix * p; n = mat3(instanceMatrix) * n;
        #endif
        vec4 w = modelMatrix * p; n = normalize(mat3(modelMatrix) * n); vec3 L;
        #ifdef BAKED
        L = bake;
        #else
        L = mix(uAmbB, uAmbT, n.y * .5 + .5) + uKeyC * max(0., dot(n, uKeyD)); for (int i = 0; i < ${NL}; i++) L += pt(uLP[i], uLC[i], w.xyz, n);
        L += uFill * max(0., dot(n, normalize(uEye - w.xyz)));
        #endif
        L += flash(w.xyz, n);
        #ifdef UNLIT
        L = vec3(0.);
        #endif
        vC = color * uTint;
        #ifdef USE_INSTANCING_COLOR
        vC *= instanceColor;
        #endif
        vL = L / (1. + .22 * L * L); vUv = uv + uUvO; vec4 v = viewMatrix * w; vV = v.xyz; vN = mat3(viewMatrix) * n; vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform sampler2D map, uEnv; uniform float uGlow, uEnvK, uEnvO, uOp, uNoFog; uniform vec3 uFogC; uniform vec2 uFogR; varying vec2 vUv; varying vec3 vL, vC, vN, vV; varying float vD;
      ${o.glowMap ? 'uniform sampler2D uGlowM;' : ''}
      void main(){ vec4 t = texture2D(map, vUv);
        #ifdef CUT
        if (t.a < .5) discard;
        #endif
        vec3 c = t.rgb * vC * (vL + uGlow); ${o.glowMap ? 'c += texture2D(uGlowM, vUv).rgb;' : ''}
        #ifdef ENV
        vec3 r = reflect(normalize(vV), normalize(vN)); float q = 2. * sqrt(r.x * r.x + r.y * r.y + (r.z + 1.) * (r.z + 1.)); float f = 1. - abs(dot(normalize(vV), normalize(vN)));
        c += texture2D(uEnv, r.xy / q + .5 + vec2(uEnvO, 0.)).rgb * uEnvK * (.30 + .95 * f * f) * (.35 + .65 * t.r) * (.45 + dot(vL, vec3(.22)));
        #endif
        float fg = clamp((vD - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.) * (1. - uNoFog);
        #ifdef ADDF
        gl_FragColor = vec4(c * (1. - fg), t.a * uOp);
        #else
        gl_FragColor = vec4(mix(c, uFogC, fg), t.a * uOp);
        #endif
      }` });
  return m;
}
// static light list [{p:[x,y,z], r: range, c:[r,g,b]}]: baked into buildings and ground, and the nearest 8 light the moving things
function bakeLight(p, n, lamps, amb = 1) {
  const u = n[1] * .5 + .5, L = [0, 1, 2].map((i) => lerp(CAB[i], CAP[i], u) * amb); const kd = G.uKeyD.value, kc = G.uKeyC.value, k = Math.max(0, n[0] * kd.x + n[1] * kd.y + n[2] * kd.z) * .5; L[0] += kc.x * k; L[1] += kc.y * k; L[2] += kc.z * k;
  for (const l of lamps) { const dx = l.p[0] - p[0], dy = l.p[1] - p[1], dz = l.p[2] - p[2], r = Math.hypot(dx, dy, dz) + .001; if (r > l.r) continue; const a = 1 - r / l.r, s = a * a * (.28 + .72 * Math.max(0, (n[0] * dx + n[1] * dy + n[2] * dz) / r)); for (let i = 0; i < 3; i++) L[i] += l.c[i] * s; }
  return L;
}
function lampsNear(lamps, x, z) { const L = lamps.map((l) => [Math.hypot(l.p[0] - x, l.p[2] - z), l]).sort((a, b) => a[0] - b[0]); for (let i = 0; i < NL; i++) { const l = L[i] && L[i][1]; if (l) { G.uLP.value[i].set(...l.p, l.r); G.uLC.value[i].set(...l.c); } else G.uLC.value[i].set(0, 0, 0); } }
function flashLight(i, x, y, z, range, r, g, b) { G.uDP.value[i].set(x, y, z, range); G.uDC.value[i].set(r, g, b); }

// ------------------------------------------------------------ Build: a little modeller. Every shape takes the current transform (.at) and paint (.ink)
const _v = new V3(), _e = new THREE.Euler(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new V3(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
class Build {
  constructor() { this.P = []; this.U = []; this.C = []; this.m = new THREE.Matrix4(); this.c = [1, 1, 1]; this.r = [0, 0, 1, 1]; }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) { this.m.makeRotationFromEuler(_e.set(rx, ry, rz)).scale(_s.set(s, s, s)).setPosition(x, y, z); return this; }
  ink(h, k = 1) { this.c = (Array.isArray(h) ? h : hex(h)).map((v) => v * k); return this; }
  region(u0 = 0, v0 = 0, u1 = 1, v1 = 1) { this.r = [u0, v0, u1, v1]; return this; }              // which part of the texture the next shapes use
  v(p, u, v, k = 1) { _v.set(...p).applyMatrix4(this.m); this.P.push(_v.x, _v.y, _v.z); const r = this.r; this.U.push(lerp(r[0], r[2], u), lerp(r[1], r[3], v)); this.C.push(this.c[0] * k, this.c[1] * k, this.c[2] * k); }
  tri(a, b, c, ua = [0, 0], ub = [1, 0], uc = [.5, 1]) { this.v(a, ...ua); this.v(b, ...ub); this.v(c, ...uc); return this; }
  // a, b, c, d go round the face anticlockwise seen from outside; nu x nv patches so vertex light has something to land on
  quad(a, b, c, d, nu = 1, nv = 1, uv = [0, 0, 1, 1], ao = 1) {
    const at = (u, v) => [0, 1, 2].map((i) => lerp(lerp(a[i], b[i], u), lerp(d[i], c[i], u), v)), put = (u, v) => this.v(at(u, v), lerp(uv[0], uv[2], u), lerp(uv[1], uv[3], v), lerp(ao, 1, v));
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const u0 = i / nu, u1 = (i + 1) / nu, v0 = j / nv, v1 = (j + 1) / nv; put(u0, v0); put(u1, v0); put(u1, v1); put(u0, v0); put(u1, v1); put(u0, v1); } return this;
  }
  box(w, h, d, x = 0, y = 0, z = 0, o = {}) { const a = w / 2, b = h / 2, c = d / 2, p = (i, j, k) => [x + i * a, y + j * b, z + k * c], ao = o.ao ?? 1, f = o.faces || 'udlrfb';
    if (f.includes('f')) this.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), 1, 1, undefined, ao); if (f.includes('b')) this.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), 1, 1, undefined, ao);
    if (f.includes('r')) this.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), 1, 1, undefined, ao); if (f.includes('l')) this.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), 1, 1, undefined, ao);
    if (f.includes('u')) this.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1)); if (f.includes('d')) this.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)); return this; }
  // rings of points, each anticlockwise seen from the end the loft grows towards; the first point is repeated to close it
  loft(R, o = {}) { const n = R[0].length; for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < n; j++) { if (o.skip && o.skip(i, j)) continue; const k = (j + 1) % n, u0 = j / n, u1 = (j + 1) / n, v0 = o.v ? o.v(R[i]) : i / (R.length - 1), v1 = o.v ? o.v(R[i + 1]) : (i + 1) / (R.length - 1);
      const A = R[i][j], B = R[i][k], C = R[i + 1][k], D = R[i + 1][j], a0 = o.ao ? lerp(o.ao, 1, v0) : 1, a1 = o.ao ? lerp(o.ao, 1, v1) : 1; this.v(A, u0, v0, a0); this.v(B, u1, v0, a0); this.v(C, u1, v1, a1); this.v(A, u0, v0, a0); this.v(C, u1, v1, a1); this.v(D, u0, v1, a1); }
    if (o.cap !== false) for (const [i, e] of [[0, 1], [R.length - 1, 0]]) { const c = [0, 1, 2].map((q) => R[i].reduce((s, p) => s + p[q], 0) / n), vv = o.v ? o.v(R[i]) : i ? 1 : 0; for (let j = 0; j < n; j++) { const a = R[i][j], b = R[i][(j + 1) % n]; e ? this.tri(c, b, a, [.5, vv], [.5, vv], [.5, vv]) : this.tri(c, a, b, [.5, vv], [.5, vv], [.5, vv]); } } return this; }
  // a round ring at height y (u = 0.5 faces +z), for lofts that grow upwards
  static ring(rx, rz, y, n = 10, cx = 0, cz = 0) { return [...Array(n)].map((_, j) => { const a = 6.28319 * j / n + 1.5708; return [cx + rx * Math.cos(a), y, cz - rz * Math.sin(a)]; }); }
  tube(r0, r1, h, n = 8, y = 0, o) { return this.loft([Build.ring(r0, r0, y, n), Build.ring(r1, r1, y + h, n)], o); }
  ball(rx, ry, rz, n = 8, m = 5) { const R = []; for (let i = 0; i <= m; i++) { const a = Math.PI * i / m; R.push(Build.ring(Math.max(.002, rx * Math.sin(a)), Math.max(.002, rz * Math.sin(a)), -ry * Math.cos(a), n)); } return this.loft(R, { cap: false }); }
  beam(a, b, w, d = w) { const A = new V3(...a), B = new V3(...b), y = B.clone().sub(A), L = y.length(); y.normalize(); const x = new V3(1, 0, 0); if (Math.abs(y.x) > .9) x.set(0, 0, 1); const z = new V3().crossVectors(x, y).normalize(); x.crossVectors(y, z); const k = this.m.clone(); this.m.multiply(new THREE.Matrix4().makeBasis(x, y, z).setPosition(A.x, A.y, A.z)); this.box(w, L, d, 0, L / 2, 0); this.m.copy(k); return this; }
  // crease: edges sharper than this stay hard (degrees). lamps: bake static light
  geo(o = {}) { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    if (o.crease) g = toCreasedNormals(g, o.crease * Math.PI / 180); else g.computeVertexNormals();
    if (o.lamps) { const p = g.attributes.position.array, n = g.attributes.normal.array, b = new Float32Array(p.length); for (let i = 0; i < p.length; i += 3) b.set(bakeLight([p[i], p[i + 1], p[i + 2]], [n[i], n[i + 1], n[i + 2]], o.lamps, o.amb), i); g.setAttribute('bake', new THREE.BufferAttribute(b, 3)); }
    return g; }
  mesh(material, parent, o = {}) { const m = new THREE.Mesh(this.geo(o), material); if (parent) parent.add(m); if (o.lamps) { m.matrixAutoUpdate = false; } return m; }
}
const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; };
// the mood of a level: colours are [r, g, b] 0-1. Call it before you build anything that bakes light.
function mood(o) {
  const set = (u, v) => v && u.value.set(...v); set(G.uAmbT, o.sky); set(G.uAmbB, o.ground); set(G.uKeyC, o.key); set(G.uFogC, o.fog); set(G.uFogR, o.fogRange); set(G.uFill, o.fill); if (o.keyDir) G.uKeyD.value.set(...o.keyDir).normalize();
  if (o.sky) CAP.splice(0, 3, ...o.sky); if (o.ground) CAB.splice(0, 3, ...o.ground);
}
class Stage {
  constructor(canvas, o = {}) {
    this.w = o.w || 432; this.h = Math.round(this.w * 16 / 9); const R = this.r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(1080, 1920, false); R.outputColorSpace = THREE.LinearSRGBColorSpace; R.autoClear = true;
    this.scene = new THREE.Scene(); this.cam = new THREE.PerspectiveCamera(50, 9 / 16, .1, 400); this.vcam = new THREE.PerspectiveCamera(); this.dry = [];       // dry: things the wet ground must not mirror
    const T = (w, h, s = 0, d = true) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: d, samples: s });
    this.A = T(this.w, this.h, o.samples ?? 0); this.B = T(this.w, this.h, o.samples ?? 0); this.M = T(this.w >> 1, this.h >> 1); this.b1 = T(this.w >> 2, this.h >> 2, 0, false); this.b2 = T(this.w >> 2, this.h >> 2, 0, false);
    this.mirror = { tM: { value: this.M.texture }, uTM: { value: new THREE.Matrix4() } };
    this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const vs = 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', S = (u, f) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: vs, fragmentShader: 'varying vec2 vU; ' + f, depthTest: false, depthWrite: false });
    this.blur = S({ t: { value: null }, d: { value: new THREE.Vector2() }, k: { value: 0 } }, `uniform sampler2D t; uniform vec2 d; uniform float k; void main(){ vec3 c = vec3(0.); float W = 0.; for (int i = -6; i <= 6; i++) { float f = float(i), w = exp(-f * f / 14.); vec3 s = min(texture2D(t, vU + d * f).rgb, vec3(1.3)); if (k > 0.) s = max(s - k, 0.) / (1. - k); c += s * w; W += w; } gl_FragColor = vec4(c / W, 1.); }`);
    this.look = { ghost: .26, glow: .30, sat: 1.10, exposure: 1.14, ...o.look };
    this.post = S({ tA: { value: this.A.texture }, tB: { value: this.B.texture }, tG: { value: this.b2.texture }, uPx: { value: new THREE.Vector2(1 / this.w, 1 / this.h) }, uK: { value: new THREE.Vector4() }, uF: { value: 0 } }, `uniform sampler2D tA, tB, tG; uniform vec2 uPx; uniform vec4 uK; uniform float uF;
      float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main(){ float row = mod(floor(vU.y / uPx.y) + uF, 2.); vec2 o = vec2(uPx.x * .42, 0.);                                                   // composite cable: colour bleeds sideways a little
        vec3 a = texture2D(tA, vU).rgb; a = vec3(mix(a.r, texture2D(tA, vU + o).r, .7), a.g, mix(a.b, texture2D(tA, vU - o).b, .7));
        vec3 b = texture2D(tB, vU - vec2(uPx.x * .3, 0.)).rgb, c = mix(a, b, uK.x * (.72 + .56 * row));                                              // the odd field is a little older: ghost + interlace comb
        c = c * uK.w + texture2D(tG, vU).rgb * uK.y; c = c / (1. + max(c - .75, 0.) * .5); c = clamp(c, 0., 1.); float l = dot(c, vec3(.3, .59, .11)); c = clamp(mix(vec3(l), c, uK.z), 0., 1.); c = c * (1. + .10 * (1. - c)); c = mix(c, c * c * (3. - 2. * c), .42);
        vec2 q = vU - .5; c *= 1. - .62 * dot(q, q); c = c * .975 + vec3(.012, .008, .030); c += (h(floor(vU / uPx) + uF * 17.) - .5) * .022; gl_FragColor = vec4(clamp(c, 0., 1.), 1.); }`);
  }
  pass(m, to) { this.q.material = m; this.r.setRenderTarget(to); this.r.render(this.q, this.qc); }
  shot(to) {
    const c = this.cam, v = this.vcam; c.updateMatrixWorld(); G.uEye.value.copy(c.position); const p = c.position, d = c.getWorldDirection(new V3()), up = new V3(0, 1, 0).applyQuaternion(c.quaternion);
    v.position.set(p.x, -p.y, p.z); v.up.set(up.x, -up.y, up.z); v.lookAt(p.x + d.x, -(p.y + d.y), p.z + d.z); v.projectionMatrix.copy(c.projectionMatrix); v.projectionMatrixInverse.copy(c.projectionMatrixInverse); v.updateMatrixWorld();
    this.mirror.uTM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    for (const o of this.dry) o.visible = false; this.r.setRenderTarget(this.M); this.r.render(this.scene, v); for (const o of this.dry) o.visible = true; this.r.setRenderTarget(to); this.r.render(this.scene, c);
  }
  // pose(t) must place everything from t alone. The frame before is drawn again every time, so frames can render in any order
  render(t, pose, o = {}) {
    const g = o.ghost ?? this.look.ghost; pose(Math.max(0, t - (o.back ?? 1 / 45))); this.shot(this.B); pose(t); this.shot(this.A);
    const b = this.blur.uniforms; b.t.value = this.A.texture; b.k.value = .62; b.d.value.set(2.2 / this.w, 0); this.pass(this.blur, this.b1); b.t.value = this.b1.texture; b.k.value = 0; b.d.value.set(0, 2.2 / this.h); this.pass(this.blur, this.b2);
    const u = this.post.uniforms; u.uK.value.set(g, this.look.glow, this.look.sat, this.look.exposure); u.uF.value = Math.round(t * 30) % 2; this.pass(this.post, null);
  }
}
// wet ground for a Stage: give it a painted texture (in metres) and it mirrors whatever stands on it, smeared down the screen, strongest in the puddles
function wetMat(stage, map, o = {}) {
  return new THREE.ShaderMaterial({ vertexColors: true, uniforms: { ...G, ...stage.mirror, map: { value: map }, uM: { value: o.metres || 8 }, uWet: { value: o.wet ?? .75 } },
    vertexShader: LIGHT + `attribute vec3 bake; uniform mat4 uTM; varying vec4 vR; varying vec3 vL, vW, vC; varying float vD; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vC = color; vL = bake + flash(w.xyz, vec3(0., 1., 0.)); vL = vL / (1. + .22 * vL * vL); vR = uTM * w; vec4 v = viewMatrix * w; vD = -v.z; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform sampler2D map, tM; uniform float uM, uWet; uniform vec3 uFogC, uEye; uniform vec2 uFogR; varying vec4 vR; varying vec3 vL, vW, vC; varying float vD;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
      void main(){ vec3 c = texture2D(map, vW.xz / uM).rgb * vC * vL; float pud = smoothstep(.50, .74, n(vW.xz * .42) * .7 + n(vW.xz * 1.3 + 9.) * .3), gr = 1. - abs(normalize(uEye - vW).y), k = uWet * (.20 + .80 * gr * gr) * mix(.55, 1.1, pud);
        vec2 r = vR.xy / vR.w; float s = mix(.030, .010, pud), j = (n(vec2(vW.x * 1.5, vW.z * 9.)) - .5) * mix(.020, .006, pud) + (n(vW.zx * vec2(1.5, 9.)) - .5) * mix(.014, .004, pud); vec3 q = vec3(0.); for (int i = 0; i < 7; i++) { float f = (float(i) - 3.) / 3.; q += texture2D(tM, r + vec2(j * (1. + .5 * f), f * s)).rgb; }
        c = c * (1. - .45 * k) * mix(1., .72, pud) + q / 7. * k; gl_FragColor = vec4(mix(c, uFogC, clamp((vD - uFogR.x) / (uFogR.y - uFogR.x), 0., 1.)), 1.); }` });
}
