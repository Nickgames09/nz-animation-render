// TEMA NZ (original, REDESENHO pos-QA v1/v2/v3 REPROVADO): "Se voce
// arrepiar, seu corpo esta tentando te esquentar (e te deixar maior)"
// SE_VOCE corporal, piloerecao. Motor/base: talescavalcanti/
// reel-corpo-por-dentro (MIT, commit pinado no workflow). Identidade NZ:
// paleta teal/ambar, zero sangue, rotulos curtos e grandes.
// Sem ferida: lesao FECHADA, estouro "pancada", feridaFora vazia,
// curativo:false, transborda 0, cura alem do fim, manchas alfa 0,
// sangue 0, celulas [] (padrao comprovado 2026-12-27/29/31).
// Ciencia/fontes: fontes.md (musculo eretor/arrector pili, ar preso,
// heranca evolutiva, mesmo reflexo com musica). Voz oficial 32,57s;
// render bruto 33s/1980 quadros a 60fps.
//
// REDESENHO (defeitos v3 -> correcao):
// 1) Cenario repetido 85%/~3 cenas: a lupa unica acabou. O interior
//    (agressor.corte) agora desenha QUADRO CHEIO em coords de mundo e
//    troca de COMPOSICAO com corte duro em cada frase: (2) foliculo
//    gigante diagonal, (3) fileira de 5 foliculos no frio, (4) gato
//    peludo eriçado na neve (silhueta clara), (5) ancestral peludo
//    contra o por-do-sol sepia, (6) botao ambar gigante + notas no
//    roxo escuro. Fora: (1) costas/nuca no vento e (7) volta com
//    checklist + cachecol. 7 microcenas, layouts/luminancia distintos,
//    camera com deriva lenta por cena e salto no corte.
// 2) Checklist invisivel 2x no fora.agressor: selos/notas/cachecol
//    agora em fora.desfecho(B) — caminho COMPROVADO que renderiza na
//    volta (rosto calmo do soluco 2026-12-31, QA aprovado), com
//    fillPoly/line (primitivas provadas no desfecho), selos grandes
//    r=24 em y=64 (dentro do quadro em todo o zoom da volta). Se o
//    motor passar o quadro como 2o argumento, acendem em sequencia
//    FRIO->PUXA->SOBE; se nao passar, os 3 ja nascem acesos
//    (fotografavel do mesmo jeito, nunca invisivel).
// 3) Mao-toco cortada: abertura/fecho de costas — cabeca, nuca com
//    pelos em pe, ombros e maos inteiras segurando os ombros, tudo
//    dentro do quadro, sem membro cortado na borda.
const NZAR = {
  pele: [C(244, 196, 160), C(232, 172, 134), C(214, 148, 112)],
  fundoIn: C(30, 58, 70), fundoInL: C(44, 80, 94),
  pelo: C(52, 38, 34), peloL: C(96, 70, 56),
  musculo: [C(196, 74, 88), C(172, 54, 72), C(222, 104, 116)],
  sinal: C(255, 184, 64), sinalL: C(255, 226, 140),
  ar: C(210, 240, 248), out: C(24, 38, 46),
  camisa: [16, 116, 128], camisaS: [11, 84, 94], cabelo: [42, 34, 38],
};
// contracao do musculo eretor: sobe no frio, relaxa na heranca,
// pulsa de novo com a musica (progresso contavel 0,22->1->0,55->1).
function NZpuxa(tau) {
  if (tau < 420) return 0.22;
  if (tau < 760) return 0.22 + 0.78 * (tau - 420) / 340;
  if (tau < 1040) return 1;
  if (tau < 1240) return 1 - 0.45 * (tau - 1040) / 200;
  if (tau < 1500) return 0.55 + 0.45 * (tau - 1240) / 260;
  return 1;
}
function NZseg(px, py, ax, ay, bx, by) { // distancia ponto-segmento
  const vx = bx - ax, vy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - (ax + vx * t), py - (ay + vy * t));
}
function NZhash(cx, cy, s) { // ruido barato por celula (sem vnoise)
  let h = (cx * 374761393 + cy * 668265263 + s * 974634211) | 0;
  h = Math.imul(h ^ (h >> 13), 1274126177);
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}
function NZcirc(cx, cy, r, n) {
  const pts = [];
  for (let i = 0; i <= (n || 20); i++) {
    const a = i / (n || 20) * Math.PI * 2;
    pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pts;
}
// ---- CENA 2 (tau<560): UM foliculo gigante, diagonal, fundo escuro
function NZcena2(wx, wy, tau, p) {
  const tipX = 202 - p * 34, tipY = 92 - p * 10;
  // pelo gigante: bulbo (150,402) -> ponta fora da pele
  if (NZseg(wx, wy, 146, 396, tipX, tipY) < 4.2) return wy < 158 ? NZAR.pelo : NZAR.peloL;
  if (Math.hypot(wx - 150, wy - 402) < 27) return NZAR.peloL; // bulbo
  // musculo eretor ANCORADO: topo dentro da epiderme (88,166),
  // base sobre o bulbo (140,388); engrossa com a contracao
  const dM = NZseg(wx, wy, 88, 166, 140, 388);
  if (dM < 9 + p * 7) {
    if (dM > 6 + p * 7) return NZAR.musculo[2];
    return Math.floor((wx + wy) / 11) % 2 ? NZAR.musculo[0] : NZAR.musculo[1];
  }
  // anel de pulso ambar viajando ao redor do musculo
  if (dM < 34 && ((dM - tau * 0.55) % 30 + 30) % 30 < 3.5) return NZAR.sinal;
  if (wy < 164) { // ar escuro + particulas subindo (parallax)
    const cel = NZhash(Math.floor(wx / 7), Math.floor((wy + tau * 0.7) / 7), 4);
    return cel > 0.93 ? NZAR.ar : (NZhash(Math.floor(wx / 9), Math.floor(wy / 9), 5) > 0.62 ? NZAR.fundoInL : NZAR.fundoIn);
  }
  if (wy < 202) { // epiderme com montinho no pe do pelo
    const bump = Math.exp(-(((wx - 168) / 30) ** 2));
    if (wy > 202 - 10 * bump) return NZAR.pele[2];
    return NZhash(Math.floor(wx / 6), Math.floor(wy / 6), 9) > 0.55 ? NZAR.pele[0] : NZAR.pele[1];
  }
  // derme rosa-escura texturizada
  const n = NZhash(Math.floor(wx / 8), Math.floor(wy / 8), 14);
  return n > 0.7 ? C(206, 128, 110) : n > 0.38 ? C(188, 110, 96) : C(168, 94, 84);
}
// ---- CENA 3 (560-769): fileira de 5 foliculos, ceu frio claro
const NZFOL3 = [42, 88, 135, 182, 228];
function NZcena3(wx, wy, tau, p) {
  for (const fx of NZFOL3) {
    const tipX = fx + (1 - p) * 30, tipY = 168 - p * 52;
    if (NZseg(wx, wy, fx - 3, 376, tipX, tipY) < 3) return wy < 216 ? NZAR.pelo : NZAR.peloL;
    if (Math.hypot(wx - fx, wy - 382) < 15) return NZAR.peloL; // bulbo
    // musculo ancorado epiderme (fx-30,222) -> bulbo (fx-2,372)
    const dM = NZseg(wx, wy, fx - 30, 222, fx - 2, 372);
    if (dM < 5 + p * 4) {
      if (dM > 3 + p * 4) return NZAR.musculo[2];
      return Math.floor((wx + wy) / 8) % 2 ? NZAR.musculo[0] : NZAR.musculo[1];
    }
  }
  if (wy < 208) { // ceu frio + flocos caindo + ar preso entre os pelos
    const floco = NZhash(Math.floor(wx / 6), Math.floor((wy - tau * 1.6) / 6), 7) > 0.94;
    if (floco) return C(248, 252, 255);
    if (wy > 150 && p > 0.65 && NZhash(Math.floor(wx / 7), Math.floor(wy / 7), 23) > 0.8) return NZAR.ar;
    return wy < 90 ? C(150, 198, 214) : C(178, 218, 228);
  }
  if (wy < 246) { // epiderme com montinhos sob cada pelo
    let bump = 0;
    for (const fx of NZFOL3) bump = Math.max(bump, Math.exp(-(((wx - fx) / 14) ** 2)));
    if (wy < 216 - p * 9 * bump) return C(178, 218, 228);
    return NZhash(Math.floor(wx / 6), Math.floor(wy / 6), 9) > 0.55 ? NZAR.pele[0] : NZAR.pele[1];
  }
  const n = NZhash(Math.floor(wx / 8), Math.floor(wy / 8), 14); // derme fria
  return n > 0.7 ? C(150, 196, 204) : n > 0.38 ? C(118, 168, 182) : C(92, 140, 158);
}
// ---- CENA 4 (770-1019): gato peludo eriçado na neve (silhueta)
function NZcena4(wx, wy, tau, p) {
  const grow = Math.min(1, (tau - 770) / 130); // pelos sobem
  const resp = 1 + 0.02 * Math.sin(tau / 14); // respiracao
  // gato: corpo elipse + cabeca + orelhas + cauda + pernas
  const eb = ((wx - 128) / (96 * resp)) ** 2 + ((wy - 302) / (60 * resp)) ** 2;
  const ang = Math.atan2(wy - 302, wx - 128);
  const serr = wy < 302 ? 1 + 0.20 * grow * Math.abs(((ang * 9 / Math.PI) % 1 + 1) % 1 - 0.5) * 2 : 1;
  const cab = Math.hypot(wx - 216, wy - 238);
  const orelha = (wx > 188 && wx < 210 && wy > 178 && wy < 214 && wy < 214 - (wx - 188) * 1.4) ||
                 (wx > 222 && wx < 244 && wy > 182 && wy < 216 && wy < 216 - (244 - wx) * 1.4);
  const cauda = NZseg(wx, wy, 40, 320, 22, 238 + Math.sin(tau / 18) * 10) < 13 ||
                NZseg(wx, wy, 22, 238 + Math.sin(tau / 18) * 10, 38, 196 + Math.sin(tau / 18) * 14) < 11;
  const perna = (Math.abs(wx - 74) < 13 || Math.abs(wx - 112) < 13 ||
                 Math.abs(wx - 168) < 13 || Math.abs(wx - 202) < 13) && wy > 338 && wy < 404;
  const gato = eb < serr * serr || cab < 40 || orelha || cauda || perna;
  if (gato) {
    if (Math.hypot(wx - 230, wy - 234) < 5) return NZAR.sinal; // olho
    if (Math.hypot(wx - 250, wy - 252) < 4) return C(196, 110, 110); // focinho
    const n = NZhash(Math.floor(wx / 5), Math.floor(wy / 5), 31); // pelagem
    return n > 0.62 ? C(74, 62, 66) : n > 0.3 ? C(58, 48, 54) : C(44, 37, 44);
  }
  // contorno fantasma menor atras = "parece maior"
  const eg = ((wx - 128) / 78) ** 2 + ((wy - 310) / 48) ** 2;
  if (eg > 0.92 && eg < 1.04 && wy < 330) return C(120, 150, 170);
  // halo de ar preso sobre o dorso eriçado
  if (eb > serr * serr && eb < (serr + 0.16 * grow) ** 2 && wy < 300 &&
      NZhash(Math.floor(wx / 6), Math.floor(wy / 6), 23) > 0.45) return NZAR.ar;
  if (wy > 398) return NZhash(Math.floor(wx / 7), Math.floor(wy / 7), 8) > 0.6 ? C(240, 248, 252) : C(224, 238, 246); // neve
  if (Math.hypot(wx - 52, wy - 84) < 30) return C(252, 244, 214); // lua palida
  const floco = NZhash(Math.floor(wx / 6), Math.floor((wy - tau * 1.3) / 6), 7) > 0.95;
  if (floco) return C(255, 255, 255);
  return wy < 200 ? C(196, 222, 234) : C(222, 238, 244); // ceu claro
}
// ---- CENA 5 (1020-1279): ancestral peludo contra o por-do-sol
function NZcena5(wx, wy, tau, p) {
  const bal = Math.sin(tau / 22) * 6; // bracos balancam
  // figura: esqueleto de segmentos grossos + cabeca, borda peluda
  let d = Math.hypot(wx - 112, wy - 152) - 31; // cabeca
  d = Math.min(d, NZseg(wx, wy, 112, 182, 112, 296) - 33); // torso
  d = Math.min(d, NZseg(wx, wy, 88, 200, 52 + bal, 316) - 13); // braco esq
  d = Math.min(d, NZseg(wx, wy, 136, 200, 174 - bal, 316) - 13); // braco dir
  d = Math.min(d, NZseg(wx, wy, 98, 296, 84, 408) - 15); // perna esq
  d = Math.min(d, NZseg(wx, wy, 126, 296, 142, 408) - 15); // perna dir
  const peludo = d < 3 + 6 * p * NZhash(Math.floor(wx / 4), Math.floor(wy / 4), 41);
  if (peludo && wy > 118) {
    if (Math.hypot(wx - 100, wy - 148) < 4 || Math.hypot(wx - 124, wy - 148) < 4) return NZAR.sinalL; // olhos
    const n = NZhash(Math.floor(wx / 5), Math.floor(wy / 5), 37);
    return n > 0.6 ? C(96, 68, 50) : n > 0.3 ? C(78, 54, 40) : C(62, 42, 32);
  }
  if (Math.hypot(wx - 206, wy - 146) < 54) return C(255, 214, 140); // sol grande
  if (Math.hypot(wx - 206, wy - 146) < 66) return C(250, 186, 104); // halo
  // passaros em V atravessando (parallax)
  for (let i = 0; i < 3; i++) {
    const bx = 290 - ((tau * 0.9 + i * 97) % 330), by = 92 + i * 34 + Math.sin(tau / 10 + i) * 4;
    if (Math.abs(wy - by - Math.abs(wx - bx) * 0.55) < 2 && Math.abs(wx - bx) < 13) return C(70, 48, 40);
  }
  const mont = 336 + 26 * Math.abs(((wx / 68) % 1 + 1) % 1 - 0.5) * 2; // montanhas
  if (wy > mont) return wy > 404 ? C(88, 58, 42) : C(122, 80, 56);
  return wy < 130 ? C(238, 168, 104) : wy < 250 ? C(246, 190, 120) : C(240, 176, 108); // ceu sepia
}
// ---- CENA 6 (1280-1559): botao ambar gigante + notas, roxo escuro
function NZcena6(wx, wy, tau, p) {
  const bat = Math.exp(-((tau % 60) / 9)); // batida da musica
  const rBot = 56 * (1 - 0.07 * bat);
  const dBot = Math.hypot(wx - 92, wy - 232);
  if (dBot < rBot) { // botao apertando
    if (dBot > rBot - 9) return NZAR.sinal;
    if (Math.hypot(wx - 72, wy - 206) < 15) return NZAR.musculo[2]; // brilho
    return bat > 0.45 ? NZAR.musculo[2] : NZAR.musculo[0];
  }
  // aneis sonoros expandindo do botao
  if (dBot > rBot && dBot < 150 && ((dBot - tau * 1.5) % 42 + 42) % 42 < 4) return C(150, 110, 190);
  // notas grandes subindo a direita
  for (let i = 0; i < 3; i++) {
    const nx = 196 + i * 30, ny = 430 - ((tau * 1.15 + i * 150) % 360);
    const cabN = ((wx - nx) / 13) ** 2 + ((wy - ny) / 10) ** 2;
    if (cabN < 1) return NZAR.sinal;
    if (Math.abs(wx - (nx + 12)) < 3.4 && wy < ny && wy > ny - 52) return NZAR.sinalL; // haste
    if (wx > nx + 12 && wx < nx + 30 && wy > ny - 52 && wy < ny - 34 - (wx - nx - 12) * 0.4) return NZAR.sinal; // bandeira
  }
  // mini-foliculo reagindo no canto inferior direito
  if (wy > 392 && wx > 150) {
    if (NZseg(wx, wy, 216, 452, 216 - (1 - p) * 16, 398) < 3) return NZAR.pelo;
    if (Math.hypot(wx - 216, wy - 456) < 11) return NZAR.peloL;
    if (NZseg(wx, wy, 192, 404, 212, 450) < 4 + p * 3) return bat > 0.45 ? NZAR.sinal : NZAR.musculo[0];
    if (wy < 416) return NZAR.pele[0];
    return C(120, 76, 96);
  }
  const estrela = NZhash(Math.floor(wx / 6), Math.floor((wy + tau * 0.5) / 6), 53) > 0.96;
  if (estrela) return C(226, 210, 250);
  return wy < 240 ? C(44, 32, 74) : C(56, 40, 88); // roxo escuro
}
const TEMA = {
  nome: "nz-arrepio-musculo-erector-redesenho",
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 1440, volta: 1560, curativo: 1561, fim: 1980 },
  tecido: "gordura",
  lesao: { x: 134, inclina: 0.02, fundo: 200, cicatriz: 0 },
  transborda: 0,
  cura: { sangra: [2100, 2200], plaquetas: [2100, 2200], fibrina: [2100, 2200], crosta: [2100, 2200], neutrofilos: [2100, 2200], macrofagos: [2100, 2200], granulacao: [2100, 2200], epiderme: [2100, 2200], cascaCai: [2100, 2200], colageno: [2100, 2200] },
  dor: [[2100, 2200]],
  inchaco: [{ x: 134, larg: 56, h: [[330, 0], [1980, 0]] }],
  manchas: [{ x: 134, y: 226, rx: 70, ry: 58, y0: 168, borda: 0.8, tons: [[330, [38, 150, 158], 0], [1980, [38, 150, 158], 0]] }],
  agressor: {
    contato: 2100, amassa: { prof: 0 },
    ponta: [[175, -40], [205, 60], [222, 110], [246, 150], [270, 180], [300, 196], [340, 200], [400, 200]],
    corte(cam, tau) { // interior QUADRO CHEIO, corte duro por frase
      if (tau < 110) return;
      const p = NZpuxa(tau);
      const cena = tau < 560 ? NZcena2 : tau < 770 ? NZcena3 :
                   tau < 1020 ? NZcena4 : tau < 1280 ? NZcena5 : NZcena6;
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < 270; x++) {
          const [wx, wy] = S2W(cam, x, y);
          put(x, y, cena(wx, wy, tau, p));
        }
      }
    },
  },
  celulas: [],
  // movimento forte dentro da cena (zoom/pan) + salto no corte;
  // cena 2 tem 2 planos: foliculo gigante -> close na juncao
  // musculo-bulbo (corte de camera em 340, sem repetir composicao)
  camera: [[124, 1.0, 135, 240], [339, 1.1, 128, 234], [340, 1.5, 116, 318],
           [559, 1.68, 124, 342], [560, 1.0, 135, 244], [769, 1.2, 138, 262],
           [770, 1.0, 135, 240], [1019, 1.2, 132, 254], [1020, 1.0, 135, 240],
           [1279, 1.18, 120, 246], [1280, 1.0, 135, 240], [1559, 1.2, 112, 234],
           [1650, 1.02, 135, 222], [1850, 1.18, 135, 210], [1979, 1.3, 135, 200]],
  lapsos: [[560, "1 FRIO"], [700, "2 PUXA"], [840, "3 SOBE"], [1340, "MÚSICA"]],
  hudFim: "ARREPIO TOTAL",
  rotulos: [
    { s: "MILHÕES DE PELOS", q: [10, 260], alvo: [158, 182], pos: [92, 38] },
    { s: "MÚSCULO NA PELE", q: [300, 540], alvo: [112, 285], pos: [14, 72] },
    { s: "PUXA O PELO", q: [575, 760], alvo: [135, 300], pos: [150, 64] },
    { s: "AR PRESO AQUI", q: [785, 900], alvo: [150, 228], pos: [140, 60] },
    { s: "PARECE MAIOR", q: [905, 1012], alvo: [216, 238], pos: [146, 64] },
    { s: "HERANÇA ANTIGA", q: [1040, 1265], alvo: [112, 240], pos: [14, 72] },
    { s: "MESMO BOTÃO", q: [1300, 1545], alvo: [92, 232], pos: [138, 66] },
    { s: "FRIO PUXA SOBE", q: [1585, 1770], alvo: [135, 196], pos: [80, 104] },
    { s: "COMENTA ARREPIO", q: [1785, 1965], alvo: [200, 234], pos: [80, 104] },
  ],
  fora: {
    ferida: [150, 238], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0,
    balanco: 8, estouro: "pancada", curativo: false,
    fundo(B) { cenarioInterno(B, { janela: [196, 18, 62, 76] }); },
    corpo(B) { // CENA 1/7: costas + nuca arrepiada, maos nos ombros
      pinta(B, () => { // sombra de contato
        const pts = [];
        for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([135 + Math.cos(a) * 108, 342 + Math.sin(a) * 12]); }
        fillPoly(pts, 52, 44, 40);
      });
      pinta(B, () => { // camisa teal NZ: costas largas ate a base
        fillPoly([[44, 208], [226, 208], [244, 340], [26, 340]], ...NZAR.camisa);
        fillPoly([[44, 208], [78, 208], [66, 340], [26, 340]], ...NZAR.camisaS);
        fillPoly([[112, 208], [158, 208], [150, 228], [120, 228]], ...NZAR.camisaS); // gola
      });
      carne(B, [[116, 166], [154, 166], [156, 212], [114, 212]], { vol: 8 }); // pescoco/nuca
      pinta(B, () => { // orelhas + cabeca de cabelo (de costas)
        disc(90, 142, 10, C(232, 172, 134));
        disc(180, 142, 10, C(232, 172, 134));
        fillPoly(NZcirc(135, 128, 47, 24), ...NZAR.cabelo);
        for (let i = 0; i < 7; i++) // mechas
          line(102 + i * 11, 92 + (i % 3) * 6, 98 + i * 12, 158, 66, 54, 58);
        fillPoly([[104, 164], [166, 164], [158, 182], [112, 182]], ...NZAR.cabelo); // nuca do cabelo
      });
      // bracos: cotovelos laterais -> antebracos -> maos nos ombros
      carne(B, [[34, 282], [58, 268], [196, 224], [208, 244], [70, 306], [40, 304]], { vol: 9 });
      carne(B, [[236, 282], [212, 268], [74, 224], [62, 244], [200, 306], [230, 304]], { vol: 9 });
      pinta(B, () => { // mangas teal nos cotovelos + maos inteiras
        fillPoly([[28, 268], [62, 256], [72, 300], [34, 312]], ...NZAR.camisa);
        fillPoly([[242, 268], [208, 256], [198, 300], [236, 312]], ...NZAR.camisa);
        disc(202, 234, 14, C(120, 76, 58));
        disc(202, 234, 12, C(238, 182, 144));
        disc(68, 234, 14, C(120, 76, 58));
        disc(68, 234, 12, C(238, 182, 144));
        for (let i = 0; i < 4; i++) { // dedos sobre os ombros
          line(196 + i * 5, 224, 198 + i * 5, 214, 196, 140, 110);
          line(60 + i * 5, 224, 58 + i * 5, 214, 196, 140, 110);
        }
      });
      pinta(B, () => { // pelos JA em pe: nuca + antebracos (frame 1)
        for (let i = 0; i < 9; i++) {
          const hx = 104 + i * 8;
          line(hx, 184, hx - 2, 162, 52, 38, 34);
          line(hx + 1, 184, hx - 1, 162, 52, 38, 34);
        }
        for (let i = 0; i < 7; i++) {
          const t = i / 6, ax = 84 + t * 96, ay = 272 - t * 34;
          line(ax, ay, ax - 3, ay - 17, 52, 38, 34);
          line(ax + 1, ay, ax - 2, ay - 17, 52, 38, 34);
          line(186 - t * 96, ay, 189 - t * 96, ay - 17, 52, 38, 34);
          line(187 - t * 96, ay, 190 - t * 96, ay - 17, 52, 38, 34);
        }
      });
    },
    feridaFora() {}, // sem rasgo: pele inteira, so arrepiada
    desfecho(B, f) { // CENA 7: checklist + notas + cachecol (volta)
      // caminho comprovado (desfecho do soluco aprovado); f pode nao
      // vir do motor -> sem f, os 3 selos ja nascem acesos.
      const ff = (typeof f === "number") ? f : 9999;
      pinta(B, () => {
        // faixa-cartao do checklist (topo escuro, fotografavel)
        fillPoly([[0, 24], [270, 24], [270, 102], [0, 102]], 18, 62, 72);
        fillPoly([[0, 98], [270, 98], [270, 104], [0, 104]], 255, 184, 64);
        // cachecol teal no pescoco = "agora quentinho" (progresso)
        fillPoly([[104, 192], [166, 192], [170, 216], [100, 216]], 255, 184, 64);
        fillPoly([[104, 192], [166, 192], [167, 202], [103, 202]], 255, 226, 140);
        fillPoly([[150, 214], [170, 214], [176, 262], [156, 262]], 255, 184, 64);
        line(158, 262, 158, 272, 255, 184, 64);
        line(166, 262, 166, 272, 255, 184, 64);
        line(174, 262, 174, 272, 255, 184, 64);
        // 3 selos GRANDES fotografaveis FRIO -> PUXA -> SOBE
        const selos = [[48, 1585], [135, 1665], [222, 1745]];
        for (const [sx, sf] of selos) {
          if (ff < sf) { // ainda nao acendeu: contorno apagado
            fillPoly(NZcirc(sx, 64, 24, 20), 120, 128, 132);
            fillPoly(NZcirc(sx, 64, 19, 20), 168, 174, 178);
            continue;
          }
          fillPoly(NZcirc(sx, 64, 25, 20), 26, 40, 48);
          fillPoly(NZcirc(sx, 64, 22, 20), 255, 184, 64);
          fillPoly(NZcirc(sx, 64, 17, 20), 255, 226, 140);
          for (const o of [-1, 0, 1]) { // check grosso
            line(sx - 10 + o, 64, sx - 3 + o, 73, 26, 40, 48);
            line(sx - 3 + o, 73, sx + 12 + o, 52, 26, 40, 48);
          }
        }
        // notas de musica subindo ao redor (coords fixas da cena)
        for (let i = 0; i < 5; i++) {
          const nx = 36 + i * 50, ny = 172 - ((ff * 0.55 + i * 31) % 44);
          fillPoly(NZcirc(nx, ny, 6, 12), 255, 184, 64);
          line(nx + 6, ny, nx + 6, ny - 20, 255, 184, 64);
          line(nx + 7, ny, nx + 7, ny - 20, 255, 226, 140);
          line(nx + 6, ny - 20, nx + 15, ny - 15, 255, 226, 140);
        }
      });
    },
    agressor(B, f, dx) { // so vento frio na abertura (volta = desfecho)
      if (f > 1560) return;
      const ox = Math.round(dx || 0);
      pinta(B, () => {
        for (let i = 0; i < 6; i++) {
          const wy = 116 + i * 20, wx = 268 - ((f * 3.2 + i * 47) % 300) + ox;
          line(wx, wy, wx + 34, wy - 4, 196, 232, 240);
          line(wx + 8, wy + 5, wx + 30, wy + 2, 150, 205, 220);
        }
        for (let i = 0; i < 8; i++) {
          const sx = 30 + ((i * 61 + f * 1.4) % 240) + ox;
          const sy = 56 + ((i * 37 + f * 2.1) % 160);
          disc(sx, sy, 2.4, C(240, 248, 252));
        }
        if (f < 8) for (let i = 0; i < 4; i++) line(150 + i * 6, 178 - i * 8, 168 + i * 6, 166 - i * 8, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [700, "impacto_leve"], [1400, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
