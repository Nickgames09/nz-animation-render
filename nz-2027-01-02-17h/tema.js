// TEMA NZ (original): "Se voce arrepiar, seu corpo esta tentando te
// esquentar (e te deixar maior)" — SE_VOCE corporal, piloerecao.
// Motor/base: talescavalcanti/reel-corpo-por-dentro (MIT, commit pinado no
// workflow). Identidade NZ por cima: paleta teal/ambar, braco/foliculos/
// musculo eretor proprios, zero sangue, rotulos curtos e grandes.
// Sem ferida: lesao FECHADA (sem boca), estouro "pancada", feridaFora/
// desfecho vazios, curativo:false, transborda 0, cura alem do fim, manchas
// alfa 0, sangue 0, celulas [] (padrao comprovado 2026-12-27/29/31).
// Ciencia: cada foliculo tem um musculo eretor (arrector pili); no frio o
// sistema simpatico contrai esses musculos, o pelo levanta e a pele forma
// a elevacao do arrepio. Em animal peludo o ar preso isola e o volume
// aparente cresce; em humano o efeito termico e minimo (heranca evolutiva)
// e o mesmo reflexo dispara com emocao/musica. Fontes em fontes.md.
// Voz oficial 32,57s; render bruto 33s/1980 quadros a 60fps.
const NZAR = {
  pele: [C(244, 196, 160), C(232, 172, 134), C(214, 148, 112)],
  derme: [C(226, 150, 128), C(208, 128, 108), C(190, 108, 92)],
  fundoIn: C(38, 66, 78), fundoInL: C(52, 86, 98),
  pelo: C(52, 38, 34), peloL: C(96, 70, 56),
  musculo: [C(196, 74, 88), C(172, 54, 72), C(222, 104, 116)],
  sinal: C(255, 184, 64), sinalL: C(255, 226, 140),
  ar: C(196, 232, 240), out: C(26, 40, 48),
  manga: [16, 116, 128], mangaS: [11, 84, 94],
};
// contracao do musculo eretor por quadro: sobe no frio (l3), relaxa um
// pouco na heranca (l5) e pulsa de novo com a musica (l6).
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
const NZFOL = [66, 100, 134, 168, 202]; // foliculos no corte
const TEMA = {
  nome: "nz-arrepio-musculo-erector",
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
    corte(cam, tau) { // interior: corte de pele, foliculos + musculo eretor
      if (tau < 110) return;
      const p = NZpuxa(tau);
      const musica = tau >= 1280 && tau < 1560;
      for (let y = 0; y < LH; y++) {
        for (let x = 0; x < 270; x++) {
          const [wx, wy] = S2W(cam, x, y);
          const dx = wx - 134, dy = wy - 226;
          const cap = (dx / 102) ** 2 + (dy / 84) ** 2;
          if (cap > 0.94 && cap < 1.05) { put(x, y, NZAR.out); continue; }
          if (cap >= 1.05) continue;
          // superficie da pele sobe em montinhos ao redor de cada pelo
          let bump = 0;
          for (const fx of NZFOL) bump = Math.max(bump, Math.exp(-(((wx - fx) / 13) ** 2)));
          const surf = 188 - p * 8 * bump;
          let cor = null;
          // pelos: haste do bulbo (fundo) ate a ponta fora da pele; deitada
          // quando p baixo, em pe quando o musculo puxa
          for (const fx of NZFOL) {
            const tipX = fx + (1 - p) * 26, tipY = 156 - p * 22;
            if (NZseg(wx, wy, fx - 4, 268, tipX, tipY) < 2.6) cor = wy < surf ? NZAR.pelo : NZAR.peloL;
            if (Math.hypot(wx - (fx - 4), wy - 268) < 8) cor = NZAR.peloL; // bulbo
            // musculo eretor: faixa diagonal ANCORADA nos 2 lados (QA
            // 2027-01-02 v1 reprovou pontas livres): topo entra na
            // epiderme/derme superficial (y=184, acima da superficie
            // base 188) e base SOBREPÕE a haste do foliculo (fx+1,254),
            // desenhada depois do pelo p/ a juncao ficar visivel.
            const dMus = NZseg(wx, wy, fx - 26, 184, fx - 2, 263); // v3: base sobrepoe bulbo
            if (dMus < 4.5 + p * 3) {
              const faixa = Math.floor((wx + wy) / 7) % 2;
              cor = musica && faixa ? NZAR.sinal : NZAR.musculo[faixa ? 0 : 1];
              if (dMus > 3 + p * 3) cor = NZAR.musculo[2];
            }
            // tendao de ancoragem na superficie (ponto de insercao)
            if (Math.hypot(wx - (fx - 26), wy - 186) < 4) cor = NZAR.musculo[2];
          }
          if (cor) { put(x, y, cor); continue; }
          if (wy < surf - 14) { // ar preso entre os pelos erguidos
            // cenario varia por fase (QA v1: lupa igual por ~22s):
            // frio = flocos claros; heranca = fundo sepia; musica =
            // brilho ambar pulsante atras dos pelos
            const heranca = tau >= 1040 && tau < 1280;
            const bolha = vnoise(wx / 9, wy / 9, 23) > 0.78 && p > 0.6;
            if (musica && vnoise(wx / 11, wy / 11, 31) > 0.72) put(x, y, NZAR.sinalL);
            else if (heranca) put(x, y, vnoise(wx / 7, wy / 7, 5) > 0.7 ? C(96, 74, 58) : C(74, 58, 48));
            else put(x, y, bolha ? NZAR.ar : (vnoise(wx / 7, wy / 7, 5) > 0.7 ? NZAR.fundoInL : NZAR.fundoIn));
          } else if (wy < surf) { // epiderme (tint por fase, v3)
            const fase = tau < 560 ? 0 : tau < 1040 ? 1 : tau < 1280 ? 2 : 3;
            const epi = [[244,196,160],[206,226,232],[232,198,150],[250,214,150]][fase];
            const c0 = vnoise(wx / 6, wy / 6, 9) > 0.6 ? epi : NZAR.pele[1];
            put(x, y, Array.isArray(c0) ? C(c0[0], c0[1], c0[2]) : c0);
            if (wy > surf - 3) put(x, y, NZAR.pele[2]);
          } else { // derme com textura + tint FORTE por fase (v3, QA
            // v2: cenario repetido 85%): frio teal, heranca sepia,
            // musica ambar/roxo — muda a lupa inteira, nao so o ar
            const fase = tau < 560 ? 0 : tau < 1040 ? 1 : tau < 1280 ? 2 : 3;
            const pal = [[[226,150,128],[208,128,108],[190,108,92]],
                         [[150,196,204],[118,168,182],[92,140,158]],
                         [[214,168,110],[192,142,88],[168,118,70]],
                         [[238,178,110],[214,138,96],[186,104,92]]][fase];
            const n = vnoise(wx / 8, wy / 8, 14);
            const c1 = n > 0.72 ? pal[0] : n > 0.4 ? pal[1] : pal[2];
            // icone grande por fase dentro da lupa (floco/pegada/nota
            // abstratos: disco claro pulsante no canto sup. da lupa)
            const ic = Math.hypot(wx - 66, wy - 176) < 13 + 2 * Math.sin(tau / 9);
            put(x, y, ic && fase > 0 ? NZAR.sinalL : C(c1[0], c1[1], c1[2]));
          }
        }
      }
    },
  },
  celulas: [],
  camera: [[124, 1.12, 135, 240], [240, 1.3, 120, 232], [420, 1.5, 134, 226], [640, 1.75, 134, 220], [860, 1.55, 150, 224], [1080, 1.7, 118, 228], [1300, 1.5, 140, 222], [1500, 1.3, 135, 234], [1650, 1.02, 135, 218], [1850, 1.0, 135, 238], [1920, 1.12, 135, 262]],
  lapsos: [[560, "1 FRIO"], [700, "2 PUXA"], [840, "3 SOBE"], [1340, "MÚSICA"]],
  hudFim: "ARREPIO TOTAL",
  rotulos: [
    { s: "MILHÕES DE PELOS", q: [10, 260], alvo: [188, 232], pos: [118, 64] },
    { s: "MÚSCULO NA PELE", q: [300, 520], alvo: [118, 238], pos: [12, 78] },
    { s: "PUXA O PELO", q: [560, 750], alvo: [134, 214], pos: [146, 74] },
    { s: "AR PRESO AQUI", q: [770, 950], alvo: [152, 168], pos: [140, 80] },
    { s: "PARECE MAIOR", q: [970, 1140], alvo: [168, 200], pos: [146, 74] },
    { s: "HERANÇA ANTIGA", q: [1160, 1330], alvo: [110, 226], pos: [12, 80] },
    { s: "MESMO BOTÃO", q: [1350, 1530], alvo: [134, 230], pos: [142, 76] },
    { s: "FRIO PUXA SOBE", q: [1580, 1780], alvo: [188, 232], pos: [116, 96] },
    { s: "COMENTA ARREPIO", q: [1800, 1965], alvo: [188, 232], pos: [108, 110] },
  ],
  fora: {
    ferida: [150, 238], corte: [[0, -1], [0, 1]], abertura: 0.01, sangue: 0,
    balanco: 8, estouro: "pancada", curativo: false,
    fundo(B) { cenarioInterno(B, { janela: [196, 18, 62, 76] }); },
    corpo(B) { // antebraco de lado, pelos JA em pe no frame 1
      pinta(B, () => { // sombra de contato sob o braco
        const pts = [];
        for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2; pts.push([142 + Math.cos(a) * 112, 308 + Math.sin(a) * 12]); }
        fillPoly(pts, 52, 44, 40);
      });
      // manga teal NZ a esquerda, ligada ao braco
      pinta(B, () => {
        fillPoly([[2, 196], [58, 202], [62, 288], [2, 296]], ...NZAR.manga);
        fillPoly([[44, 200], [58, 202], [62, 288], [48, 288]], ...NZAR.mangaS);
      });
      // antebraco: dorso reto onde os pelos levantam, pulso a direita
      carne(B, [[54, 206], [150, 210], [222, 218], [246, 234], [248, 264],
        [232, 288], [160, 296], [70, 292], [54, 262]], { vol: 14 });
      dobra(B, 224, 232, 228, 262, 2); // dobra do pulso
      // mao no pulso (QA v1: antebraco sem mao lia como bloco) —
      // palma + 4 dedos curtos + polegar, presos ao pulso
      carne(B, [[232, 224], [252, 228], [260, 244], [256, 268], [240, 278],
        [230, 258]], { vol: 10 });
      pinta(B, () => { // v3: dedos grossos c/ contorno escuro separando
        for (let i = 0; i < 4; i++) {
          const fy = 232 + i * 10;
          disc(258, fy + 4, 5.2, C(120, 76, 58));
          disc(257, fy + 4, 4.2, C(238, 182, 144));
          line(246, fy + 4, 257, fy + 4, 238, 182, 144);
        }
        disc(246, 282, 5.4, C(120, 76, 58)); // polegar
        disc(245, 281, 4.4, C(238, 182, 144));
      });
      pinta(B, () => {
        // montinhos + pelos GROSSOS e continuos (QA v1: pelos
        // fragmentados no close) — 3 tracos paralelos da base a ponta
        for (let i = 0; i < 11; i++) {
          const hx = 78 + i * 15, hy = 208 + i * 1.1;
          disc(hx, hy + 3, 6, C(232, 172, 134));
          for (const off of [-0.9, 0, 0.9]) // v3: fio unico grosso
            line(hx + off, hy + 4, hx - 2 + off, hy - 20, 52, 38, 34);
        }
      });
    },
    feridaFora() {}, // sem rasgo: pele inteira, so arrepiada
    desfecho() {}, // volta = mesmo braco arrepiado, sem cicatriz/curativo
    agressor(B, f, dx) { // vento frio no inicio; notas de musica na volta
      const ox = Math.round(dx || 0);
      pinta(B, () => {
        if (f > 1560) { // checklist final FOTOGRAFAVEL (QA v1: rotulo
          // minusculo) — 3 selos ambar grandes acendendo em sequencia
          // (FRIO -> PUXA -> SOBE) + notas subindo
          const selos = [[56, 1580], [135, 1660], [214, 1740]]; // v3 y=148 visivel
          for (const [sx, sf] of selos) {
            if (f < sf) continue;
            disc(sx, 148, 19, C(255, 184, 64));
            disc(sx, 148, 15, C(255, 226, 140));
            line(sx - 9, 148, sx - 3, 156, 26, 40, 48);
            line(sx - 2, 148, sx + 4, 156, 26, 40, 48);
            line(sx - 3, 156, sx + 11, 138, 26, 40, 48);
            line(sx - 2, 157, sx + 12, 139, 26, 40, 48);
          }
          for (let i = 0; i < 5; i++) {
            const nx = 92 + i * 34 + ox, ny = 196 - ((f * 0.7 + i * 26) % 44); // v3 visivel
            disc(nx, ny, 6, C(255, 184, 64));
            line(nx + 6, ny, nx + 6, ny - 22, 255, 184, 64);
            line(nx + 6, ny - 22, nx + 16, ny - 17, 255, 226, 140);
          }
        } else { // rajadas de vento frio + floquinhos, sempre em movimento
          for (let i = 0; i < 6; i++) {
            const wy = 120 + i * 18, wx = 268 - ((f * 3.2 + i * 47) % 300) + ox;
            line(wx, wy, wx + 34, wy - 4, 196, 232, 240);
            line(wx + 8, wy + 5, wx + 30, wy + 2, 150, 205, 220);
          }
          for (let i = 0; i < 8; i++) {
            const sx = 30 + ((i * 61 + f * 1.4) % 240) + ox;
            const sy = 60 + ((i * 37 + f * 2.1) % 150);
            disc(sx, sy, 2.4, C(240, 248, 252));
          }
        }
        if (f < 8) for (let i = 0; i < 4; i++) line(150 + i * 6, 178 - i * 8, 168 + i * 6, 166 - i * 8, 246, 246, 236);
      });
    },
  },
  sons: [[8, "impacto_leve"], [700, "impacto_leve"], [1400, "impacto_leve"]],
};
TEMA.agressor.ponta_ = lin(TEMA.agressor.ponta);
