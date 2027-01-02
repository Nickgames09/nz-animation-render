// MIT native generic Horizon camera / compositor, exact extraction with resolution adapter.
const SPEC={grain:0};
// ------------------------------------------------------------ the horizon: ONE circle, shared by every world
// Nothing else in this file may draw the line between ground and sky. 960 at the centre, 1037 at both edges.
const W = 1080, H = 1920, PW=720, PH=1280;
const HZ = (() => { const apex = 960, edge = 1037, s = edge - apex, R = (540 * 540 + s * s) / (2 * s); return { apex, edge, R, cx: 540, cy: apex + R }; })();
const horizonY = (x) => HZ.cy - Math.sqrt(HZ.R * HZ.R - (x - HZ.cx) ** 2);          // y of the line at x
const horizonTilt = (x) => Math.asin((x - HZ.cx) / HZ.R);                           // how far the ground leans there

const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const lerp = (a, b, k) => a + (b - a) * k;
const hash = (n) => { let t = (n * 374761393 + 668265263) | 0; t = Math.imul(t ^ t >>> 13, 1274126177); return ((t ^ t >>> 16) >>> 0) / 4294967296; };

// ------------------------------------------------------------ GLSL shared by every world
const GLSL = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
const vec2 RES = vec2(1080., 1920.);
const vec2 C = vec2(${HZ.cx.toFixed(1)}, ${HZ.cy.toFixed(4)}); const float R = ${HZ.R.toFixed(4)};
const float PI = 3.14159265;
uniform float uT;                       // seconds since this world's first frame
uniform float uX;                       // the traveller's x in px
uniform vec4 uJ;                        // this sample's jitter: pixel x, y, lens x, y
uniform sampler2D uMap;                 // this world's baked relief: height, slope x, slope y, mask

// --- noise
uint pcg(uint v){ v = v * 747796405u + 2891336453u; v = ((v >> ((v >> 28u) + 4u)) ^ v) * 277803737u; return (v >> 22u) ^ v; }
uint hs(ivec2 p, uint s){ return pcg(uint(p.x) + pcg(uint(p.y) + pcg(s))); }
float U(uint h){ return float(h >> 8u) / 16777216.; }
float h1(vec2 p, float s){ return U(hs(ivec2(floor(p)), uint(int(s)))); }
vec3 h3(vec2 p, float s){ uint a = hs(ivec2(floor(p)), uint(int(s))); uint b = pcg(a + 17u); return vec3(U(a), U(b), U(pcg(b + 29u))); }
float gn(vec2 p){                       // gradient noise, about -1..1
  vec2 i = floor(p), f = p - i, u = f*f*f*(f*(f*6. - 15.) + 10.);
  #define GG(o) dot(normalize(h3(i + o, 7.).xy - .5 + 1e-4), f - o)
  return 1.5 * mix(mix(GG(vec2(0,0)), GG(vec2(1,0)), u.x), mix(GG(vec2(0,1)), GG(vec2(1,1)), u.x), u.y);
}
const mat2 M2 = mat2(.8, .6, -.6, .8);
float fbm(vec2 p, int n){ float a = .5, s = 0.; for (int i = 0; i < n; i++) { s += a * gn(p); p = M2 * p * 2.03 + 17.3; a *= .5; } return s; }
float ridge(vec2 p, int n){ float a = .5, s = 0.; for (int i = 0; i < n; i++) { float v = 1. - abs(gn(p)); s += a * v * v; p = M2 * p * 2.03 + 9.1; a *= .5; } return s; }
vec3 voro(vec2 p, float seed){          // x: distance to the nearest cell centre, y: to the nearest edge (about), z: cell id
  vec2 i = floor(p), f = p - i; float d1 = 9., d2 = 9., id = 0.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) { vec2 o = vec2(x, y); vec3 r = h3(i + o, seed); float d = length(o + r.xy - f); if (d < d1) { d2 = d1; d1 = d; id = r.z; } else if (d < d2) d2 = d; }
  return vec3(d1, d2 - d1, id);
}

