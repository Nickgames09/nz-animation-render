
// =====================================================================
//  CENAS — chiclete 7 anos (mito), cut-paper, mundo 1080x1920.
//  8 microcenas com cortes nas frases dentro de 4 eras (morphs nas
//  fronteiras). Personagem ATUANDO: mastiga, bolha estoura, engole
//  (caroço desce pela garganta), susto, alívio, joga o papel no lixo.
//  Anatomia conectada: braços/pernas nascem DENTRO do tronco/quadril,
//  cabeça sobreposta ao pescoço, olhos da bolinha presos nela.
//  Parallax 3 profundidades em toda cena: fundo estampado parado,
//  props do meio derivando devagar, tiras de papel em primeiro plano
//  derivando rápido no sentido contrário (deriva = câmera de papel).
//  Faixa de estado embaixo (y 1608+, abaixo da legenda ASS), sem
//  barra de progresso no topo. Legenda: ASS sincronizada queimada na
//  finalização. Paleta própria: ameixa/rosa-chiclete/menta/mostarda —
//  diferente da coruja (noite) e do gato (janela/madeira).
// =====================================================================

const T2 = () => Math.floor(TT * 12) / 12;            // relógio "on 2s"
const balanca = (vel, fase) => Math.sin(T2() * vel + (fase || 0));

