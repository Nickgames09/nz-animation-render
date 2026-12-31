// Extract exact native rounded mesh source; MIT upstream claude-animation-skills template pin.
const THREE=require('./three-runtime.cjs');const lerp=(a,b,t)=>a+(b-a)*t,clamp=t=>Math.min(1,Math.max(0,t));
const _made = new Map();
const once = (key, fn) => { if (!_made.has(key)) _made.set(key, fn()); return _made.get(key); };
// every shape gets a soft baked gradient (darker towards the bottom) as vertex colours
function shaded(geo, k = .15) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, p = geo.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const v = (p.getY(i) - min.y) / Math.max(1e-6, max.y - min.y), s = 1 - k * (1 - v) ** 1.5; c.set([s, s, s], i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(c, 3)); return geo;
}
// a block with soft rounded edges. prof: [[v 0..1 from the bottom, extra width]], for cuffs, hems and flares. seg: extra rings, so it can bend
function block(w, h, d, o = {}) {
  return once('b' + [w, h, d] + JSON.stringify(o), () => {
    const { r = .13, n = 4, prof = [[0, 0], [1, 0]], shade = .15, seg = 1, y0 = 0 } = o;
    const R = Math.min(r, w / 2 - .002, h / 2 - .002, d / 2 - .002), lv = [];
    const grow = (v) => { let i = 0; while (i < prof.length - 2 && v > prof[i + 1][0]) i++; const [a, x] = prof[i], [b, y] = prof[i + 1]; return lerp(x, y, clamp((v - a) / (b - a))); };
    for (let i = 0; i <= n; i++) { const a = i / n * Math.PI / 2; lv.push([-h / 2 + R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(0)]); }
    const vs = new Set(prof.map((p) => p[0])); for (let i = 1; i < seg; i++) vs.add(i / seg);
    for (const v of [...vs].sort((a, b) => a - b)) if (v > .001 && v < .999) lv.push([lerp(-h / 2 + R, h / 2 - R, v), 0, grow(v)]);
    for (let i = n; i >= 0; i--) { const a = i / n * Math.PI / 2; lv.push([h / 2 - R * (1 - Math.cos(a)), R * (1 - Math.sin(a)), grow(1)]); }
    const m = 4 * (n + 1), pos = [], uv = [], idx = [];
    for (const [y, ins, g] of lv) {
      const X = (w + g) / 2 - ins, Z = (d + g) / 2 - ins, cr = Math.max(R - ins, .01);
      for (let q = 0; q < 4; q++) for (let j = 0; j <= n; j++) {
        const a = (q + j / n) * Math.PI / 2, sx = q === 0 || q === 3 ? 1 : -1, sz = q < 2 ? 1 : -1;
        pos.push(sx * (X - cr) + cr * Math.cos(a), y + y0, sz * (Z - cr) + cr * Math.sin(a)); uv.push((q * (n + 1) + j) / m, (y + h / 2) / h);
      }
    }
    for (let i = 0; i < lv.length - 1; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; idx.push(a, a + m, b, b, a + m, b + m); }
    const c0 = pos.length / 3; pos.push(0, -h / 2 + y0, 0, 0, h / 2 + y0, 0); uv.push(.5, 0, .5, 1);
    const top = (lv.length - 1) * m;
    for (let j = 0; j < m; j++) { const k = (j + 1) % m; idx.push(c0, j, k, c0 + 1, top + k, top + j); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals(); return shaded(geo, shade);
  });
}

module.exports={THREE,block};
