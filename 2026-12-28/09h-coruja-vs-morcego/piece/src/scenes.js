
// =====================================================================
//  CENAS — coruja vs morcego, cut-paper, mundo 1080x1920.
//  9 microcenas com cortes nas frases dentro de 4 eras (morphs nas
//  fronteiras). Personagens ATUANDO: asas batendo "on 2s", cabeça da
//  coruja virando, eco expandindo/voltando, mergulho e captura.
//  Anatomia conectada: asas/orelhas/tufos nascem DENTRO do corpo/
//  cabeça (raízes sobrepostas), nunca peças soltas. Placar de papel
//  no topo seguro (y 258+, sem barra de progresso), legenda capStrip
//  curta. Paleta própria: ameixa/teal/mostarda/ferrugem — diferente
//  do gato (janela azul/madeira) e do pinguim de 24/12.
// =====================================================================

const T2 = () => Math.floor(TT * 12) / 12;            // relógio "on 2s"
const flap = (vel, fase) => Math.sin(T2() * vel + (fase || 0));

// placar de papel: CORUJA c × m MORCEGO, com pop quando o ponto entra
function placar(c, m, popT) {
  const pk = popT == null ? 1 : ev(popT, 0.35);
  const sc = 1 + 0.16 * Math.sin(Math.min(pk, 1) * Math.PI);
  ctx.save(); ctx.translate(470, 304); ctx.scale(sc, sc); ctx.translate(-470, -304);
  cut(rect(150, 258, 640, 92, 4), PAL.cream, { key: 'placar' });
  cut(capsulePts(175, 338, 400, 338, 11), '#c47b3a', { key: 'placarL', sb: 3 });
  cut(capsulePts(540, 338, 765, 338, 11), '#4a4e69', { key: 'placarR', sb: 3 });
  handText('CORUJA ' + c + ' × ' + m + ' MORCEGO', 205, 322, 46, PAL.ink, { key: 'placarT' });
  ctx.restore();
}
function estrelas(seed, n, x0, x1, y0, y1) {
  const R = RNG(seed);
  for (let i = 0; i < n; i++)
    sparkle(R.r(x0, x1), R.r(y0, y1), R.r(3, 8) * (0.6 + 0.4 * ((B + i) % 2)));
}
function pinheiros(cor, base, alt, seed) {
  const R = RNG(seed);
  for (let x = -20; x < 980; x += 95) {
    const h = alt * R.r(0.75, 1.25), w = 58;
    cut([[x, base], [x + w / 2, base - h], [x + w, base]], cor, { key: 'pin' + seed + x, sb: 4 });
    cut(rect(x + w / 2 - 7, base - 6, 14, 42, 2), PAL.woodD, { key: 'tron' + seed + x, sb: 3 });
  }
}

