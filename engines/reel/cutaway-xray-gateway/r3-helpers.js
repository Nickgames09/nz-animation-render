/* MIT; derived unchanged helper functions from reel-skills kit/story-3d.js at abb8f8b. Only mesh/box/cyl/rbox/tex/env/instances/sun. */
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
  /** an environment map from a painted equirect picture: this is what makes metal and glass look like something */
  R3.env = (renderer, draw, w = 512, h = 256) => { const t = R3.tex(w, h, draw); t.mapping = T.EquirectangularReflectionMapping; const p = new T.PMREMGenerator(renderer), e = p.fromEquirectangular(t).texture; p.dispose(); return e; };
  /** merge-free instancing: list of [x, y, z, sx, sy, sz, ry, colour?] */
  R3.instances = (geo, mat, list, colors) => {
    const m = new T.InstancedMesh(geo, mat, list.length), o = new T.Object3D(), c = new T.Color(); m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
    list.forEach(([x, y, z, sx = 1, sy = sx, sz = sx, ry = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, 0); o.updateMatrix(); m.setMatrixAt(i, o.matrix); if (colors) m.setColorAt(i, c.set(colors[i])); }); return m;
  };
  /** key light with a shadow box that covers the launch site */
  R3.sun = (scene, { color = '#fff', power = 3, pos = [10, 18, 14], size = 22, map = 2048, soft = 3, bias = -0.0006 } = {}) => { const l = new T.DirectionalLight(color, power); l.position.set(...pos); l.castShadow = true; const c = l.shadow.camera; c.left = c.bottom = -size; c.right = c.top = size; c.near = 1; c.far = 120; l.shadow.mapSize.set(map, map); l.shadow.radius = soft; l.shadow.bias = bias; l.shadow.normalBias = 0.03; scene.add(l, l.target); return l; };
})();
