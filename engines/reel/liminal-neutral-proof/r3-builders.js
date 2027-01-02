/* MIT, exact generic mesh/box functions from Reel kit/story-3d.js at abb8f8b. */
(()=>{const T=THREE,R3=window.R3=window.R3||{};
  const mesh = (R3.mesh = (geo, mat, x = 0, y = 0, z = 0) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; return m; });
  R3.box = (w, h, d, mat, x, y, z) => mesh(new T.BoxGeometry(w, h, d), mat, x, y, z);
})();