// CORUJA de papel: (x,y) = centro do corpo; s = escala; f = batida -1..1;
// tilt = inclinação/virada da cabeça -1..1; voando = pés recolhidos.
function coruja(x, y, s, f, tilt, key, voando) {
  const P = (dx, dy) => [x + dx * s, y + dy * s];
  // leque da cauda atrás do corpo (raiz dentro do corpo)
  cut([P(-52, 55), P(52, 55), P(74, 148), P(26, 162), P(-26, 162), P(-74, 148)],
    '#a05e2c', { key: key + 'cauda' });
  // asas: raiz no ombro dentro do corpo, ponta sobe/desce com a batida
  [-1, 1].forEach((lado) => {
    const tipY = -118 - f * 78, midY = -18 - f * 34;
    cut([P(lado * 34, -52), P(lado * 128, tipY + 26), P(lado * 212, tipY),
         P(lado * 196, midY + 52), P(lado * 138, midY + 86), P(lado * 52, 62)],
      '#b06a30', { key: key + 'asa' + lado });
    // penas da asa (franja macia = voo silencioso)
    for (let i = 0; i < 3; i++)
      ink([P(lado * (86 + i * 34), midY + 44 + i * 8), P(lado * (104 + i * 34), midY + 84 + i * 6)],
        { w: 4, color: 'rgba(70,38,14,0.55)', amt: 0.4, key: key + 'pena' + lado + i });
  });
  // corpo e barriga
  cut(ellipsePts(x, y, 88 * s, 108 * s, 0, 36), '#c47b3a', { key: key + 'corpo', crayon: '#a05e2c', crAl: 0.3 });
  cut(ellipsePts(x, y + 34 * s, 58 * s, 70 * s, 0, 30), PAL.cream, { key: key + 'barriga', sb: 4 });
  for (let i = 0; i < 3; i++)
    ink(arcPts(x, y + (6 + i * 34) * s, 34 * s, 0.25, Math.PI - 0.25, 12),
      { w: 4, color: 'rgba(160,94,44,0.6)', amt: 0.4, key: key + 'escama' + i });
  // pés/garras presos embaixo da barriga
  [-1, 1].forEach((lado) => {
    const fy = voando ? 96 : 118;
    cut(capsulePts(x + lado * 34 * s, y + 78 * s, x + lado * 38 * s, y + fy * s, 13 * s),
      PAL.mustard, { key: key + 'pe' + lado, sb: 3 });
    for (let i = -1; i <= 1; i++)
      ink([[x + (lado * 38 + i * 11) * s, y + fy * s],
           [x + (lado * 38 + i * 16) * s, y + (fy + 17) * s]],
        { w: 4, color: PAL.ink, amt: 0.3, key: key + 'garra' + lado + i });
  });
  // cabeça: sobreposta ao topo do corpo, vira com tilt (olho não gira!)
  const hx = x + tilt * 34 * s, hy = y - 118 * s;
  [-1, 1].forEach((lado) =>   // tufos com base dentro da cabeça
    cut([[hx + lado * 18 * s, hy - 48 * s], [hx + lado * 66 * s, hy - 108 * s],
         [hx + lado * 74 * s, hy - 34 * s]], '#a05e2c', { key: key + 'tufo' + lado }));
  cut(ellipsePts(hx, hy, 84 * s, 74 * s, 0, 36), '#c47b3a', { key: key + 'cabeca' });
  cut(ellipsePts(hx, hy + 6 * s, 66 * s, 58 * s, 0, 32), PAL.cream, { key: key + 'disco', sb: 4 });
  const pisca = mod(TT, 4) > 3.78 ? 0.22 : 1;
  [-1, 1].forEach((lado) => {
    const ex = hx + (lado * 32 + tilt * 10) * s, ey = hy - 8 * s;
    cut(ellipsePts(ex, ey, 27 * s, 31 * s * pisca, 0, 26), PAL.mustard, { key: key + 'olho' + lado, sb: 3 });
    if (pisca > 0.5) {
      cut(ellipsePts(ex + tilt * 6 * s, ey, 14 * s, 17 * s, 0, 22), PAL.ink, { key: key + 'pup' + lado, shadow: false });
      dot(ex + 8 * s, ey - 10 * s, 4.5 * s, '#ffffff');
    }
  });
  cut([[hx - 13 * s, hy + 22 * s], [hx + 13 * s, hy + 22 * s], [hx, hy + 44 * s]],
    '#8a4f1d', { key: key + 'bico', sb: 3 });
}

