// Nick RPG Ep.1 v9 — ajuste de atuação e contato — recorte 2D articulado estilo Gabriel (mecanica, sem copiar) no motor ORIGINAL toon-pov (haiderfarooq3, MIT).
// Correcao QA v5: Nick NUNCA inteiro — so maos POV do motor (kind:'hands',
// grips presos nos props) em primeiro plano. Mira de frente pra camera,
// slime no chao da ponte com sombra/contato vindo pra camera, golpe de
// espada com contato visivel, pocao grande nas maos, legenda y=0.79.
// Identidade NZ: paleta teal/roxo/dourado, Mira curandeira LV5, HUD proprio
// CLASSE:??? / HP / XP / inventario. Nada copiado do teste 1890.
const { scenes, core } = TOON;
const { paint, flat, ellipse, circle, rrect, rect, poly, capsule, line, glow, vgrad, text, RNG, lerp, span, rgba } = core;


// ---------- cenarios NZ pintados em camadas ----------
function sky(c, top, mid, bot) { vgrad(c, -340, -360, 680, 720, [top, mid, bot]); }
function sun(c, x, y, r, col) { glow(c, x, y, r * 2.6, col, 0.55); paint(c, circle(x, y, r), { fill: '#fff3c4', ink: 0.2, gloss: 0.6 }); }
function hills(c, colA, colB) {
  paint(c, ellipse(-150, 78, 230, 95), { fill: colA, ink: 0.25, shade: 0.25 });
  paint(c, ellipse(170, 88, 240, 105), { fill: colB, ink: 0.25, shade: 0.3 });
}
function tree(c, x, y, s, col) {
  paint(c, capsule(x, y, x + 3 * s, y - 34 * s, 4.5 * s, 3 * s), { fill: '#5a3d24', ink: 0.5, shade: 0.35 });
  paint(c, circle(x, y - 52 * s, 24 * s), { fill: col, ink: 0.45, shade: 0.3, gloss: 0.3 });
  paint(c, circle(x - 17 * s, y - 38 * s, 16 * s), { fill: col, ink: 0.45, shade: 0.35 });
  paint(c, circle(x + 17 * s, y - 40 * s, 17 * s), { fill: col, ink: 0.45, shade: 0.25 });
}
function house(c, x, y, w, h, wall, roof, lit, t) {
  paint(c, ellipse(x, y + 3, w * 0.62, 6), { fill: 'rgba(20,16,30,0.35)', ink: 0 });
  paint(c, rrect(x - w / 2, y - h, w, h, 3), { fill: wall, ink: 0.55, shade: 0.3 });
  paint(c, poly([[x - w * 0.62, y - h], [x, y - h - w * 0.42], [x + w * 0.62, y - h]]), { fill: roof, ink: 0.55, shade: 0.35 });
  paint(c, rrect(x - 6, y - 24, 12, 24, 5), { fill: '#4a3220', ink: 0.55, shade: 0.3 });
  const flick = lit ? 0.85 + Math.sin(t * 7 + x) * 0.15 : 0.25;
  for (const wx of [x - w * 0.3, x + w * 0.3]) {
    if (lit) glow(c, wx, y - h * 0.62, 15, '#ffd98a', 0.35 * flick);
    paint(c, rrect(wx - 6, y - h * 0.62 - 7, 12, 14, 2), { fill: lit ? '#ffe2a8' : '#2a3444', ink: 0.55, gloss: 0.5 });
    line(c, [[wx, y - h * 0.62 - 7], [wx, y - h * 0.62 + 7]], { color: '#4a3220', width: 1.4 });
  }
}
function ground(c, col, y = 58) {
  paint(c, rect(-340, y, 680, 320), { fill: col, ink: 0, shade: 0.25 });
  const R = RNG('grass', 11);
  for (let i = 0; i < 60; i++) {
    const gx = R.r(-130, 130), gy = y + R.r(4, 90);
    line(c, [[gx, gy], [gx + R.r(-3, 3), gy - R.r(5, 11)]], { color: 'rgba(20,80,50,0.55)', width: 1.5 });
  }
}
function bridgeBg(c, t, dusk) {
  sky(c, dusk ? '#2a1a4e' : '#7ec8e8', dusk ? '#7b3a6e' : '#bfe8f2', dusk ? '#e88a5a' : '#f7e8b8');
  sun(c, 92, -118, 20, dusk ? '#ff9a5a' : '#ffd98a');
  hills(c, dusk ? '#2e4a3e' : '#4a9e6e', dusk ? '#243e34' : '#3a8a5e');
  house(c, -96, 34, 52, 44, '#f2e2c4', '#8a4a3a', true, t);
  house(c, 104, 30, 46, 40, '#e8d8f2', '#5a3a7a', true, t);
  tree(c, -128, 52, 1.1, dusk ? '#1e4a3a' : '#2e7a4a');
  tree(c, 132, 56, 1.25, dusk ? '#1e4a3a' : '#2e7a4a');
  // rio sob a ponte
  paint(c, rect(-340, 74, 680, 300), { fill: dusk ? '#1d3a6e' : '#2a7ac4', ink: 0, shade: 0.3 });
  for (let i = 0; i < 14; i++) {
    const wx = -140 + i * 21 + Math.sin(t * 2 + i * 1.7) * 4;
    line(c, [[wx, 92 + (i % 4) * 17], [wx + 13, 92 + (i % 4) * 17]], { color: 'rgba(200,240,255,0.65)', width: 2 });
  }
  // tabuas da ponte em perspectiva, chao onde o slime pisa
  for (let i = 0; i < 7; i++) {
    const py = 40 + i * 9, pw = 66 + i * 15;
    paint(c, rrect(-pw, py, pw * 2, 8, 2), { fill: i % 2 ? '#8a6238' : '#9a6e40', ink: 0.5, shade: 0.3 });
  }
  for (const sx of [-1, 1]) { // corrimão com postes
    line(c, [[sx * 62, 16], [sx * 118, 66]], { color: '#6a4a2a', width: 4 });
    for (let i = 0; i < 4; i++) {
      const px = sx * (66 + i * 17), py = 22 + i * 14;
      paint(c, rrect(px - 3, py - 16, 6, 22, 2), { fill: '#7a5636', ink: 0.5, shade: 0.3 });
    }
  }
}
function villageBg(c, t, smoke) {
  sky(c, '#8ad0f0', '#c8ecf6', '#f7e8b8'); sun(c, -98, -122, 19, '#ffd98a');
  hills(c, '#57b874', '#3f9e5e');
  house(c, -88, 44, 62, 54, '#f2e2c4', '#a84a3a', true, t);
  house(c, 6, 36, 54, 48, '#f6e8d8', '#7b2ff7', true, t);
  house(c, 94, 46, 58, 50, '#e2f2e8', '#0f766e', true, t);
  tree(c, -138, 58, 1.2, '#2e7a4a'); tree(c, 140, 60, 1.1, '#2e7a4a');
  ground(c, '#4a9e5e', 52);
  paint(c, poly([[-26, 52], [26, 52], [58, 190], [-58, 190]]), { fill: '#d9c49a', ink: 0.3, shade: 0.2 });
  if (smoke) for (let i = 0; i < 9; i++) {
    const ph = (t * 0.22 + i * 0.13) % 1;
    flat(c, circle(-88 + Math.sin(ph * 6 + i) * 9, -34 - ph * 74, 7 + ph * 13), { fill: rgba('#5a5a6e', 0.5 - ph * 0.4) });
  }
}
function clearingBg(c, t) {
  sky(c, '#6ec4e8', '#b8e8d8', '#f2e8a8'); sun(c, 86, -126, 21, '#ffd98a');
  hills(c, '#4a9e6e', '#357a52');
  tree(c, -112, 62, 1.5, '#256e42'); tree(c, 118, 66, 1.4, '#256e42');
  tree(c, -66, 48, 0.9, '#2e7a4a'); tree(c, 70, 44, 0.85, '#2e7a4a');
  ground(c, '#57b874', 54);
  const R = RNG('flowers', 4);
  for (let i = 0; i < 26; i++) flat(c, circle(R.r(-120, 120), 62 + R.r(0, 80), 2.2), { fill: ['#ffd98a', '#f2a8c8', '#ffffff'][i % 3] });
}
function shopBg(c, t) {
  vgrad(c, -340, -360, 680, 720, ['#3a2a1e', '#5a4230', '#7a5a3e']);
  for (const sy of [-96, -38]) {
    paint(c, rrect(-150, sy + 30, 300, 7, 2), { fill: '#4a3220', ink: 0.55, shade: 0.35 });
    const R = RNG('shop' + sy, 6);
    for (let i = 0; i < 9; i++) {
      const fx = -132 + i * 33 + R.r(-4, 4);
      paint(c, ellipse(fx, sy + 18, 9, 12), { fill: ['#22d3ee', '#a855f7', '#34d399', '#f59e0b'][i % 4], ink: 0.5, shade: 0.25, gloss: 0.65 });
      paint(c, rrect(fx - 3, sy, 6, 8, 1), { fill: '#7a5636', ink: 0.5 });
    }
  }
  glow(c, 0, -120, 150, '#ffd98a', 0.35 + Math.sin(t * 5) * 0.04);
  paint(c, rect(-340, 66, 680, 300), { fill: '#4a3220', ink: 0, shade: 0.3 });
  paint(c, rrect(-170, 44, 340, 26, 4), { fill: '#8a6238', ink: 0.55, shade: 0.3 }); // balcao
}
function studioBg(c, t, a, b) {
  vgrad(c, -340, -360, 680, 720, [a, b, a]);
  const R = RNG('bokeh', 9);
  for (let i = 0; i < 26; i++) {
    const tw = 0.3 + 0.5 * Math.abs(Math.sin(t * 1.6 + i * 2.1));
    flat(c, circle(R.r(-150, 150), R.r(-190, 130), R.r(2, 7)), { fill: rgba('#c084fc', tw * 0.5) });
  }
}

