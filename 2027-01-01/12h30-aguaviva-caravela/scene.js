// "Água-viva vs Caravela-portuguesa: quem queima mais forte? numa arena de massinha no mar, com placar."
// NZ animações 2027-01-01 12h30, X_VS_Y, claymation (fournarin/claymation, MIT).
// Cena própria NZ sobre o kit original: só este arquivo é nosso. Duração = voz oficial (32,8 s).
export const meta = {
  size: [1080, 1920], fps: 15, seconds: 32.8, loop: false, light: 'morning',
  set: { backdrop: 0x7fc4c9, size: 8 },
  lens: { focus: 0.55, band: 0.5, blur: 1.6 },
};

// tempos das frases da voz oficial
const L = [0.12, 4.387, 8.388, 11.932, 16.809, 20.086, 24.848, 28.963, 32.8];
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };
const pop = (t, t0, dur = 0.7) => { const u = (t - t0) / dur; return (u > 0 && u < 1) ? Math.sin(u * Math.PI) : 0; };

export function build({ THREE, kit, scene, camera, aspect }) {
  const { sd, op, piece, eye } = kit;
  const PINK = 0xf28bb4, PINK_D = 0xd95f92, CREAM = 0xfff1dc, LILAC = 0xb79ce0;
  const BLUE = 0x5b7fe0, VIOLET = 0x8a5fc0, TEAL = 0x2e8fa3, TEAL_D = 0x1f6f86, GOLD = 0xf2b84b;

  // ---------- cenário: arena no mar em corte (superfície + debaixo d'água) ----------
  // parede submersa atrás dos tentáculos (fundo), faixa de superfície, areia/rochas
  const under = piece(sd.box(0, 0.72, -1.15, 3.4, 0.85, 0.25, 0.18), [-3.6, -0.3, -1.6, 3.6, 1.75, -0.7],
    TEAL_D, { seed: 31, detail: 22, lumps: 0.5, floor: null, material: { fast: true, shine: 0.25 } });
  scene.add(under);
  const sand = piece(sd.ellipsoid(0, -0.32, -0.4, 3.6, 0.5, 1.6), [-3.8, -0.95, -2.2, 3.8, 0.25, 1.4],
    0xe8cf9e, { seed: 32, detail: 24, lumps: 0.7, material: { fast: true } });
  scene.add(sand);
  // rochas de fundo (profundidade 3) e algas
  for (const [x, z, s, c] of [[-2.3, -1.7, 0.85, 0x7d8b99], [2.45, -1.8, 1.0, 0x6d7f8f], [0.1, -2.1, 0.7, 0x8b99a6]]) {
    const rock = piece(sd.ellipsoid(0, 0, 0, 0.62, 0.5, 0.5), [-0.75, -0.6, -0.6, 0.75, 0.6, 0.6], c,
      { seed: 40 + x * 10, detail: 30, lumps: 1.1, material: { fast: true } });
    rock.position.set(x, 0.28, z); rock.scale.setScalar(s); scene.add(rock);
  }
  const kelps = [];
  for (const [x, z, h, c] of [[-2.05, -1.35, 1.5, 0x3f9a6a], [-1.72, -1.55, 1.15, 0x57b57e], [2.1, -1.4, 1.35, 0x3f9a6a], [2.42, -1.6, 1.0, 0x2f8a72]]) {
    const pts = []; for (let i = 0; i <= 6; i++) pts.push([Math.sin(i * 1.1) * 0.09, (h * i) / 6, 0]);
    const kelp = piece(sd.coil(pts, 0.075, 0.04), [-0.3, -0.1, -0.15, 0.3, h + 0.15, 0.15], c,
      { seed: 50 + x * 10, detail: 44, lumps: 0.6, floor: null });
    kelp.position.set(x, 0.05, z); scene.add(kelp); kelps.push(kelp);
  }
  // corais laterais (meio-termo)
  for (const [x, c] of [[-2.25, 0xf08a5c], [2.3, 0xe86a8a]]) {
    const coral = piece(op.blend(0.05, sd.ellipsoid(0, 0.1, 0, 0.3, 0.18, 0.24),
      sd.capsule([0, 0.15, 0], [-0.28, 0.55, 0.05], 0.09, 0.06),
      sd.capsule([0.05, 0.15, 0], [0.3, 0.62, -0.04], 0.09, 0.055),
      sd.capsule([0, 0.2, 0], [0.02, 0.78, 0.08], 0.085, 0.05)),
      [-0.5, -0.1, -0.35, 0.5, 0.95, 0.35], c, { seed: 60 + x * 10, detail: 44, lumps: 0.7 });
    coral.position.set(x, 0.02, -0.55); scene.add(coral);
  }
  // superfície do mar: lombadas de onda + espuma (contato com as criaturas)
  const waves = [];
  for (let i = 0; i < 7; i++) {
    const w = piece(sd.ellipsoid(0, 0, 0, 0.62, 0.17, 0.5), [-0.75, -0.25, -0.6, 0.75, 0.25, 0.6],
      i % 2 ? 0x35a3b8 : 0x2b93ad, { seed: 70 + i, detail: 30, lumps: 0.55, floor: null, material: { shine: 0.55 } });
    w.position.set(-2.7 + i * 0.9, 1.58, -0.55 - (i % 2) * 0.35); scene.add(w); waves.push(w);
  }
  const foams = [];
  for (let i = 0; i < 9; i++) {
    const f = piece(sd.ellipsoid(0, 0, 0, 0.3, 0.075, 0.2), [-0.4, -0.12, -0.28, 0.4, 0.12, 0.28],
      0xffffff, { seed: 80 + i, detail: 36, lumps: 0.5, dents: 0, floor: null, material: { shine: 0.4 } });
    f.position.set(-2.5 + i * 0.62, 1.72, -0.15 - (i % 3) * 0.22); scene.add(f); foams.push(f);
  }
  // espuma de primeiro plano nos cantos inferiores (profundidade 1)
  for (const [x, s] of [[-1.85, 1.25], [1.9, 1.1], [-1.25, 0.8], [1.3, 0.75]]) {
    const f = piece(sd.ellipsoid(0, 0, 0, 0.55, 0.16, 0.34), [-0.68, -0.24, -0.45, 0.68, 0.24, 0.45],
      0xeaf7f5, { seed: 90 + x * 10, detail: 30, lumps: 0.6, floor: null, material: { fast: true } });
    f.position.set(x, -0.05, 1.15); f.scale.setScalar(s); scene.add(f); foams.push(f);
  }
  // bolhas subindo
  const bubbles = [];
  for (let i = 0; i < 16; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.045 + (i % 4) * 0.018, 14, 10),
      kit.bead(0xd8f4ff, { gloss: 0.9 }));
    b.userData = { x: -2.2 + (i * 0.618) % 4.4, z: -0.9 + (i % 4) * 0.35, sp: 0.16 + (i % 5) * 0.035, ph: (i * 0.37) % 1 };
    scene.add(b); bubbles.push(b);
  }

  // ---------- tentáculo (um sculpt, clones) ----------
  function tentacleMesh(len, r, color, seed) {
    const pts = []; const n = 7;
    for (let i = 0; i <= n; i++) { const u = i / n; pts.push([Math.sin(u * 4.2) * 0.09 * u, -len * u, Math.cos(u * 3.1) * 0.05 * u]); }
    return piece(op.blend(0.03, sd.coil(pts, r, r * 0.45), sd.sphere(pts[n][0], -len, pts[n][2], r * 0.55)),
      [-0.3, -len - 0.15, -0.25, 0.3, 0.15, 0.25], color, { seed, detail: 62, lumps: 0.55, dents: 0, floor: null });
  }

  // ---------- ÁGUA-VIVA (esquerda, rosa) ----------
  const jelly = new THREE.Group(); scene.add(jelly);
  const bellShape = op.carve(0.05,
    op.intersect(sd.ellipsoid(0, 0.05, 0, 0.72, 0.66, 0.72), sd.box(0, 0.75, 0, 1.6, 0.75, 1.6, 0.05)),
    sd.ellipsoid(0, -0.1, 0, 0.58, 0.52, 0.58));
  const bell = piece(bellShape, [-0.85, -0.18, -0.85, 0.85, 0.85, 0.85], PINK,
    { seed: 3, detail: 52, dents: 4, lumps: 0.8, floor: null, material: { shine: 0.5 } });
  jelly.add(bell);
  const rim = piece(sd.torus(0, 0.0, 0, 0.66, 0.1), [-0.85, -0.16, -0.85, 0.85, 0.16, 0.85], PINK_D,
    { seed: 4, detail: 48, lumps: 0.6, floor: null, material: { shine: 0.5 } });
  jelly.add(rim);
  for (const [x, y, z, r] of [[-0.34, 0.48, 0.52, 0.11], [0.3, 0.56, 0.48, 0.09], [0.02, 0.66, 0.4, 0.08], [-0.52, 0.3, 0.42, 0.07]]) {
    const spot = piece(sd.ellipsoid(0, 0, 0, r, r * 0.55, r), [-r - 0.04, -r, -r - 0.04, r + 0.04, r, r + 0.04],
      CREAM, { seed: 10 + x * 20, detail: 48, dents: 0, lumps: 0.4, floor: null });
    spot.position.set(x, y, z); spot.rotation.x = -0.5; jelly.add(spot);
  }
  for (const s of [-1, 1]) {
    const e = eye(0.105); e.position.set(s * 0.26, 0.3, 0.62); e.rotation.y = s * 0.18; jelly.add(e);
    const cheek = piece(sd.ellipsoid(0, 0, 0, 0.11, 0.07, 0.05), [-0.16, -0.11, -0.09, 0.16, 0.11, 0.09],
      0xf6a8c4, { seed: 15 + s, detail: 44, dents: 0, floor: null });
    cheek.position.set(s * 0.44, 0.14, 0.55); jelly.add(cheek);
  }
  const jellyTentacles = [];
  const jtBase = tentacleMesh(1.45, 0.062, LILAC, 21);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.35;
    const m = i === 0 ? jtBase : jtBase.clone();
    m.position.set(Math.sin(a) * 0.5, 0.08, Math.cos(a) * 0.5);
    m.userData = { ph: i * 0.9, baseZ: Math.sin(a) * 0.14 };
    jelly.add(m); jellyTentacles.push(m);
  }
  // braços orais franjados no centro
  const arms = [];
  const armBase = tentacleMesh(1.05, 0.085, 0xffc9d6, 22);
  for (let i = 0; i < 3; i++) {
    const m = i === 0 ? armBase : armBase.clone();
    m.position.set((i - 1) * 0.2, 0.1, 0.12); m.userData = { ph: i * 1.7, baseZ: (i - 1) * 0.1 };
    jelly.add(m); arms.push(m);
  }
  jelly.position.set(-0.98, 2.72, 0);

  // ---------- CARAVELA (direita, azul/violeta, flutuador + vela) ----------
  const cara = new THREE.Group(); scene.add(cara);
  const floatShape = op.blend(0.08, sd.ellipsoid(0, 0, 0, 0.78, 0.34, 0.42),
    sd.ellipsoid(0.55, 0.1, 0, 0.34, 0.26, 0.34), sd.ellipsoid(-0.55, 0.06, 0, 0.3, 0.24, 0.32));
  const float = piece(floatShape, [-1.0, -0.45, -0.55, 1.0, 0.5, 0.55], BLUE,
    { seed: 5, detail: 48, dents: 4, lumps: 0.75, floor: null, material: { shine: 0.55 } });
  cara.add(float);
  const bellyBand = piece(op.skin(floatShape, sd.ellipsoid(0, -0.3, 0.18, 0.8, 0.3, 0.4), 0.035, 0.03),
    [-0.95, -0.5, -0.3, 0.95, 0.25, 0.55], VIOLET, { seed: 6, detail: 48, dents: 0, lumps: 0.4, floor: null });
  cara.add(bellyBand);
  // vela (crista) em pé sobre o flutuador
  const sailPts = []; for (let i = 0; i <= 8; i++) { const u = i / 8; sailPts.push([-0.62 + u * 1.24, 0.3 + Math.sin(u * Math.PI) * 0.42, 0]); }
  const sail = piece(op.blend(0.04, sd.coil(sailPts, 0.13, 0.13),
    sd.ellipsoid(0, 0.42, 0, 0.62, 0.34, 0.1)), [-0.85, 0.05, -0.22, 0.85, 0.95, 0.22], 0x7d9bf0,
    { seed: 7, detail: 46, dents: 3, lumps: 0.7, floor: null, material: { shine: 0.5 } });
  cara.add(sail);
  for (const s of [-1, 1]) {
    const e = eye(0.1); e.position.set(s * 0.3, 0.02, 0.4); e.rotation.y = s * 0.15; cara.add(e);
  }
  // colônia: fileira de zooides (bolinhas) sob o flutuador — cresce na cena da colônia
  const zooids = new THREE.Group(); cara.add(zooids);
  const zooidCols = [0xffb27c, 0xf6e8c4, 0xe88f5c, 0xc79be0, 0xffd3c8, 0x9fd8c9, 0xf2cb8a];
  zooidCols.forEach((c, i) => {
    const z = piece(sd.ellipsoid(0, 0, 0, 0.13, 0.16, 0.13), [-0.2, -0.23, -0.2, 0.2, 0.23, 0.2], c,
      { seed: 100 + i, detail: 44, dents: 1, lumps: 0.6, floor: null });
    z.position.set(-0.55 + i * 0.185, -0.34 - (i % 2) * 0.07, 0.16); zooids.add(z);
  });
  const caraTentacles = [];
  const ctBase = tentacleMesh(2.15, 0.055, VIOLET, 23);
  for (let i = 0; i < 9; i++) {
    const m = i === 0 ? ctBase : ctBase.clone();
    m.position.set(-0.58 + i * 0.145, -0.18, -0.08 + (i % 3) * 0.14);
    m.userData = { ph: i * 0.75, baseZ: (i - 4) * 0.045 };
    cara.add(m); caraTentacles.push(m);
  }
  cara.position.set(0.98, 2.78, 0);
  cara.rotation.y = -0.12;

  // ---------- placar de massinha (segue o topo do plano) + VS ----------
  const score = new THREE.Group(); scene.add(score);
  const plaque = piece(sd.box(0, 0, -0.08, 0.78, 0.34, 0.09, 0.09), [-0.9, -0.45, -0.25, 0.9, 0.45, 0.08],
    0xfff6e6, { seed: 8, detail: 36, lumps: 0.5, floor: null });
  score.add(plaque);
  for (const [x, c] of [[-0.62, PINK], [0.62, BLUE]]) {
    const dot = piece(sd.ellipsoid(0, 0, 0, 0.11, 0.11, 0.06), [-0.16, -0.16, -0.1, 0.16, 0.16, 0.1], c,
      { seed: 9 + x * 10, detail: 40, dents: 0, floor: null });
    dot.position.set(x, 0.02, 0.05); score.add(dot);
  }
  const digits = { left: [], right: [] };
  for (const side of ['left', 'right']) {
    for (let d = 0; d <= 3; d++) {
      const txt = kit.text(String(d), side === 'left' ? 0xd95f92 : 0x3f5fc0, { size: 0.46, style: 'puffy' });
      txt.position.set(side === 'left' ? -0.34 : 0.2, -0.24, 0.04); txt.visible = false;
      score.add(txt); digits[side].push(txt);
    }
  }
  const cross = kit.text('X', 0x8a6a4a, { size: 0.34, style: 'puffy' });
  cross.position.set(-0.09, -0.19, 0.04); score.add(cross);
  const vs = kit.text('VS', [0xf2b84b, 0xe86a4a], { size: 0.52, style: 'puffy' });
  vs.position.set(-0.34, 3.28, 0.25); scene.add(vs);

  // estrelas de ponto + troféu (só no fim, junto da caravela)
  const stars = [];
  for (let i = 0; i < 10; i++) {
    const s = piece(sd.ellipsoid(0, 0, 0, 0.09, 0.09, 0.05), [-0.14, -0.14, -0.09, 0.14, 0.14, 0.09],
      GOLD, { seed: 120 + i, detail: 36, dents: 0, floor: null, material: { shine: 0.6 } });
    s.visible = false; scene.add(s); stars.push(s);
  }
  const trophy = new THREE.Group();
  const cup = piece(op.blend(0.04, sd.cylinder(0, 0.32, 0, 0.3, 0.26, 0.08),
    sd.capsule([0, 0.12, 0], [0, -0.12, 0], 0.09, 0.11),
    sd.cylinder(0, -0.2, 0, 0.24, 0.07, 0.04),
    sd.coil([[-0.28, 0.45, 0], [-0.48, 0.38, 0], [-0.44, 0.14, 0], [-0.26, 0.1, 0]], 0.055, 0.055),
    sd.coil([[0.28, 0.45, 0], [0.48, 0.38, 0], [0.44, 0.14, 0], [0.26, 0.1, 0]], 0.055, 0.055)),
    [-0.6, -0.35, -0.42, 0.6, 0.68, 0.42], GOLD, { seed: 11, detail: 46, dents: 2, lumps: 0.5, floor: null, material: { shine: 0.65 } });
  trophy.add(cup); trophy.visible = false; scene.add(trophy);

  // ---------- planos (microcenas, corte por frase) ----------
  // [alvoX, alvoY, largura, altura]
  const SHOTS = [
    [0, 2.5, 3.7, 6.55],      // 1 arena, as duas competindo, placar 0x0
    [-0.72, 2.35, 2.75, 4.9], // 2 água-viva pulsa e marca
    [0.72, 2.55, 2.75, 4.9],  // 3 caravela não é água-viva
    [0.78, 2.15, 2.55, 4.55], // 4 colônia / zooides
    [0.25, 1.95, 3.55, 6.3],  // 5 tentáculos longos
    [0, 2.35, 3.7, 6.55],     // 6 picada mais forte
    [0.35, 2.55, 3.7, 6.55],  // 7 troféu da caravela
    [0, 2.5, 3.7, 6.55],      // 8 voto
  ];
  const SCORE_AT = [7.55, 15.75, 19.15, 22.3]; // instantes dos pontos
  function scoreAt(t) {
    let l = 0, r = 0;
    if (t >= SCORE_AT[0]) l = 1;
    if (t >= SCORE_AT[1]) r = 1;
    if (t >= SCORE_AT[2]) r = 2;
    if (t >= SCORE_AT[3]) r = 3;
    return [l, r];
  }

  function frameShot(t) {
    let i = 0; while (i < 7 && t >= L[i + 1]) i++;
    const [tx, ty, w, h] = SHOTS[i];
    const u = clamp01((t - L[i]) / (L[i + 1] - L[i]));
    const push = 1 - 0.045 * ease(u);           // push-in cinematográfico no plano
    const panX = (i % 2 ? -1 : 1) * 0.06 * (u - 0.5);
    kit.frame(camera, aspect, { target: [tx + panX, ty, 0], dir: [0, 0.07, 1], width: w * push, height: h * push });
    return { tx: tx + panX, ty, h: h * push };
  }
  frameShot(0);

  return {
    resize() { /* reel fixo 9:16 */ },
    update(t) {
      const shot = frameShot(t);
      // placar acompanha o topo do plano (sempre legível, sem barra no topo)
      score.position.set(shot.tx, shot.ty + shot.h / 2 - 0.52, 0.55);
      const [sl, sr] = scoreAt(t);
      digits.left.forEach((d, i) => { d.visible = i === sl; });
      digits.right.forEach((d, i) => { d.visible = i === sr; });
      const scorePop = Math.max(...SCORE_AT.map((s) => pop(t, s, 0.55)));
      score.scale.setScalar(1 + 0.13 * scorePop);

      // água-viva: pulso do sino + deriva; recua na picada (frase 6)
      const pulse = Math.sin(t * 3.4);
      const recoil = ease((t - L[5]) / 0.8) * (1 - ease((t - L[6]) / 0.8));
      jelly.position.set(-0.98 - 0.22 * recoil + 0.05 * Math.sin(t * 0.9),
        2.72 + 0.1 * Math.sin(t * 1.7) + 0.07 * Math.max(0, pulse), 0);
      jelly.scale.set(1 + 0.07 * pulse, 1 - 0.08 * pulse, 1 + 0.07 * pulse);
      jelly.rotation.z = 0.06 * Math.sin(t * 1.3) - 0.1 * recoil;
      for (const m of [...jellyTentacles, ...arms])
        m.rotation.z = m.userData.baseZ + 0.16 * Math.sin(t * 2.2 + m.userData.ph);

      // caravela: balanço na superfície, vela ao vento; sobe no troféu
      const win = ease((t - L[6]) / 1.0);
      cara.position.set(0.98 + 0.05 * Math.sin(t * 0.8 + 2),
        2.78 + 0.07 * Math.sin(t * 1.45 + 1) + 0.3 * win, 0);
      cara.rotation.z = 0.055 * Math.sin(t * 1.25) + 0.05 * Math.sin(t * 5) * win;
      const stretch = 1 + 0.22 * ease((t - L[4]) / 1.2) * (1 - ease((t - L[6]) / 1.2));
      for (const m of caraTentacles) {
        m.rotation.z = m.userData.baseZ + 0.13 * Math.sin(t * 1.9 + m.userData.ph);
        m.scale.y = stretch;
      }
      const colony = 1 + 0.55 * ease((t - L[3]) / 1.0) * (1 - ease((t - L[4]) / 1.0));
      zooids.scale.setScalar(colony);
      zooids.children.forEach((z, i) => { z.position.y = -0.34 - (i % 2) * 0.07 + 0.035 * Math.sin(t * 3.2 + i * 1.1); });

      // VS pulsa; cresce no voto final
      const vote = ease((t - L[7]) / 0.7);
      vs.scale.setScalar(1 + 0.08 * Math.sin(t * 4.2) + 0.35 * vote);
      vs.position.y = 3.28 + 0.05 * Math.sin(t * 2.6);
      vs.rotation.z = 0.05 * Math.sin(t * 3.1);

      // estrelas nos pontos (lado de quem marcou)
      const sides = [-0.98, 0.98, 0.98, 0.98];
      stars.forEach((s, i) => {
        let vis = false;
        SCORE_AT.forEach((at, k) => {
          const u = (t - at) / 0.9;
          if (u > 0 && u < 1) {
            vis = true;
            const a = (i / stars.length) * Math.PI * 2 + k;
            s.position.set(sides[k] + Math.cos(a) * (0.45 + 0.55 * u),
              3.05 + Math.sin(a) * (0.4 + 0.5 * u) + 0.35 * u, 0.45);
            s.scale.setScalar(1.15 - 0.6 * u);
          }
        });
        s.visible = vis;
      });

      // troféu só a partir da frase 7, junto da caravela (nunca sobre a água-viva)
      trophy.visible = t >= L[6];
      if (trophy.visible) {
        trophy.position.set(1.62, 3.62 + 0.09 * Math.sin(t * 3.4) + 0.3 * win, 0.35);
        trophy.rotation.z = 0.09 * Math.sin(t * 2.8);
        trophy.scale.setScalar(0.85 + 0.3 * ease((t - L[6]) / 0.6));
      }

      // ambiente vivo: ondas, espuma, algas, bolhas (parallax em 3 profundidades)
      waves.forEach((w, i) => { w.position.y = 1.58 + 0.05 * Math.sin(t * 1.8 + i * 1.15); });
      foams.forEach((f, i) => { f.position.y += 0; f.rotation.z = 0.04 * Math.sin(t * 2.1 + i); });
      kelps.forEach((k, i) => { k.rotation.z = 0.07 * Math.sin(t * 1.15 + i * 1.6); });
      bubbles.forEach((b) => {
        const u = (b.userData.ph + t * b.userData.sp) % 1;
        b.position.set(b.userData.x + 0.08 * Math.sin(t * 2 + b.userData.ph * 9), 0.25 + u * 1.25, b.userData.z);
      });
    },
  };
}
