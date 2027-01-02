/* MIT; derived unchanged helper functions from reel-skills kit/story-3d.js at abb8f8b. Only mesh/box/cyl/rbox/tex/sun/outline. */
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
  /** ink outline by inverted hull: every mesh gets a back-facing copy, pushed out along its normals. Call it once, when the scene is complete */
  R3.outline = (root, width = 0.05, color = '#111') => { const mk = (w) => { const m = new T.MeshBasicMaterial({ color, side: T.BackSide, fog: false }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', `vec3 transformed = position + normalize(normal) * ${w.toFixed(4)};`); }; m.customProgramCacheKey = () => 'ink' + w.toFixed(4); return m; }, mats = {}, list = [], v = new T.Vector3(); root.updateMatrixWorld(true); root.traverse((m) => { if (m.isMesh && !m.material.transparent && m.geometry.type !== 'PlaneGeometry' && m.geometry.type !== 'CircleGeometry' && m.material.visible !== false) list.push(m); }); for (const m of list) { m.getWorldScale(v); const wd = +(width / Math.max(0.01, m.isInstancedMesh ? 1 : Math.max(v.x, v.y, v.z))).toFixed(3), mat = (mats[wd] ||= mk(wd)); let o; if (m.isInstancedMesh) { o = new T.InstancedMesh(m.geometry, mat, m.count); o.instanceMatrix = m.instanceMatrix; o.frustumCulled = false; o.visible = true; } else o = new T.Mesh(m.geometry, mat); o.castShadow = o.receiveShadow = false; m.add(o); } };

})();