// --- film response and its inverse: write palettes as the sRGB you want to SEE, ink() turns them into scene light
vec3 film(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
vec3 ink(int r, int g, int b){
  vec3 y = min(pow(vec3(ivec3(r, g, b)) / 255., vec3(2.2)), .97), A = 2.51 - 2.43 * y, B = .03 - .59 * y;
  return (-B + sqrt(B * B + 4. * A * .14 * y)) / (2. * A);
}
vec3 ramp(float x, vec3 a, vec3 b, vec3 c, vec3 d, vec3 pos){          // 4-stop gradient, smooth at the stops
  vec3 k = a; k = mix(k, b, smoothstep(0., pos.x, x)); k = mix(k, c, smoothstep(pos.x * .6, pos.y, x)); return mix(k, d, smoothstep(pos.y * .7, pos.z, x));
}

// --- the curve as coordinates: x = px along the horizon from the centre, y = px above it (negative = ground)
vec2 along(vec2 px){ vec2 p = vec2(px.x - C.x, C.y - px.y); return vec2(atan(p.x, p.y) * R, length(p) - R); }

float horizonAt(float x){ return C.y - sqrt(R * R - (x - C.x) * (x - C.x)); }

// --- camera above a round world: the silhouette is exactly the horizon circle
// al = how close to the ground the camera is (70 deg: high, big relief; 82 deg: low, flat and long)
struct Hit { vec2 G; vec3 V; float dist; float e; vec2 a; float tm; vec2 dx; vec2 dy; };
vec2 gAt(vec2 px, float al){
  vec2 p = vec2(px.x - C.x, C.y - px.y); float r = min(length(p), R - .02), f = R / tan(al), D = 1. / sin(al);
  float et = atan(r / f); return normalize(p) * (asin(min(D * sin(et), 1.)) - et) / (PI * .5 - al);
}
Hit hit(vec2 px, float al){
  Hit h; vec2 p = vec2(px.x - C.x, C.y - px.y); float r = min(length(p), R - .02), f = R / tan(al), D = 1. / sin(al);
  float et = atan(r / f), inc = asin(min(D * sin(et), 1.)), th = inc - et;
  h.a = normalize(p); h.tm = PI * .5 - al; h.G = h.a * th / h.tm; h.e = 1. - th / h.tm;
  h.V = vec3(-h.a * sin(inc), cos(inc));                               // towards the camera, in ground axes (x right, y away, z up)
  h.dist = sin(th) / sin(et) * tan(al);                                // 1 at the horizon
  h.dx = gAt(px + vec2(1, 0), al) - h.G; h.dy = gAt(px + vec2(0, -1), al) - h.G;
  return h;
}

// --- relief: the baked map covers x -.34...34, y .2..1.04 of ground space
const vec2 MLO = vec2(-.34, .2), MSZ = vec2(.68, .84);
vec2 muv(vec2 g){ return (g - MLO) / MSZ; }
float depthAt(vec2 g){ float e = max(1. - length(g), 0.); return min(1., e * e * .15 / DEEP); }     // relief flattens out before the horizon, so the line stays perfect
float hz(vec2 g, float lod){ return textureLod(uMap, muv(g), lod).r * depthAt(g); }
struct Ter { vec2 G; float z; vec2 sl; float mask; float ao; };
Ter relief(Hit h){          // walks the view ray down into the relief (real parallax and overlap)
  Ter t; vec2 dir = h.a; float tg = h.V.z / length(h.V.xy), c = h.tm * .5;
  float lmin = tg / h.tm, lend = min(lmin, DEEP / max(tg, 1e-3) * 1.3), l = 0., pl = 0.; bool got = false;
  float lod = clamp(log2(length(h.dy) / (MSZ.y / 2560.)) - 1., 0., 5.);
  for (int i = 1; i <= 110; i++) { l = lend * (float(i) - fract(uJ.x * 7.31 + uJ.y * 3.77)) / 110.; if (-l * tg + l * l * c < hz(h.G + dir * l, lod)) { got = true; break; } pl = l; }
  if (got) for (int i = 0; i < 7; i++) { float m = .5 * (pl + l); if (-m * tg + m * m * c < hz(h.G + dir * m, lod)) l = m; else pl = m; }
  else l = 0.;
  t.G = h.G + dir * l;
  vec4 s = textureGrad(uMap, muv(t.G), h.dx / MSZ, h.dy / MSZ);
  t.z = s.r * depthAt(t.G); t.sl = s.gb; t.mask = s.a;
  float wide = textureLod(uMap, muv(t.G), 4.5).r, wider = textureLod(uMap, muv(t.G), 6.5).r;
  t.ao = clamp(1. - max(0., wide - s.r) * 70. - max(0., wider - s.r) * 18., .25, 1.);
  return t;
}
float sunlight(vec2 g, float z, vec3 L, float soft){                    // cast shadows with a soft edge
  vec2 d = normalize(L.xy); float tl = L.z / length(L.xy), l = .0012, s = 1.;
  for (int i = 0; i < 60; i++) { float q = hz(g + d * l, 0.); s = min(s, .5 + .5 * (z + l * tl - q) / (soft * l + .00025)); if (s <= 0.) break; l = l * 1.085 + .0006; }
  return smoothstep(0., 1., s);
}
vec3 nrm(vec2 sl){ return normalize(vec3(-sl, 1.)); }
vec3 aim(float azDeg, float elDeg){ float a = azDeg * PI / 180., e = elDeg * PI / 180.; return vec3(sin(a) * cos(e), cos(a) * cos(e), sin(e)); }   // az 0 = away from us, -90 = left, 180 = behind us

float lit = 1.;                         // ground() reports how much direct sun a pixel gets (so the traveller's shadow never doubles)
`;
const WORLDS={}, TRAVELLERS={};
// ------------------------------------------------------------ the camera: WebGL2 pipeline
const canvas = document.getElementById('c');
const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear'); gl.getExtension('EXT_float_blend');
const ANISO = gl.getExtension('EXT_texture_filter_anisotropic');
const VS = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;
gl.bindVertexArray(gl.createVertexArray());

function program(fs, name) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { const m = `shader "${name}": ${gl.getShaderInfoLog(s)}`; document.getElementById('title').textContent = m.slice(0, 200); document.getElementById('title').style.cssText += ';opacity:1;top:400px;font-size:34px;white-space:normal;color:#f66'; throw new Error(m); }
    gl.attachShader(p, s);
  }
  gl.linkProgram(p); if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
  const u = {}; return { p, u: (n) => (n in u ? u[n] : (u[n] = gl.getUniformLocation(p, n))) };
}
function target(w, h, { type = gl.HALF_FLOAT, fmt = gl.RGBA16F, mips = false, nearest = false } = {}) {
  const tex = gl.createTexture(), fb = gl.createFramebuffer(), levels = mips ? Math.floor(Math.log2(Math.max(w, h))) + 1 : 1;
  gl.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, nearest ? gl.NEAREST : mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, nearest ? gl.NEAREST : gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  if (mips && ANISO) gl.texParameterf(gl.TEXTURE_2D, ANISO.TEXTURE_MAX_ANISOTROPY_EXT, 16);
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0); if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error("native framebuffer incomplete");
  return { tex, fb, w, h };
}
function pass(prog, to, inputs = {}, uniforms = {}) {              // one full-screen pass
  gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : PW, to ? to.h : PH); gl.useProgram(prog.p);
  Object.entries(inputs).forEach(([n, t], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.tex || t); gl.uniform1i(prog.u(n), i); });
  for (const [n, v] of Object.entries(uniforms)) { const l = prog.u(n); if (typeof v === 'number') gl.uniform1f(l, v); else gl[`uniform${v.length}fv`](l, v); }
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

// --- 1. relief map: heights once per world in 32-bit, then heights + slopes with mips (mips keep the far ground from shimmering)
const MAPW = 2048, MAPH = 2560;
let mapTmp = null;
function bakeMap(name) {
  const w = WORLDS[name];
  mapTmp = mapTmp || target(MAPW, MAPH, { fmt: gl.RGBA32F, nearest: true });
  const a = program(GLSL.replace('const vec2 RES', `#define DEEP ${(w.deep || .03).toFixed(4)}\nconst vec2 RES`) + w.map + `
    out vec4 o; void main(){ vec2 g = MLO + gl_FragCoord.xy / vec2(${MAPW}., ${MAPH}.) * MSZ; float m = 0.; float z = relief0(g, m); o = vec4(z, 0, 0, m); }`, name + ' map');
  pass(a, mapTmp);
  const b = program(`#version 300 es
    precision highp float; uniform sampler2D uH; out vec4 o; float q(ivec2 i){ return texelFetch(uH, clamp(i, ivec2(0), ivec2(${MAPW - 1}, ${MAPH - 1})), 0).r; }
    void main(){ ivec2 i = ivec2(gl_FragCoord.xy); vec4 c = texelFetch(uH, i, 0);
      o = vec4(c.r, (q(i + ivec2(1, 0)) - q(i - ivec2(1, 0))) / (2. * .68 / ${MAPW}.), (q(i + ivec2(0, 1)) - q(i - ivec2(0, 1))) / (2. * .84 / ${MAPH}.), c.a); }`, 'slopes');
  const t = target(MAPW, MAPH, { mips: true });
  pass(b, t, { uH: mapTmp });
  gl.bindTexture(gl.TEXTURE_2D, t.tex); gl.generateMipmap(gl.TEXTURE_2D);
  return t;
}

// --- 2. the world itself: many jittered samples per pixel, added up in linear light (edges, noise and soft focus all come from this)
const FOOT = `
  out vec4 o;
  void main(){
    vec2 px = vec2(gl_FragCoord.x*1.5, RES.y - gl_FragCoord.y*1.5) + uJ.xy; px = C + (px - C) * (R / (R - EDGE));      // EDGE: under a pixel, undoes the glow of a bright ground so the SEEN line matches too
    float r = length(px - C);
    if (r < R) {                          // THE horizon. Every world goes through this line.
      float near = smoothstep(380., 980., R - r);                       // soft depth: the foreground falls out of focus
      vec2 q = px + uJ.zw * near * LENS; if (length(q - C) > R - .05) q = px;
      vec3 c = ground(q); o = vec4(max(c, 0.), lit);
    } else o = vec4(max(sky(px), 0.), 0.);
  }`;
const built = {};
const world = (name) => {
  if (built[name]) return built[name];
  const w = WORLDS[name], b = built[name] = { w };
  const head = GLSL.replace('const vec2 RES', `#define DEEP ${(w.deep || .03).toFixed(4)}\n#define LENS ${(w.lens ?? 3.2).toFixed(2)}\n#define EDGE ${(w.edge || 0).toFixed(3)}\nconst vec2 RES`);
  if (w.map) b.map = bakeMap(name);
  b.look = program(head + w.look + FOOT, name);
  b.mix = program(head + w.look + (w.over || 'vec3 over(vec3 c, vec2 px, vec2 s){ return c; }') + MIX, name + ' mix');
  b.still = target(PW, PH, { fmt: gl.RGBA32F, type: gl.FLOAT });
  b.done = -1;
  return b;
};
function expose(b, t, n) {                // n samples on a low-discrepancy pattern
  gl.bindFramebuffer(gl.FRAMEBUFFER, b.still.fb); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.enable(gl.BLEND); gl.blendFunc(gl.CONSTANT_COLOR, gl.ONE); gl.blendColor(1 / n, 1 / n, 1 / n, 1 / n);
  for (let i = 0; i < n; i++) {
    const f = (k) => (0.5 + (i + 1) * k) % 1, rr = Math.sqrt(f(.5698402909980532)), a = f(.2451223337533) * 6.28318;
    pass(b.look, b.still, b.map ? { uMap: b.map } : {}, { uT: t, uX: 0, uJ: [f(.7548776662466927) - .5, f(.5698402909980532 * 1.7) - .5, Math.cos(a) * rr, Math.sin(a) * rr] });
    gl.flush();
  }
  gl.disable(gl.BLEND);
}