// faixa de estado de papel embaixo: muda de verdade a cada microcena
function faixa(texto, cor) {
  cut(rect(150, 1608, 640, 92, 4), PAL.cream, { key: 'faixa' });
  cut(capsulePts(175, 1688, 765, 1688, 11), cor, { key: 'faixaL', sb: 3 });
  handText(texto, 470 - texto.length * 12.5, 1672, 46, PAL.ink, { key: 'faixaT' });
}
// primeiro plano: tiras de papel nas bordas derivando rápido (parallax)
function frente(cor, seed) {
  const dx = Math.sin(TT * 0.9 + seed) * 26;
  cut([[-60 + dx, 1450], [120 + dx, 1380], [170 + dx, 1560], [-40 + dx, 1640]], cor, { key: 'frenteL' + seed, sb: 4 });
  cut([[1010 - dx, 1420], [900 - dx, 1360], [860 - dx, 1540], [1030 - dx, 1620]], cor, { key: 'frenteR' + seed, sb: 4 });
}
// relógio de papel com ponteiros girando (vel = voltas por segundo)
function relogio(x, y, r, vel, key) {
  cut(ellipsePts(x, y, r, r, 0, 36), PAL.cream, { key: key + 'corpo' });
  cut(ellipsePts(x, y, r * 0.84, r * 0.84, 0, 32), '#fff8ea', { key: key + 'mostr', sb: 3 });
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU;
    dot(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7, 5, PAL.ink);
  }
  const a1 = TT * vel * TAU, a2 = TT * vel * TAU / 12;
  ink([[x, y], [x + Math.cos(a1) * r * 0.62, y + Math.sin(a1) * r * 0.62]], { w: 8, color: PAL.ink, amt: 0.2, key: key + 'min' });
  ink([[x, y], [x + Math.cos(a2) * r * 0.45, y + Math.sin(a2) * r * 0.45]], { w: 11, color: '#c2437b', amt: 0.2, key: key + 'hora' });
  dot(x, y, 9, '#c2437b');
}
// calendário de papel com páginas voando (folhas saem da espiral)
function calendario(x, y, s, key, voando) {
  cut(rect(x - 95 * s, y - 115 * s, 190 * s, 230 * s, 4), '#fff8ea', { key: key + 'folha' });
  cut(rect(x - 95 * s, y - 115 * s, 190 * s, 52 * s, 4), '#c2437b', { key: key + 'topo', sb: 3 });
  for (let i = 0; i < 4; i++)
    cut(ellipsePts(x - 66 * s + i * 44 * s, y - 115 * s, 9 * s, 9 * s, 0, 14), PAL.ink, { key: key + 'argola' + i, sb: 2 });
  for (let r2 = 0; r2 < 3; r2++)
    for (let c2 = 0; c2 < 4; c2++)
      dot(x - 60 * s + c2 * 40 * s, y - 25 * s + r2 * 48 * s, 7 * s, r2 === 2 && c2 === 3 ? '#c2437b' : '#b9a8c9');
  if (voando)
    for (let i = 0; i < 3; i++) {
      const k = mod(TT * 0.55 + i * 0.33, 1);
      const px = x + 60 * s + k * 260, py = y - 60 * s - Math.sin(k * Math.PI) * 150 + k * 190;
      cut(rect(px - 42, py - 52, 84, 104, 3), '#fff8ea', { key: key + 'voa' + i, sb: 3 });
      dot(px, py, 8, '#c2437b');
    }
}
// bolinha de chiclete rosa com carinha (olhos presos nela, boca aberta)
function bolinha(x, y, r, key, susto) {
  cut(ellipsePts(x, y, r, r * 0.94, 0, 34), '#f28bb4', { key: key + 'corpo', crayon: '#d95f92', crAl: 0.35 });
  cut(ellipsePts(x - r * 0.34, y - r * 0.4, r * 0.3, r * 0.18, -0.5, 18), '#ffd3e4', { key: key + 'brilho', sb: 3 });
  [-1, 1].forEach((lado) => {
    cut(ellipsePts(x + lado * r * 0.34, y - r * 0.08, r * 0.17, r * (susto ? 0.22 : 0.19), 0, 18), '#ffffff', { key: key + 'olho' + lado, sb: 2 });
    dot(x + lado * r * 0.34, y - r * 0.06, r * 0.085, PAL.ink);
  });
  if (susto)
    cut(ellipsePts(x, y + r * 0.42, r * 0.16, r * 0.2, 0, 16), '#7c2447', { key: key + 'boca', sb: 2 });
  else
    ink(arcPts(x, y + r * 0.3, r * 0.34, 0.3, Math.PI - 0.3, 12), { w: 5, color: '#7c2447', amt: 0.3, key: key + 'boca' });
  [-1, 1].forEach((lado) =>
    cut(ellipsePts(x + lado * r * 0.62, y + r * 0.3, r * 0.16, r * 0.1, 0, 14), '#f6a8c6', { key: key + 'bochecha' + lado, sb: 2 }));
}
// VOCÊ de papel: (x,y) = centro do quadril; s escala; pose: 'mastiga'
// (bolha na boca), 'susto' (mãos na barriga), 'alivio' (braços pra cima),
// 'joga' (braço direito arremessando). Braços/pernas com raiz no corpo.
function voce(x, y, s, pose, key) {
  const P = (dx, dy) => [x + dx * s, y + dy * s];
  const respira = balanca(3.2) * 4 * s;
  // pernas: raiz dentro do quadril, sapatos presos no tornozelo
  [-1, 1].forEach((lado) => {
    cut(capsulePts(x + lado * 38 * s, y + 30 * s, x + lado * 46 * s, y + 205 * s, 34 * s), '#3d4e7a', { key: key + 'perna' + lado });
    cut(ellipsePts(x + lado * 56 * s, y + 222 * s, 42 * s, 20 * s, 0, 20), '#c2437b', { key: key + 'sapato' + lado, sb: 3 });
  });
  // tronco (camiseta menta) sobreposto ao quadril
  cut([P(-92, 52), P(92, 52), P(78, -168), P(-78, -168)], '#3fa08a', { key: key + 'tronco', crayon: '#2e7d68', crAl: 0.3 });
  cut(ellipsePts(x, y - 58 * s + respira, 52 * s, 62 * s, 0, 26), '#57b89e', { key: key + 'barriga', sb: 4 });
  // braços: ombro dentro do tronco, mão presa no punho
  const mao = { mastiga: [[-150, -40], [150, -40]], susto: [[-58, -52], [58, -52]],
                alivio: [[-168, -268], [168, -268]], joga: [[-150, -40], [196, -238]] }[pose];
  [-1, 1].forEach((lado, i) => {
    const [mx, my] = mao[i];
    const cotovelo = [lado * 118, (my - 150) / 2 - 20];
    cut(capsulePts(x + lado * 66 * s, y - 148 * s, x + cotovelo[0] * s, y + cotovelo[1] * s, 30 * s), '#3fa08a', { key: key + 'braco' + lado });
    cut(capsulePts(x + cotovelo[0] * s, y + cotovelo[1] * s, x + mx * s, y + my * s, 25 * s), '#f2b880', { key: key + 'antebraco' + lado, sb: 3 });
    cut(ellipsePts(x + mx * s, y + my * s, 27 * s, 27 * s, 0, 20), '#f2b880', { key: key + 'mao' + lado, sb: 3 });
  });
  // pescoço + cabeça sobreposta (mastigação mexe o queixo)
  cut(rect(x - 26 * s, y - 212 * s, 52 * s, 62 * s, 3), '#e8a06c', { key: key + 'pescoco', sb: 3 });
  const hx = x, hy = y - 268 * s + respira;
  const mastiga = pose === 'mastiga' ? Math.abs(balanca(9)) * 9 * s : 0;
  cut(ellipsePts(hx, hy, 88 * s, 96 * s, 0, 36), '#f2b880', { key: key + 'cabeca' });
  // cabelo: calota presa no topo da cabeça
  cut(arcPts(hx, hy - 14 * s, 90 * s, Math.PI * 1.02, Math.PI * 1.98, 22).concat([[hx + 88 * s, hy - 30 * s], [hx - 88 * s, hy - 30 * s]]),
    '#4a2c20', { key: key + 'cabelo', sb: 3 });
  const pisca = mod(TT, 3.6) > 3.42 ? 0.2 : 1;
  [-1, 1].forEach((lado) => {
    const ex = hx + lado * 34 * s, ey = hy - 6 * s;
    cut(ellipsePts(ex, ey, 15 * s, 19 * s * pisca, 0, 20), '#ffffff', { key: key + 'olho' + lado, sb: 2 });
    if (pisca > 0.5) dot(ex, ey + (pose === 'susto' ? 5 * s : 2 * s), 7.5 * s, PAL.ink);
    const sobY = hy - 42 * s + (pose === 'susto' ? -12 * s : 0);
    ink([[ex - 18 * s, sobY + (pose === 'susto' ? 6 * s : 0)], [ex + 18 * s, sobY - (pose === 'susto' ? 6 * s : 0)]],
      { w: 6, color: '#4a2c20', amt: 0.3, key: key + 'sobrancelha' + lado });
    cut(ellipsePts(hx + lado * 58 * s, hy + 34 * s, 17 * s, 11 * s, 0, 16), '#f6a8a0', { key: key + 'bochecha' + lado, sb: 2 });
  });
  if (pose === 'susto')
    cut(ellipsePts(hx, hy + 52 * s, 17 * s, 22 * s, 0, 18), '#7c3a2a', { key: key + 'boca', sb: 2 });
  else
    ink(arcPts(hx, hy + 34 * s + mastiga, 30 * s, 0.25, Math.PI - 0.25, 14),
      { w: 6, color: '#7c3a2a', amt: 0.3, key: key + 'boca' });
  return [hx, hy];
}
// cozinha de papel (abertura e fecho): parede, janela, mesa, chão
function cozinha(corParede, key, deriva) {
  cut(rect(-30, -30, W + 60, H + 60, 0), corParede, { key: key + 'parede', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,244,220,0.10)', 4, 72) });
  // janela com cortina (meio, deriva devagar = parallax)
  const jx = 150 + deriva;
  cut(rect(jx, 430, 300, 360, 4), '#bfe3ea', { key: key + 'janela' });
  cut(rect(jx, 430, 300, 64, 4), '#c2437b', { key: key + 'cortina', sb: 3 });
  ink([[jx + 150, 494], [jx + 150, 790]], { w: 7, color: '#8a6d4f', amt: 0.2, key: key + 'caixilhoV' });
  ink([[jx, 640], [jx + 300, 640]], { w: 7, color: '#8a6d4f', amt: 0.2, key: key + 'caixilhoH' });
  cut(ellipsePts(jx + 225, 545, 34, 34, 0, 22), '#f6cf55', { key: key + 'sol', sb: 3 });
  // chão e tapete
  cut([[-40, 1380], [1120, 1330], [1120, 2000], [-40, 2000]], '#8a5a3b', { key: key + 'chao', sy: -4, pat: pat.grainWood('rgba(60,30,10,0.22)') });
  cut(ellipsePts(470 + deriva * 0.5, 1470, 330, 62, 0, 32), '#a34a72', { key: key + 'tapete', sb: 4 });
}

// ---------- ERA 1: engoliu (0–4.456) + mito (4.456–8.646) ----------
function eraEngoliuMito() {
  const cu = TIMELINE.cues;
  const deriva = Math.sin(TT * 0.45) * 14;
  if (TT < 4.456) {
    cozinha('#5b2a4a', 'cz1', deriva);
    relogio(760 + deriva, 470, 96, 0.9, 'rel1');            // girando rápido!
    calendario(255 + deriva, 1010, 1.0, 'cal1', TT >= cu.calendario);
    const [hx, hy] = voce(470, 1150, 1.28, TT < cu.engole ? 'mastiga' : 'susto', 'v1');
    if (TT < cu.engole) {                                    // bolha cresce e estoura
      const k = ev(0, cu.engole);
      const r = 26 + EZ.o2(k) * 74;
      cut(ellipsePts(hx + 8, hy + 78, r, r * 0.92, 0, 30), 'rgba(242,139,180,0.88)', { key: 'bolha', sb: 3 });
      cut(ellipsePts(hx - r * 0.3, hy + 78 - r * 0.36, r * 0.26, r * 0.15, -0.5, 16), '#ffd3e4', { key: 'bolhaBrilho', sb: 2 });
    } else {                                                 // engoliu: caroço desce
      const k = EZ.io(ev(cu.engole, 1.1));
      if (k < 1) bolinha(hx, hy + 120 + k * 300, 34, 'desce', true);
      for (let i = 0; i < 6; i++)
        sparkle(hx - 110 + i * 44, hy + 30 + (i % 2) * 60, 10 + 4 * ((B + i) % 2));
      const susto = popS(cu.engole + 0.15);
      if (susto > 0) {
        ctx.save(); ctx.translate(470, 640); ctx.scale(susto, susto);
        handText('7 ANOS?!', -168, 52, 112, PAL.yellow, { key: 'seteAnos' });
        ctx.restore();
      }
    }
    frente('#3d1c33', 1);
    faixa('7 ANOS NA BARRIGA?!', '#c2437b');
    yearTag('engoliu o chiclete!');
  } else {
    cozinha('#4a3560', 'cz2', deriva);
    relogio(760 + deriva, 470, 96, 0.06, 'rel2');           // relógio desacelera
    calendario(255 + deriva, 1010, 1.0, 'cal2', false);
    voce(520, 1150, 1.28, 'susto', 'v2');
    if (TT >= cu.mitoX) {                                    // carimbo É MITO
      const k = popS(cu.mitoX);
      ctx.save(); ctx.translate(300, 960); ctx.rotate(-0.14); ctx.scale(k, k);
      handText('É MITO!', -150, 48, 104, '#57b89e', { key: 'carimbo' });
      ctx.restore();
      ink([[170, 900], [430, 1040]], { w: 13, color: 'rgba(87,184,158,0.9)', amt: 0.2, key: 'xis1' });
      ink([[430, 900], [170, 1040]], { w: 13, color: 'rgba(87,184,158,0.9)', amt: 0.2, key: 'xis2' });
    }
    if (TT >= cu.verdade) {                                  // mas um pedaço é verdade
      tag('mas tem um pedaço...', 470, 560, 50, { rot: -0.02 });
      bolinha(760 + deriva, 1010 + balanca(5) * 14, 58, 'pedaco', false);
      sparkle(700, 920, 13); sparkle(825, 1090, 11);
    }
    frente('#33244a', 2);
    faixa('CALMA: É MITO!', '#3fa08a');
    yearTag('mito ou verdade?');
  }
}

// ---------- ERA 2: não digere (8.646–12.8) + inteirinho (12.8–17.1) ----------
function barrigaInterior(key, deriva) {
  cut(rect(-30, -30, W + 60, H + 60, 0), '#6e2447', { key: key + 'fundo', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,200,220,0.09)', 4, 70) });
  // parede do estômago: grande forma rosa ondulando (meio, parallax)
  const onda = balanca(2.6) * 18;
  cut(ellipsePts(470 + deriva, 960, 430, 520 + onda, 0, 44), '#a34a72', { key: key + 'estomago' });
  cut(ellipsePts(470 + deriva, 960, 352, 442 + onda, 0, 40), '#c25e88', { key: key + 'estomagoIn', sb: 4, pat: pat.stripes('rgba(255,255,255,0.07)', 4, 30, 0.4) });
  // dobras da parede se mexendo
  for (let i = 0; i < 4; i++) {
    const fy = 640 + i * 210 + balanca(2.2, i * 1.7) * 16;
    ink(arcPts(470 + deriva, fy, 300 - i * 26, 0.35, Math.PI - 0.35, 22),
      { w: 9, color: 'rgba(255,190,215,0.5)', amt: 0.4, key: key + 'dobra' + i });
  }
  // bolhas do suco gástrico subindo (fundo vivo)
  const R = RNG(key + 'bolhas');
  for (let i = 0; i < 14; i++) {
    const bx = 190 + R.r(0, 560), by = 1420 - mod(TT * (46 + i * 7) + i * 173, 900);
    cut(ellipsePts(bx, by, 13 + (i % 3) * 6, 13 + (i % 3) * 6, 0, 16), 'rgba(255,220,235,0.5)', { key: key + 'bolha' + i, sb: 2, shadow: false });
  }
}
function eraBarriga() {
  const cu = TIMELINE.cues;
  const deriva = Math.sin(TT * 0.4) * 12;
  if (TT < 12.8) {
    barrigaInterior('bg3', deriva);
    // estrelinhas doces dissolvendo no ácido; a bolinha NÃO dissolve
    for (let i = 0; i < 5; i++) {
      const k = ev(cu.acido + i * 0.28, 1.5);
      if (k >= 1) continue;
      const sx = 250 + i * 115, sy = 700 + (i % 2) * 130 + k * 130;
      sparkle(sx, sy, (1 - k) * 26 + 4);
    }
    tag('o doce dissolve...', 330, 540, 48, { rot: -0.03 });
    bolinha(470 + deriva, 1010 + balanca(4) * 22, 118, 'bol3', true);
    tag('a base, não!', 620, 1265, 52, { rot: 0.03 });
    frente('#4d1832', 3);
    faixa('NÃO DIGERE A BASE', '#c2437b');
    yearTag('dentro da barriga');
  } else {
    barrigaInterior('bg4', deriva);
    // bolinha desliza pela parede sem grudar: trilha limpa atrás dela
    const k = EZ.io(ev(12.8, 3.9));
    const bx = lerp(255, 690, k), by = 880 + Math.sin(k * Math.PI * 2.2) * 150;
    for (let i = 1; i <= 4; i++)
      cut(ellipsePts(lerp(255, 690, Math.max(0, k - i * 0.07)), 880 + Math.sin(Math.max(0, k - i * 0.07) * Math.PI * 2.2) * 150, 92 - i * 13, 86 - i * 12, 0, 26),
        'rgba(242,139,180,' + (0.34 - i * 0.07) + ')', { key: 'rastro' + i, sb: 2, shadow: false });
    bolinha(bx, by, 104, 'bol4', false);
    if (TT >= cu.inteirinho) tag('quase inteirinha!', 470, 560, 54, { rot: -0.02 });
    tag('sem grudar!', 300, 1280, 50, { rot: 0.03 });
    frente('#4d1832', 4);
    faixa('ATRAVESSA INTEIRINHO', '#3fa08a');
    yearTag('sem grudar em nada');
  }
}

// ---------- ERA 3: ondas (17.1–20.963) + sai (20.963–25.226) ----------
function tunel(key, deriva) {
  cut(rect(-30, -30, W + 60, H + 60, 0), '#7c2d52', { key: key + 'fundo', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,200,220,0.08)', 4, 74) });
  // anéis do túnel (intestino) em 3 profundidades, pulsando em onda
  for (let i = 0; i < 5; i++) {
    const pulso = Math.sin(T2() * 4.4 - i * 1.15) * 26;
    cut(ellipsePts(470 + deriva * (1 - i * 0.16), 950, 440 - i * 52 + pulso, 540 - i * 62 + pulso, 0, 42),
      ['#a34a72', '#b0527c', '#c25e88', '#cf7398', '#dd8dab'][i], { key: key + 'anel' + i, sb: 4 });
  }
  cut(ellipsePts(470 + deriva * 0.2, 950, 196, 252, 0, 36), '#8a3a5f', { key: key + 'fundoTunel', sb: 4 });
  // setas de empurrão descendo pelas paredes
  for (let i = 0; i < 3; i++) {
    const ay = 560 + mod(TT * 260 + i * 300, 780);
    ink([[150, ay], [205, ay + 52], [150, ay + 104]], { w: 13, color: 'rgba(246,207,85,0.85)', amt: 0.25, key: key + 'setaL' + i });
    ink([[790, ay], [735, ay + 52], [790, ay + 104]], { w: 13, color: 'rgba(246,207,85,0.85)', amt: 0.25, key: key + 'setaR' + i });
  }
}
function eraOndasSai() {
  const cu = TIMELINE.cues;
  const deriva = Math.sin(TT * 0.4) * 12;
  if (TT < 20.963) {
    tunel('tn5', deriva);
    const k = EZ.io(ev(17.1, 3.7));
    const bx = 470 + Math.sin(k * Math.PI * 3) * 130, by = lerp(600, 1180, k);
    bolinha(bx, by, 96, 'bol5', false);
    // onda empurrando atrás da bolinha
    ink(arcPts(bx, by - 118, 128, Math.PI * 1.12, Math.PI * 1.88, 20),
      { w: 14, color: 'rgba(246,207,85,0.9)', amt: 0.3, key: 'ondaEmpurra' });
    if (TT >= cu.ondas) tag('empurra pra frente!', 470, 500, 52, { rot: -0.02 });
    frente('#571f3a', 5);
    faixa('ONDAS DO INTESTINO', '#c2437b');
    yearTag('ondas empurram tudo');
  } else {
    tunel('tn6', deriva);
    // contador de dias: DIA 1 -> 2 -> 3 (progresso contável)
    const dias = [21.4, 22.5, 23.6];
    dias.forEach((t0, i) => {
      if (TT < t0) return;
      const pop = popS(t0);
      ctx.save(); ctx.translate(215 + i * 255, 500); ctx.scale(pop, pop);
      cut(ellipsePts(0, 0, 86, 86, 0, 30), i === 2 ? '#57b89e' : PAL.cream, { key: 'diaBadge' + i });
      handText('DIA ' + (i + 1), -62, 22, 54, PAL.ink, { key: 'diaTxt' + i });
      ctx.restore();
    });
    // bolinha sai pela portinha de luz no fundo do túnel (sem nojeira)
    const k = EZ.io(ev(20.963, 2.6));
    const bx = 470 + Math.sin(k * Math.PI * 2) * 80, by = lerp(760, 1010, k);
    const r = lerp(92, 44, k);
    if (TT < cu.sai + 1.6) bolinha(bx, by, r, 'bol6', false);
    else { sparkle(470, 990, 30); sparkle(400, 1060, 18); sparkle(545, 1055, 18); }
    calendario(740 + deriva, 1260, 0.82, 'cal6', false);
    ink([[665, 1185], [815, 1335]], { w: 12, color: 'rgba(87,184,158,0.95)', amt: 0.2, key: 'calXis1' });
    ink([[815, 1185], [665, 1335]], { w: 12, color: 'rgba(87,184,158,0.95)', amt: 0.2, key: 'calXis2' });
    if (TT >= cu.aniversario) tag('sem aniversário!', 345, 1300, 54, { rot: -0.03 });
    frente('#571f3a', 6);
    faixa('SAI EM POUCOS DIAS!', '#3fa08a');
    yearTag('poucos dias depois');
  }
}

// ---------- ERA 4: lixo (25.226–28.653) + voto (28.653–33.476) ----------
function eraLixoVoto() {
  const cu = TIMELINE.cues;
  const deriva = Math.sin(TT * 0.45) * 14;
  if (TT < 28.653) {
    cozinha('#5b2a4a', 'cz7', deriva);
    relogio(760 + deriva, 470, 96, 0.02, 'rel7');           // relógio calmo
    // lixeira de papel (alvo do morph do calendário)
    cut([[655, 1090], [825, 1090], [800, 1330], [680, 1330]], '#3fa08a', { key: 'lixeira' });
    cut(rect(640, 1052, 200, 44, 4), '#2e7d68', { key: 'lixeiraBoca', sb: 3 });
    handText('LIXO', 688, 1235, 52, PAL.cream, { key: 'lixoTxt' });
    voce(400, 1150, 1.28, 'joga', 'v7');
    // papelzinho voando em arco da mão pra lixeira
    const k = EZ.io(ev(25.9, 1.3));
    if (k < 1) {
      const px = lerp(650, 740, k), py = lerp(845, 1060, k) - Math.sin(k * Math.PI) * 190;
      cut(ellipsePts(px, py, 40, 34, k * 2.4, 18), '#fff8ea', { key: 'papelzinho', sb: 3 });
      ink(arcPts(px, py, 20, 0.4, Math.PI * 1.6, 14), { w: 4, color: '#b9a8c9', amt: 0.3, key: 'papelEspiral' });
    } else if (TT >= cu.lixo) {
      sparkle(740, 1030, 16); sparkle(680, 1090, 12); sparkle(805, 1090, 12);
      tag('no lixo!', 740, 940, 54, { rot: 0.03 });
    }
    frente('#3d1c33', 7);
    faixa('CHICLETE VAI PRO LIXO', '#3fa08a');
    yearTag('chiclete no lixo');
  } else {
    cozinha('#4a3560', 'cz8', deriva);
    relogio(760 + deriva, 470, 96, 0.0, 'rel8');            // parado: sem 7 anos
    calendario(255 + deriva, 1010, 1.0, 'cal8', false);
    voce(520, 1150, 1.28, 'alivio', 'v8');
    bolinha(255 + deriva, 760 + balanca(5) * 12, 52, 'bol8', false);
    if (TT >= cu.voto) {
      const pop = popS(cu.voto);
      ctx.save(); ctx.translate(470, 625); ctx.scale(pop, pop);
      handText('MITO ou VERDADE?', -330, 48, 88, PAL.yellow, { key: 'votoTxt' });
      ctx.restore();
    }
    for (let i = 0; i < 8; i++)
      sparkle(120 + i * 105, 780 + (i % 3) * 64, 11 + 5 * ((B + i) % 2));
    frente('#33244a', 8);
    faixa('MITO ou VERDADE?', '#c2437b');
    yearTag('comenta aí');
  }
}
