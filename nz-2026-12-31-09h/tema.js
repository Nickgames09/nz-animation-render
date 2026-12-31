// TEMA NZ (original): "Se voce tem SOLUCO, quem ta apertando o botao?" SE_VOCE.
// Motor/base: talescavalcanti/reel-corpo-por-dentro (MIT, commit pinado no
// workflow) via GitHub Actions. Identidade NZ: paleta teal/ambar, torso +
// diafragma-trampolim proprios, nada da agulha do teste. Sem sangue/ferida:
// lesao FECHADA (abertura minima, sangue 0, celulas [], cura alem do fim,
// curativo false, estouro "pancada" — correcoes comprovadas 2026-12-27/29).
// Ciencia: diafragma contrai de repente, ar entra, glote fecha = "hic";
// nervo vago/frenico irritado (comer rapido, gas); segurar o ar/agua gelada
// pode resetar. Fonte: Cleveland Clinic (fontes.md). Voz 33,42s; bruto 34s.
// v2 (pos-QA REPROVADO 2026-12-31): rotulos sem ! : . (fonte pixel), janela
// do SOLUCO termina antes do mergulho e a do voto comeca dentro do HUD com
// alvo no torso (alvo na cabeca sai da tela no zoom da volta); volta em
// 1620 p/ o pullback do motor terminar antes da fala do voto; copo+mao+
// braco conectados desenhados no corpo (no agressor o copo saia da tela
// com o dx da volta); boca calma desenhada na volta em coords fixas.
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

