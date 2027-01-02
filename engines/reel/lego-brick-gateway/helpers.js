  const pl = (c, o = {}) => (M[c + JSON.stringify(o)] ||= new T.MeshPhysicalMaterial({ color: c, roughness: 0.28, clearcoat: 0.5, clearcoatRoughness: 0.2, envMap: env, envMapIntensity: 0.75, ...o }));
  const stud = () => (G.stud ||= new T.CylinderGeometry(0.15, 0.15, 0.1, 12)), P = 0.5;
  const brick = (a, b, h = 0.6) => (G[[a, b, h]] ||= (() => { const l = [[R3.rbox(a * P - 0.02, h - 0.02, b * P - 0.02, 0.03, null, 0, 0, 0, 1).geometry]]; for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) l.push([stud(), (i - (a - 1) / 2) * P, h / 2 + 0.05, (j - (b - 1) / 2) * P]); return R3.merge(l); })());
  const add = (g, geo, c, x, y, z, ry = 0) => { const m = R3.mesh(geo, typeof c === 'string' ? pl(c) : c, x, y, z); m.rotation.y = ry; g.add(m); return m; };
