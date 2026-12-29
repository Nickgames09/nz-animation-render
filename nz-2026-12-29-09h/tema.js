// TEMA NZ (original): "Se seu pe dorme, nao e falta de sangue!" — SE_VOCE.
// Motor/base: talescavalcanti/reel-corpo-por-dentro (MIT, commit pinado no
// workflow). Identidade NZ por cima: paleta teal/ambar, pe + nervo proprios,
// nada da agulha do teste. Sem sangue/ferida: lesao FECHADA (sem boca =>
// ABERTA=false desliga vao/topo/rede/estouro-de-contato/celulas padrao),
// estouro "pancada", feridaFora/desfecho vazios, curativo:false, transborda
// 0, cura alem do fim, manchas alfa 0, sangue 0, celulas [] (correcoes
// comprovadas no slot 2026-12-27 09h, QA fix2 aprovado).
// Ciencia: sentar sobre o pe comprime temporariamente um nervo (e os vasinhos
// que o alimentam); os sinais param de passar = dormencia. Ao liberar, as
// fibras disparam de forma desordenada = formigamento, o pe "acordando".
// Fontes em fontes.md. Voz 26,95s; render bruto 28s/1680 quadros a 60fps.
const NZPE = {
  nervo: [C(246, 214, 140), C(232, 190, 110), C(252, 236, 190)],
  nervoOff: [C(150, 148, 128), C(132, 130, 112)],
  fundoIn: C(34, 58, 70), fundoInL: C(46, 76, 88),
  sinal: C(255, 184, 64), sinalL: C(255, 226, 140),
  out: C(26, 40, 48), calca: [18, 128, 140], calcaS: [12, 92, 102],
};
// aperto do nervo por quadro: 1 = apertado (sinal nao passa), solta em
// 860-1020 (fala "quando voce levanta"), 0 = livre com sinais baguncados.
function NZaperto(tau) {
  if (tau < 860) return 1;
  if (tau < 1020) return 1 - (tau - 860) / 160;
  return 0;
}
const TEMA = {
  nome: "nz-pe-dormente-nervo",
  // curativo = volta+1 so como ancora do HUD "PE ACORDADO" (hudFim entra em
  // curativo+16); nenhum curativo desenhado (fora.curativo false).
  quadros: { impacto: 8, mira: 60, mergulho: 94, corte: 124, rebobina: 150, lento: 175, lapso: 330, depois: 1140, volta: 1260, curativo: 1261, fim: 1680 },
  tecido: "gordura",
  lesao: { x: 134, inclina: 0.02, fundo: 200, cicatriz: 0 },
  transborda: 0,
  cura: { sangra: [1800, 1900], plaquetas: [1800, 1900], fibrina: [1800, 1900], crosta: [1800, 1900], neutrofilos: [1800, 1900], macrofagos: [1800, 1900], granulacao: [1800, 1900], epiderme: [1800, 1900], cascaCai: [1800, 1900], colageno: [1800, 1900] },
  dor: [[1800, 1900]],
  inchaco: [{ x: 134, larg: 56, h: [[330, 0], [1680, 0]] }],
  manchas: [{ x: 134, y: 226, rx: 70, ry: 58, y0: 168, borda: 0.8, tons: [[330, [38, 150, 158], 0], [1680, [38, 150, 158], 0]] }],
  agressor: {
    contato: 1800, amassa: { prof: 0 },
    ponta: [[175, -40], [205, 60], [222, 110], [246, 150], [270, 180], [300, 196], [340, 200], [400, 200]],
    corte(cam, tau) { // interior: nervo horizontal apertado no meio
      if (tau < 110) return;
      const ap = NZaperto(tau);
      const bagunca = tau >= 1020 && tau < 1260; // sinais confusos
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < 270; x++) {
          const [wx, wy] = S2W(cam, x, y);
          const dx = wx - 134, dy = wy - 226;
          const cap = (dx / 98) ** 2 + (dy / 80) ** 2;
          if (cap > 0.94 && cap < 1.05) { put(x, y, NZPE.out); continue; }
          if (cap >= 1.05) continue;
          // espessura do nervo: estrangula no centro enquanto apertado
          const estrangula = Math.exp(-(((wx - 134) / 24) ** 2));
          const h = 27 - ap * 19 * estrangula;
          if (Math.abs(dy) < h) {
            const semSinal = ap > 0.5 && wx > 122; // depois do aperto: apagado
            if (Math.abs(dy) > h - 3) { put(x, y, NZPE.out); continue; }
            // pulsos de sinal viajando da esquerda pra direita
            let pulso = false;
            if (!semSinal) {
              if (bagunca) {
                const fase = ((wx - tau * 2.6) % 15 + 15) % 15;
                pulso = fase < 5 && Math.abs(dy - Math.sin(wx * 0.55 + tau * 0.35) * 13) < 6;
              } else {
                const fase = ((wx - tau * 1.7) % 38 + 38) % 38;
                pulso = fase < 6 && Math.abs(dy) < 7 && !(ap > 0.5 && wx > 112);
              }
            }
            if (pulso) { put(x, y, Math.abs(dy) < 3 ? NZPE.sinalL : NZPE.sinal); continue; }
            const seg = Math.floor((wx + 200) / 19) % 2; // bainha em segmentos
            const n = vnoise(wx / 8, wy / 8, 11);
            if (semSinal) put(x, y, NZPE.nervoOff[seg]);
            else put(x, y, Math.abs(dy) < 6 ? NZPE.nervo[2] : n > 0.66 ? NZPE.nervo[0] : NZPE.nervo[seg]);
            continue;
          }
          put(x, y, vnoise(wx / 7, wy / 7, 5) > 0.7 ? NZPE.fundoInL : NZPE.fundoIn);
        }
      }
    },
  },
  celulas: [],
  camera: [[124, 1.12, 135, 240], [200, 1.25, 134, 232], [330, 1.45, 134, 226], [560, 1.7, 134, 226], [760, 1.85, 134, 226], [900, 1.5, 134, 226], [1100, 1.5, 134, 226], [1260, 1.25, 135, 236], [1440, 1.12, 135, 248], [1620, 1.12, 135, 262]],
  lapsos: [[880, "SOLTOU"], [970, "SINAIS 10"], [1060, "SINAIS 50"], [1150, "SINAIS 100"]],
  hudFim: "PÉ ACORDADO",
  rotulos: [
    { s: "PÉ DORMENTE", q: [10, 100], alvo: [150, 240], pos: [138, 66] },
    { s: "NÃO É O SANGUE", q: [230, 360], alvo: [134, 226], pos: [12, 80] },
    { s: "NERVO APERTADO", q: [400, 545], alvo: [134, 226], pos: [132, 74] },
    { s: "SEM SINAL", q: [660, 805], alvo: [196, 226], pos: [16, 80] },
    { s: "NERVO ACORDANDO", q: [890, 975], alvo: [134, 226], pos: [116, 74] },
    { s: "SINAIS CONFUSOS", q: [985, 1070], alvo: [170, 226], pos: [12, 80] },    { s: "SINAIS VOLTANDO", q: [1080, 1165], alvo: [170, 226], pos: [116, 74] },
    { s: "FORMIGAMENTO", q: [1175, 1270], alvo: [206, 252], pos: [126, 84] }, { s: "ACORDOU", q: [1285, 1370], alvo: [150, 240], pos: [150, 84] },
    { s: "FORMIGA OU DORME", q: [1400, 1620], alvo: [150, 240], pos: [104, 110] },
  ],
  fora: {
    ferida: [150, 238], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0,
    balanco: 8, estouro: "pancada", curativo: false,
    fundo(B) { cenarioInterno(B, { janela: [196, 18, 62, 76] }); },
    corpo(B) { // pe de lado sobre o chao: tornozelo a esquerda, dedos a direita
      pinta(B, () => { // sombra de contato sob o pe
        const pts = [];
        for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([142 + Math.cos(a) * 104, 306 + Math.sin(a) * 13]); }
        fillPoly(pts, 52, 44, 40);
      });
      // perna/tornozelo entrando pela esquerda, ligada ao pe
      carne(B, [[6, 150], [48, 164], [64, 210], [74, 262], [60, 300], [6, 302]], { vol: 14 });
      // corpo do pe: dorso descendo do tornozelo ate os dedos, sola no chao
      carne(B, [[58, 196], [104, 208], [150, 224], [192, 240], [214, 254],
        [218, 276], [206, 296], [168, 304], [96, 304], [62, 296], [52, 252], [50, 216]], { vol: 14 });
      // dedos conectados na ponta direita (4 protuberancias com unha)
      carne(B, [[196, 238], [226, 240], [238, 254], [234, 272], [214, 278], [198, 268]], { vol: 9 });
      carne(B, [[200, 262], [230, 266], [238, 280], [228, 294], [206, 292], [196, 280]], { vol: 8 });
      carne(B, [[188, 282], [214, 288], [218, 300], [202, 306], [186, 298]], { vol: 7 });
      unha(B, 228, 252, 9, 5, 0.5);
      unha(B, 229, 276, 8, 4.5, 0.5);
      // sem vinco do tornozelo: dorso continuo
      dobra(B, 196, 252, 198, 272, 2); // base dos dedos
    },
    feridaFora() {}, // sem rasgo: o pe esta inteiro, so dormente
    desfecho() {}, // volta = pe inteiro, sem cicatriz/curativo
    agressor(B, f, dx) { // outra perna sentada sobre o pe (aperta o nervo)
      const ox = Math.round(dx || 0);
      const volta = f > 1260;
      const levanta = volta ? -52 : 0; // na volta a perna saiu de cima
      const press = volta ? 0 : (f < 8 ? f * 0.7 : 5.6 + Math.min(2.5, (f - 8) * 0.04));
      const P = (pts) => pts.map(([x, y]) => [x + ox, y + levanta]);
      pinta(B, () => { // calca teal NZ descendo pela direita, com barra
        // calca desenhada depois da canela (por cima do topo dela)
        // idem sombra da calca
      });
      // canela/panturrilha pressionando o dorso do pe
      carne(B, P([[268, 96], [198, 132], [164, 182 + press * 0.4], [150, 220 + press],
        [150, 244 + press], [215, 244 + press * 0.5], [242, 204], [272, 156]]), { vol: 13 });
      pinta(B, () => { fillPoly(P([[284, 40], [284, 176], [238, 196], [212, 150], [216, 84], [244, 44]]), ...NZPE.calca); fillPoly(P([[240, 190], [212, 150], [216, 84], [228, 80], [226, 146], [250, 182]]), ...NZPE.calcaS); });
      pinta(B, () => {
        // formigamento: estrelinhas ambar ao redor dos dedos (frame 1 ja mexendo;
        // na volta, maiores = pe acordando)
        const n = volta ? 10 : 6, base = volta ? 20 : 13;
        for (let i = 0; i < n; i++) {
          const a = i * 2.399 + f * 0.06; // gira devagar, sempre em movimento
          const rr = base + 9 * Math.sin(f * 0.22 + i * 1.7);
          const cx = 222 + ox + Math.cos(a) * rr, cy = 262 + Math.sin(a) * rr * 0.8;
          const s = volta ? 7 : 5;
          line(cx - s, cy, cx + s, cy, 255, 184, 64);
          line(cx, cy - s, cx, cy + s, 255, 184, 64);
        }
        if (f < 8) for (let i = 0; i < 4; i++) line(150 + i * 6, 190 - i * 8, 168 + i * 6, 178 - i * 8, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [880, "impacto_leve"], [1150, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