// rosto calmo da volta: cobre boca aberta/olho arregalado do corpo com pele
// (239,189,160 = base amostrada da folha) e redesenha olho/boca relaxados.
// Coords FIXAS: nao usar o dx do agressor, que desliza p/ fora na volta.
function NZcalma(B) {
  pinta(B, () => {
    const pele = [239, 189, 160];
    fillPoly([[118, 84], [148, 84], [148, 118], [118, 118]], ...pele); // olho+sobrancelha
    fillPoly([[118, 84], [148, 84], [148, 90], [118, 90]], ...NZSO.cabelo); // repoe a franja
    fillPoly([[126, 97], [143, 97], [143, 110], [126, 110]], 250, 250, 246);
    fillPoly([[132, 100], [139, 100], [139, 108], [132, 108]], 30, 30, 36);
    line(124, 92, 145, 90, 38, 32, 40); // sobrancelha relaxada
    const boca = [];
    for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; boca.push([140 + Math.cos(a) * 14, 140 + Math.sin(a) * 17]); }
    fillPoly(boca, ...pele); // apaga a boca aberta do "hic"
    for (let i = 0; i < 8; i++) { // sorriso fechado calmo
      const a1 = Math.PI * (0.15 + i * 0.1), a2 = Math.PI * (0.15 + (i + 1) * 0.1);
      line(140 + Math.cos(a1) * 11, 136 + Math.sin(a1) * 8,
           140 + Math.cos(a2) * 11, 136 + Math.sin(a2) * 8, 120, 44, 52);
    }
    const bochecha = [];
    for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; bochecha.push([116 + Math.cos(a) * 9, 148 + Math.sin(a) * 6]); }
    fillPoly(bochecha, 246, 170, 150);
  });
}
const TEMA = {
  nome: "nz-soluco-diafragma",
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 1500, volta: 1620, curativo: 1621, fim: 2040 },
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
          if (cap >= 1.05) continue;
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
            const rx = wx - 206, ry = wy - 288, rr = Math.hypot(rx, ry);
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
  camera: [[124, 1.12, 135, 240], [220, 1.3, 134, 228], [460, 1.55, 134, 218], [730, 1.7, 120, 210], [960, 1.45, 134, 240], [1210, 1.5, 150, 248], [1500, 1.3, 135, 242], [1620, 1.25, 135, 236], [1800, 1.12, 135, 248], [1980, 1.12, 135, 262]],
  lapsos: [[700, "HIC 1"], [950, "HIC 2"], [1200, "HIC 3"], [1460, "RESET"]],
  hudFim: "SOLUÇA OU SEGURA",
  // fonte pixel sem ! : . (acentos/cedilha passam, log 2026-12-31);
  // janelas fora das transicoes de camera p/ o alvo nao sair da tela.
  rotulos: [
    { s: "SOLUÇO", q: [10, 90], alvo: [140, 140], pos: [172, 64] },
    { s: "DIAFRAGMA", q: [200, 430], alvo: [134, 232], pos: [12, 78] },
    { s: "GLOTE FECHOU", q: [470, 700], alvo: [134, 174], pos: [128, 72] },
    { s: "NERVO IRRITADO", q: [730, 930], alvo: [104, 200], pos: [116, 78] },
    { s: "GATILHO GÁS", q: [960, 1180], alvo: [98, 294], pos: [12, 78] },
    { s: "RESETANDO", q: [1210, 1470], alvo: [206, 288], pos: [118, 78] },
    { s: "NÃO É O ESTÔMAGO", q: [1500, 1610], alvo: [134, 232], pos: [96, 84] },
    { s: "SOLUÇA OU SEGURA", q: [1650, 2010], alvo: [150, 252], pos: [58, 344] },
  ],
  fora: {
    ferida: [150, 238], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0,
    balanco: 8, estouro: "pancada", curativo: false,
    fundo(B) { cenarioInterno(B, { janela: [196, 18, 62, 76] }); },
    corpo(B) { // pessoa grande de perfil (~59% da altura), copo na mao
      pinta(B, () => { // sombra de contato
        const pts = [];
        for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([128 + Math.cos(a) * 104, 334 + Math.sin(a) * 13]); }
        fillPoly(pts, 52, 44, 40);
      });
      carne(B, [[88, 146], [120, 146], [122, 202], [86, 202]], { vol: 10 }); // pescoco ligado
      const cab = [];
      for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; cab.push([104 + Math.cos(a) * 54, 104 + Math.sin(a) * 58]); }
      carne(B, cab, { vol: 16 }); // cabeca grande (x50-158, y46-162)
      carne(B, [[148, 108], [168, 122], [149, 134]], { vol: 6 }); // nariz de perfil ligado
      pinta(B, () => { // cabelo + olho arregalado + boca aberta do "hic"
        const cap = [];
        for (let i = 0; i <= 16; i++) { const a = Math.PI + i / 16 * Math.PI; cap.push([104 + Math.cos(a) * 55, 104 + Math.sin(a) * 59]); }
        cap.push([159, 88], [49, 88]);
        fillPoly(cap, ...NZSO.cabelo);
        fillPoly([[84, 108], [94, 108], [94, 124], [84, 124]], 226, 168, 132); // orelha
        fillPoly([[122, 92], [141, 92], [141, 111], [122, 111]], 250, 250, 246);
        fillPoly([[130, 97], [138, 97], [138, 106], [130, 106]], 30, 30, 36);
        const boca = [];
        for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; boca.push([140 + Math.cos(a) * 12, 140 + Math.sin(a) * 15]); }
        fillPoly(boca, 120, 44, 52);
        const lingua = [];
        for (let i = 0; i <= 12; i++) { const a = i / 12 * Math.PI * 2; lingua.push([140 + Math.cos(a) * 7, 148 + Math.sin(a) * 5]); }
        fillPoly(lingua, 196, 96, 104);
        line(118, 86, 144, 82, 38, 32, 40); // sobrancelha levantada
      });
      pinta(B, () => { // camisa teal NZ: torso largo ate a base
        fillPoly([[36, 202], [158, 192], [208, 228], [218, 334], [28, 334], [22, 246]], ...NZSO.camisa);
        fillPoly([[36, 202], [72, 198], [62, 334], [28, 334], [22, 246]], ...NZSO.camisaS);
        fillPoly([[84, 194], [126, 194], [105, 224]], ...NZSO.camisaS); // gola
        const sombraCopo = []; // contato do copo/mao sobre a camisa
        for (let i = 0; i <= 16; i++) { const a = i / 16 * Math.PI * 2; sombraCopo.push([196 + Math.cos(a) * 30, 272 + Math.sin(a) * 10]); }
        fillPoly(sombraCopo, ...NZSO.camisaS);
      });
      // braco conectado: manga no ombro -> cotovelo -> antebraco -> mao no copo
      pinta(B, () => { // manga teal sobre o ombro/braco superior
        fillPoly([[182, 208], [222, 234], [232, 292], [204, 308], [184, 258]], ...NZSO.camisa);
        fillPoly([[182, 208], [200, 218], [196, 300], [184, 258]], ...NZSO.camisaS);
      });
      carne(B, [[206, 304], [234, 292], [214, 242], [194, 250]], { vol: 9 }); // antebraco cotovelo->pulso
      pinta(B, () => { // copo d'agua gelada (gelo + canudo), base na mao
        fillPoly([[178, 198], [216, 198], [210, 252], [184, 252]], 196, 228, 238);
        fillPoly([[180, 214], [214, 214], [210, 252], [184, 252]], 92, 178, 220);
        fillPoly([[186, 220], [197, 220], [197, 231], [186, 231]], 244, 252, 255); // gelo
        fillPoly([[200, 232], [209, 232], [209, 241], [200, 241]], 244, 252, 255); // gelo
        fillPoly([[182, 202], [187, 202], [189, 248], [185, 248]], 240, 250, 252); // brilho do vidro
        line(210, 174, 202, 206, 255, 120, 120); // canudo
        line(211, 174, 203, 206, 214, 84, 84);
      });
      carne(B, [[180, 240], [214, 240], [216, 264], [182, 264]], { vol: 8 }); // mao segurando a base do copo
      pinta(B, () => { // dedos sobre o vidro + polegar do outro lado
        for (let i = 0; i < 3; i++) {
          const fx = 186 + i * 9;
          fillPoly([[fx, 232], [fx + 7, 232], [fx + 7, 248], [fx, 248]], 239, 189, 160);
          line(fx, 232, fx + 7, 232, 196, 140, 110);
        }
        fillPoly([[210, 234], [218, 238], [216, 254], [209, 250]], 239, 189, 160); // polegar
      });
      dobra(B, 94, 178, 112, 194, -2); // dobra do pescoco
      dobra(B, 206, 292, 220, 298, 2); // dobra do cotovelo
    },
    feridaFora() {}, // sem rasgo: pessoa inteira, so solucando
    desfecho(B) { if (B) NZcalma(B); }, // volta: rosto calmo (coords fixas)
    agressor(B, f, dx) { // estouro do "hic" + bolhas; na volta, rosto calmo
      const ox = Math.round(dx || 0);
      const volta = f > 1620;
      if (volta) {
        NZcalma(B); // boca fechada, sem depender do dx que sai da tela
        pinta(B, () => { // brilhinhos de gelo ao redor do copo (coords fixas)
          for (let i = 0; i < 5; i++) {
            const a = i * 1.256 + f * 0.04;
            const bx = 197 + Math.cos(a) * 34, by = 224 + Math.sin(a) * 30;
            line(bx - 3, by, bx + 3, by, 210, 238, 244);
            line(bx, by - 3, bx, by + 3, 210, 238, 244);
          }
        });
        return;
      }
      pinta(B, () => {
        const p = ((f - 8) % 320 + 320) % 320;
        const s = p < 90 ? 16 - p * 0.1 : 6; // estouro encolhe = movimento sempre
        for (let i = 0; i < 6; i++) {
          const a = i * 1.047 + f * 0.05;
          line(164 + ox + Math.cos(a) * 9, 134 + Math.sin(a) * 9,
               164 + ox + Math.cos(a) * (9 + s), 134 + Math.sin(a) * (9 + s), 255, 184, 64);
        }
        for (let i = 0; i < 5; i++) { // bolhinhas subindo da barriga
          const bx = 96 + ox + i * 14, by = 318 - ((f * 0.8 + i * 17) % 44);
          line(bx - 3, by, bx + 3, by, 210, 238, 244);
          line(bx, by - 3, bx, by + 3, 210, 238, 244);
        }
      });
    },
  },
  sons: [[8, "impacto_leve"], [700, "impacto_leve"], [1460, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