// MORCEGO de papel: membrana com dedos, orelhas longas com base na cabeça.
function morcego(x, y, s, f, key, claro) {
  const P = (dx, dy) => [x + dx * s, y + dy * s];
  const memb = claro ? '#6b7099' : '#3d405f', corpo = claro ? '#565b82' : '#4a4e69';
  // membrana da cauda entre os pés (raiz no corpo)
  cut([P(-38, 52), P(38, 52), P(52, 118), P(0, 96), P(-52, 118)], memb, { key: key + 'cauda' });
  [-1, 1].forEach((lado) => {
    const tipY = -104 - f * 86;
    // asa-membrana: ombro dentro do corpo, borda recortada em 3 arcos
    cut([P(lado * 26, -46), P(lado * 118, tipY + 30), P(lado * 224, tipY),
         P(lado * 188, tipY + 96), P(lado * 140, tipY + 70), P(lado * 104, tipY + 128),
         P(lado * 64, tipY + 96), P(lado * 40, 58)], memb, { key: key + 'asa' + lado });
    // dedos da asa saindo do ombro (anatomia conectada)
    [[224, tipY], [140, tipY + 70], [64, tipY + 96]].forEach(([dx, dy], i) =>
      ink([P(lado * 30, -40), P(lado * dx, dy + 6)],
        { w: 4, color: 'rgba(20,20,40,0.55)', amt: 0.3, key: key + 'dedo' + lado + i }));
  });
  cut(ellipsePts(x, y, 56 * s, 76 * s, 0, 32), corpo, { key: key + 'corpo', crayon: '#2e3049', crAl: 0.3 });
  cut(ellipsePts(x, y + 26 * s, 36 * s, 48 * s, 0, 26), '#9aa0c3', { key: key + 'barriga', sb: 4 });
  [-1, 1].forEach((lado) =>
    cut(capsulePts(x + lado * 24 * s, y + 62 * s, x + lado * 30 * s, y + 96 * s, 10 * s),
      PAL.pink, { key: key + 'pe' + lado, sb: 3 }));
  const hx = x, hy = y - 84 * s;
  [-1, 1].forEach((lado) => {   // orelhas longas, base dentro da cabeça
    cut([[hx + lado * 8 * s, hy - 30 * s], [hx + lado * 34 * s, hy - 118 * s],
         [hx + lado * 52 * s, hy - 22 * s]], corpo, { key: key + 'orelha' + lado });
    cut([[hx + lado * 20 * s, hy - 36 * s], [hx + lado * 34 * s, hy - 92 * s],
         [hx + lado * 44 * s, hy - 30 * s]], PAL.pink, { key: key + 'orelhaIn' + lado, sb: 3 });
  });
  cut(ellipsePts(hx, hy, 52 * s, 47 * s, 0, 32), corpo, { key: key + 'cabeca' });
  [-1, 1].forEach((lado) => {
    cut(ellipsePts(hx + lado * 20 * s, hy - 8 * s, 10 * s, 12 * s, 0, 20), '#ffffff', { key: key + 'olho' + lado, sb: 3 });
    cut(ellipsePts(hx + lado * 20 * s, hy - 7 * s, 5.5 * s, 7 * s, 0, 16), PAL.ink, { key: key + 'pup' + lado, shadow: false });
  });
  cut(ellipsePts(hx, hy + 12 * s, 13 * s, 9 * s, 0, 18), PAL.pink, { key: key + 'nariz', sb: 3 });
  [-1, 1].forEach((lado) =>
    cut([[hx + lado * 14 * s - 6 * s, hy + 24 * s], [hx + lado * 14 * s + 6 * s, hy + 24 * s],
         [hx + lado * 14 * s, hy + 40 * s]], '#ffffff', { key: key + 'presa' + lado, sb: 2 }));
}

// mariposa (presa): asas batendo rápido, antenas presas na cabeça
function mariposa(x, y, s, key) {
  const f = Math.abs(flap(26));
  [-1, 1].forEach((lado) => {
    cut(ellipsePts(x + lado * 30 * s, y - 8 * s, 34 * s, (16 + f * 20) * s, lado * -0.5, 20),
      '#e8dcc0', { key: key + 'asa' + lado, sb: 3 });
    ink([[x + lado * 6 * s, y - 26 * s], [x + lado * 30 * s, y - 52 * s]],
      { w: 3, color: PAL.ink, amt: 0.4, key: key + 'ant' + lado });
  });
  cut(capsulePts(x, y - 30 * s, x, y + 34 * s, 17 * s), '#8a6d3b', { key: key + 'corpo', sb: 3 });
  dot(x - 6 * s, y - 26 * s, 4 * s, PAL.ink); dot(x + 6 * s, y - 26 * s, 4 * s, PAL.ink);
}

