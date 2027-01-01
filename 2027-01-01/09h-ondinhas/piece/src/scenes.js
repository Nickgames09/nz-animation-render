// CENAS — 7 ondinhas, cut-paper, 1080x1920. 8 microcenas, 4 eras.
// Pessoa de branco pulando ondas na praia à noite (fogos), flores para
// Iemanjá, pedidos, corpo na água fria, fecho na mesma praia + voto.
// Anatomia conectada: coxa/canela com raiz no quadril/joelho, braços
// com raiz no tronco, cabeça sobreposta ao pescoço, pés na espuma com
// sombra e respingos (contato com a água). Parallax: céu/fogos (fundo),
// mar/ondas (meio, deriva), tiras de papel + espuma (frente, rápido).
const T2 = () => Math.floor(TT * 12) / 12;
const balanca = (vel, fase) => Math.sin(T2() * vel + (fase || 0));
function faixa(texto, cor) {
  cut(rect(150, 1608, 640, 92, 4), PAL.cream, { key: 'faixa' });
  cut(capsulePts(175, 1688, 765, 1688, 11), cor, { key: 'faixaL', sb: 3 });
  handText(texto, 470 - texto.length * 12.5, 1672, 46, PAL.ink, { key: 'faixaT' });
}
function frente(cor, seed) {
  const dx = Math.sin(TT * 0.9 + seed) * 26;
  cut([[-60 + dx, 1450], [120 + dx, 1380], [170 + dx, 1560], [-40 + dx, 1640]], cor, { key: 'frenteL' + seed, sb: 4 });
  cut([[1010 - dx, 1420], [900 - dx, 1360], [860 - dx, 1540], [1030 - dx, 1620]], cor, { key: 'frenteR' + seed, sb: 4 });
}
function badge(n) {
  cut(ellipsePts(168, 392, 74, 74, 0, 30), PAL.cream, { key: 'badge' });
  handText(n + '/7', 168 - 42, 416, 58, PAL.ink, { key: 'badgeT' });
  for (let i = 0; i < 7; i++)
    dot(112 + i * 19, 478, 7, i < n ? '#2e8fa3' : 'rgba(251,246,234,0.45)');
}
function fogos(x, y, r, cor, seed) {
  const k = mod(TT * 0.45 + seed, 1);
  const rr = r * (0.35 + 0.65 * k), al = 1 - k * 0.55;
  for (let i = 0; i < 12; i++) {
    const a = i / 12 * TAU + seed;
    ink([[x + Math.cos(a) * rr * 0.35, y + Math.sin(a) * rr * 0.35],
         [x + Math.cos(a) * rr, y + Math.sin(a) * rr]],
        { w: 7, color: cor, amt: 0.3, key: 'fogo' + seed + '_' + i });
    dot(x + Math.cos(a) * rr * 1.08, y + Math.sin(a) * rr * 1.08, 7 * al + 2, cor);
  }
  dot(x, y, 9, '#fff8ea');
}
function onda(y, amp, cor, fase, key, altura) {
  const pts = [];
  for (let i = 0; i <= 24; i++) {
    const x = -40 + i * (1160 / 24);
    pts.push([x, y + Math.sin(TT * 2.4 + fase + i * 0.85) * amp]);
  }
  pts.push([1120, y + (altura || 110)], [-40, y + (altura || 110)]);
  cut(pts, cor, { key: key, sb: 3 });
  for (let i = 0; i < 9; i++) {
    const x = 60 + i * 118 + Math.sin(TT * 2.4 + fase + i) * 16;
    cut(ellipsePts(x, y + Math.sin(TT * 2.4 + fase + i * 2.6) * amp - 6, 34, 13, 0, 16),
        'rgba(255,248,234,0.85)', { key: key + 'espuma' + i, sb: 2, shadow: false });
  }
}
function praia(key, deriva, ceu, mar) {
  cut(rect(-30, -30, W + 60, H + 60, 0), ceu, { key: key + 'ceu', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,244,220,0.10)', 4, 72) });
  const R = RNG(key + 'estrelas');
  for (let i = 0; i < 26; i++) {
    const sx = R.r(30, 1010), sy = R.r(270, 620);
    dot(sx, sy, 3.5 + (i % 3), 'rgba(255,248,234,0.8)');
  }
  cut(ellipsePts(880 + deriva * 0.4, 360, 62, 62, 0, 30), '#fbf6ea', { key: key + 'lua' });
  cut(ellipsePts(852 + deriva * 0.4, 342, 52, 52, 0, 28), ceu, { key: key + 'luaSombra', sb: 3, shadow: false });
  cut([[-40, 700], [1120, 660], [1120, 2000], [-40, 2000]], mar, { key: key + 'mar', pat: pat.stripes('rgba(255,255,255,0.06)', 4, 34, 0.15) });
  onda(820 + deriva * 0.3, 16, '#2e8fa3', 0.5, key + 'ondaFundo', 90);
  onda(1010 - deriva * 0.4, 20, '#35a3b8', 2.1, key + 'ondaMeio', 110);
  // faixa escura embaixo (legenda legível) + areia molhada nas bordas
  cut([[-40, 1400], [1120, 1360], [1120, 2000], [-40, 2000]], '#173f52', { key: key + 'baixo', sy: -4 });
  onda(1330, 18, '#3fb6c9', 4.0, key + 'ondaFrente', 120);
}
function flor(x, y, r, key) {
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU - Math.PI / 2 + balanca(1.6) * 0.08;
    cut(ellipsePts(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.34, a, 18),
        '#fff8ea', { key: key + 'petala' + i, sb: 3 });
  }
  dot(x, y, r * 0.3, '#f6cf55');
}
function coracao(x, y, r, key, cor) {
  cut(ellipsePts(x - r * 0.42, y - r * 0.25, r * 0.52, r * 0.5, 0, 22), cor, { key: key + 'L', sb: 3 });
  cut(ellipsePts(x + r * 0.42, y - r * 0.25, r * 0.52, r * 0.5, 0, 22), cor, { key: key + 'R', sb: 3 });
  cut([[x - r * 0.88, y - r * 0.05], [x + r * 0.88, y - r * 0.05], [x, y + r * 1.05]], cor, { key: key + 'ponta', sb: 3 });
  cut(ellipsePts(x - r * 0.4, y - r * 0.42, r * 0.2, r * 0.12, -0.5, 14), 'rgba(255,255,255,0.65)', { key: key + 'brilho', sb: 2, shadow: false });
}
function respingos(x, y, forca, key) {
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI * (0.12 + 0.76 * (i / 9));
    const d = forca * (0.55 + 0.45 * ((i * 37) % 10) / 10);
    dot(x + Math.cos(a) * d * 1.7, y + Math.sin(a) * d, 7 + (i % 3) * 3, '#cfeef5');
  }
  cut(ellipsePts(x, y + 14, 150 * forca / 90, 26, 0, 26), 'rgba(255,248,234,0.9)', { key: key + 'espumaPe', sb: 2, shadow: false });
}
// pessoa de branco: (x,y)=quadril, pose define braços/pernas
function pessoa(x, y, s, pose, key) {
  const pele = '#9c6642', roupa = '#fbf6ea';
  const tremor = pose === 'frio' ? balanca(16) * 5 * s : 0;
  x += tremor;
  // sombra de contato na água (chamador posiciona y; sombra fixa sob pés)
  // pernas articuladas: coxa quadril->joelho, canela joelho->pé
  const pernas = {
    pula:       [[-78, 96], [-96, 196], [78, 96], [104, 188]],
    reverencia: [[-52, 110], [-58, 222], [52, 110], [58, 222]],
    pedidos:    [[-56, 108], [-64, 220], [56, 108], [64, 220]],
    frio:       [[-66, 92], [-70, 204], [66, 92], [76, 204]],
    equilibrio: [[-84, 84], [-118, 150], [70, 118], [64, 228]],
    passo:      [[-96, 104], [-128, 196], [84, 92], [118, 206]],
    voto:       [[-60, 106], [-72, 218], [60, 106], [72, 218]],
  }[pose];
  [-1, 1].forEach((lado, i) => {
    const jx = x + pernas[i * 2][0] * s, jy = y + pernas[i * 2][1] * s;
    const px = x + pernas[i * 2 + 1][0] * s, py = y + pernas[i * 2 + 1][1] * s;
    cut(capsulePts(x + lado * 34 * s, y + 26 * s, jx, jy, 40 * s), pele, { key: key + 'coxa' + lado });
    cut(capsulePts(jx, jy, px, py, 32 * s), pele, { key: key + 'canela' + lado, sb: 3 });
    cut(ellipsePts(px + lado * 10 * s, py + 8 * s, 38 * s, 16 * s, 0, 18), pele, { key: key + 'pe' + lado, sb: 3 });
  });
  // short branco sobre o quadril (raiz das coxas dentro)
  cut([[x - 88 * s, y - 6 * s], [x + 88 * s, y - 6 * s], [x + 76 * s, y + 78 * s], [x - 76 * s, y + 78 * s]],
      '#e8e2d2', { key: key + 'short', sb: 3 });
  // tronco camisa branca
  const respira = balanca(3.2) * 4 * s;
  cut([[x - 92 * s, y + 30 * s], [x + 92 * s, y + 30 * s], [x + 78 * s, y - 168 * s], [x - 78 * s, y - 168 * s]],
      roupa, { key: key + 'tronco', crayon: '#cfc6ae', crAl: 0.3 });
  cut(capsulePts(x, y - 150 * s, x, y + 8 * s, 9 * s), '#2e8fa3', { key: key + 'colar', sb: 2 });
  // braços articulados: ombro dentro do tronco -> cotovelo -> mão
  const maos = {
    pula: [[-176, -252], [176, -252]], reverencia: [[-188, -58], [188, -58]],
    pedidos: [[-120, -286], [120, -286]], frio: [[-40, -96], [40, -96]],
    equilibrio: [[-212, -168], [212, -168]], passo: [[-158, -30], [150, -120]],
    voto: [[-168, -276], [168, -276]],
  }[pose];
  [-1, 1].forEach((lado, i) => {
    const mx = x + maos[i][0] * s, my = y + maos[i][1] * s;
    const cx2 = x + lado * 132 * s, cy2 = y + ((maos[i][1] - 150) / 2 - 14) * s;
    cut(capsulePts(x + lado * 64 * s, y - 148 * s, cx2, cy2, 34 * s), roupa, { key: key + 'braco' + lado });
    cut(capsulePts(cx2, cy2, mx, my, 27 * s), pele, { key: key + 'antebraco' + lado, sb: 3 });
    cut(ellipsePts(mx, my, 28 * s, 28 * s, 0, 20), pele, { key: key + 'mao' + lado, sb: 3 });
  });
  // pescoço + cabeça sobreposta, cabelo cacheado preso no topo
  cut(rect(x - 25 * s, y - 214 * s, 50 * s, 64 * s, 3), '#8a5636', { key: key + 'pescoco', sb: 3 });
  const hx = x, hy = y - 270 * s + respira;
  cut(ellipsePts(hx, hy, 86 * s, 94 * s, 0, 36), pele, { key: key + 'cabeca' });
  for (let i = 0; i < 7; i++) {
    const a = Math.PI * (1.02 + i * 0.16);
    cut(ellipsePts(hx + Math.cos(a) * 74 * s, hy - 26 * s + Math.sin(a) * 62 * s, 34 * s, 34 * s, 0, 18),
        '#2c1c14', { key: key + 'cabelo' + i, sb: 3 });
  }
  const pisca = mod(TT, 3.6) > 3.42 ? 0.2 : 1;
  [-1, 1].forEach((lado) => {
    const ex = hx + lado * 33 * s, ey = hy - 4 * s;
    cut(ellipsePts(ex, ey, 15 * s, 19 * s * pisca, 0, 20), '#ffffff', { key: key + 'olho' + lado, sb: 2 });
    if (pisca > 0.5) dot(ex, ey + 2 * s, 7.5 * s, PAL.ink);
    ink([[ex - 18 * s, hy - 40 * s], [ex + 18 * s, hy - 44 * s]],
        { w: 6, color: '#2c1c14', amt: 0.3, key: key + 'sobrancelha' + lado });
    cut(ellipsePts(hx + lado * 56 * s, hy + 34 * s, 16 * s, 10 * s, 0, 16), '#c98a5e', { key: key + 'bochecha' + lado, sb: 2 });
  });
  if (pose === 'frio')
    cut(ellipsePts(hx, hy + 50 * s, 16 * s, 20 * s, 0, 18), '#5e3220', { key: key + 'boca', sb: 2 });
  else
    ink(arcPts(hx, hy + 32 * s, 30 * s, 0.25, Math.PI - 0.25, 14),
        { w: 6, color: '#5e3220', amt: 0.3, key: key + 'boca' });
  return [hx, hy];
}
function sombraAgua(x, y, larg, key) {
  cut(ellipsePts(x, y, larg, 30, 0, 30), 'rgba(10,40,58,0.45)', { key: key, sb: 2, shadow: false });
}

