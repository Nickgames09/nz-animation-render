export function createNative(THREE,scene,camera,WP,r){
const W=720,H=1280,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
function roundedPath(pts, r) {
  const out = [];
  const v = (a) => new THREE.Vector2(a[0], a[1]);
  out.push(v(pts[0]));
  for (let i = 1; i < pts.length - 1; i++) {
    const A = v(pts[i - 1]), Wp = v(pts[i]), B = v(pts[i + 1]);
    const c1 = Wp.clone().add(A.clone().sub(Wp).normalize().multiplyScalar(r));
    const c2 = Wp.clone().add(B.clone().sub(Wp).normalize().multiplyScalar(r));
    out.push(c1);
    for (let k = 1; k < 12; k++) {
      const t = k / 12, a = c1.clone().lerp(Wp, t), b = Wp.clone().lerp(c2, t);
      out.push(a.lerp(b, t));
    }
    out.push(c2);
  }
  out.push(v(pts[pts.length - 1]));
  // resample at even spacing
  const res = [out[0].clone()];
  const STEP = .06;
  let carry = 0;
  for (let i = 1; i < out.length; i++) {
    const a = out[i - 1], b = out[i], seg = a.distanceTo(b);
    let d = STEP - carry;
    while (d <= seg) { res.push(a.clone().lerp(b, d / seg)); d += STEP; }
    carry = seg - (d - STEP);
  }
  res.push(out[out.length - 1].clone());
  return res;
}
const RP=roundedPath(WP,r),N=RP.length;
function routeRibbon(hw, y, color, order) {
  const pos = [], idx = [];
  for (let i = 0; i < N; i++) {
    const a = RP[Math.max(0, i - 1)], b = RP[Math.min(N - 1, i + 1)];
    const t = b.clone().sub(a).normalize();
    pos.push(RP[i].x - t.y * hw, y, RP[i].y + t.x * hw, RP[i].x + t.y * hw, y, RP[i].y - t.x * hw);
    if (i) { const k = (i - 1) * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4 }));
  m.renderOrder = order; scene.add(m); return m;
}
const v3=new THREE.Vector3();
function project(x, y, z) { v3.set(x, y, z).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H, v3.z]; }
const pathAt = (p) => { const f = clamp(p, 0, 1) * (N - 1), i = Math.floor(f), j = Math.min(N - 1, i + 1); return RP[i].clone().lerp(RP[j], f - i); };
return {RP,N,roundedPath,routeRibbon,project,pathAt};
}