// --- 3. the frame: world + the traveller's shadow + the traveller + whatever moves in front
const TRW = 520, TRH = 440, TRX = 260, TRY = 402, TRS = 3;                // traveller canvas: px in the film, where his feet are, supersampling
const trCanvas = document.createElement('canvas'); trCanvas.width = TRW * TRS; trCanvas.height = TRH * TRS;
const tg = trCanvas.getContext('2d');
const trTex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, trTex);
for (const [k, v] of [['MIN_FILTER', 'LINEAR_MIPMAP_LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
const MIX = `
  uniform sampler2D uStill, uTrav; uniform vec4 uPos, uShadow, uAir; uniform vec3 uTint, uSun, uAmb; uniform vec4 uKey;
  out vec4 o;
  vec4 trav(vec2 l, float lod){ vec2 u = (l + vec2(${TRX}., ${TRY}.)) / vec2(${TRW}., ${TRH}.); if (u.x < 0. || u.x > 1. || u.y < 0. || u.y > 1.) return vec4(0); return textureLod(uTrav, u, lod); }
  void main(){
    vec2 px = vec2(gl_FragCoord.x*1.5, RES.y - gl_FragCoord.y*1.5);
    vec4 s = texture(uStill, gl_FragCoord.xy * 1.5 / RES); vec3 c = s.rgb;
    vec2 d = px - uPos.xy, l = vec2(cos(uPos.z) * d.x + sin(uPos.z) * d.y, -sin(uPos.z) * d.x + cos(uPos.z) * d.y);
    vec2 cu = along(px);
    if (cu.y < 1. && uShadow.w > 0.) {                                  // cast shadow: the traveller's outline laid along the ground
      vec2 foot = along(uPos.xy); float a = 0.;
      for (int i = 0; i < 6; i++) { float y = max(-cu.y + (float(i) - 2.5) / 6., 0.), k = y / max(uShadow.y, .01);
        a += trav(vec2(cu.x - foot.x - uShadow.x * k, uPos.w - k / uShadow.z), 1.2 + k * .012).a * exp(-k * .0022); }
      c *= mix(vec3(1.), uTint, a / 6. * uShadow.w * s.a * smoothstep(1., -1., cu.y));
    }
    vec4 t = trav(l, .55);
    vec3 alb = pow(t.rgb / max(t.a, 1e-3), vec3(2.2));
    vec2 to = uKey.xy; float w = uKey.z;                                // light wraps in from the side that faces the sun, the rest stays in shade
    float form = 1. - (.5 * trav(l + to * w * .4, 1.8).a + .3 * trav(l + to * w, 3.).a + .2 * trav(l + to * w * 2.2, 4.).a);
    vec3 tc = alb * (uAmb + uSun * pow(clamp(form * 1.25, 0., 1.), uKey.w)) + uSun * .012 * smoothstep(.55, 1., form);
    tc = mix(tc, uAir.rgb, uAir.a);
    c = mix(c, tc, t.a);
    c = over(c, px, cu);
    o = vec4(max(c, 0.), 1.);
  }`;

// --- 4. film: glow, halation, contrast, vignette, grain
const DOWN = program(`#version 300 es
  precision highp float; uniform sampler2D uS; uniform vec2 uPx; out vec4 o;
  void main(){ vec2 u = gl_FragCoord.xy * uPx * 2.; vec3 s = vec3(0);
    for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) { vec2 d = vec2(x, y) - .5; float w = exp(-dot(d, d) * .42); s += w * min(texture(uS, u + d * uPx).rgb, vec3(60.)); }
    o = vec4(s / 7.18, 1.); }`, 'down');
const UP = program(`#version 300 es
  precision highp float; uniform sampler2D uS, uB; uniform vec2 uPx; uniform float uK; out vec4 o;
  void main(){ vec2 u = gl_FragCoord.xy * uPx; vec3 s = vec3(0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) s += texture(uS, u + vec2(x, y) * uPx * 1.1).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.);
    o = vec4(texture(uB, u).rgb + s / 16. * uK, 1.); }`, 'up');
const FILM = program(GLSL.replace('const vec2 RES', '#define DEEP .03\nconst vec2 RES') + `
  uniform sampler2D uF, uB; uniform float uExp, uCon, uSat, uVig, uGrain, uBloom, uFrame, uN; uniform vec3 uShad, uHigh; out vec4 o;
  float gr(vec2 p, float s){ float a = 0.; for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) a += (h1(p + vec2(x, y), s) - .5) * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); return a / 4.2; }   // silver grain: noise, softened a little
  void main(){
    vec2 u = gl_FragCoord.xy * 1.5 / RES, p = vec2(1.5) / RES; vec2 px = vec2(gl_FragCoord.x*1.5, RES.y - gl_FragCoord.y*1.5);
    vec3 c = texture(uF, u).rgb * .52;                                    // a lens is never pixel sharp
    c += (texture(uF, u + vec2(p.x, 0)).rgb + texture(uF, u - vec2(p.x, 0)).rgb + texture(uF, u + vec2(0, p.y)).rgb + texture(uF, u - vec2(0, p.y)).rgb) * .12;
    vec3 b = texture(uB, u).rgb / uN; c = mix(c, b * vec3(1.12, 1., .9), uBloom);
    vec2 v = (px - vec2(540., 900.)) / vec2(1080., 1920.); c *= mix(1., smoothstep(1.02, .12, length(v * vec2(.95, 1.05))), uVig);
    c = film(c * uExp); c = pow(c, vec3(1. / 2.2));
    float y = dot(c, vec3(.2627, .678, .0593));
    c = mix(vec3(y), c, uSat); c = mix(c, c * c * (3. - 2. * c), uCon);
    c += uShad * (1. - y) * (1. - y) + uHigh * y * y;
    vec3 g = vec3(gr(gl_FragCoord.xy, uFrame * 3. + 1.)) + .35 * vec3(gr(gl_FragCoord.xy, uFrame * 3. + 2.), 0., gr(gl_FragCoord.xy, uFrame * 3. + 3.));
    c += g * uGrain * (.4 + 2. * y * (1. - y));
    o = vec4(c, 1.);
  }`, 'film');
const frameT = target(PW, PH);
const LV = [1, 2, 3, 4, 5, 6, 7].map((i) => target(Math.max(2, PW >> i), Math.max(2, PH >> i)));
const UPS = LV.slice(0, -1).map((l) => target(l.w, l.h));

// shoot({world, t, x, frame, draw(g, t), lift, lean}): films one frame of one world
function shoot({ world: name, t, x, frame, lift = 0 }) {
  const b = world(name), w = b.w, tr = TRAVELLERS[w.traveller];
  if (w.live) { const n = w.live === true ? 8 : w.live; expose(b, t, n); } else if (b.done < 0) { expose(b, 0, 28); b.done = 1; }
  const up = lift + (tr.lift ? tr.lift(t) : 0);
  tg.setTransform(1, 0, 0, 1, 0, 0); tg.clearRect(0, 0, trCanvas.width, trCanvas.height);
  tg.setTransform(TRS, 0, 0, TRS, TRX * TRS, TRY * TRS); tg.lineJoin = tg.lineCap = 'round';
  tr.draw(tg, t, x);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, trTex); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, trCanvas); gl.generateMipmap(gl.TEXTURE_2D);
  const tilt = horizonTilt(x), a = tilt, sh = w.shadow, key = w.key;
  const sx = sh ? sh.dir[0] : 1, sy = sh ? sh.dir[1] : 1, sl = Math.hypot(sx, sy);
  pass(b.mix, frameT, { uStill: b.still, uTrav: trTex, ...(b.map ? { uMap: b.map } : {}) }, {
    uT: t, uX: x, uPos: [x + Math.sin(a) * up, horizonY(x) - Math.cos(a) * up + (tr.sink || 0), tilt * (tr.lean ?? 1), up],
    uShadow: [sx / sl, sy / sl, sh ? sh.len : 1, sh ? (sh.dark ?? 1) : 0], uTint: sh ? sh.tint : [1, 1, 1],
    uKey: [...key.from, key.wrap, key.hard || 1], uSun: key.sun, uAmb: key.amb, uAir: w.air || [0, 0, 0, 0] });
  window.nzActualMixer={pos:Array.from(gl.getUniform(b.mix.p,b.mix.u("uPos"))),key:Array.from(gl.getUniform(b.mix.p,b.mix.u("uKey")))};
  let src = frameT;
  LV.forEach((l) => { pass(DOWN, l, { uS: src }, { uPx: [1 / src.w, 1 / src.h] }); src = l; });
  for (let i = UPS.length - 1; i >= 0; i--) pass(UP, UPS[i], { uS: i === UPS.length - 1 ? LV[i + 1] : UPS[i + 1], uB: LV[i] }, { uPx: [1 / UPS[i].w, 1 / UPS[i].h], uK: .82 });
  const gr = Object.assign({ exp: 1, con: .25, sat: 1, vig: .55, grain: .046, bloom: .06, shad: [0, 0, 0], high: [0, 0, 0] }, w.grade), G = SPEC.grain ?? 1;
  let nrmz = 1; for (let i = 0, k = 1; i < UPS.length; i++) { k *= .82; nrmz += k; }
  pass(FILM, null, { uF: frameT, uB: UPS[0] }, { uExp: gr.exp, uCon: gr.con, uSat: gr.sat, uVig: gr.vig, uGrain: gr.grain * G, uBloom: gr.bloom, uFrame: frame, uN: nrmz, uShad: gr.shad, uHigh: gr.high });
}

