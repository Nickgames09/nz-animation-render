  const tones = (base, n = 4, spread = 0.16) => Array.from({ length: n }, (_, i) => RS.rgb(base).map((v) => clamp(v * (1 + (i / (n - 1) - 0.6) * spread * 2), 0, 255)));
  /** blotchy posterised ground coat: this is the whole look of the paint */
  const coat = (g, W, H, base, { s = 0.09, spread = 0.16, seed = 1, n = 4, sx = 1, sy = 1 } = {}) => {
    const t = tones(base, n, spread), d = g.createImageData(W, H); for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) { const ax = (x / W) * TAU, v = fbm(Math.cos(ax) * W * s * sx * 0.16 + 9, y * s * sy + Math.sin(ax) * W * s * sx * 0.16 + 9, seed, 3), q = t[clamp(Math.floor((v - 0.22) * 1.8 * n), 0, n - 1)]; d.data[i] = q[0]; d.data[i + 1] = q[1]; d.data[i + 2] = q[2]; d.data[i + 3] = 255; } g.putImageData(d, 0, 0);
  };
  const paint = (W, H, base, o = {}, more) => R3.tex(W, H, (g) => { coat(g, W, H, base, o); more?.(g, W, H); }, { pixel: true, data: true, repeat: o.repeat || [1, 1] });
  const rect = (g, c, x, y, a, b) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(a), Math.round(b)); };
  const seams = (g, W, H, nx, ny, c) => { for (let i = 0; i < nx; i++) rect(g, c, (i * W) / nx, 0, 1, H); for (let i = 1; i < ny; i++) rect(g, c, 0, (i * H) / ny, W, 1); };
  const stains = (g, W, H, c, n, seed) => { const r = rng(seed); for (let i = 0; i < n; i++) { const x = r() * W, y = r() * H, l = 3 + r() * H * 0.22; rect(g, c, x, y, 1 + (r() > 0.6), l); } };

  const mats = new Map();
  const psx = (map, { lit = 1, tint = '#ffffff', double = false, cut = false, fog = 1, solid = false } = {}) => {
    const key = [map.uuid, lit, tint, double, cut, fog, solid].join(); if (mats.has(key)) return mats.get(key);
    const m = new T.ShaderMaterial({
      uniforms: { ...uni, map: { value: map }, rep: { value: map.repeat }, tint: { value: new T.Vector3(...RS.rgb(tint).map((v) => v / 255)) }, lit: { value: lit }, foggy: { value: fog }, cut: { value: cut ? 0.5 : 0 } }, side: double ? T.DoubleSide : T.FrontSide,
      vertexShader: `uniform vec3 sun, sunCol, amb, rimCol; uniform vec2 snap, fogR, rep; uniform float lit, foggy; varying vec3 vC; varying vec3 vUv; varying float vF;
        void main() {
          mat4 M = modelMatrix;
          #ifdef USE_INSTANCING
            M = M * instanceMatrix;
          #endif
          vec4 p = viewMatrix * M * vec4(position, 1.0); vec3 n = normalize(mat3(M) * normal); gl_Position = projectionMatrix * p;
          gl_Position.xy = floor(gl_Position.xy / gl_Position.w * snap + 0.5) / snap * gl_Position.w;                       // coarse vertex grid
          float d = max(dot(n, normalize(sun)), 0.0), r = max(dot(n, normalize(vec3(-0.8, 0.1, -0.2))), 0.0); vC = mix(vec3(1.0), amb * (0.8 + 0.2 * n.y) + sunCol * d + rimCol * r, lit); vF = clamp((-p.z - fogR.x) / (fogR.y - fogR.x), 0.0, 1.0) * foggy;
          vUv = vec3(uv * rep, 1.0) * mix(1.0, gl_Position.w, 0.75);                                                            // mostly affine: warps like the console, stays readable
        }`,
      fragmentShader: `uniform sampler2D map; uniform vec3 tint, fogC; uniform float cut; varying vec3 vC; varying vec3 vUv; varying float vF;
        void main() { vec4 t = texture2D(map, vUv.xy / vUv.z); if (t.a < cut) discard; gl_FragColor = vec4(mix(t.rgb * tint * vC, fogC, vF), 1.0); }`,
    }); mats.set(key, m); return m;
  };
  const flat = (mesh) => { if (mesh.geometry.index) { mesh.geometry = mesh.geometry.toNonIndexed(); } mesh.geometry.computeVertexNormals(); return mesh; };