// ratinho no chão: orelhas redondas presas, rabo saindo do corpo
function ratinho(x, y, s, key, olhando) {
  ink([[x - 58 * s, y + 18 * s], [x - 118 * s, y + 30 * s], [x - 150 * s, y - 6 * s]],
    { w: 6, color: PAL.pink, amt: 0.5, key: key + 'rabo' });
  cut(ellipsePts(x, y, 66 * s, 44 * s, 0, 28), '#9b8ea6', { key: key + 'corpo' });
  cut(ellipsePts(x + 52 * s, y - 16 * s, 34 * s, 28 * s, 0, 24), '#a99bb5', { key: key + 'cabeca', sb: 3 });
  cut(ellipsePts(x + 38 * s, y - 46 * s, 17 * s, 17 * s, 0, 20), '#9b8ea6', { key: key + 'orelha', sb: 3 });
  cut(ellipsePts(x + 38 * s, y - 46 * s, 9 * s, 9 * s, 0, 16), PAL.pink, { key: key + 'orelhaIn', sb: 2 });
  dot(x + 66 * s, y - 22 * s, 5 * s, PAL.ink);
  dot(x + 86 * s, y - 8 * s, 5 * s, PAL.pink);
  if (olhando) handText('?!', x + 66 * s, y - 78 * s, 44, PAL.cream, { key: key + 'susto' });
}

// anéis de eco expandindo de (x,y) em direção a +x (dir=1) ou voltando
function eco(x, y, t0, dir, key) {
  for (let i = 0; i < 3; i++) {
    const k = ev(t0 + i * 0.32, 0.85); if (k <= 0 || k >= 1) continue;
    const r = 40 + k * 300;
    ink(arcPts(x, y, r, dir > 0 ? -0.85 : Math.PI - 0.85, dir > 0 ? 0.85 : Math.PI + 0.85, 26),
      { w: 9 - i * 2, color: 'rgba(246,207,85,' + (0.95 - k * 0.75) + ')', amt: 0.3, key: key + i });
  }
}

// ---------- ERA 1: duelo (0–4.13) + olhos-tubo (4.13–8.68) ----------
function eraDueloVisao() {
  const cu = TIMELINE.cues;
  if (TT < 4.13) {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#2a1e3f', { key: 'ceu1', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,240,200,0.08)', 4, 74) });
    estrelas('est1', 26, 70, 900, 390, 1050);
    cut(ellipsePts(790, 470, 62, 62, 0, 32), '#f6ecc8', { key: 'lua1', crayon: '#e6d9a8' });
    cut(ellipsePts(824, 452, 52, 52, 0, 32), '#2a1e3f', { key: 'lua1sombra', shadow: false, shade: false });
    pinheiros('#1d3a3a', 1330, 300, 'pin1a');
    cut([[-40, 1300], [320, 1240], [680, 1310], [1120, 1250], [1120, 2000], [-40, 2000]],
      '#17302e', { key: 'chao1', sy: -4 });
    pinheiros('#122624', 1420, 210, 'pin1b');
    const avanca = EZ.o2(ev(0, 3.6));
    coruja(lerp(255, 320, avanca), 790 + flap(7) * 16, 1.12, flap(9), 0.25, 'c1', true);
    morcego(lerp(705, 645, avanca), 720 + flap(8, 2) * 18, 1.0, flap(11, 2), 'm1');
    mariposa(482, 600 + flap(5) * 22, 0.95, 'inseto1');
    const vs = popS(cu.vs);
    if (vs > 0) {
      ctx.save(); ctx.translate(470, 905); ctx.scale(vs, vs);
      handText('VS', -52, 44, 118, PAL.yellow, { key: 'vs' });
      ctx.restore();
    }
    placar(0, 0, null);
    yearTag('duelo no escuro');
    capStrip('quem caça melhor?');
  } else {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#14424a', { key: 'ceu2', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(190,255,240,0.09)', 4, 70) });
    estrelas('est2', 18, 70, 900, 390, 900);
    // feixes de pouca luz entrando nos olhos-tubo
    for (let i = 0; i < 5; i++)
      sparkle(150 + i * 165, 520 + (i % 2) * 90, 10 + 4 * ((B + i) % 2));
    coruja(470, 930 + flap(4) * 10, 1.95, flap(5) * 0.55, Math.sin(T2() * 1.6) * 0.35, 'c2', true);
    tag('olhos-tubo!', 610, 560, 52, { rot: 0.04 });
    ink([[640, 585], [590, 665]], { w: 4, color: PAL.ink, amt: 0.3, key: 'guiaOlho' });
    if (TT >= cu.ponto1) tag('ponto da coruja!', 120, 1235, 48, { rot: -0.03 });
    placar(TT >= cu.ponto1 ? 1 : 0, 0, cu.ponto1);
    yearTag('round 1 · visão');
    capStrip('olhos que são tubos!');
  }
}

