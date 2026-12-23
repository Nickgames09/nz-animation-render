
// =====================================================================
//  CENAS — uma função por era, coordenadas do mundo 1080x1920, animadas
//  com TT / ev / popS (movimento "on 2s", como manda o estilo).
//  Kit cut-paper: cat, clock, mug, sparkle, capStrip, yearTag, tag, cut.
//  Sujeito grande, sem barra no topo, legendas curtas em pt-BR.
//  NOTA: o cat() do kit é um "pãozinho" dormindo (olhos fechados + zzz).
//  Na era 1 ele está acordado: desenhamos olhos abertos e brilhantes por
//  cima dos arcos fechados e o poster "pouca luz!" na janela cobre os
//  zzz (desenhado depois do gato). Na manhã (era 4) dormir é o ponto.
// =====================================================================

// olho aberto e brilhante por cima do olho fechado do cat()
function olhoAceso(x, y, rx, ry, key) {
  const pisca = mod(TT, 4) > 3.75 ? 0.25 : 1;                 // piscada rápida a cada 4s
  cut(ellipsePts(x, y, rx, ry * pisca, 0, 24), PAL.mustard, { key, sb: 4, sy: 3 });
  if (pisca > 0.5) {
    cut(ellipsePts(x, y, rx * 0.28, ry * 0.72, 0, 18), PAL.ink, { key: key + 'p', shadow: false });
    dot(x + rx * 0.35, y - ry * 0.4, 4, '#ffffff');
  }
}
// raio de luz de papel: cápsula fina que cresce de (x1,y1) até (x2,y2)
function raio(x1, y1, x2, y2, t0, dur, key, w = 13, cor = PAL.yellow) {
  const k = EZ.o2(ev(t0, dur)); if (k <= 0) return;
  cut(capsulePts(x1, y1, lerp(x1, x2, k), lerp(y1, y2, k), w), cor, { key, sb: 4, sy: 3, tear: 0.6 });
}

