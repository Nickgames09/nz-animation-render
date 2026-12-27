// TEMA NZ (original): "Estalar os dedos da artrose?" — SE_VOCE mito do corpo.
// Motor/base: talescavalcanti/reel-corpo-por-dentro (MIT, commit pinado no workflow).
// Identidade NZ por cima: paleta teal/ambar, cenario e rotulos proprios, nada da
// agulha do teste. Sem sangue (correcao 2, pos-QA 2026-12-27): lesao FECHADA
// (sem boca => ABERTA=false desliga vao/topo/rede/estouro-de-contato/celulas
// padrao do motor), estouro "pancada", feridaFora/desfecho vazios (sem rasgo,
// sem cicatriz, sem curativo), curativo:false, transborda 0, fases de cura
// alem do fim (quadros > 1740), manchas alfa 0, sangue 0, celulas [].
// Ciencia: o som e a bolha de gas nascendo no liquido sinovial (cavitacao);
// Unger estalou uma mao por 50 anos, 2x/dia, sem artrose; estudos maiores nao
// acharam ligacao com osteoartrite. Fontes em fontes.md.
const NZED = {
  osso: [C(246, 238, 218), C(228, 214, 182), C(196, 176, 140)],
  cartilagem: C(150, 216, 208), fluido: C(38, 150, 158), fluidoL: C(84, 196, 196),
  bolha: C(238, 252, 252), bolhaB: C(160, 226, 232), ambar: C(255, 184, 64),
  out: C(26, 40, 48), pele: [232, 178, 138], peleS: [196, 138, 100],
  manga: [18, 128, 140], unha: [246, 226, 216],
};
// raio da bolha por quadro: nasce (420-700), estoura o som (700-820),
// pulsa durante os anos do estudo (820-1200), dissolve no resultado.
function NZraioBolha(tau) {
  if (tau < 420) return 2;
  if (tau < 700) return 2 + 24 * (tau - 420) / 280;
  if (tau < 820) return 26 - 6 * (tau - 700) / 120;
  if (tau < 1200) return 15 + 7 * Math.abs(Math.sin((tau - 820) / 55));
  return Math.max(5, 15 - (tau - 1200) / 60);
}
const TEMA = {
  nome: "nz-estalar-dedos-artrose",
  // curativo = volta+1 mantido so como ancora do HUD "50 ANOS DEPOIS"
  // (hudFim entra em curativo+16); nao ha curativo desenhado em janela
  // nenhuma (fora.curativo false + desfecho vazio, correcao 2).
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 1200, volta: 1320, curativo: 1321, fim: 1740 },
  tecido: "gordura",
  // Lesao FECHADA (sem "boca"): no motor, ABERTA=false desliga pintaVao
  // (poca/carne viva/cicatriz interna), pintaTopo (cupula de sangue/hemacias),
  // pintaRede (plaquetas/fibrina), o estouro de contato com cellChunk
  // (aglomerado rosa em q~270) e as celulas padrao. x/fundo so ancoram o
  // nervo/manchas; cicatriz 0 por seguranca. Nao ha ferida: e uma junta.
  lesao: { x: 134, inclina: 0.02, fundo: 200, cicatriz: 0 },
  transborda: 0, // nada de sangue acima da pele, em nenhuma janela
  // cura/ferida DESATIVADAS: janelas alem do ultimo quadro (1740).
  cura: { sangra: [1800, 1900], plaquetas: [1800, 1900], fibrina: [1800, 1900], crosta: [1800, 1900], neutrofilos: [1800, 1900], macrofagos: [1800, 1900], granulacao: [1800, 1900], epiderme: [1800, 1900], cascaCai: [1800, 1900], colageno: [1800, 1900] },
  dor: [[1800, 1900]],
  inchaco: [{ x: 134, larg: 56, h: [[330, 0], [1740, 0]] }],
  manchas: [{ x: 134, y: 226, rx: 70, ry: 58, y0: 168, borda: 0.8, tons: [[330, [38, 150, 158], 0], [1740, [38, 150, 158], 0]] }],
  agressor: {
    // contato alem do fim + amassa 0: sem dentada no tecido nem estouro de
    // contato (cellChunk rosa) em nenhuma janela, mesmo se boca voltar.
    contato: 1800, amassa: { prof: 0 },
    // ponta = pressao da outra mao dobrando o dedo (trajetoria rasa, sem furar)
    ponta: [[175, -40], [205, 60], [222, 110], [246, 150], [270, 180], [300, 196], [340, 200], [400, 200]],
    corte(cam, tau) { // interior da junta: dois ossos, cartilagem, liquido, bolha
      if (tau < 110) return;
      const r = NZraioBolha(tau);
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < 270; x++) {
          const [wx, wy] = S2W(cam, x, y);
          const dx = wx - 134, dy = wy - 226;
          // capsula da junta (anel teal escuro)
          const cap = (dx / 74) ** 2 + (dy / 82) ** 2;
          if (cap > 0.92 && cap < 1.04) { put(x, y, NZED.out); continue; }
          if (cap >= 1.04) continue;
          // ossos: extremidades arredondadas a esquerda e a direita do espaco
          const gap = 17 + 5 * Math.min(1, Math.max(0, (tau - 420) / 280));
          const ossoE = wx < 134 - gap && Math.abs(dy) < 56 - Math.max(0, (118 - wx)) * 0.12;
          const ossoD = wx > 134 + gap && Math.abs(dy) < 56 - Math.max(0, (wx - 150)) * 0.12;
          if (ossoE || ossoD) {
            const perto = Math.abs(Math.abs(dx) - gap) < 5; // cartilagem na ponta
            const n = vnoise(wx / 9, wy / 9, 7);
            put(x, y, perto ? NZED.cartilagem : n > 0.62 ? NZED.osso[0] : n > 0.3 ? NZED.osso[1] : NZED.osso[2]);
            continue;
          }
          // liquido sinovial no espaco entre os ossos
          const d = Math.hypot(dx, dy);
          if (d < r) { // bolha de gas
            put(x, y, d > r - 2.5 ? NZED.bolhaB : NZED.bolha);
          } else if (tau > 690 && tau < 790 && Math.abs(d - (r + (tau - 690) * 0.35)) < 2) {
            put(x, y, NZED.ambar); // onda do crec
          } else {
            put(x, y, vnoise(wx / 6, wy / 6, 13) > 0.72 ? NZED.fluidoL : NZED.fluido);
          }
        }
      }
    },
  },
  celulas: [],
  camera: [[124, 1.12, 135, 240], [200, 1.25, 134, 232], [330, 1.45, 134, 226], [560, 1.7, 134, 226], [760, 1.85, 134, 226], [900, 1.5, 134, 226], [1150, 1.5, 134, 226], [1320, 1.25, 135, 236], [1500, 1.12, 135, 248], [1680, 1.12, 135, 262]],
  lapsos: [[900, "ANO 1"], [985, "ANO 10"], [1070, "ANO 25"], [1155, "ANO 50"]],
  hudFim: "50 ANOS DEPOIS",
  rotulos: [
    { s: "ESTALOU", q: [10, 100], alvo: [104, 226], pos: [150, 70] },
    { s: "NÃO É O OSSO", q: [230, 340], alvo: [116, 226], pos: [16, 80] },
    { s: "JUNTA DO DEDO", q: [360, 480], alvo: [134, 226], pos: [140, 74] },
    { s: "LÍQUIDO DA JUNTA", q: [500, 620], alvo: [134, 200], pos: [14, 78] },
    { s: "BOLHA DE GÁS", q: [640, 750], alvo: [134, 226], pos: [150, 80] },
    { s: "CREC", q: [765, 855], alvo: [134, 226], pos: [176, 96] },
    { s: "SÓ UMA MÃO", q: [910, 1015], alvo: [110, 226], pos: [16, 80] },
    { s: "2X POR DIA", q: [1030, 1125], alvo: [158, 226], pos: [150, 74] },
    { s: "36 500 ESTALOS", q: [1140, 1250], alvo: [134, 226], pos: [14, 84] },
    { s: "ZERO ARTROSE", q: [1265, 1380], alvo: [134, 226], pos: [138, 78] },
    { s: "MÃOS IGUAIS", q: [1400, 1515], alvo: [104, 226], pos: [16, 88] },
    { s: "ESTALA OU NÃO", q: [1560, 1710], alvo: [104, 226], pos: [126, 110] },
  ],
  fora: {
    // Correcao 2 (QA 2026-12-27): os padroes do motor eram a causa dos
    // residuos — estouro "sangue" (burstSplat vermelho q9-q17 mesmo com
    // sangue 0, pelo piso Math.max(0.5, sangue)), feridaFora padrao
    // (woundHole: pontinho vermelho na junta q~24-q112) e o ramo final
    // padrao (cicatriz rosa q>=curativo + curativoVoa). Desligados todos:
    // estouro "pancada", feridaFora/desfecho vazios, curativo false.
    // corte/abertura minusculos nao-zero so p/ nao zerar divisor do motor
    // se algum caminho padrao voltar; hoje nenhum dos dois e desenhado.
    ferida: [104, 226], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0,
    balanco: 8, estouro: "pancada", curativo: false,
    fundo(B) { cenarioInterno(B, { janela: [18, 20, 64, 78] }); },
    corpo(B) { dedo(B); },
    feridaFora() {}, // sem rasgo/filete/gota: o dedo esta inteiro, so estala
    desfecho() {}, // volta = dedo inteiro em zoom-out, sem cicatriz/curativo
    agressor(B, f, dx) { // outra mao pinçando o dedo e dobrando: estala
      // Redesenho pos-QA: os poligonos achatados de pele chapada liam como
      // curativo/band-aid no gancho. Agora carne() (mesma pele/contorno/
      // sombreamento do dedo()), dedos grossos e arredondados ligados a
      // palma e a manga, unhas e dobras de junta. ox acompanha o recuo
      // do corpo p/ a pinca nao deslizar.
      const ox = Math.round(dx || 0), P = (pts) => pts.map(([x, y]) => [x + ox, y]);
      const press = f < 8 ? f * 0.8 : 6.4 + Math.min(3, (f - 8) * 0.05);
      pinta(B, () => { // manga teal NZ entrando pela direita, com punho
        fillPoly(P([[284, 66], [284, 210], [250, 198], [236, 148], [238, 98], [256, 72]]), ...NZED.manga);
        fillPoly(P([[258, 72], [238, 98], [236, 148], [250, 198], [240, 202], [226, 150], [228, 96], [246, 68]]), 12, 92, 102);
      });
      // indicador por baixo, apoiando a parte de baixo do dedo
      carne(B, P([[254, 166], [222, 194], [198, 230], [180, 256 - press * 0.3],
        [178, 272 - press * 0.3], [194, 280 - press * 0.3], [214, 266],
        [236, 230], [256, 200], [264, 180]]), { vol: 12 });
      // dorso da mao ligando manga, indicador e polegar
      carne(B, P([[284, 82], [240, 86], [216, 108], [208, 140], [216, 168],
        [240, 186], [284, 192]]), { vol: 14 });
      // polegar por cima, ponta pressionando o topo do dedo (perto da junta)
      carne(B, P([[248, 94], [216, 106], [184, 138], [160, 170 + press * 0.5],
        [148, 188 + press], [154, 202 + press], [172, 204 + press],
        [192, 186 + press * 0.4], [218, 156], [242, 128], [256, 110]]), { vol: 12 });
      unha(B, 162 + ox, 190 + press, 11, 6, -0.7); // unha do polegar
      unha(B, 190 + ox, 266 - press * 0.3, 10, 5.5, 0.6); // unha do indicador
      dobra(B, 196 + ox, 132, 210 + ox, 150, -2); // juntas do polegar
      dobra(B, 176 + ox, 160, 190 + ox, 176, -2);
      dobra(B, 212 + ox, 222, 228 + ox, 234, 2); // juntas do indicador
      dobra(B, 196 + ox, 250, 210 + ox, 260, 2);
      pinta(B, () => {
        // explosao do crec na junta logo apos o impacto
        if (f >= 6 && f <= 46) {
          const rr = 16 + (f - 6) * 1.1;
          for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4 + 0.4;
            line(104 + ox + Math.cos(a) * rr * 0.55, 226 + Math.sin(a) * rr * 0.55,
                 104 + ox + Math.cos(a) * rr, 226 + Math.sin(a) * rr, 255, 184, 64);
          }
        }
        if (f < 8) for (let i = 0; i < 4; i++) line(196 + i * 6, 150 - i * 8, 214 + i * 6, 138 - i * 8, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [700, "impacto_leve"], [1155, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