// ---------- ERA 2: cabeça (8.68–11.75) + eco (11.75–15.86) + escuro (15.86–17.95) ----------
function eraCabecaEco() {
  const cu = TIMELINE.cues;
  if (TT < 11.75) {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#26315f', { key: 'ceu3', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,230,180,0.09)', 4, 72) });
    estrelas('est3', 24, 70, 900, 390, 1000);
    cut(ellipsePts(760, 430, 60, 60, 0, 32), '#f6ecc8', { key: 'lua3', crayon: '#e6d9a8' });
    pinheiros('#1a2b45', 1400, 260, 'pin3');
    // galho grosso atravessando, coruja pousada virando a cabeça
    cut(capsulePts(40, 1180, 920, 1060, 56), PAL.woodD, { key: 'galho', pat: pat.grainWood('rgba(60,30,10,0.25)') });
    cut(capsulePts(700, 1096, 860, 950, 30), PAL.woodD, { key: 'galho2' });
    const vira = Math.sin(T2() * 2.6);                 // cabeça gira p/ os lados
    coruja(440, 880, 1.55, -0.85, vira, 'c3', false);
    // arcos de movimento da virada
    ink(arcPts(440, 700, 215, Math.PI * 1.08, Math.PI * 1.42, 16),
      { w: 7, color: 'rgba(246,207,85,0.85)', amt: 0.3, key: 'giroL' });
    ink(arcPts(440, 700, 215, Math.PI * 1.58, Math.PI * 1.92, 16),
      { w: 7, color: 'rgba(246,207,85,0.85)', amt: 0.3, key: 'giroR' });
    tag('o olho não gira!', 560, 560, 48, { rot: 0.03 });
    placar(1, 0, null);
    yearTag('round 1 · visão');
    capStrip('vira a cabeça inteira!');
  } else if (TT < cu.escuro) {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#33244d', { key: 'caverna', shadow: false, tear: 0, shade: false });
    // boca da caverna e estalactites de papel
    cut(ellipsePts(470, 900, 460, 560, 0, 40), '#241839', { key: 'bocaCav', shadow: false, shade: false });
    for (let i = 0; i < 6; i++) {
      const x = 90 + i * 155, h = 130 + (i % 3) * 70;
      cut([[x, 360], [x + 44, 360 + h], [x + 88, 360]], '#4a3670', { key: 'estal' + i });
    }
    cut([[-40, 1360], [400, 1290], [1120, 1370], [1120, 2000], [-40, 2000]], '#1d1230', { key: 'chaoCav', sy: -4 });
    morcego(330, 830 + flap(8) * 20, 1.35, flap(11), 'm4');
    mariposa(745, 760 + flap(6, 1) * 30, 1.05, 'inseto4');
    eco(420, 745, cu.eco, 1, 'ecoIda');
    eco(745, 760, cu.eco + 1.15, -1, 'ecoVolta');
    eco(420, 745, cu.eco + 2.3, 1, 'ecoIda2');
    tag('ultrassom!', 120, 560, 52, { rot: -0.04 });
    if (TT >= cu.eco + 1.15) tag('o eco volta!', 600, 1010, 48, { rot: 0.03 });
    if (TT >= cu.ponto2) tag('ponto do morcego!', 470, 1235, 48, { rot: 0.02 });
    placar(1, TT >= cu.ponto2 ? 1 : 0, cu.ponto2);
    yearTag('round 2 · ecolocalização');
    capStrip('grita e ouve o eco!');
  } else {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#0d0a18', { key: 'escuroTotal', shadow: false, tear: 0, shade: false });
    morcego(350, 850 + flap(8) * 18, 1.4, flap(11), 'm5', true);
    mariposa(740, 780 + flap(6, 1) * 26, 1.05, 'inseto5');
    // anel aceso em volta do inseto: o eco "enxerga" no escuro total
    ink(arcPts(740, 780, 105 + Math.sin(T2() * 6) * 10, 0, TAU, 36),
      { w: 8, color: 'rgba(246,207,85,0.9)', amt: 0.3, key: 'anelEco' });
    eco(445, 765, 16.2, 1, 'ecoEscuro');
    tag('escuro total!', 330, 540, 56, { rot: -0.02 });
    placar(1, 1, null);
    yearTag('round 2 · ecolocalização');
    capStrip('caça no escuro total!');
  }
}