// ---------- Mira NZ: curandeira LV5 de frente pra camera ----------
function mira(c, x, groundY, s, t, expr, wave) {
  const bob = Math.sin(t * 2.2) * 1.6 * s;
  flat(c, ellipse(x, groundY + 3, 30 * s, 6 * s), { fill: 'rgba(15,20,25,0.4)' });
  c.save(); c.translate(x, groundY); // sombra de contato
  // botas + pernas presas ao vestido
  for (const sx of [-1, 1]) {
    paint(c, capsule(sx * 9 * s, -26 * s, sx * 10 * s, -4 * s, 5.5 * s, 4.5 * s), { fill: '#312e5f', ink: 0.5, shade: 0.3 });
    paint(c, rrect(sx * 10 * s - 7 * s, -7 * s, 15 * s, 7 * s, 3 * s), { fill: '#4a3220', ink: 0.55, shade: 0.3 });
  }
  // vestido teal com barra dourada
  paint(c, poly([[-13 * s, -78 * s], [13 * s, -78 * s], [24 * s, -22 * s], [-24 * s, -22 * s]]), { fill: '#0f766e', ink: 0.55, shade: 0.3 });
  flat(c, rect(-23 * s, -27 * s, 46 * s, 4.5 * s), { fill: '#f59e0b' });
  paint(c, rrect(-14 * s, -62 * s, 28 * s, 7 * s, 2 * s), { fill: '#f59e0b', ink: 0.5, shade: 0.3 }); // cinto
  // emblema de curandeira no peito
  flat(c, rect(-2.2 * s, -76 * s, 4.4 * s, 13 * s), { fill: '#ffffff' });
  flat(c, rect(-6.5 * s, -71.5 * s, 13 * s, 4.4 * s), { fill: '#ffffff' });
  // braco esquerdo apontando/baixo, direito acenando (ombro dentro do tronco)
  const waveA = wave ? Math.sin(t * 6) * 0.35 : 0;
  paint(c, capsule(-12 * s, -74 * s, -27 * s, -46 * s, 5.5 * s, 4.2 * s), { fill: '#0f766e', ink: 0.5, shade: 0.35 });
  paint(c, circle(-28 * s, -43 * s, 5 * s), { fill: '#e8b088', ink: 0.5, shade: 0.25 });
  const hx = (30 + Math.sin(waveA) * 12) * s, hy = (wave ? -102 : -48) * s;
  const ex = 25 * s, ey = (wave ? -75 : -58) * s;
  paint(c, capsule(12 * s, -74 * s, ex, ey, 5.5 * s, 4.7 * s), { fill: '#0f766e', ink: 0.5, shade: 0.3 });
  paint(c, capsule(ex, ey, hx, hy, 4.8 * s, 4.2 * s), { fill: '#0f766e', ink: 0.5, shade: 0.3 });
  paint(c, circle(hx, hy - 3 * s, 5.4 * s), { fill: '#e8b088', ink: 0.5, shade: 0.25 });
  // cabeca: pele, rabo de cavalo castanho, olhos grandes de frente
  paint(c, capsule(13 * s, -104 * s, 24 * s, -66 * s, 6 * s, 4 * s), { fill: '#6a3d1e', ink: 0.5, shade: 0.35 });
  paint(c, circle(0, -96 * s + bob * 0.25, 17 * s), { fill: '#f2c096', ink: 0.55, shade: 0.22, gloss: 0.3 });
  paint(c, ellipse(0, -108 * s, 17.5 * s, 10 * s), { fill: '#7a4a24', ink: 0.5, shade: 0.3 });
  flat(c, circle(14 * s, -106 * s, 4.5 * s), { fill: '#f59e0b' }); // presilha
  for (const sx of [-1, 1]) {
    paint(c, ellipse(sx * 6.5 * s, -96 * s, 3.1 * s, expr === 'shock' ? 4.4 * s : 3.8 * s), { fill: '#241812', ink: 0.3 });
    flat(c, circle(sx * 6.5 * s + 1 * s, -97.5 * s, 1.1 * s), { fill: '#ffffff' });
    line(c, [[sx * 3.5 * s, -103 * s], [sx * 9.5 * s, (expr === 'worried' ? -101 : -104) * s]], { color: '#4a2c14', width: 1.6 * s });
    flat(c, ellipse(sx * 11 * s, -89 * s, 3.6 * s, 2.2 * s), { fill: 'rgba(242,140,140,0.55)' });
  }
  if (expr === 'shock') paint(c, ellipse(0, -85 * s, 3.4 * s, 4.4 * s), { fill: '#7a2e2e', ink: 0.4 });
  else if (expr === 'grin') line(c, [[-5 * s, -86 * s], [0, -82.5 * s], [5 * s, -86 * s]], { color: '#7a2e2e', width: 1.9 * s });
  else line(c, [[-4 * s, -84 * s], [4 * s, -84 * s]], { color: '#7a2e2e', width: 1.8 * s });
  c.restore();
}

