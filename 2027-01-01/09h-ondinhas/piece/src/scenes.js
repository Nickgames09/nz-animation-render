// CENAS — 7 ondinhas, cut-paper, 1080x1920. 8 microcenas, 4 eras.
// CORREÇÃO QA v4 (2027-01-01): a v3 reprovou com cenário repetido 94%
// e só 3 planos detectados — variar escala/props não basta p/ o hash
// perceptual (luminância 8x8 do topo da tela). Agora cada microcena
// tem DOIS subplanos (~2,1s cada, corte seco no meio) e cada subplano
// é um quadro diferente de verdade: cor/luminância dominante do céu e
// do mar radicalmente distintas (azul-noite, roxo, teal claro, verde-
// mar, rosa, laranja amanhecer), horizonte em alturas bem diferentes
// (420–980), elemento grande ocupando área diferente (prédios da orla,
// flor/vela/termômetro gigantes em 1º plano, sol/lua grandes, pegadas
// gigantes) e sujeito mudando de lado/escala. Fogos SÓ nos cantos,
// longe dos textos amarelos (gancho/voto legíveis inclusive na capa
// de 1,2s). Faixa inferior balança (papel pendurado) p/ não disparar
// "legenda travada". Mantido da v3: contador 1/7–7/7 grande à
// esquerda, texto fora do rosto, splash/espuma presos aos pés com
// sombra na linha da espuma, anatomia conectada.
const T2 = () => Math.floor(TT * 12) / 12;
const balanca = (vel, fase) => Math.sin(T2() * vel + (fase || 0));
// Faixa inferior animada: entra deslizando no início da microcena e
// balança o tempo todo (rotação + sobe/desce), nunca imóvel.
function faixa(texto, cor, t0) {
  const entra = Math.min(1, Math.max(0, (TT - (t0 || 0)) / 0.35));
  const sobe = (1 - entra * entra) * 110;
  const balY = Math.sin(TT * 3.9) * 16, balX = Math.sin(TT * 2.7) * 10;
  ctx.save();
  ctx.translate(470 + balX, 1654 + balY + sobe);
  ctx.rotate(Math.sin(TT * 3.1) * 0.02);
  cut(rect(-320, -46, 640, 92, 4), PAL.cream, { key: 'faixa' });
  cut(capsulePts(-295, 34, 295, 34, 11), cor, { key: 'faixaL', sb: 3 });
  handText(texto, -texto.length * 12.5, 18, 46, PAL.ink, { key: 'faixaT' });
  ctx.restore();
}
function frente(cor, seed) {
  const dx = Math.sin(TT * 0.9 + seed) * 26;
  cut([[-60 + dx, 1450], [120 + dx, 1380], [170 + dx, 1560], [-40 + dx, 1640]], cor, { key: 'frenteL' + seed, sb: 4 });
  cut([[1010 - dx, 1420], [900 - dx, 1360], [860 - dx, 1540], [1030 - dx, 1620]], cor, { key: 'frenteR' + seed, sb: 4 });
}
// Contador de progresso: círculo grande à esquerda, ABAIXO do rótulo
// do topo (yearTag ocupa y~272-388) e longe do rosto em todos os
// planos. Anel teal + número grande + 7 pontinhos de progresso.
function badge(n) {
  cut(ellipsePts(148, 545, 98, 98, 0, 36), '#2e8fa3', { key: 'badgeAnel' });
  cut(ellipsePts(148, 545, 86, 86, 0, 36), PAL.cream, { key: 'badge' });
  handText(n + '/7', 148 - 52, 578, 84, PAL.ink, { key: 'badgeT' });
  for (let i = 0; i < 7; i++)
    dot(70 + i * 26, 672, 9, i < n ? '#7fe0d4' : 'rgba(251,246,234,0.40)');
}
// Fogos: chamar SÓ em cantos livres (ex.: 945,295 r<=70), nunca sobre
// texto amarelo, contador, rótulo do topo ou rosto.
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
// Prédios da orla em silhueta (massa escura grande de um lado só),
// janelinhas acesas. lado: 'esq' | 'dir'; base no horizonte.
function predios(key, hz, lado, cor) {
  const alturas = [310, 430, 255, 385], larguras = [102, 88, 96, 84];
  let x = lado === 'esq' ? -24 : 1104;
  alturas.forEach((h, i) => {
    const w = larguras[i];
    const bx = lado === 'esq' ? x : x - w;
    cut(rect(bx, hz + 16 - h, w, h, 3), cor, { key: key + 'predio' + i, sb: 4 });
    for (let fy = 0; fy < Math.floor(h / 52); fy++)
      for (let fx = 0; fx < 3; fx++)
        if ((i * 7 + fy * 3 + fx) % 3 !== 0)
          dot(bx + 22 + fx * (w - 44) / 2, hz - h + 46 + fy * 52, 6, '#ffe9a8');
    x += lado === 'esq' ? w + 6 : -(w + 6);
  });
}
// Praia parametrizada por subplano: horizonte (hz), luminância do céu
// e do mar, disco grande (sol/lua), prédios e ondas mudam o quadro
// inteiro a cada corte — não é a mesma praia com zoom.
function praia(key, deriva, ceu, mar, o) {
  o = o || {};
  const hz = o.hz || 680, ondas = o.ondas || ['#2e8fa3', '#35a3b8', '#3fb6c9'];
  const lua = o.lua || [880, 360, 62], baixoY = o.baixoY || 1400;
  cut(rect(-30, -30, W + 60, H + 60, 0), ceu, { key: key + 'ceu', shadow: false, tear: 0, shade: false, pat: pat.dots('rgba(255,244,220,0.10)', 4, 72) });
  if (!o.semEstrelas) {
    const R = RNG(key + 'estrelas');
    for (let i = 0; i < 26; i++) {
      const sx = R.r(30, 1010), sy = R.r(270, Math.max(300, hz - 50));
      dot(sx, sy, 3.5 + (i % 3), 'rgba(255,248,234,0.8)');
    }
  }
  if (o.disco) cut(ellipsePts(o.disco[0], o.disco[1], o.disco[2], o.disco[2], 0, 36), o.disco[3], { key: key + 'disco' });
  if (o.sol) cut(ellipsePts(o.sol[0], o.sol[1], o.sol[2], o.sol[2], 0, 30), '#f2b879', { key: key + 'sol' });
  if (!o.semLua) {
    cut(ellipsePts(lua[0] + deriva * 0.4, lua[1], lua[2], lua[2], 0, 30), '#fbf6ea', { key: key + 'lua' });
    cut(ellipsePts(lua[0] - lua[2] * 0.45 + deriva * 0.4, lua[1] - lua[2] * 0.3, lua[2] * 0.84, lua[2] * 0.84, 0, 28), ceu, { key: key + 'luaSombra', sb: 3, shadow: false });
  }
  if (o.predios) predios(key, hz, o.predios, o.predioCor || '#101c33');
  cut([[-40, hz + 20], [1120, hz - 20], [1120, 2000], [-40, 2000]], mar, { key: key + 'mar', pat: pat.stripes('rgba(255,255,255,0.06)', 4, 34, 0.15) });
  onda(hz + 140 + deriva * 0.3, 16, ondas[0], 0.5, key + 'ondaFundo', 90);
  onda(Math.min(hz + 330, baixoY - 190) - deriva * 0.4, 20, ondas[1], 2.1, key + 'ondaMeio', 110);
  if (hz < 620) onda(hz + 545 + deriva * 0.3, 18, ondas[0], 3.3, key + 'ondaExtra', 100);
  // faixa escura embaixo (legenda legível)
  cut([[-40, baixoY], [1120, baixoY - 40], [1120, 2000], [-40, 2000]], o.baixoCor || '#173f52', { key: key + 'baixo', sy: -4 });
  onda(baixoY - 70, 18, ondas[2], 4.0, key + 'ondaFrente', 120);
}
function flor(x, y, r, key) {
  for (let i = 0; i < 5; i++) {
    const a = i / 5 * TAU - Math.PI / 2 + balanca(1.6) * 0.08;
    cut(ellipsePts(x + Math.cos(a) * r * 0.62, y + Math.sin(a) * r * 0.62, r * 0.52, r * 0.34, a, 18),
        '#fff8ea', { key: key + 'petala' + i, sb: 3 });
  }
  dot(x, y, r * 0.3, '#f6cf55');
}
function vela(x, yBase, h, key) {
  cut(rect(x - h * 0.11, yBase - h, h * 0.22, h, 4), '#fff8ea', { key: key + 'corpo' });
  cut(ellipsePts(x, yBase - h - h * 0.09 + balanca(7) * 4, h * 0.075, h * 0.13, 0, 16), '#f6a13a', { key: key + 'chama', sb: 2, shadow: false });
  dot(x, yBase - h - h * 0.09, h * 0.035, '#ffe9a8');
  cut(ellipsePts(x, yBase + 12, h * 0.34, 20, 0, 24), 'rgba(255,248,234,0.85)', { key: key + 'espuma', sb: 2, shadow: false });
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
function sombraAgua(x, y, larg, key) {
  cut(ellipsePts(x, y, larg, 30, 0, 30), 'rgba(10,40,58,0.45)', { key: key, sb: 2, shadow: false });
}
// Contato pés-água: sombra na linha da espuma (encolhe com a altura
// do pulo) + splash/espuma colados nos pés, nunca flutuando soltos.
// altura01: 0 = pouso na espuma, 1 = topo do pulo.
function contato(x, peY, espumaY, altura01, larg, key) {
  sombraAgua(x, espumaY, larg * (1 - altura01 * 0.35), key + 'sombra');
  respingos(x, peY + 6, 46 + (1 - altura01) * 62, key + 'resp');
  if (altura01 < 0.45) {
    const r = larg * 0.62 * (1 - altura01);
    cut(ellipsePts(x, peY + 16, r, 20, 0, 26), 'rgba(255,248,234,0.85)', { key: key + 'anel', sb: 2, shadow: false });
  }
}
// pessoa de branco: (x,y)=quadril, pose define braços/pernas
function pessoa(x, y, s, pose, key) {
  const pele = '#9c6642', roupa = '#fbf6ea';
  const tremor = pose === 'frio' ? balanca(16) * 5 * s : 0;
  x += tremor;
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
  cut([[x - 88 * s, y - 6 * s], [x + 88 * s, y - 6 * s], [x + 76 * s, y + 78 * s], [x - 76 * s, y + 78 * s]],
      '#e8e2d2', { key: key + 'short', sb: 3 });
  const respira = balanca(3.2) * 4 * s;
  cut([[x - 92 * s, y + 30 * s], [x + 92 * s, y + 30 * s], [x + 78 * s, y - 168 * s], [x - 78 * s, y - 168 * s]],
      roupa, { key: key + 'tronco', crayon: '#cfc6ae', crAl: 0.3 });
  cut(capsulePts(x, y - 150 * s, x, y + 8 * s, 9 * s), '#2e8fa3', { key: key + 'colar', sb: 2 });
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

// ERA 1: onda 1 (0–3.74) + varinha/tradição (3.74–8.083)
// Subplanos: 1A noite fechada hz620 | 1B aberto orla/prédios hz900
//            2A roxo hz760 varinha dir | 2B teal claro hz480 flor gigante
function eraPraia() {
  const deriva = Math.sin(TT * 0.45) * 14;
  if (TT < 3.74) {
    if (TT < 1.87) {
      praia('pr1a', deriva, '#16204a', '#1f7a94', { hz: 620, lua: [905, 320, 54] });
      fogos(950, 545, 58, '#f28bb4', 0.55);
      const salto = Math.abs(Math.sin(TT * 2.9));
      const hipY = 1062 - salto * 75;
      contato(430, hipY + 196 * 1.15, 1300, salto, 195, 'c1a');
      pessoa(430, hipY, 1.15, 'pula', 'p1a');
    } else {
      // plano aberto: prédios da orla à esquerda, sujeito pequeno à direita
      praia('pr1b', deriva, '#0e3a42', '#123f52',
        { hz: 900, semLua: true, predios: 'esq', predioCor: '#081826',
          ondas: ['#1c6f8a', '#2799b3', '#35a3b8'] });
      fogos(945, 295, 68, '#f6cf55', 0.1);
      const salto = Math.abs(Math.sin(TT * 2.9 + 0.7));
      const hipY = 1085 - salto * 60;
      contato(745, hipY + 196 * 0.82, 1285, salto, 150, 'c1b');
      pessoa(745, hipY, 0.82, 'pula', 'p1b');
      flor(520 + deriva, 1245 + balanca(3) * 12, 62, 'flor1b');
    }
    if (TT >= 0.45) {
      const pop = popS(0.45);
      ctx.save(); ctx.translate(512, 452); ctx.scale(pop, pop);
      handText('7 ONDINHAS?!', -252, 50, 104, PAL.yellow, { key: 'gancho' });
      ctx.restore();
    }
    frente('#12303f', 1); faixa('PULA A PRIMEIRA ONDA!', '#2e8fa3', 0);
    yearTag('virada do ano'); badge(1);
  } else if (TT < 5.91) {
    // plano lateral: sujeito pequeno à esquerda, varinha grande à direita
    praia('pr2a', deriva, '#3b2a63', '#1b6a7d',
      { hz: 760, lua: [905, 330, 50], ondas: ['#27879b', '#2f97ad', '#37aabd'] });
    fogos(950, 545, 55, '#7fe0d4', 0.3);
    const salto = Math.abs(Math.sin(TT * 2.9 + 1));
    const hipY = 1085 - salto * 55;
    contato(285, hipY + 196 * 0.92, 1280, salto, 160, 'c2a');
    pessoa(285, hipY, 0.92, 'pula', 'p2a');
    ink([[655, 1010], [865, 690]], { w: 15, color: '#8a5a3b', amt: 0.25, key: 'varinha' });
    sparkle(888, 662, 52);
    ink([[712, 612], [946, 812]], { w: 16, color: 'rgba(232,84,84,0.95)', amt: 0.2, key: 'xis1' });
    ink([[946, 612], [712, 812]], { w: 16, color: 'rgba(232,84,84,0.95)', amt: 0.2, key: 'xis2' });
    flor(790, 1150 + balanca(3) * 12, 80, 'flor2a');
    frente('#241a45', 2); faixa('NÃO É MÁGICA: É TRADIÇÃO', '#e8a13a', 3.74);
    yearTag('tradição bonita'); badge(2);
  } else {
    // inversão: céu teal CLARO, mar escuro, flor gigante em 1º plano
    praia('pr2b', deriva, '#7fc9bd', '#123f52',
      { hz: 480, semLua: true, semEstrelas: true, disco: [905, 330, 78, '#f7e3b8'],
        ondas: ['#1c6f8a', '#2799b3', '#35a3b8'] });
    const salto = Math.abs(Math.sin(TT * 2.9 + 1.6));
    const hipY = 1085 - salto * 55;
    contato(720, hipY + 196, 1300, salto, 175, 'c2b');
    pessoa(720, hipY, 1.0, 'pula', 'p2b');
    ink([[560, 1010], [320, 650]], { w: 16, color: '#8a5a3b', amt: 0.25, key: 'varinhaB' });
    sparkle(300, 622, 54, '#e8a13a');
    ink([[345, 690], [545, 890]], { w: 16, color: 'rgba(232,84,84,0.95)', amt: 0.2, key: 'xis1b' });
    ink([[545, 690], [345, 890]], { w: 16, color: 'rgba(232,84,84,0.95)', amt: 0.2, key: 'xis2b' });
    flor(185 + deriva, 1180 + balanca(3) * 12, 175, 'flor2b');
    if (TT >= 6.2) tag('é tradição!', 700, 430, 58, { rot: -0.02 });
    frente('#0e3a42', 2); faixa('NÃO É MÁGICA: É TRADIÇÃO', '#e8a13a', 3.74);
    yearTag('tradição bonita'); badge(2);
  }
}
// ERA 2: Iemanjá (8.083–12.579) + pedidos (12.579–16.656)
// Subplanos: 3A noite hz820 flores | 3B rosa hz520 flor/vela gigantes
//            4A teal escuro hz560 close rosto | 4B laranja hz980 sol grande
function eraTradicao() {
  const deriva = Math.sin(TT * 0.4) * 12;
  if (TT < 12.579) {
    if (TT < 10.33) {
      praia('tr3a', deriva, '#16305e', '#1f7a94', { hz: 820, lua: [905, 310, 54] });
      fogos(950, 545, 55, '#f28bb4', 0.2);
      flor(190 + deriva, 1250 + balanca(2.6) * 14, 95, 'flor3a');
      flor(865 - deriva, 1210 + balanca(3.1, 2) * 14, 85, 'flor3b');
      flor(650 + deriva, 1340 + balanca(2.8, 4) * 12, 68, 'flor3c');
      vela(105, 1426, 96, 'vela3a'); vela(975, 1426, 96, 'vela3b');
      const hipY = 1015 + balanca(2.2) * 8;
      contato(470, hipY + 222 * 0.78, 1202, 0.08, 150, 'c3a');
      pessoa(470, hipY, 0.78, 'reverencia', 'p3a');
      if (TT >= 9.6) tag('rainha do mar', 705, 480, 56, { rot: -0.02 });
    } else {
      // detalhe enorme: flor gigante à direita, vela gigante à esquerda
      praia('tr3b', deriva, '#e88bb0', '#4a3a7a',
        { hz: 520, semLua: true, semEstrelas: true, disco: [880, 340, 72, '#fbf6ea'],
          ondas: ['#5e4a94', '#6a55a8', '#7a63ba'] });
      flor(835 - deriva, 1050 + balanca(2.6) * 14, 210, 'flor3g');
      vela(150, 1330, 360, 'vela3g');
      flor(560 + deriva, 1300 + balanca(3.1, 2) * 12, 70, 'flor3h');
      const hipY = 1015 + balanca(2.2) * 8;
      contato(430, hipY + 222 * 0.7, 1185, 0.08, 135, 'c3b');
      pessoa(430, hipY, 0.7, 'reverencia', 'p3b');
      tag('rainha do mar', 470, 450, 56, { rot: -0.02 });
    }
    frente('#12303f', 3); faixa('HOMENAGEM A IEMANJÁ', '#2e8fa3', 8.083);
    yearTag('flores no mar'); badge(3);
  } else if (TT < 14.62) {
    // close no rosto/tronco à esquerda, pedidos subindo à direita
    praia('tr4a', deriva, '#0e3a42', '#23809c',
      { hz: 560, lua: [905, 330, 46], ondas: ['#2f97ad', '#37aabd', '#45c2d4'] });
    pessoa(400, 1245 + balanca(2.4) * 8, 1.5, 'pedidos', 'p4a');
    for (let i = 0; i < 5; i++) {
      const k = mod(TT * 0.32 + i * 0.2, 1);
      const px = 690 + (i % 3) * 105 + Math.sin(k * 9 + i) * 24, py = 1080 - k * 460;
      if (i % 2) coracao(px, py, 40 - k * 10, 'pedido' + i, '#f28bb4');
      else sparkle(px, py, 34 - k * 8);
    }
    coracao(845, 880 + balanca(3.6) * 12, 66, 'pedidoGrande', '#f28bb4');
    flor(905 + deriva, 1290 + balanca(3) * 12, 62, 'flor4a');
    if (TT >= 14.2) tag('um pedido...', 765, 495, 56, { rot: -0.02 });
    frente('#0a2c33', 4); faixa('UM PEDIDO POR ONDA', '#e8a13a', 12.579);
    yearTag('pedir e agradecer'); badge(4);
  } else {
    // amanhecer laranja dominando o quadro, sujeito à direita
    praia('tr4b', deriva, '#f09a56', '#0e3a42',
      { hz: 980, semLua: true, semEstrelas: true, disco: [215, 855, 150, '#f7c489'],
        ondas: ['#1c6f8a', '#2799b3', '#35a3b8'] });
    pessoa(680, 1245 + balanca(2.4) * 8, 1.45, 'pedidos', 'p4b');
    for (let i = 0; i < 5; i++) {
      const k = mod(TT * 0.32 + i * 0.2 + 0.1, 1);
      const px = 170 + (i % 3) * 100 + Math.sin(k * 9 + i) * 24, py = 760 - k * 300;
      if (i % 2) coracao(px, py, 38 - k * 10, 'pedidoB' + i, '#c94a6a');
      else sparkle(px, py, 32 - k * 8, '#fff8ea');
    }
    coracao(300, 620 + balanca(3.6) * 12, 62, 'pedidoGrandeB', '#c94a6a');
    flor(150 - deriva, 1260 + balanca(3) * 12, 78, 'flor4b');
    tag('um pedido...', 350, 450, 56, { rot: -0.02 });
    frente('#7a3a1e', 4); faixa('UM PEDIDO POR ONDA', '#e8a13a', 12.579);
    yearTag('pedir e agradecer'); badge(4);
  }
}
// ERA 3: frio (16.656–21.571) + equilíbrio (21.571–25.648)
// Subplanos: 5A noite hz600 coração esq | 5B verde-mar hz420 close pés
//            6A roxo hz800 pulo centro | 6B rosa claro hz640 prédios esq
function eraCorpo() {
  const deriva = Math.sin(TT * 0.4) * 12;
  if (TT < 21.571) {
    if (TT < 19.11) {
      // sujeito grande à direita, termômetro/coração grandes à esquerda
      praia('co5a', deriva, '#14324e', '#1c6f8a',
        { hz: 600, lua: [915, 320, 48], ondas: ['#1f7a94', '#2799b3', '#35a3b8'] });
      const hipY = 1030 + balanca(9) * 6;
      contato(600, hipY + 204 * 1.35, 1318, 0.05, 215, 'c5a');
      pessoa(600, hipY, 1.35, 'frio', 'p5a');
      const pulso = 1 + Math.abs(Math.sin(TT * 7.5)) * 0.22;
      ctx.save(); ctx.translate(325, 750); ctx.scale(pulso, pulso);
      coracao(0, 0, 78, 'coracao5a', '#e85454');
      ctx.restore();
      ink([[205, 750], [252, 750], [272, 700], [300, 800], [320, 750], [445, 750]],
          { w: 8, color: '#fff8ea', amt: 0.25, key: 'batimento' });
      cut(rect(118, 905, 66, 300, 9), '#fff8ea', { key: 'termometroA' });
      cut(rect(133, 1060, 36, 130, 7), '#35a3b8', { key: 'termoAzulA', sb: 2 });
      cut(ellipsePts(151, 1232, 56, 56, 0, 24), '#35a3b8', { key: 'termoBolaA', sb: 3 });
      for (let i = 0; i < 6; i++) dot(430 + i * 72, 1245 + (i % 2) * 64 + balanca(8, i) * 10, 10, '#cfeef5');
      if (TT >= 18.4) tag('que frio!', 745, 450, 58, { rot: -0.02 });
    } else {
      // close nos pés/espuma: sujeito enorme, termômetro gigante à esquerda
      praia('co5b', deriva, '#1f7a5e', '#45b8c9',
        { hz: 420, semLua: true, semEstrelas: true, disco: [905, 330, 66, '#f7e3b8'],
          ondas: ['#35a3b8', '#45c2d4', '#7fe0d4'] });
      const hipY = 1020 + balanca(9) * 6;
      contato(470, hipY + 204 * 1.6, 1362, 0.05, 260, 'c5b');
      pessoa(470, hipY, 1.6, 'frio', 'p5b');
      cut(rect(96, 700, 88, 400, 12), '#fff8ea', { key: 'termometroB' });
      cut(rect(116, 900, 48, 175, 9), '#1c6f8a', { key: 'termoAzulB', sb: 2 });
      cut(ellipsePts(140, 1135, 74, 74, 0, 26), '#1c6f8a', { key: 'termoBolaB', sb: 3 });
      const pulso = 1 + Math.abs(Math.sin(TT * 7.5)) * 0.22;
      ctx.save(); ctx.translate(855, 760); ctx.scale(pulso, pulso);
      coracao(0, 0, 70, 'coracao5b', '#e85454');
      ctx.restore();
      for (let i = 0; i < 8; i++) dot(240 + i * 82, 1290 + (i % 2) * 56 + balanca(8, i) * 10, 11, '#ffffff');
      tag('que frio!', 820, 400, 58, { rot: -0.02 });
    }
    frente('#12303f', 5); faixa('ÁGUA FRIA NOS PÉS!', '#35a3b8', 16.656);
    yearTag('corpo sente'); badge(5);
  } else if (TT < 23.61) {
    // plano aberto: pulo alto pequeno no centro, céu roxo, gotas
    praia('co6a', deriva, '#2b2a5e', '#22748f',
      { hz: 800, lua: [915, 305, 44], ondas: ['#27879b', '#35a3b8', '#45c2d4'] });
    fogos(950, 545, 55, '#f28bb4', 0.6);
    const salto = Math.abs(Math.sin(TT * 2.6 + 0.6));
    const hipY = 1080 - salto * 150;
    contato(520, hipY + 228 * 0.88, 1295, salto, 175, 'c6a');
    pessoa(520, hipY, 0.88, 'equilibrio', 'p6a');
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * TAU + TT * 0.7;
      dot(520 + Math.cos(a) * (205 + (i % 3) * 36), 880 + Math.sin(a) * 240, 8 + (i % 3) * 3, '#cfeef5');
    }
    cut(ellipsePts(235, 735 + balanca(3.2) * 14, 54, 70, 0, 24), '#35a3b8', { key: 'gotaGrandeA', sb: 3 });
    cut(ellipsePts(217, 707 + balanca(3.2) * 14, 16, 24, -0.4, 16), '#cfeef5', { key: 'gotaBrilhoA', sb: 2, shadow: false });
    if (TT >= 23.4) tag('todo molhado!', 715, 475, 56, { rot: 0.02 });
    frente('#1e1c45', 6); faixa('EQUILÍBRIO E MOLHADO!', '#2e8fa3', 21.571);
    yearTag('pula e equilibra'); badge(6);
  } else {
    // amanhecer rosa claro, prédios escuros à esquerda, sujeito à direita
    praia('co6b', deriva, '#f6c6d4', '#2a9d7a',
      { hz: 640, semLua: true, semEstrelas: true, disco: [760, 360, 110, '#f7e3b8'],
        predios: 'esq', predioCor: '#3a2a4a',
        ondas: ['#35b58c', '#45c49c', '#7fe0c4'] });
    const salto = Math.abs(Math.sin(TT * 2.6 + 1.2));
    const hipY = 1080 - salto * 130;
    contato(700, hipY + 228 * 0.95, 1305, salto, 185, 'c6b');
    pessoa(700, hipY, 0.95, 'equilibrio', 'p6b');
    for (let i = 0; i < 10; i++) {
      const a = i / 10 * TAU + TT * 0.7;
      dot(700 + Math.cos(a) * (200 + (i % 3) * 34), 880 + Math.sin(a) * 230, 8 + (i % 3) * 3, '#ffffff');
    }
    cut(ellipsePts(905, 820 + balanca(3.2) * 14, 50, 66, 0, 24), '#1c6f8a', { key: 'gotaGrandeB', sb: 3 });
    tag('todo molhado!', 430, 450, 56, { rot: 0.02 });
    frente('#5e3a4a', 6); faixa('EQUILÍBRIO E MOLHADO!', '#2e8fa3', 21.571);
    yearTag('pula e equilibra'); badge(6);
  }
}
// ERA 4: passo (25.648–29.649) + voto (29.649–34.324)
// Subplanos: 7A laranja hz720 sol dir | 7B teal claro hz460 pegadas/flor
//            8A noite hz640 voto centro | 8B roxo hz520 flor gigante esq
function eraFecho() {
  const deriva = Math.sin(TT * 0.45) * 14;
  if (TT < 29.649) {
    if (TT < 27.65) {
      praia('fe7a', deriva, '#f7b267', '#1f7a94',
        { hz: 720, semLua: true, semEstrelas: true, disco: [890, 700, 130, '#f7e3b8'],
          ondas: ['#2799b3', '#35a3b8', '#45c2d4'] });
      for (let i = 0; i < 5; i++) {
        const px = 150 + i * 108, py = 1370 - i * 34 + (i % 2) * 22;
        cut(ellipsePts(px, py, 40, 19, 0.35, 18), 'rgba(255,248,234,0.55)', { key: 'pegadaA' + i, sb: 2, shadow: false });
      }
      const passo = Math.sin(TT * 3.4);
      const hipY = 1065 - Math.abs(passo) * 30;
      contato(650, hipY + 206 * 1.05, 1295, Math.abs(passo) * 0.5, 180, 'c7a');
      pessoa(650, hipY, 1.05, 'passo', 'p7a');
      flor(185 + deriva, 1135 + balanca(3) * 12, 68, 'flor7a');
      if (TT >= 27.2) tag('um passo de cada vez', 545, 470, 50, { rot: -0.02 });
    } else {
      // pegadas gigantes em diagonal + flor gigante à direita
      praia('fe7b', deriva, '#7fc9bd', '#123f52',
        { hz: 460, semLua: true, semEstrelas: true, disco: [905, 330, 70, '#f7e3b8'],
          ondas: ['#1c6f8a', '#2799b3', '#35a3b8'] });
      [[250, 1330, 105, 46], [430, 1260, 92, 40], [610, 1200, 80, 35], [770, 1145, 68, 30]].forEach((p, i) =>
        cut(ellipsePts(p[0], p[1], p[2], p[3], 0.35, 22), 'rgba(255,248,234,0.8)', { key: 'pegadaB' + i, sb: 2, shadow: false }));
      const passo = Math.sin(TT * 3.4 + 0.8);
      const hipY = 1065 - Math.abs(passo) * 30;
      contato(330, hipY + 206 * 1.1, 1300, Math.abs(passo) * 0.5, 190, 'c7b');
      pessoa(330, hipY, 1.1, 'passo', 'p7b');
      flor(850 - deriva, 1080 + balanca(3) * 12, 170, 'flor7b');
      tag('um passo de cada vez', 540, 450, 50, { rot: -0.02 });
    }
    frente('#7a4a1e', 7); faixa('UM PASSO DE CADA VEZ', '#e8a13a', 25.648);
    yearTag('ano novo, passo novo'); badge(7);
  } else if (TT < 31.99) {
    // close de celebração: sujeito grande, voto no céu livre, fogos nos cantos
    praia('fe8a', deriva, '#1d2a52', '#1f6f8b', { hz: 640, lua: [915, 315, 50] });
    fogos(945, 295, 62, '#f6cf55', 0.35); fogos(90, 790, 48, '#f28bb4', 0.75);
    const salto = Math.abs(Math.sin(TT * 3.1));
    const hipY = 1090 - salto * 70;
    contato(470, hipY + 218 * 1.32, 1392, salto, 220, 'c8a');
    pessoa(470, hipY, 1.32, 'voto', 'p8a');
    flor(205 + deriva, 1210 + balanca(3) * 12, 60, 'flor8a');
    flor(800 - deriva, 1190 + balanca(3.4, 2) * 12, 54, 'flor8b');
    if (TT >= 31.4) {
      const pop = popS(31.4);
      ctx.save(); ctx.translate(522, 452); ctx.scale(pop, pop);
      handText('PULA ou FICA?', -262, 50, 104, PAL.yellow, { key: 'votoTxt' });
      ctx.restore();
    }
    frente('#16283f', 8); faixa('PULA ou FICA?', '#e8a13a', 29.649);
    yearTag('comenta aí'); badge(7);
  } else {
    // fecho roxo: flor gigante à esquerda, sujeito à direita, voto livre
    praia('fe8b', deriva, '#6a4a9e', '#123f52',
      { hz: 520, semLua: true, disco: [905, 330, 68, '#fbf6ea'],
        ondas: ['#1c6f8a', '#2799b3', '#35a3b8'] });
    fogos(950, 560, 52, '#f6cf55', 0.15);
    flor(190 + deriva, 1120 + balanca(3) * 12, 185, 'flor8g');
    const salto = Math.abs(Math.sin(TT * 3.1 + 0.9));
    const hipY = 1090 - salto * 65;
    contato(655, hipY + 218 * 1.18, 1365, salto, 205, 'c8b');
    pessoa(655, hipY, 1.18, 'voto', 'p8b');
    const pop = popS(31.4);
    ctx.save(); ctx.translate(522, 452); ctx.scale(pop, pop);
    handText('PULA ou FICA?', -262, 50, 104, PAL.yellow, { key: 'votoTxtB' });
    ctx.restore();
    frente('#2a1a45', 8); faixa('PULA ou FICA?', '#e8a13a', 29.649);
    yearTag('comenta aí'); badge(7);
  }
}
