// TEMA NZ (original): "Se voce tem SOLUCO, quem ta apertando o botao?" SE_VOCE.
// Motor/base: talescavalcanti/reel-corpo-por-dentro (MIT, commit pinado no
// workflow) via GitHub Actions. Identidade NZ: paleta teal/ambar, torso +
// diafragma-trampolim proprios, nada da agulha do teste. Sem sangue/ferida:
// lesao FECHADA (abertura minima, sangue 0, celulas [], cura alem do fim,
// curativo false, estouro "pancada" — correcoes comprovadas 2026-12-27/29).
// Ciencia: diafragma contrai de repente, ar entra, glote fecha = "hic";
// nervo vago/frenico irritado (comer rapido, gas); segurar o ar/agua gelada
// podem ajudar, mas não garantem cura. Fonte: https://my.clevelandclinic.org/health/symptoms/17672-hiccups. Bruto visual 34s.
const NZSO = {
  fundoIn: C(30, 54, 66), fundoInL: C(42, 72, 84), out: C(24, 38, 46),
  pulmao: [C(244, 164, 168), C(232, 138, 148), C(252, 196, 196)],
  diaf: [C(214, 84, 96), C(192, 64, 80), C(238, 124, 128)],
  nervo: C(246, 214, 140), sinal: C(255, 184, 64), sinalL: C(255, 226, 140),
  estomago: [C(240, 178, 120), C(224, 152, 96)],
  camisa: [18, 128, 140], camisaS: [12, 92, 102], cabelo: [38, 32, 40],
};
// pulso do soluco: queda brusca do diafragma a cada ~5,3s; apos o reset
// (q1450) a amplitude cai p/ quase nada = circuito resetado.
function NZhic(tau) {
  const amp = tau >= 1450 ? 5 : 26;
  const p = ((tau - 240) % 320 + 320) % 320;
  return p < 110 ? amp * Math.exp(-p / 20) : 0;
}
const TEMA = {
  nome: "nz-soluco-diafragma",
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 1500, volta: 1770, curativo: 1771, fim: 2040 },
  tecido: "gordura",
  lesao: { x: 134, inclina: 0.02, fundo: 200, cicatriz: 0 },
  transborda: 0,
  cura: { sangra: [2200, 2300], plaquetas: [2200, 2300], fibrina: [2200, 2300], crosta: [2200, 2300], neutrofilos: [2200, 2300], macrofagos: [2200, 2300], granulacao: [2200, 2300], epiderme: [2200, 2300], cascaCai: [2200, 2300], colageno: [2200, 2300] },
  dor: [[2200, 2300]],
  inchaco: [{ x: 134, larg: 56, h: [[330, 0], [2040, 0]] }],
  manchas: [{ x: 134, y: 226, rx: 70, ry: 58, y0: 168, borda: 0.8, tons: [[330, [38, 150, 158], 0], [2040, [38, 150, 158], 0]] }],
  agressor: {
    contato: 2200, amassa: { prof: 0 },
    ponta: [[175, -40], [205, 60], [222, 110], [246, 150], [270, 180], [300, 196], [340, 200], [400, 200]],
    corte(cam, tau) { // interior: pulmoes + diafragma-trampolim + glote + nervo
      if (tau < 110) return;
      const drop = NZhic(tau);
      const gas = tau >= 960 && tau < 1210;
      const reset = tau >= 1210 && tau < 1500;
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < 270; x++) {
          const [wx, wy] = S2W(cam, x, y);
          const dx = wx - 134, dy = wy - 226;
          const cap = (dx / 98) ** 2 + (dy / 80) ** 2;
          if (cap > 0.94 && cap < 1.05) { put(x, y, NZSO.out); continue; }
          if (cap >= 1.05) { put(x, y, NZSO.fundoIn); continue; }
          // traqueia + glote (fecha quando o diafragma cai)
          if (Math.abs(wx - 134) < 9 && wy > 148 && wy < 196) {
            const fecha = drop > 12 && wy > 168 && wy < 180;
            if (Math.abs(wx - 134) > 6 || fecha) { put(x, y, NZSO.diaf[1]); continue; }
            const ar = ((wy + tau * 2.2) % 16 + 16) % 16 < 5; // ar correndo p/ dentro
            put(x, y, ar && drop <= 12 ? NZSO.sinalL : C(210, 232, 238)); continue;
          }
          // nervo dourado descendo ate o diafragma, pulsos viajando
          const nx = 104 + 14 * Math.sin((wy - 150) / 34);
          if (wy > 150 && wy < 252 && Math.abs(wx - nx) < 4) {
            const fase = ((wy - tau * 2.4) % 30 + 30) % 30;
            put(x, y, fase < 7 ? NZSO.sinalL : NZSO.nervo); continue;
          }
          // diafragma: cupula-trampolim que desce no soluco
          const domeY = 262 - 48 * Math.exp(-(((wx - 134) / 64) ** 2)) + drop;
          if (Math.abs(wy - domeY) < 8) {
            if (Math.abs(wy - domeY) > 5) { put(x, y, NZSO.out); continue; }
            const fibra = Math.floor((wx + 200) / 9) % 2;
            put(x, y, fibra ? NZSO.diaf[0] : NZSO.diaf[2]); continue;
          }
          // pulmoes (expandem quando o diafragma desce)
          const exp = 1 + drop / 90;
          const lp = ((wx - 90) / (36 * exp)) ** 2 + ((wy - 202) / (44 * exp)) ** 2;
          const rp = ((wx - 178) / (36 * exp)) ** 2 + ((wy - 202) / (44 * exp)) ** 2;
          if (lp < 1 || rp < 1) {
            const e = Math.min(lp, rp);
            if (e > 0.86) { put(x, y, NZSO.out); continue; }
            const n = vnoise(wx / 7, wy / 7, 7);
            put(x, y, n > 0.68 ? NZSO.pulmao[2] : n > 0.4 ? NZSO.pulmao[0] : NZSO.pulmao[1]); continue;
          }
          // estomago abaixo do diafragma, com bolhas de gas subindo
          const est = ((wx - 98) / 40) ** 2 + ((wy - 294) / 24) ** 2;
          if (est < 1) {
            if (est > 0.84) { put(x, y, NZSO.out); continue; }
            let bolha = false;
            if (gas) for (let i = 0; i < 7; i++) {
              const bx = 76 + i * 8, by = 306 - ((tau * 0.9 + i * 13) % 26);
              if ((wx - bx) ** 2 + (wy - by) ** 2 < 9) bolha = true;
            }
            put(x, y, bolha ? C(240, 250, 252) : (vnoise(wx / 8, wy / 8, 3) > 0.55 ? NZSO.estomago[0] : NZSO.estomago[1])); continue;
          }
          // relogio do reset (arco enchendo)
          if (reset) {
            const rx = wx - 178, ry = wy - 278, rr = Math.hypot(rx, ry);
            if (rr > 15 && rr < 20) {
              let ang = Math.atan2(ry, rx) + Math.PI / 2; if (ang < 0) ang += Math.PI * 2;
              const prog = (tau - 1210) / 290;
              put(x, y, ang / (Math.PI * 2) < prog ? NZSO.sinal : C(90, 120, 130)); continue;
            }
          }
          // costelas ao fundo (profundidade) + fundo interno
          const costela = Math.abs(((wy - 160) % 26 + 26) % 26) < 2 && Math.abs(dx) > 62;
          put(x, y, costela ? C(120, 150, 158) : (vnoise(wx / 7, wy / 7, 5) > 0.7 ? NZSO.fundoInL : NZSO.fundoIn));
        }
      }
    },
  },
  celulas: [],
  camera: [[124, 1.12, 135, 240], [220, 1.3, 134, 228], [460, 1.55, 134, 218], [730, 1.7, 120, 210], [960, 1.45, 134, 240], [1210, 1.5, 150, 248], [1500, 1.3, 135, 242], [1770, 1.12, 135, 252], [1980, 1.12, 135, 262]],
  lapsos: [[700, "HIC 1"], [950, "HIC 2"], [1200, "HIC 3"], [1460, "TENTATIVA"]],
  hudFim: "SOLUÇA OU SEGURA",
  rotulos: [
    { s: "SOLUÇO", q: [10, 84], alvo: [130, 140], pos: [150, 62] },
    { s: "DIAFRAGMA", q: [200, 430], alvo: [134, 232], pos: [12, 78] },
    { s: "GLOTE FECHOU", q: [470, 700], alvo: [134, 174], pos: [128, 72] },
    { s: "NERVO IRRITADO", q: [730, 930], alvo: [104, 200], pos: [116, 78] },
    { s: "GATILHO GÁS", q: [960, 1180], alvo: [98, 294], pos: [12, 78] },
    { s: "PODE AJUDAR", q: [1210, 1470], alvo: [178, 278], pos: [118, 78] },
    { s: "NÃO É O ESTÔMAGO", q: [1500, 1760], alvo: [134, 232], pos: [96, 84] },
    { s: "SOLUÇA OU SEGURA", q: [1790, 2010], alvo: [176, 145], pos: [92, 104] },
  ],
  fora: {
    ferida: [150, 238], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0,
    balanco: 8, estouro: "pancada", curativo: false,
    cameraFim: [[1766,1.18,135,190],[1850,1.15,135,192],[1950,1.08,135,212],[2028,1,135,240]],
    fundo(B) { cenarioInterno(B, { janela: [196, 18, 62, 76] }); },
    corpo(B) { // pessoa grande de perfil, torso ocupando o quadro
      pinta(B, () => { // sombra de contato
        const pts = [];
        for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([132 + Math.cos(a) * 96, 312 + Math.sin(a) * 12]); }
        fillPoly(pts, 52, 44, 40);
      });
      carne(B, [[86, 150], [112, 150], [114, 196], [84, 196]], { vol: 10 }); // pescoco ligado
      const cab = [];
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; cab.push([100 + Math.cos(a) * 46, 112 + Math.sin(a) * 50]); }
      carne(B, cab, { vol: 16 }); // cabeca grande
      pinta(B, () => { // cabelo + olho arregalado + boca aberta do "hic"
        const cap = [];
        for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; cap.push([100 + Math.cos(a) * 47, 112 + Math.sin(a) * 51]); }
        cap.push([147, 96], [53, 96]);
        fillPoly(cap, ...NZSO.cabelo);
        fillPoly([[116, 104], [132, 104], [132, 120], [116, 120]], 250, 250, 246);
        fillPoly([[122, 108], [129, 108], [129, 116], [122, 116]], 30, 30, 36);
        const boca = [];
        for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; boca.push([130 + Math.cos(a) * 11, 140 + Math.sin(a) * 14]); }
        fillPoly(boca, 120, 44, 52);
        line(112, 96, 134, 92, 38, 32, 40); // sobrancelha levantada
      });
      pinta(B, () => { // camisa teal NZ: torso largo ate a base
        fillPoly([[52, 196], [150, 188], [196, 226], [206, 312], [44, 312], [38, 238]], ...NZSO.camisa);
        fillPoly([[52, 196], [84, 192], [76, 312], [44, 312], [38, 238]], ...NZSO.camisaS);
      });
      carne(B, [[168, 214], [198, 232], [202, 286], [182, 300], [164, 262]], { vol: 11 }); // braco ligado ao ombro
      dobra(B, 92, 176, 108, 190, -2); // dobra do pescoco
    },
    feridaFora() {}, // sem rasgo: pessoa inteira, so solucando
    desfecho(B, f, dx) { // a função de retorno é chamada pelo motor, não agressor
      if (f <= 2020) {
        const ox=Math.round(dx||0);
        carne(B, [[180+ox,236],[193+ox,250],[205+ox,190],[189+ox,174]], {vol:9});
        this.agressor(B, f, dx);
      }
    }, // volta = mão, antebraço e copo visíveis; quadro final retoma o loop
    agressor(B, f, dx) { // estouro do "hic" + bolhas; na volta, copo d'agua gelada
      const ox = Math.round(dx || 0);
      const volta = f > 1770;
      pinta(B, () => {
        if (!volta) {
          const p = ((f - 8) % 320 + 320) % 320;
          const s = p < 90 ? 16 - p * 0.1 : 6; // estouro encolhe = movimento sempre
          for (let i = 0; i < 6; i++) {
            const a = i * 1.047 + f * 0.05;
            line(152 + ox + Math.cos(a) * 8, 132 + Math.sin(a) * 8,
                 152 + ox + Math.cos(a) * (8 + s), 132 + Math.sin(a) * (8 + s), 255, 184, 64);
          }
          for (let i = 0; i < 5; i++) { // bolhinhas subindo da barriga
            const bx = 120 + ox + i * 14, by = 292 - ((f * 0.8 + i * 17) % 44);
            line(bx - 3, by, bx + 3, by, 210, 238, 244);
            line(bx, by - 3, bx, by + 3, 210, 238, 244);
          }
        } else { // copo d'agua gelada perto da boca + gelo
          fillPoly([[158 + ox, 118], [192 + ox, 118], [186 + ox, 168], [164 + ox, 168]], 196, 228, 238);
          fillPoly([[160 + ox, 132], [190 + ox, 132], [186 + ox, 168], [164 + ox, 168]], 92, 178, 220);
          fillPoly([[168 + ox, 124], [178 + ox, 124], [178 + ox, 134], [168 + ox, 134]], 244, 252, 255);
          line(184 + ox, 96, 176 + ox, 130, 255, 120, 120); // canudo
        }
      });
      if (volta) carne(B, [[186 + ox, 158], [206 + ox, 166], [204 + ox, 188], [184 + ox, 184]], { vol: 8 }); // mao no copo
    },
  },
  sons: [[8, "impacto_leve"], [700, "impacto_leve"], [1460, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