// ---------- slime no chao, vindo pra camera ----------
function slime(c, x, groundY, s, t, hitAt) {
  if (hitAt != null && t > hitAt + 0.6) return; // derrotado: some apos o splash
  const hit = hitAt != null && t > hitAt ? Math.min((t - hitAt) / 0.16, 1) : 0;
  const hop = Math.abs(Math.sin(t * 4.6));
  const rx = 27 * s * (1 - hop * 0.1) * (1 + hit * 0.85);
  const ry = 21 * s * (1 + hop * 0.12) * (1 - hit * 0.8);
  const cy = groundY - ry - hop * 3 * s * (1 - hit);
  flat(c, ellipse(x, groundY + 3, rx * (1 - hop * 0.25), 5.5 * s), { fill: 'rgba(15,25,20,0.45)' }); // sombra no chao
  glow(c, x, cy, rx * 1.5, '#34d399', 0.3 * (1 - hit));
  paint(c, ellipse(x, cy, rx, ry), { fill: '#34d399', ink: 0.6, shade: 0.22, gloss: 0.65 });
  for(const sx of[-1,1])paint(c,ellipse(x+sx*rx*0.42,cy-ry*0.48,rx*0.14,ry*0.16),{fill:'rgba(220,255,235,0.7)',ink:0.12,gloss:0.7});
  for (const sx of [-1, 1]) {
    paint(c, ellipse(x + sx * rx * 0.36, cy - ry * 0.08, 3.6 * s, 5.4 * s * (1 - hit * 0.55)), { fill: '#052e22', ink: 0.3 });
    flat(c, circle(x + sx * rx * 0.36 + 1.2 * s, cy - ry * 0.24, 1.2 * s), { fill: '#ffffff' });
  }
  paint(c, ellipse(x, cy + ry * 0.38, 5 * s, 3.2 * s), { fill: '#065f46', ink: 0.35 });
  if (hit > 0) for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    paint(c, circle(x + Math.cos(a) * (rx + hit * 26 * s), cy + Math.sin(a) * 12 * s - hit * 20 * s, 3.4 * s), { fill: '#6ee7b7', ink: 0.25, gloss: 0.6 });
  }
}