// ---------- ERA 3: voo silencioso (17.95–22.54) + orelhas (22.54–25.49) ----------
function eraSilencio() {
  const cu = TIMELINE.cues;
  if (TT < 22.54) {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#173a35', { key: 'ceu6', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(200,255,230,0.07)', 4, 76) });
    estrelas('est6', 20, 70, 900, 390, 850);
    cut(ellipsePts(740, 420, 70, 70, 0, 34), '#f6ecc8', { key: 'lua6', crayon: '#e6d9a8' });
    pinheiros('#10291f', 1260, 240, 'pin6');
    cut([[-40, 1240], [340, 1170], [700, 1250], [1120, 1180], [1120, 2000], [-40, 2000]],
      '#1e4d3a', { key: 'campo6', sy: -4, pat: pat.stripes('rgba(255,255,255,0.08)', 4, 26, 0.3) });
    // capim do campo
    const R = RNG('capim6');
    for (let i = 0; i < 16; i++) {
      const x = R.r(70, 900), y = R.r(1260, 1420);
      ink([[x, y], [x - 8, y - 44]], { w: 5, color: '#2e7d5b', amt: 0.4, key: 'capim' + i });
      ink([[x, y], [x + 10, y - 38]], { w: 5, color: '#2e7d5b', amt: 0.4, key: 'capimB' + i });
    }
    ratinho(640, 1310, 1.05, 'rato6', false);          // nem percebe a coruja
    handText('...', 735, 1215, 52, PAL.cream, { key: 'ratoCalmo' });
    const atravessa = EZ.io(ev(17.95, 4.4));
    coruja(lerp(240, 560, atravessa), 800 + flap(3.2) * 26, 1.6, flap(4.4) * 0.8, 0.3, 'c6', true);
    tag('sem fazer barulho...', 110, 520, 48, { rot: -0.03 });
    if (TT >= cu.ponto3) tag('ponto da coruja!', 470, 1105, 48, { rot: 0.02 });
    placar(TT >= cu.ponto3 ? 2 : 1, 1, cu.ponto3);
    yearTag('round 3 · voo silencioso');
    capStrip('voa em silêncio total!');
  } else {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#3a2440', { key: 'ceu7', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,220,240,0.07)', 4, 72) });
    // close enorme da cabeça: disco facial como "antena" de papel
    coruja(430, 1010, 2.5, -0.9, Math.sin(T2() * 1.8) * 0.45, 'c7', false);
    // marcadores das orelhas assimétricas (uma alta, outra baixa)
    const hx = 430 + Math.sin(T2() * 1.8) * 0.45 * 85, hy = 1010 - 295;
    dot(hx - 150, hy - 40, 17, PAL.yellow);
    dot(hx + 150, hy + 55, 17, PAL.yellow);
    tag('orelha alta', 95, 470, 46, { rot: -0.03 });
    tag('orelha baixa', 640, 905, 46, { rot: 0.03 });
    // ondas do barulhinho do ratinho chegando ao disco
    ratinho(760, 1330, 0.95, 'rato7', true);
    eco(800, 1280, cu.som, -1, 'somRato');
    eco(800, 1280, cu.som + 1.3, -1, 'somRato2');
    placar(2, 1, null);
    yearTag('round 3 · audição');
    capStrip('orelhas tortas ouvem tudo!');
  }
}

