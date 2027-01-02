/* MIT; derived unchanged helper functions from reel-skills kit/story-3d.js at abb8f8b. Only mesh/box/cyl/rbox/tex/sun/lump. */
(() => {
  const { W, H, TAU, clamp, lerp, seg, K, E } = RS, T = THREE, R3 = (window.R3 = {});

  // ===== small builders =============================================================================================================
  const mesh = (R3.mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; });
  R3.box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
  R3.cyl = (r1, r2, h, n, mat, x, y, z) => mesh(new T.CylinderGeometry(r1, r2, h, n), mat, x, y, z);
  /** a box with bevelled edges (toys, plastic) */
  R3.rbox = (w, h, d, r, mat, x, y, z, n = 3) => {
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r; s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI); s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, TAU);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelSize: r * 0.98, bevelThickness: r, bevelSegments: n, curveSegments: n, steps: 1 }); g.scale(w / (w + 1.96 * r), h / (h + 1.96 * r), 1); g.center(); return mesh(g, mat, x, y, z);
  };
  /** a texture painted with canvas code */
  R3.tex = (w, h, draw, { repeat, pixel, smooth = !pixel, data } = {}) => {
    const c = RS.mk(w, h); draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (!data && 'colorSpace' in t) t.colorSpace = T.SRGBColorSpace; else if (!data) t.encoding = T.sRGBEncoding;
    if (repeat) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat); } if (!smooth) { t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; } return t;
  };
  /** key light with a shadow box that covers the launch site */
  R3.sun = (scene, { color = '#fff', power = 3, pos = [10, 18, 14], size = 22, map = 2048, soft = 3, bias = -0.0006 } = {}) => { const l = new T.DirectionalLight(color, power); l.position.set(...pos); l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 120; l.shadow.mapSize.set(map, map); l.shadow.radius = soft; l.shadow.bias = bias; l.shadow.normalBias = 0.03; scene.add(l, l.target); return l; };
  /** push every vertex of a built model along its normal with 3D noise: hand-made, never machine-round */
  R3.lump = (root, amt = 0.05, f = 1.1, seed = 3) => { const v = new T.Vector3(), n = new T.Vector3(); root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), m4 = new T.Matrix4(); root.traverse((m) => { if (!m.isMesh || m.geometry.userData.lumped) return; const g = (m.geometry = m.geometry.clone()), p = g.attributes.position, N = g.attributes.normal; g.userData.lumped = true; m4.multiplyMatrices(inv, m.matrixWorld); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m4); const d = (RS.noise2(v.x * f + v.z * f * 0.7 + 40, v.y * f + v.z * f + 40, seed) + RS.noise2(v.x * f * 2.6 - v.z * f + 70, v.y * f * 2.6 + 70, seed + 5) * 0.5 - 0.75) * amt * 2; n.fromBufferAttribute(N, i); p.setXYZ(i, p.getX(i) + n.x * d, p.getY(i) + n.y * d, p.getZ(i) + n.z * d); } g.computeVertexNormals(); const q = g.attributes.normal, seen = new Map(); for (let i = 0; i < p.count; i++) { const k = [N.getX(i), N.getY(i), N.getZ(i)].some((x) => x !== x) ? i : `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)},${Math.round(N.getX(i) * 2)},${Math.round(N.getY(i) * 2)},${Math.round(N.getZ(i) * 2)}`; if (seen.has(k)) { const j = seen.get(k); n.fromBufferAttribute(q, i).add(v.fromBufferAttribute(q, j)).normalize(); q.setXYZ(i, n.x, n.y, n.z); q.setXYZ(j, n.x, n.y, n.z); } else seen.set(k, i); } }); return root; };

})();