// ---------- figurantes dessaturados repetidos (assinatura figura/fundo) ----------
function crowd(c,t,y,n,col){
  for(let row=0;row<2;row++)for(let i=0;i<n;i++){
    const x=-76+i*(152/Math.max(n-1,1))+(row?10:0), bob=Math.sin(t*2.6+i*1.3+row)*2, s=(row?0.92:0.72)+((i%3)*0.06), yy=y+row*20;
    flat(c,ellipse(x,yy+2,19*s,4.5*s),{fill:'rgba(15,20,30,0.4)'});
    paint(c,poly([[x-12*s,yy-46*s+bob],[x+12*s,yy-46*s+bob],[x+15*s,yy+bob],[x-15*s,yy+bob]]),{fill:row?col:'#9aa7b5',ink:0.6,shade:0.35});
    paint(c,circle(x,yy-57*s+bob,12*s),{fill:'#d3d8de',ink:0.6,shade:0.25});
    paint(c,ellipse(x,yy-66*s+bob,12.5*s,6.5*s),{fill:'#6e7a88',ink:0.55,shade:0.3});
    for(const sx of[-1,1])flat(c,circle(x+sx*4.5*s,yy-57*s+bob,1.7*s),{fill:'#2e3642'});
    line(c,[[x-4*s,yy-49*s+bob],[x+4*s,yy-49*s+bob]],{color:'#4a5462',width:1.6*s});
  }
}
// ---------- Nick NZ ficha fixa: recorte articulado, colorido, contorno escuro ----------
// pose: {armR,armL,lean,expr,step} angulos rad a partir do ombro (0=baixo)
function nick(c,x,groundY,s,t,pose){
  const p=Object.assign({armR:0.5,armL:-0.5,lean:0,expr:'shock',step:0},pose||{});
  const bob=Math.sin(t*2.6)*1.8*s*p.step, breathe=Math.sin(t*3.1)*0.8*s;
  flat(c,ellipse(x,groundY+4,34*s,7*s),{fill:'rgba(15,20,25,0.45)'});
  c.save();c.translate(x,groundY+bob);c.rotate(p.lean);
  const stepA=Math.sin(t*5)*p.step;
  for(const sx of[-1,1]){
    const fx=sx*(13+ (sx>0?stepA*7:-stepA*7))*s, fy=(-2-Math.max(0,sx>0?stepA:-stepA)*7)*s;
    paint(c,capsule(sx*8*s,-34*s,fx,fy-5*s,7*s,5.5*s),{fill:'#26355e',ink:0.65,shade:0.35});
    paint(c,rrect(fx-8*s,fy-7*s,17*s,8*s,3*s),{fill:'#4a2c14',ink:0.65,shade:0.3});
  }
  // tunica teal/roxo NZ com textura de faixas, cinto dourado
  paint(c,poly([[-17*s,(-88+breathe)*s],[17*s,(-88+breathe)*s],[21*s,-30*s],[-21*s,-30*s]]),{fill:'#0e7490',ink:0.7,shade:0.3});
  flat(c,rect(-19*s,-52*s,38*s,5*s),{fill:'#7b2ff7'});
  flat(c,rect(-20*s,-36*s,40*s,6*s),{fill:'#f59e0b'});
  paint(c,rrect(-6*s,-37*s,12*s,8*s,2*s),{fill:'#ffd98a',ink:0.6});
  flat(c,poly([[0,-84*s],[7*s,-72*s],[0,-60*s],[-7*s,-72*s]]),{fill:'#e9d5ff'}); // emblema NZ proprio
  // bracos articulados ombro->cotovelo->mao
  function arm(sx,ang){
    const shx=sx*15*s, shy=(-82+breathe)*s;
    const ex=shx+Math.sin(ang)*24*s, ey=shy+Math.cos(ang)*24*s;
    const hx=ex+Math.sin(ang-0.35*sx)*22*s, hy=ey+Math.cos(ang-0.35*sx)*22*s;
    paint(c,capsule(shx,shy,ex,ey,7*s,5.5*s),{fill:'#0e7490',ink:0.65,shade:0.35});
    paint(c,capsule(ex,ey,hx,hy,5.5*s,4.5*s),{fill:'#e8a878',ink:0.6,shade:0.25});
    paint(c,circle(hx,hy,6*s),{fill:'#f2b183',ink:0.6,shade:0.2});
    return [hx,hy];
  }
  const handL=arm(-1,p.armL), handR=arm(1,p.armR);
  // cabeca grande recorte, cabelo castanho espetado, rosto minimo expressivo
  paint(c,circle(0,(-108+breathe)*s,21*s),{fill:'#f2b183',ink:0.7,shade:0.2,gloss:0.3});
  paint(c,poly([[-21*s,(-116+breathe)*s],[-14*s,(-136+breathe)*s],[-4*s,(-122+breathe)*s],[3*s,(-140+breathe)*s],[10*s,(-122+breathe)*s],[20*s,(-132+breathe)*s],[21*s,(-114+breathe)*s],[10*s,(-120+breathe)*s],[-8*s,(-120+breathe)*s]]),{fill:'#3a2412',ink:0.65,shade:0.3});
  const blink=(t%3.4)>3.28?0.15:1;
  for(const sx of[-1,1]){
    paint(c,ellipse(sx*8*s,(-108+breathe)*s,3.4*s,(p.expr==='shock'?5:4.2)*s*blink),{fill:'#1c1208',ink:0.3});
    flat(c,circle(sx*8*s+1.2*s,(-110+breathe)*s,1.3*s),{fill:'#ffffff'});
    line(c,[[sx*4*s,(-117+breathe)*s],[sx*12*s,((p.expr==='worried'?-114:-118)+breathe)*s]],{color:'#3a2412',width:2.2*s});
  }
  if(p.expr==='shock')paint(c,ellipse(0,(-94+breathe)*s,4*s,5.2*s),{fill:'#7a2e2e',ink:0.4});
  else if(p.expr==='grin')line(c,[[-7*s,(-96+breathe)*s],[0,(-91+breathe)*s],[7*s,(-96+breathe)*s]],{color:'#7a2e2e',width:2.4*s});
  else line(c,[[-5*s,(-94+breathe)*s],[5*s,(-94+breathe)*s]],{color:'#7a2e2e',width:2.2*s});
  c.restore();
  const world=([px,py])=>[x+px*Math.cos(p.lean)-py*Math.sin(p.lean),groundY+bob+px*Math.sin(p.lean)+py*Math.cos(p.lean)];
  return {handR:world(handR),handL:world(handL)};
}
// espada com GRIP FECHADO: dedos enrolados sobre o cabo, contato visivel
function swordAt(c,hx,hy,s,ang,t,swing){
  c.save();c.translate(hx,hy);c.rotate(ang);c.translate(0,-20*s); // centro da empunhadura coincide com a mão
  if(swing){c.save();c.globalAlpha=0.45;c.strokeStyle='#ffe2a8';c.lineWidth=8*s;c.beginPath();c.arc(0,0,86*s,-2.4,-1.2);c.stroke();c.restore();}
  paint(c,poly([[-4*s,4*s],[4*s,4*s],[2.6*s,-82*s],[0,-94*s],[-2.6*s,-82*s]]),{fill:'#e8b44a',ink:0.65,shade:0.25,gloss:0.5});
  line(c,[[0,0],[0,-78*s]],{color:'#a8742a',width:1.8*s});
  paint(c,rrect(-15*s,3*s,30*s,7*s,3*s),{fill:'#7b2ff7',ink:0.65,shade:0.3});
  paint(c,rrect(-4*s,10*s,8*s,22*s,3*s),{fill:'#3b2a1a',ink:0.65,shade:0.3});
  // dedos fechados por cima do cabo (grip wrap)
  for(let i=0;i<4;i++)paint(c,capsule(-6*s,(13+i*5)*s,6*s,(15+i*5)*s,3.4*s,3.4*s),{fill:'#f2b183',ink:0.6,shade:0.25});
  paint(c,circle(0,36*s,6*s),{fill:'#e8b44a',ink:0.6,shade:0.3});
  c.restore();
}
function potionAt(c,hx,hy,s,t){
  c.save();c.translate(hx,hy-14*s); // frasco rigidamente preso à mão
  glow(c,0,0,42*s,'#22d3ee',0.45);
  paint(c,rrect(-6*s,-34*s,12*s,12*s,2*s),{fill:'#7b2ff7',ink:0.6});
  paint(c,ellipse(0,0,20*s,22*s),{fill:'#22d3ee',ink:0.65,shade:0.25,gloss:0.65});
  paint(c,ellipse(-7*s,-8*s,5*s,9*s),{fill:'rgba(255,255,255,0.85)',ink:0.15});
  c.restore();
  for(let i=0;i<4;i++)paint(c,capsule(hx-7*s,hy+(i*4-4)*s,hx+7*s,hy+(i*4-2)*s,3*s,3*s),{fill:'#f2b183',ink:0.55});
}
function mapAt(c,x,y,s,t){
  c.save();c.translate(x,y+Math.sin(t*2)*1.5*s);c.rotate(Math.sin(t*1.4)*0.02);
  paint(c,rrect(-52*s,-38*s,104*s,76*s,5*s),{fill:'#f5e6c8',ink:0.65,shade:0.2});
  line(c,[[-38*s,18*s],[-16*s,-6*s],[6*s,0],[28*s,-20*s],[40*s,-28*s]],{color:'#b45309',width:3*s});
  paint(c,circle(-38*s,18*s,7*s),{fill:'#0f766e',ink:0.55});
  paint(c,circle(40*s,-28*s,6.5*s),{fill:'#7b2ff7',ink:0.55});
  text(c,'VILA',-38*s,34*s,{size:10*s,color:'#5a3d24',weight:800});
  text(c,'PONTE',30*s,-34*s,{size:10*s,color:'#5a3d24',weight:800});
  c.restore();
}
function runeAt(c,hx,hy,s,t){
  const cy=hy-34*s,p=1+Math.sin(t*5)*0.07;
  glow(c,hx,cy,46*s*p,'#a855f7',0.55);
  const ring=[];for(let i=0;i<=32;i++){const a=i/32*Math.PI*2+t*0.7;ring.push([hx+Math.cos(a)*24*s*p,cy+Math.sin(a)*24*s*p]);}
  line(c,ring,{color:'#c084fc',width:3.5*s});
  line(c,[[hx,cy-15*s],[hx+10*s,cy],[hx,cy+15*s],[hx-10*s,cy],[hx,cy-15*s]],{color:'#e9d5ff',width:3.5*s});
  paint(c,circle(hx,cy,5*s),{fill:'#ffffff',ink:0.3});
}
// insert POV luta: punhos fechados embaixo, espada diagonal ate o slime (contato)
// Trajetória com antecipação, contato sincronizado e recuperação.
function combatPose(t, hitAt, targetX=30, groundY=72, slimeScale=1.2){
  const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
  const s=0.88, angle=-0.18;
  const hop=Math.abs(Math.sin(hitAt*4.6));
  const ry=21*slimeScale*(1+hop*0.12);
  const targetY=groundY-ry-hop*3*slimeScale;
  // ponta local = -94; centro da empunhadura = +20.
  const contact=[targetX-Math.sin(angle)*114*s,targetY+Math.cos(angle)*114*s,angle];
  const idle=[58,150,-0.32], wind=[78,143,-0.86], follow=[-10,157,0.70];
  const blend=(a,b,u)=>a.map((v,i)=>lerp(v,b[i],ease(u)));
  let p;
  if(t<hitAt-0.55)p=idle;
  else if(t<hitAt-0.14)p=blend(idle,wind,(t-hitAt+0.55)/0.41);
  else if(t<hitAt)p=blend(wind,contact,(t-hitAt+0.14)/0.14);
  else if(t<hitAt+0.19)p=blend(contact,follow,(t-hitAt)/0.19);
  else p=blend(follow,idle,(t-hitAt-0.19)/0.56);
  return {x:p[0],y:p[1],ang:p[2],s,targetX,targetY};
}
function povFists(c,t,swingAt){
  const p=combatPose(t,swingAt);
  paint(c,capsule(86,196,p.x,p.y+4,14,10),{fill:'#0e7490',ink:0.7,shade:0.35});
  paint(c,capsule(-64,196,-30,151,13,10),{fill:'#0e7490',ink:0.7,shade:0.35});
  paint(c,circle(-30,149,11),{fill:'#f2b183',ink:0.65});
  paint(c,circle(p.x,p.y,8),{fill:'#f2b183',ink:0.7,shade:0.2});
  swordAt(c,p.x,p.y,p.s,p.ang,t,Math.abs(t-swingAt)<0.10);
  if(t>=swingAt&&t<swingAt+0.18){
    const q=(t-swingAt)/0.18;
    glow(c,p.targetX,p.targetY,19+18*q,'#ffe2a8',0.8*(1-q));
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3;
      line(c,[[p.targetX+Math.cos(a)*9,p.targetY+Math.sin(a)*9],[p.targetX+Math.cos(a)*(15+14*q),p.targetY+Math.sin(a)*(15+14*q)]],{color:rgba('#fff3c4',1-q),width:2});
    }
  }
}
// ---------- HUD placa de nivel centrada, zona segura, uma informacao por linha ----------
function hud(c,hp,xp,extra){
  c.save();c.translate(-66,-140);
  paint(c,rrect(0,0,132,50,10),{fill:'rgba(16,8,34,0.94)',ink:0.7,shade:0.2});
  flat(c,rect(6,0,120,4),{fill:'#f59e0b'});
  text(c,'Lv 1  NICK',66,18,{size:13.5,color:'#ffd98a',weight:900});
  text(c,'CLASSE: ???',66,33,{size:11.5,color:'#ffffff',weight:900});
  flat(c,rrect(10,39,50,7,3),{fill:'#3a2a4e'});flat(c,rrect(10,39,50*hp/100,7,3),{fill:hp>85?'#34d399':'#f59e0b'});
  text(c,'HP '+hp,35,45,{size:8.5,color:'#ffffff',weight:900});
  flat(c,rrect(72,39,50,7,3),{fill:'#3a2a4e'});flat(c,rrect(72,39,50*xp/100,7,3),{fill:'#22d3ee'});
  text(c,'XP '+xp,97,45,{size:8.5,color:'#ffffff',weight:900});
  if(extra){paint(c,rrect(16,54,100,20,10),{fill:'rgba(16,8,34,0.92)',ink:0.6});text(c,extra,66,68,{size:11,color:'#ffe2a8',weight:900});}
  c.restore();
}
function base(S,look,bg,hp,xp,extra){
  S.look(look);
  S.draw((c,t)=>bg(c,t),{depth:0.55,blur:1.2});
  S.draw((c)=>hud(c,hp,xp,extra),{depth:0.98});
  S.captions({y:0.83});
  S.cam.move({from:{x:0,y:-14,h:272},to:{x:0,y:-16,h:258}});
}
function duo(S,bg,hp,xp,extra,draw){
  base(S,'morning',bg,hp,xp,extra);
  S.draw((c,t)=>{crowd(c,t,26,7,'#7e8b9b');draw(c,t);});
}
scenes.acorda=(S)=>{duo(S,clearingBg,100,0,null,(c,t)=>{mira(c,-40,72,0.85,t,'shock',true);nick(c,20,78,0.98,t,{armR:2.4+Math.sin(t*3)*0.18,armL:-2.4-Math.sin(t*3)*0.18,expr:'shock',lean:Math.sin(t*2)*0.03});});};
scenes.hud=(S)=>{base(S,'night',(c,t)=>studioBg(c,t,'#150a2e','#3b1470'),100,0,null);S.draw((c,t)=>{const n=nick(c,0,80,1.05,t,{armR:1.5,armL:-0.4,expr:'shock'});runeAt(c,n.handR[0],n.handR[1],1,t);});S.fx('dust',{count:20});};
scenes.mira=(S)=>{duo(S,(c,t)=>villageBg(c,t,false),100,0,'MIRA Lv 5',(c,t)=>{mira(c,-40,74,0.9,t,'shock',true);nick(c,24,80,0.98,t,{armR:0.6,armL:-0.6,expr:'shock',lean:-0.05});});};
scenes.vila=(S)=>{duo(S,(c,t)=>villageBg(c,t,true),100,0,'VILA INICIAL',(c,t)=>{mira(c,-40,74,0.88,t,'worried',false);nick(c,24,80,0.98,t,{armR:1.9+Math.sin(t*4)*0.25,armL:-0.5-Math.sin(t*4)*0.25,expr:'worried',step:1,lean:0.06});});};
scenes.espada=(S)=>{duo(S,(c,t)=>bridgeBg(c,t,false),100,0,'MOCHILA VAZIA',(c,t)=>{const n=nick(c,2,80,1.0,t,{armR:1.25,armL:-0.7,expr:'determined'});swordAt(c,n.handR[0],n.handR[1],1,-0.5,t,false);});};
scenes.quest=(S)=>{duo(S,(c,t)=>villageBg(c,t,false),100,0,'QUEST: A PONTE',(c,t)=>{mira(c,-44,74,0.85,t,'grin',true);nick(c,30,80,0.95,t,{armR:1.1,armL:-1.1,expr:'determined'});mapAt(c,-34,2,0.52,t);});};
scenes.slime=(S)=>{base(S,'dusk',(c,t)=>bridgeBg(c,t,true),100,0,'SLIME Lv 2');S.draw((c,t)=>{mira(c,-46,66,0.8,t,'shock',true);slime(c,42,76,0.85+Math.min(t/4.4,1)*0.4,t,null);const n=nick(c,-10,82,0.98,t,{armR:1.4,armL:-0.8,expr:'shock',lean:0.06});swordAt(c,n.handR[0],n.handR[1],0.95,-0.65,t,false);});};
scenes.luta=(S)=>{base(S,'dusk',(c,t)=>bridgeBg(c,t,true),100,0,null);S.draw((c,t)=>{mira(c,-48,62,0.78,t,'shock',false);slime(c,30,72,1.2,t,2.05);povFists(c,t,2.05);});S.fx('glints',{area:[-70,10,80,90],count:12});};
scenes.xp=(S)=>{duo(S,(c,t)=>bridgeBg(c,t,false),100,40,'+40 XP',(c,t)=>{mira(c,-40,72,0.85,t,'grin',true);const n=nick(c,22,80,1.0,t,{armR:2.6+Math.sin(t*5)*0.2,armL:-2.2-Math.sin(t*5)*0.2,expr:'grin',step:1});swordAt(c,n.handR[0],n.handR[1],0.95,-0.2,t,false);});S.fx('glints',{area:[-80,-60,80,70],count:16});};
scenes.pocao=(S)=>{base(S,'indoor',shopBg,100,40,'POCAO x1');S.draw((c,t)=>{mira(c,-42,76,0.88,t,'grin',true);const n=nick(c,24,82,0.98,t,{armR:1.2,armL:-0.6,expr:'grin'});potionAt(c,n.handR[0],n.handR[1],1,t);});};
scenes.mapa=(S)=>{duo(S,(c,t)=>villageBg(c,t,false),100,40,'MAPA ABERTO',(c,t)=>{nick(c,0,82,0.98,t,{armR:1.1,armL:-1.1,expr:'determined'});mapAt(c,-36,0,0.55,t);});};
scenes.simbolo=(S)=>{base(S,'night',(c,t)=>studioBg(c,t,'#1a0525','#4a0e4e'),100,40,'SIMBOLO ?');S.draw((c,t)=>{mira(c,-42,72,0.88,t,'shock',false);const n=nick(c,22,80,1.0,t,{armR:1.6,armL:-0.5,expr:'shock'});runeAt(c,n.handR[0],n.handR[1],1.1,t);});};
scenes.custo=(S)=>{base(S,'night',(c,t)=>studioBg(c,t,'#2a0520','#5e1030'),82,40,'HP 100 > 82');S.draw((c,t)=>{const n=nick(c,0,82,1.05,t,{armR:1.5,armL:-1.4,expr:'worried',lean:0.08});runeAt(c,n.handR[0],n.handR[1],1.1,t);});S.fx('dust',{count:22});};
scenes.escolha=(S)=>{base(S,'golden',(c,t)=>bridgeBg(c,t,true),82,40,'USAR x GUARDAR?');S.draw((c,t)=>{crowd(c,t,24,7,'#7e8b9b');mira(c,-42,72,0.88,t,'worried',false);const n=nick(c,24,80,1.0,t,{armR:1.55,armL:-0.6,expr:'determined'});runeAt(c,n.handR[0],n.handR[1],1,t);});S.fx('glints',{area:[-80,-40,80,70],count:10});};