// ERA 1: praia + fogos — onda 1 (0–3.74) e não é mágica (3.74–8.083)
function eraPraia() {
  const deriva = Math.sin(TT * 0.45) * 14;
  if (TT < 3.74) {
    praia('pr1', deriva, '#1d2a52', '#1f6f8b');
    fogos(240, 430, 150, '#f6cf55', 0.1); fogos(790, 380, 130, '#f28bb4', 0.55);
    fogos(540, 300, 105, '#7fe0d4', 0.8);
    const salto = Math.abs(Math.sin(TT * 2.9));
    const hipY = 1065 - salto * 105;
    sombraAgua(470, 1306, 190 - salto * 45, 'sombra1');
    pessoa(470, hipY, 1.18, 'pula', 'p1');
    respingos(470, 1296, 55 + (1 - salto) * 65, 'resp1');
    if (TT >= 0.45) {
      const pop = popS(0.45);
      ctx.save(); ctx.translate(470, 640); ctx.scale(pop, pop);
      handText('7 ONDINHAS?!', -252, 52, 104, PAL.yellow, { key: 'gancho' });
      ctx.restore();
    }
    badge(1); frente('#12303f', 1); faixa('PULA A PRIMEIRA ONDA!', '#2e8fa3');
    yearTag('virada do ano');
  } else {
    praia('pr2', deriva, '#24305e', '#22748f');
    fogos(250, 400, 135, '#7fe0d4', 0.3); fogos(800, 440, 145, '#f6cf55', 0.7);
    const salto = Math.abs(Math.sin(TT * 2.9 + 1));
    sombraAgua(430, 1306, 185 - salto * 42, 'sombra2');
    pessoa(430, 1065 - salto * 95, 1.18, 'pula', 'p2');
    respingos(430, 1296, 50 + (1 - salto) * 60, 'resp2');
    // varinha de mágica riscada: não é mágica garantida
    ink([[700, 900], [820, 700]], { w: 13, color: '#8a5a3b', amt: 0.25, key: 'varinha' });
    sparkle(838, 678, 44);
    ink([[742, 600], [934, 772]], { w: 14, color: 'rgba(232,84,84,0.95)', amt: 0.2, key: 'xis1' });
    ink([[934, 600], [742, 772]], { w: 14, color: 'rgba(232,84,84,0.95)', amt: 0.2, key: 'xis2' });
    flor(790, 1010 + balanca(3) * 12, 62, 'flor2');
    if (TT >= 6.2) tag('é tradição!', 470, 610, 58, { rot: -0.02 });
    badge(2); frente('#16283f', 2); faixa('NÃO É MÁGICA: É TRADIÇÃO', '#e8a13a');
    yearTag('tradição bonita');
  }
}
// ERA 2: homenagem a Iemanjá (8.083–12.579) + pedidos (12.579–16.656)
function eraTradicao() {
  const deriva = Math.sin(TT * 0.4) * 12;
  if (TT < 12.579) {
    praia('tr3', deriva, '#1a3560', '#1f7a94');
    fogos(820, 390, 120, '#f28bb4', 0.2);
    // flores brancas flutuando na água (oferenda), velas na areia
    flor(250 + deriva, 900 + balanca(2.6) * 14, 58, 'flor3a');
    flor(760 - deriva, 860 + balanca(3.1, 2) * 14, 48, 'flor3b');
    flor(620 + deriva, 1160 + balanca(2.8, 4) * 12, 66, 'flor3c');
    flor(300 - deriva, 1200 + balanca(3.4, 1) * 12, 44, 'flor3d');
    [120, 180, 900, 960].forEach((vx, i) => {
      cut(rect(vx - 16, 1246, 32, 74, 3), '#fff8ea', { key: 'vela' + i });
      cut(ellipsePts(vx, 1228 + balanca(7, i * 2) * 4, 13, 22, 0, 16), '#f6a13a', { key: 'chama' + i, sb: 2, shadow: false });
      dot(vx, 1228, 6, '#ffe9a8');
    });
    sombraAgua(470, 1312, 180, 'sombra3');
    pessoa(470, 1078 + balanca(2.2) * 8, 1.18, 'reverencia', 'p3');
    respingos(470, 1300, 42, 'resp3');
    if (TT >= 9.6) tag('rainha do mar', 470, 600, 56, { rot: -0.02 });
    badge(3); frente('#12303f', 3); faixa('HOMENAGEM A IEMANJÁ', '#2e8fa3');
    yearTag('flores no mar');
  } else {
    praia('tr4', deriva, '#203a66', '#23809c');
    fogos(230, 380, 125, '#f6cf55', 0.45); fogos(810, 420, 115, '#7fe0d4', 0.9);
    sombraAgua(470, 1312, 180, 'sombra4');
    pessoa(470, 1078 + balanca(2.4) * 8, 1.18, 'pedidos', 'p4');
    respingos(470, 1300, 46, 'resp4');
    // pedidos subindo das mãos: corações e estrelas de papel
    for (let i = 0; i < 5; i++) {
      const k = mod(TT * 0.32 + i * 0.2, 1);
      const px = 300 + i * 88 + Math.sin(k * 9 + i) * 26, py = 700 - k * 330;
      if (i % 2) coracao(px, py, 34 - k * 8, 'pedido' + i, '#f28bb4');
      else sparkle(px, py, 30 - k * 8);
    }
    coracao(760, 640 + balanca(3.6) * 12, 58, 'pedidoGrande', '#f28bb4');
    flor(240 + deriva, 1180 + balanca(3) * 12, 50, 'flor4');
    if (TT >= 14.2) tag('um pedido...', 470, 600, 56, { rot: -0.02 });
    badge(4); frente('#16283f', 4); faixa('UM PEDIDO POR ONDA', '#e8a13a');
    yearTag('pedir e agradecer');
  }
}
// ERA 3: corpo na água fria (16.656–21.571) + equilíbrio (21.571–25.648)
function eraCorpo() {
  const deriva = Math.sin(TT * 0.4) * 12;
  if (TT < 21.571) {
    praia('co5', deriva, '#1d2a52', '#1f6f8b');
    fogos(800, 400, 125, '#f6cf55', 0.15);
    sombraAgua(430, 1320, 205, 'sombra5');
    pessoa(430, 1072 + balanca(9) * 6, 1.24, 'frio', 'p5');
    respingos(430, 1308, 78, 'resp5');
    // coração acelerado pulsando ao lado do peito
    const pulso = 1 + Math.abs(Math.sin(TT * 7.5)) * 0.22;
    ctx.save(); ctx.translate(760, 700); ctx.scale(pulso, pulso);
    coracao(0, 0, 72, 'coracao5', '#e85454');
    ctx.restore();
    ink([[668, 700], [706, 700], [724, 656], [748, 744], [766, 700], [852, 700]],
        { w: 8, color: '#fff8ea', amt: 0.25, key: 'batimento' });
    // termômetro azul da água fria
    cut(rect(196, 640, 44, 230, 8), '#fff8ea', { key: 'termometro' });
    cut(rect(206, 760, 24, 100, 6), '#35a3b8', { key: 'termoAzul', sb: 2 });
    cut(ellipsePts(218, 892, 40, 40, 0, 22), '#35a3b8', { key: 'termoBola', sb: 3 });
    for (let i = 0; i < 6; i++) dot(300 + i * 62, 1180 + (i % 2) * 70 + balanca(8, i) * 10, 9, '#cfeef5');
    if (TT >= 18.4) tag('que frio!', 470, 600, 58, { rot: -0.02 });
    badge(5); frente('#12303f', 5); faixa('ÁGUA FRIA NOS PÉS!', '#35a3b8');
    yearTag('corpo sente');
  } else {
    praia('co6', deriva, '#24305e', '#22748f');
    fogos(240, 410, 140, '#f28bb4', 0.6); fogos(800, 370, 120, '#7fe0d4', 0.05);
    const salto = Math.abs(Math.sin(TT * 2.6 + 0.6));
    sombraAgua(470, 1312, 195 - salto * 55, 'sombra6');
    pessoa(470, 1048 - salto * 130, 1.2, 'equilibrio', 'p6');
    respingos(470, 1300, 60 + (1 - salto) * 80, 'resp6');
    // gotas voando do corpo molhado
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + TT * 0.7;
      dot(470 + Math.cos(a) * (215 + (i % 3) * 34), 900 + Math.sin(a) * 250, 8 + (i % 3) * 3, '#cfeef5');
    }
    cut(ellipsePts(250, 640 + balanca(3.2) * 14, 52, 68, 0, 24), '#35a3b8', { key: 'gotaGrande', sb: 3 });
    cut(ellipsePts(232, 612 + balanca(3.2) * 14, 16, 24, -0.4, 16), '#cfeef5', { key: 'gotaBrilho', sb: 2, shadow: false });
    if (TT >= 23.4) tag('todo molhado!', 560, 600, 56, { rot: 0.02 });
    badge(6); frente('#16283f', 6); faixa('EQUILÍBRIO E MOLHADO!', '#2e8fa3');
    yearTag('pula e equilibra');
  }
}
// ERA 4: fecho na praia da abertura — passo (25.648–29.649) + voto
function eraFecho() {
  const deriva = Math.sin(TT * 0.45) * 14;
  if (TT < 29.649) {
    praia('fe7', deriva, '#1d2a52', '#1f6f8b');
    fogos(240, 430, 150, '#f6cf55', 0.1); fogos(790, 380, 130, '#f28bb4', 0.55);
    // pegadas saindo da água na areia molhada (progresso do passo)
    for (let i = 0; i < 5; i++) {
      const px = 250 + i * 105, py = 1338 + (i % 2) * 26;
      cut(ellipsePts(px, py, 34, 17, 0.35, 18), 'rgba(255,248,234,0.55)', { key: 'pegada' + i, sb: 2, shadow: false });
    }
    const passo = Math.sin(TT * 3.4);
    sombraAgua(520, 1312, 185, 'sombra7');
    pessoa(520, 1072 - Math.abs(passo) * 34, 1.18, 'passo', 'p7');
    respingos(520, 1300, 58, 'resp7');
    flor(270 + deriva, 1120 + balanca(3) * 12, 52, 'flor7');
    if (TT >= 27.2) tag('um passo de cada vez', 470, 600, 52, { rot: -0.02 });
    badge(7); frente('#12303f', 7); faixa('UM PASSO DE CADA VEZ', '#e8a13a');
    yearTag('ano novo, passo novo');
  } else {
    praia('fe8', deriva, '#24305e', '#22748f');
    fogos(240, 410, 155, '#f6cf55', 0.35); fogos(800, 390, 140, '#f28bb4', 0.75);
    fogos(520, 300, 110, '#7fe0d4', 0.15);
    const salto = Math.abs(Math.sin(TT * 3.1));
    sombraAgua(470, 1312, 190 - salto * 48, 'sombra8');
    pessoa(470, 1062 - salto * 110, 1.2, 'voto', 'p8');
    respingos(470, 1300, 58 + (1 - salto) * 72, 'resp8');
    flor(250 + deriva, 1160 + balanca(3) * 12, 54, 'flor8a');
    flor(760 - deriva, 1140 + balanca(3.4, 2) * 12, 48, 'flor8b');
    if (TT >= 31.4) {
      const pop = popS(31.4);
      ctx.save(); ctx.translate(470, 625); ctx.scale(pop, pop);
      handText('PULA ou FICA?', -262, 52, 104, PAL.yellow, { key: 'votoTxt' });
      ctx.restore();
    }
    badge(7); frente('#16283f', 8); faixa('PULA ou FICA?', '#e8a13a');
    yearTag('comenta aí');
  }
}
