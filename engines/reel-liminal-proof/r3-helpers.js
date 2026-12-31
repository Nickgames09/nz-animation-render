/* MIT; derived unchanged helper functions from reel-skills kit/story-3d.js at abb8f8b. Only mesh/box/cyl/rbox/tex. */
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
})();
