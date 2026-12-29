// TEMA NZ (original): "se uma farpa de madeira entrar no seu dedo" — historia nova,
// diferente do arrepio e da agulha: a farpa rompe a epiderme, acorda o nervo,
// o corpo isola a area com inflamacao, celulas de defesa limpam e a pele fecha.
// Teste do repo talescavalcanti/reel-corpo-por-dentro (MIT) — arte/texto NZ proprios.
const NZAG = {
  madeira: [C(238, 198, 132), C(205, 154, 88), C(160, 108, 58), C(112, 72, 38)],
  out: C(52, 36, 24), veio: C(128, 82, 42), veioS: C(86, 54, 28),
};
const TEMA = {
  nome: "nz-farpa-de-madeira",
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 420, volta: 1560, curativo: 1626, fim: 1740 },
  tecido: "gordura",
  lesao: { x: 134, inclina: 0.16, fundo: 232, cicatriz: 0,
    boca: [[154, 8], [190, 7], [214, 5], [228, 3], [232, 1]],
    fecha: [[330, 1], [720, 0.55], [1120, 0.25], [1460, 0]] },
  cura: { sangra: [322, 392], plaquetas: [450, 560], fibrina: [530, 700], crosta: [680, 790], neutrofilos: [810, 1030], macrofagos: [970, 1280], granulacao: [1050, 1280], epiderme: [1250, 1420], cascaCai: [1440, 1490], colageno: [1320, 1530] },
  dor: [[250, 460]],
  inchaco: [{ x: 134, larg: 66, h: [[330, 0], [720, 8], [1020, 9], [1280, 3], [1460, 0]] }],
  manchas: [{ x: 134, y: 228, rx: 78, ry: 62, y0: 164, borda: 0.8, tons: [[660, [230, 70, 90], 0], [840, [230, 70, 90], 0.28], [1020, [230, 70, 90], 0.3], [1300, [230, 90, 100], 0]] }],
  agressor: {
    ponta: [[175, -40], [205, 96], [222, 154], [246, 190], [270, 228], [290, 252], [304, 262], [318, 262], [342, 262], [362, 170], [384, 40], [400, -60]],
    corte(cam, tau) { // farpa no corte: lasca de madeira afilada, veios longitudinais
      const y1 = this.ponta_(tau); if (y1 < 0) return;
      const hw = 4.2;
      const [, ya] = W2S(cam, 0, y1), [xc] = W2S(cam, LES.x, 0);
      for (let y = 0; y < Math.min(LH, ya); y++) {
        const wy = S2W(cam, 0, y)[1], k = y1 - wy;
        const w = Math.max(0.8, (k < 14 ? 0.8 + hw * k / 14 : hw) * cam.s);
        const x0 = xc + (wy - SKIN) * LES.inclina * cam.s;
        for (let x = Math.floor(x0 - w - 1); x <= x0 + w + 1; x++) {
          const u = (x + 0.5 - x0) / w; if (Math.abs(u) > 1) { put(x, y, NZAG.out); continue; }
          const sang = tau > 300 && wy > 150 && vnoise(x / 3, wy / 6, 41) > 0.6;
          put(x, y, sang ? C(170, 86, 52) : Math.abs(u - 0.18 * Math.sin(wy / 17)) < 0.10 ? NZAG.veio : u < -0.4 ? NZAG.madeira[0] : u < 0.1 ? NZAG.madeira[1] : u < 0.6 ? NZAG.madeira[2] : NZAG.madeira[3]);
        }
      }
    },
  },
  celulas: [
    { t: "neutrofilo", n: 8, de: "vaso", para: "ferida", q: [810, 1040], esc: 0.9 },
    { t: "macrofago", n: 3, de: "vaso", para: [134, 232, 30, 24], q: [970, 1290], esc: 0.9 },
    { t: "fibroblasto", n: 6, de: "borda", para: "granulacao", q: [1070, 1370], esc: 0.9 },
  ],
  camera: [[124, 1.12, 135, 262], [150, 1.12, 135, 262], [175, 1.05, 135, 190], [215, 1.05, 135, 190], [262, 1.35, 135, 226], [330, 1.35, 135, 232], [380, 1.12, 135, 236], [500, 1.2, 135, 226], [570, 1.95, 134, 226], [720, 1.95, 134, 214], [800, 1.35, 134, 214], [960, 1.5, 134, 240], [1080, 1.85, 134, 246], [1250, 1.85, 134, 246], [1310, 1.55, 134, 206], [1440, 1.55, 134, 200], [1540, 1.12, 135, 262]],
  lapsos: [[330, "MINUTOS"], [790, "HORAS"], [970, "DIAS"]],
  hudFim: "DIAS DEPOIS",
  rotulos: [
    { s: "FARPA ENTROU", q: [190, 266], alvo: [136, 120], pos: [16, 82] },
    { s: "NERVO ACORDOU", q: [292, 368], alvo: [112, 240], pos: [16, 92] },
    { s: "ÁREA ISOLADA", q: [400, 476], alvo: [137, 228], pos: [150, 74] },
    { s: "DEFESA CHEGA", q: [545, 625], alvo: [132, 204], pos: [18, 78] },
    { s: "PELE SELANDO", q: [650, 736], alvo: [135, 230], pos: [140, 86] },
    { s: "CASCA PROTETORA", q: [760, 840], alvo: [130, 150], pos: [22, 92] },
    { s: "NEUTRÓFILOS", q: [890, 970], alvo: "neutrofilo", pos: [164, 78] },
    { s: "MACRÓFAGOS", q: [1074, 1154], alvo: "macrofago", pos: [16, 84] },
    { s: "PELE FECHANDO", q: [1300, 1386], alvo: [131, 196], pos: [16, 88] },
    { s: "QUASE SUMIU", q: [1642, 1722], alvo: [104, 226], pos: [150, 128] },
  ],
  fora: {
    ferida: [104, 226], corte: [[-2, -6], [2, 6]], abertura: 1.3, sangue: 0.35, balanco: 6, curativoAng: 1.2,
    fundo(B) { cenarioInterno(B, { janela: [176, 24, 74, 84] }); },
    corpo(B) { dedo(B); },
    agressor(B, f, dx) { // farpa diagonal saindo de uma tabua e entrando no dedo
      if (f > 94) return;
      const k = f < 8 ? -30 + f * 3.75 : f < 26 ? (f - 8) * 1.6 : 29 + (f - 26) * 7;
      const px = 104 + k * 0.55, py = 226 - k * 0.83; // ponta
      const ex = px + 88, ey = py - 132;               // base da farpa junto a tabua
      pinta(B, () => {
        // tabua de madeira no canto superior, origem da farpa
        fillPoly([[ex - 8, ey - 34], [ex + 118, ey - 58], [ex + 126, ey - 8], [ex + 2, ey + 12]], 176, 124, 70);
        line(ex + 4, ey - 22, ex + 112, ey - 42, 128, 82, 42);
        line(ex + 8, ey - 6, ex + 116, ey - 24, 128, 82, 42);
        // lasca: poligono afilado ponta->base com luz/sombra e veios
        const dxn = ex - px, dyn = ey - py, L = Math.hypot(dxn, dyn), nx = -dyn / L, ny = dxn / L;
        fillPoly([[px, py], [ex + nx * 5, ey + ny * 5], [ex - nx * 5, ey - ny * 5]], 160, 108, 58);
        fillPoly([[px, py], [ex + nx * 5, ey + ny * 5], [ex, ey]], 238, 198, 132);
        line(px, py, ex + nx * 5, ey + ny * 5, 52, 36, 24);
        line(px, py, ex - nx * 5, ey - ny * 5, 52, 36, 24);
        line(lerp(px, ex, 0.25), lerp(py, ey, 0.25), lerp(px, ex, 0.82), lerp(py, ey, 0.82), 128, 82, 42);
        if (f < 8) for (let i = 0; i < 5; i++) line(px - 14 - i * 4, py + 10 + i * 3, px - 34 - i * 4, py + 16 + i * 3, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [222, "rasga"], [250, "dor"], [318, "pingo"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
