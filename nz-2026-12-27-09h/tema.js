// TEMA NZ (original): "Estalar os dedos da artrose?" — SE_VOCE mito do corpo.
// Motor/base: talescavalcanti/reel-corpo-por-dentro (MIT, commit pinado no workflow).
// Identidade NZ por cima: paleta teal/ambar, cenario e rotulos proprios, nada da
// agulha do teste. Sem sangue: fases de ferida/cura do motor ficam alem do fim
// (quadros > 1740), manchas com alfa 0, sangue 0, sem celulas de defesa.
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
  // curativo = volta+1: a janela do curativo do motor [volta, curativo) fica
  // com 1 quadro (era 1320-1500 e o band-aid aparecia no dedo "ZERO ARTROSE").
  // +1 em vez de igual p/ nao zerar divisor de progresso da fase.
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 1200, volta: 1320, curativo: 1321, fim: 1740 },
  tecido: "gordura",
  // "lesao" reaproveitada como o espaco da junta: nao fecha, nao cicatriza.
  lesao: { x: 134, inclina: 0.02, fundo: 200, cicatriz: 0,
    boca: [[154, 10], [200, 12], [240, 12], [258, 8]],
    fecha: [[330, 0.15], [1740, 0.15]] },
  // cura/ferida DESATIVADAS: janelas alem do ultimo quadro (1740).
  cura: { sangra: [1800, 1900], plaquetas: [1800, 1900], fibrina: [1800, 1900], crosta: [1800, 1900], neutrofilos: [1800, 1900], macrofagos: [1800, 1900], granulacao: [1800, 1900], epiderme: [1800, 1900], cascaCai: [1800, 1900], colageno: [1800, 1900] },
  dor: [[1800, 1900]],
  inchaco: [{ x: 134, larg: 56, h: [[330, 0], [1740, 0]] }],
  manchas: [{ x: 134, y: 226, rx: 70, ry: 58, y0: 168, borda: 0.8, tons: [[330, [38, 150, 158], 0], [1740, [38, 150, 158], 0]] }],
  agressor: {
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
    // corte/abertura ~0: sem risquinho de cicatriz pos-curativo (q1530/q1620
    // na folha) nem corte vermelho no zoom; valores minusculos, nao zero,
    // p/ nao zerar divisor/escala do motor.
    ferida: [104, 226], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0, balanco: 8, curativoAng: 1.2,
    fundo(B) { cenarioInterno(B, { janela: [18, 20, 64, 78] }); },
    corpo(B) { dedo(B); },
    agressor(B, f, dx) { // outra mao segurando a ponta do dedo e dobrando: estala
      const dobra = f < 8 ? f * 1.5 : 12 + Math.min(10, (f - 8) * 0.35);
      pinta(B, () => {
        // manga teal NZ entrando pela direita
        fillPoly([[270, 96], [270, 196], [226, 188], [222, 110]], ...NZED.manga);
        // polegar por cima, indicador por baixo, pinçando a ponta do dedo
        fillPoly([[238, 118], [196, 168], [150, 206 + dobra * 0.4], [128, 196 + dobra * 0.4], [176, 148], [220, 104]], ...NZED.pele);
        fillPoly([[238, 118], [196, 168], [150, 206 + dobra * 0.4], [176, 148], [220, 104]], ...NZED.peleS);
        fillPoly([[240, 196], [198, 226], [152, 240 + dobra * 0.3], [140, 224 + dobra * 0.3], [188, 204], [226, 182]], ...NZED.pele);
        disc(146, 202 + dobra * 0.4, 7, C(...NZED.unha)); // unha do polegar
        line(238, 118, 150, 206 + dobra * 0.4, 26, 40, 48);
        line(240, 196, 152, 240 + dobra * 0.3, 26, 40, 48);
        // explosao do crec na junta logo apos o impacto
        if (f >= 6 && f <= 46) {
          const rr = 16 + (f - 6) * 1.1;
          for (let i = 0; i < 8; i++) {
            const a = i * Math.PI / 4 + 0.4;
            line(104 + Math.cos(a) * rr * 0.55, 226 + Math.sin(a) * rr * 0.55,
                 104 + Math.cos(a) * rr, 226 + Math.sin(a) * rr, 255, 184, 64);
          }
        }
        if (f < 8) for (let i = 0; i < 4; i++) line(196 + i * 6, 150 - i * 8, 214 + i * 6, 138 - i * 8, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [700, "impacto_leve"], [1155, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