function sceneNoite() {
  const cu = TIMELINE.cues;
  cut(rect(-30, -30, W + 60, H + 60, 0), PAL.navy, { key: 'wallN', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,230,180,0.10)', 4, 70) });
  // janela grande com noite estrelada e a lua (objeto do morph das 7s)
  cut(rect(300, 290, 580, 690, 6), PAL.woodD, { key: 'win' });
  cut(rect(330, 320, 520, 630, 2), PAL.night, { key: 'glass', shadow: false, pat: (bb) => { const R = RNG('stars'); for (let i = 0; i < 34; i++) sparkle(R.r(bb.x0, bb.x1), R.r(bb.y0, bb.y1), R.r(3, 7) * (0.6 + 0.4 * ((B + i) % 2))); } });
  cut(rect(588, 320, 24, 630, 2), PAL.woodD, { key: 'mullV', sb: 4 });
  cut(rect(330, 610, 520, 24, 2), PAL.woodD, { key: 'mullH', sb: 4 });
  cut(ellipsePts(780, 420, 55, 55, 0, 32), '#f6ecc8', { key: 'moon', crayon: '#e6d9a8' });
  sparkle(690, 360, 12 + 4 * (B % 2)); sparkle(855, 500, 9 + 3 * ((B + 1) % 2));
  clock(180, 560, 90, 23, 52, 'clockN');
  // mesa/peitoril e o gato GRANDE (cat() do kit, anatomia conectada)
  cut(rect(-30, 1190, W + 60, 760, 0), PAL.wood, { key: 'desk', tear: 0, pat: pat.grainWood('rgba(120,60,20,0.18)'), sy: -6 });
  cut(rect(280, 980, 620, 34, 4), PAL.woodL, { key: 'sill', sb: 5 });
  cat(620, 1080, 2.7, PAL.charcoal, 'catN');
  // poster colado na janela: cobre os zzz do cat() e reforça o fato
  cut(rect(505, 675, 205, 290, 6), PAL.cream, { key: 'poster', pat: pat.lines('rgba(90,130,190,0.25)', 44, 30) });
  cut(rect(565, 655, 85, 34, 2), 'rgba(240,230,190,0.8)', { key: 'posterTape', shadow: false, grain: 0.3, shade: false });
  handText('pouca', 532, 795, 56, PAL.ink, { key: 'posterT1', frac: ev(cu.poster, 0.5) });
  handText('luz!', 560, 875, 62, PAL.ink, { key: 'posterT2', frac: ev(cu.poster + 0.35, 0.5) });
  // olhos abertos e acesos sobre a cabeça do gato + bigodes
  olhoAceso(409, 1015, 21, 30, 'eyeNL');
  olhoAceso(463, 1015, 21, 30, 'eyeNR');
  ink([[400, 1055], [300, 1035]], { w: 3, color: 'rgba(255,255,255,0.75)', amt: 0.4, key: 'wh1' });
  ink([[400, 1075], [305, 1085]], { w: 3, color: 'rgba(255,255,255,0.75)', amt: 0.4, key: 'wh2' });
  ink([[475, 1055], [545, 1040]], { w: 3, color: 'rgba(255,255,255,0.75)', amt: 0.4, key: 'wh3' });
  if (TT >= cu.poster) { sparkle(368, 955, 13 + 4 * (B % 2)); sparkle(508, 945, 10 + 3 * ((B + 1) % 2)); }
  mug(855, 1245, 1.0, PAL.yellow, 'mugN');
  yearTag('noite');
  capStrip(TT < cu.poster ? 'o gato vê à noite' : 'precisa de pouca luz');
}

function scenePupila() {
  const cu = TIMELINE.cues;
  // fundo = pelo do gato, close nos dois olhos
  cut(rect(-30, -30, W + 60, H + 60, 0), PAL.charcoal, { key: 'fur', shadow: false, tear: 0, shade: false, pat: pat.stripes('rgba(255,255,255,0.05)', 26, 64, 0.2) });
  cut([[90, 560], [150, 300], [330, 470]], '#5a5464', { key: 'earL' });
  cut([[150, 500], [178, 365], [275, 455]], PAL.pink, { key: 'earLi', sb: 4 });
  cut([[850, 560], [790, 300], [610, 470]], '#5a5464', { key: 'earR' });
  cut([[790, 500], [762, 365], [665, 455]], PAL.pink, { key: 'earRi', sb: 4 });
  // pupila: fenda fina -> bem aberta (cue pupila, 2.8s)
  const abre = EZ.io(ev(cu.pupila, 2.8));
  const prx = lerp(16, 78, abre);
  [[275, 'L'], [665, 'R']].forEach(([x, lado]) => {
    cut(ellipsePts(x, 800, 185, 232, 0, 36), PAL.cream, { key: 'almond' + lado });
    cut(ellipsePts(x, 800, 175, 215, 0, 36), PAL.teal, { key: 'iris' + lado, crayon: PAL.mint, crAl: 0.35 });
    cut(ellipsePts(x, 800, 118, 168, 0, 32), PAL.mint, { key: 'irisIn' + lado, shadow: false, grain: 0.5 });
    cut(ellipsePts(x, 800, prx, 150, 0, 32), PAL.ink, { key: 'pupil' + lado, shadow: false });
    dot(x + 52, 700, 15, '#ffffff'); dot(x - 60, 905, 8, 'rgba(255,255,255,0.8)');
  });
  // pontinhos de luz entrando depois que a pupila abre
  if (TT >= cu.luz) {
    const R = RNG('luzEntra');
    for (let i = 0; i < 14; i++) sparkle(R.r(110, 830), R.r(500, 1100), R.r(5, 11) * (0.6 + 0.4 * ((B + i) % 2)));
  }
  // focinho e bigodes
  cut([[425, 1120], [515, 1120], [470, 1178]], PAL.pink, { key: 'nose', sb: 4 });
  ink(arcPts(438, 1180, 32, 0.15, Math.PI - 0.4, 10), { w: 5, color: 'rgba(255,255,255,0.8)', amt: 0.3, key: 'mouthL' });
  ink(arcPts(502, 1180, 32, 0.4, Math.PI - 0.15, 10), { w: 5, color: 'rgba(255,255,255,0.8)', amt: 0.3, key: 'mouthR' });
  [[400, 1130, 140, 1080], [400, 1160, 145, 1160], [540, 1130, 800, 1080], [540, 1160, 795, 1160]].forEach(([x1, y1, x2, y2], i) =>
    ink([[x1, y1], [x2, y2]], { w: 4, color: 'rgba(255,255,255,0.7)', amt: 0.4, key: 'bwh' + i }));
  yearTag('pupila');
  capStrip(TT < 11.05 ? 'a pupila se abre' : 'entra mais luz');
}

function sceneTapetum() {
  const cu = TIMELINE.cues;
  cut(rect(-30, -30, W + 60, H + 60, 0), PAL.blue, { key: 'wallT', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,255,255,0.12)', 4, 66) });
  // nervo óptico saindo à direita (atrás do globo)
  cut(capsulePts(800, 850, 930, 850, 64), PAL.pinkL, { key: 'nerve', sb: 5 });
  // globo ocular em corte (objeto do morph das 14s: centro 560,850 r290)
  cut(ellipsePts(560, 850, 290, 290, 0, 44), PAL.paper, { key: 'eyeball', crayon: '#e8dcc0', crAl: 0.3 });
  // tapetum (camada refletora, arco externo) e retina (arco interno)
  const aceso = TT >= cu.reflexo;
  ink(arcPts(560, 850, 266, -1.05, 1.05, 36), { w: 30, color: aceso ? PAL.yellow : PAL.mustard, amt: 0.5, key: 'tapetum' });
  ink(arcPts(560, 850, 236, -1.1, 1.1, 36), { w: 34, color: PAL.pink, amt: 0.5, key: 'retina' });
  // íris, pupila e cristalino à esquerda
  cut(capsulePts(335, 655, 335, 1045, 54), PAL.teal, { key: 'irisT', sb: 5 });
  cut(capsulePts(335, 765, 335, 935, 30), PAL.ink, { key: 'pupilT', shadow: false });
  cut(ellipsePts(395, 850, 42, 105, 0, 28), PAL.sky, { key: 'lens', sb: 4 });
  // fonte de luz (objeto do morph das 21s) e raios entrando
  cut(ellipsePts(150, 850, 45, 45, 0, 28), PAL.yellow, { key: 'fonte', crayon: '#e6b23a' });
  sparkle(150, 750, 12 + 4 * (B % 2)); sparkle(95, 940, 9 + 3 * ((B + 1) % 2));
  raio(205, 765, 330, 815, cu.raio, 0.7, 'raio1');
  raio(200, 850, 325, 850, cu.raio + 0.35, 0.7, 'raio2');
  raio(205, 935, 330, 885, cu.raio + 0.7, 0.7, 'raio3');
  raio(420, 820, 735, 715, cu.raio + 1.1, 0.8, 'raio4', 11);
  raio(420, 880, 735, 985, cu.raio + 1.4, 0.8, 'raio5', 11);
  // a luz volta: raios refletidos + brilho no tapetum
  if (aceso) {
    ink([[745, 725], [430, 835]], { w: 8, color: PAL.yellow, amt: 0.4, key: 'refl1', frac: ev(cu.reflexo, 0.7) });
    ink([[745, 975], [430, 865]], { w: 8, color: PAL.yellow, amt: 0.4, key: 'refl2', frac: ev(cu.reflexo + 0.2, 0.7) });
    [[800, 640], [835, 850], [800, 1060]].forEach(([x, y], i) => sparkle(x, y, 13 + 5 * ((B + i) % 2)));
  }
  // etiquetas de papel com fio-guia
  ink([[735, 545], [748, 638]], { w: 4, color: PAL.ink, amt: 0.3, key: 'guiaR' });
  tag('retina', 735, 505, 46, { rot: 0.03 });
  ink([[762, 1175], [802, 1065]], { w: 4, color: PAL.ink, amt: 0.3, key: 'guiaT' });
  tag('tapetum', 700, 1218, 46, { rot: -0.02 });
  cat(275, 1275, 1.05, PAL.charcoal, 'catT');   // vida de fundo: o dono do olho
  yearTag('tapetum');
  capStrip(TT < 18.15 ? 'atrás da retina...' : 'a luz volta de novo');
}

function sceneManha() {
  const cu = TIMELINE.cues;
  cut(rect(-30, -30, W + 60, H + 60, 0), PAL.mint, { key: 'wallM', shadow: false, tear: 0, shade: false, pat: pat.stripes('rgba(255,255,255,0.18)', 30, 80) });
  // sol (objeto do morph das 21s) com raios girando devagar
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + TT * 0.15;
    cut(capsulePts(780 + Math.cos(a) * 108, 420 + Math.sin(a) * 108, 780 + Math.cos(a) * 152, 420 + Math.sin(a) * 152, 26), PAL.mustard, { key: 'sunRay' + i, sb: 4, tear: 0.6 });
  }
  cut(ellipsePts(780, 420, 85, 85, 0, 36), PAL.yellow, { key: 'sun', crayon: '#e6b23a' });
  [[210, 360], [450, 300]].forEach(([x, y], i) => cut(ellipsePts(x + Math.sin(TT + i) * 10, y, 70, 28, 0, 20), '#ffffff', { key: 'cloud' + i, sb: 6 }));
  clock(190, 470, 80, 7, 5, 'clockM');
  // cartão com o olho: a pupila fecha de novo na luz do dia
  cut(rect(95, 560, 270, 300, 8), PAL.cream, { key: 'card', pat: pat.lines('rgba(90,130,190,0.22)', 44, 30) });
  cut(ellipsePts(230, 690, 105, 80, 0, 32), '#ffffff', { key: 'cardAlmond', sb: 4 });
  cut(ellipsePts(230, 690, 62, 62, 0, 28), PAL.teal, { key: 'cardIris', shadow: false });
  cut(ellipsePts(230, 690, lerp(48, 10, EZ.io(ev(cu.fecha, 2.2))), 50, 0, 24), PAL.ink, { key: 'cardPupil', shadow: false });
  handText('pupila', 168, 818, 46, PAL.ink, { key: 'cardT' });
  // grama, gato dormindo depois da noite (zzz aqui fazem sentido)
  cut([[-40, 1180], [300, 1140], [700, 1190], [1120, 1150], [1120, 2000], [-40, 2000]], PAL.green, { key: 'grass', sy: -4, pat: pat.stripes('rgba(255,255,255,0.12)', 4, 22, 0.3) });
  cat(470, 1080, 2.7, PAL.charcoal, 'catM');
  mug(820, 1245, 1.0, PAL.pink, 'mugM');
  // flores pipocando uma a uma
  for (let i = 0; i < 5; i++) {
    const k = popS(cu.flores + i * 0.25); if (k <= 0) continue;
    const x = 130 + i * 190, y = 1310 + (i % 2) * 55;
    ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
    ink([[0, 0], [0, 80]], { w: 6, color: PAL.greenD, key: 'stem' + i });
    for (let p = 0; p < 5; p++) { const a = p / 5 * TAU; cut(ellipsePts(Math.cos(a) * 20, Math.sin(a) * 20, 17, 11, a, 14), [PAL.pink, PAL.purple, '#ffffff'][i % 3], { key: 'pet' + i + p, sb: 4 }); }
    cut(ellipsePts(0, 0, 11, 11, 0, 14), PAL.yellow, { key: 'mid' + i, shadow: false });
    ctx.restore();
  }
  yearTag('manhã');
  capStrip(TT < 24.5 ? 'os olhos brilham' : 'de manhã, ela fecha');
}