// ---------- ERA 4: captura (25.49–29.35) + empate (29.35–32.83) ----------
function eraInsetoEmpate() {
  const cu = TIMELINE.cues;
  if (TT < 29.35) {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#14384f', { key: 'ceu8', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(190,230,255,0.09)', 4, 70) });
    estrelas('est8', 28, 70, 900, 390, 1100);
    cut(ellipsePts(780, 400, 58, 58, 0, 32), '#f6ecc8', { key: 'lua8', crayon: '#e6d9a8' });
    cut(ellipsePts(812, 384, 48, 48, 0, 32), '#14384f', { key: 'lua8sombra', shadow: false, shade: false });
    pinheiros('#0e2a33', 1400, 230, 'pin8');
    const mergulho = EZ.io(ev(25.49, 2.85));
    const mx = lerp(280, 610, mergulho), my = lerp(640, 880, mergulho) + flap(9) * 14;
    const ix = lerp(700, 660, mergulho), iy = 905 + flap(7, 1) * 20;
    if (TT < cu.captura) mariposa(ix, iy, 1.1, 'inseto8');
    morcego(mx, my, 1.45, flap(12), 'm8');
    if (TT >= cu.captura) {                            // pegou: brilho + inseto na membrana
      sparkle(mx + 60, my + 130, 20); sparkle(mx - 30, my + 165, 14);
      mariposa(mx + 18, my + 150, 0.62, 'insetoPreso');
      tag('pegou no ar!', 560, 620, 54, { rot: 0.04 });
    }
    if (TT >= cu.ponto4) tag('ponto do morcego!', 110, 1180, 48, { rot: -0.02 });
    placar(2, TT >= cu.ponto4 ? 2 : 1, cu.ponto4);
    yearTag('round 4 · inseto no ar');
    capStrip('pega inseto voando!');
  } else {
    cut(rect(-30, -30, W + 60, H + 60, 0), '#2a1e3f', { key: 'ceu9', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,240,200,0.09)', 4, 72) });
    estrelas('est9', 24, 70, 900, 390, 900);
    cut(ellipsePts(470, 470, 54, 54, 0, 32), '#f6ecc8', { key: 'lua9', crayon: '#e6d9a8' });
    // pódio de papel com dois degraus IGUAIS (empate técnico)
    cut(rect(95, 1210, 360, 210, 4), '#c47b3a', { key: 'podioC' });
    cut(rect(485, 1210, 360, 210, 4), '#4a4e69', { key: 'podioM' });
    handText('2', 245, 1355, 96, PAL.cream, { key: 'podioNumC' });
    handText('2', 635, 1355, 96, PAL.cream, { key: 'podioNumM' });
    const pula = Math.abs(flap(6)) * 22;
    coruja(275, 1010 - pula, 1.18, flap(8) * 0.7, Math.sin(T2() * 2.2) * 0.5, 'c9', false);
    morcego(665, 1025 - Math.abs(flap(6, 2)) * 22, 1.12, flap(10, 2), 'm9');
    const emp = popS(cu.empate);
    if (emp > 0) {
      ctx.save(); ctx.translate(470, 640); ctx.scale(emp, emp);
      handText('EMPATE!', -185, 52, 116, PAL.yellow, { key: 'empateT' });
      ctx.restore();
    }
    for (let i = 0; i < 8; i++)
      sparkle(120 + i * 105, 760 + (i % 3) * 60, 11 + 5 * ((B + i) % 2));
    handText('comenta aí!', 330, 1505, 58, PAL.cream, { key: 'comenta' });
    placar(2, 2, cu.empate);
    yearTag('empate técnico');
    capStrip('CORUJA ou MORCEGO?');
  }
}
