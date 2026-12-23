// TEMA NZ (original): "se voce furar o dedo com uma agulha de costura" — furo fino e raso:
// atravessa a epiderme, encosta nas papilas (capilar + nervo), sangra uma gotinha,
// plaquetas tampam, inflamacao limpa e a pele fecha em dias, quase sem marca.
// Teste do repo talescavalcanti/reel-corpo-por-dentro (MIT) — arte/texto NZ proprios.
const NZAG = {
  metal: [C(238, 242, 246), C(186, 196, 206), C(128, 140, 154), C(84, 94, 108)],
  out: C(34, 36, 46), fio: C(214, 48, 64), fioS: C(150, 28, 44),
};
const TEMA = {
  nome: "nz-agulha-de-costura",
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 420, volta: 1560, curativo: 1626, fim: 1740 },
  tecido: "gordura",
  lesao: { x: 134, inclina: 0.10, fundo: 258, cicatriz: 0,
    boca: [[154, 6], [200, 5], [222, 4], [250, 2.5], [258, 1]],
    fecha: [[330, 1], [720, 0.55], [1120, 0.25], [1460, 0]] },
  cura: { sangra: [322, 430], plaquetas: [450, 560], fibrina: [530, 700], crosta: [680, 790], neutrofilos: [810, 1030], macrofagos: [970, 1280], granulacao: [1050, 1280], epiderme: [1250, 1420], cascaCai: [1440, 1490], colageno: [1320, 1530] },
  dor: [[250, 460]],
  inchaco: [{ x: 134, larg: 56, h: [[330, 0], [720, 6], [1020, 7], [1280, 2], [1460, 0]] }],
  manchas: [{ x: 134, y: 228, rx: 78, ry: 62, y0: 164, borda: 0.8, tons: [[660, [230, 70, 90], 0], [840, [230, 70, 90], 0.28], [1020, [230, 70, 90], 0.3], [1300, [230, 90, 100], 0]] }],
  agressor: {
    ponta: [[175, -40], [205, 96], [222, 154], [246, 190], [270, 228], [290, 252], [304, 262], [318, 262], [342, 262], [362, 170], [384, 40], [400, -60]],
    corte(cam, tau) { // agulha de costura no corte: haste metalica fina, olho no topo, fio vermelho ondulando
      const y1 = this.ponta_(tau); if (y1 < 0) return;
      const hw = 2.3;
      const [, ya] = W2S(cam, 0, y1), [xc] = W2S(cam, LES.x, 0);
      for (let y = 0; y < Math.min(LH, ya); y++) {
        const wy = S2W(cam, 0, y)[1], k = y1 - wy;
        const w = Math.max(0.8, (k < 14 ? 0.8 + hw * k / 14 : hw) * cam.s);
        const x0 = xc + (wy - SKIN) * LES.inclina * cam.s;
        for (let x = Math.floor(x0 - w - 1); x <= x0 + w + 1; x++) {
          const u = (x + 0.5 - x0) / w; if (Math.abs(u) > 1) { put(x, y, NZAG.out); continue; }
          const sang = tau > 300 && wy > 150 && vnoise(x / 3, wy / 6, 41) > 0.6;
          put(x, y, sang ? C(190, 30, 44) : u < -0.4 ? NZAG.metal[0] : u < 0.1 ? NZAG.metal[1] : u < 0.6 ? NZAG.metal[2] : NZAG.metal[3]);
        }
        // olho da agulha: fenda escura perto do topo da haste
        if (k > 150 && k < 178) {
          const xe = Math.round(x0), ye = y;
          put(xe, ye, NZAG.out); if (cam.s > 1.2) put(xe + 1, ye, NZAG.out);
        }
      }
      // fio vermelho saindo do olho, ondulando para cima
      for (let i = 0; i < 46; i++) {
        const wy = y1 - 164 - i * 3.2; if (wy < -30) break;
        const [fx, fy] = W2S(cam, LES.x + (wy - SKIN) * LES.inclina + 6 + 9 * Math.sin(i * 0.55), wy);
        put(Math.round(fx), Math.round(fy), i % 3 ? NZAG.fio : NZAG.fioS);
        if (cam.s > 1.2) put(Math.round(fx) + 1, Math.round(fy), NZAG.fioS);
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
    { s: "AGULHA FINA", q: [190, 266], alvo: [136, 120], pos: [16, 82] },
    { s: "NERVO ACORDOU", q: [292, 368], alvo: [112, 240], pos: [16, 92] },
    { s: "SANGUE SOBE", q: [400, 476], alvo: [137, 228], pos: [150, 74] },
    { s: "PLAQUETAS", q: [545, 625], alvo: [132, 204], pos: [18, 78] },
    { s: "TAMPÃO FECHANDO", q: [650, 736], alvo: [135, 230], pos: [140, 86] },
    { s: "CASQUINHA", q: [760, 840], alvo: [130, 150], pos: [22, 92] },
    { s: "NEUTRÓFILOS", q: [890, 970], alvo: "neutrofilo", pos: [164, 78] },
    { s: "MACRÓFAGOS", q: [1074, 1154], alvo: "macrofago", pos: [16, 84] },
    { s: "PELE FECHANDO", q: [1300, 1386], alvo: [131, 196], pos: [16, 88] },
    { s: "QUASE SUMIU", q: [1642, 1722], alvo: [104, 226], pos: [150, 128] },
  ],
  fora: {
    ferida: [104, 226], corte: [[-2, -6], [2, 6]], abertura: 1.3, sangue: 0.35, balanco: 6, curativoAng: 1.2,
    fundo(B) { cenarioInterno(B, { janela: [176, 24, 74, 84] }); },
    corpo(B) { dedo(B); },
    agressor(B, f, dx) { // agulha diagonal furando o dedo, fio vermelho atras
      if (f > 94) return;
      const k = f < 8 ? -30 + f * 3.75 : f < 26 ? (f - 8) * 1.6 : 29 + (f - 26) * 7;
      const px = 104 + k * 0.55, py = 226 - k * 0.83; // ponta
      const ex = px + 88, ey = py - 132;               // olho/top da agulha
      pinta(B, () => {
        // fio ondulando do olho para fora da tela
        for (let i = 0; i < 40; i++) {
          const t = i / 40, fx = ex + t * 90 + 10 * Math.sin(i * 0.6), fy = ey - t * 70;
          line(fx, fy, fx + 3, fy - 2, 214, 48, 64); line(fx, fy + 1, fx + 3, fy - 1, 150, 28, 44);
        }
        // haste: poligono fino ponta->olho com luz/sombra
        const dxn = ex - px, dyn = ey - py, L = Math.hypot(dxn, dyn), nx = -dyn / L, ny = dxn / L;
        fillPoly([[px, py], [ex + nx * 3, ey + ny * 3], [ex - nx * 3, ey - ny * 3]], 150, 160, 172);
        fillPoly([[px, py], [ex + nx * 3, ey + ny * 3], [ex, ey]], 232, 238, 244);
        line(px, py, ex + nx * 3, ey + ny * 3, 34, 36, 46);
        line(px, py, ex - nx * 3, ey - ny * 3, 34, 36, 46);
        // olho da agulha
        const ox = lerp(px, ex, 0.9), oy = lerp(py, ey, 0.9);
        disc(ox, oy, 3, C(34, 36, 46)); disc(ox, oy, 1.6, C(240, 240, 236));
        if (f < 8) for (let i = 0; i < 5; i++) line(px - 14 - i * 4, py + 10 + i * 3, px - 34 - i * 4, py + 16 + i * 3, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [222, "rasga"], [250, "dor"], [318, "pingo"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
