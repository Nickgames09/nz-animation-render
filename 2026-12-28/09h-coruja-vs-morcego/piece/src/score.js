
  // =====================================================================
  //  SCORE — roda dentro de buildScore() (kit/score-head.js).
  //  Volume BAIXO de propósito (correção do teste do gato: música alta):
  //  pads ~0.018, plucks ~0.05; a Voz C entra depois por cima e o kit
  //  já faz ducking pelos tempos de TIMELINE.narration. Sem ElevenLabs.
  // =====================================================================
  const T = TIMELINE, cu = T.cues;
  to = 'm';
  // era 1 — duelo + visão: pad grave, plucks alternados coruja/morcego
  pad(0.0, 8.8, ['D3', 'A3', 'F4'], 0.018, { type: 'triangle', cut: 750, att: 0.05, rel: 0.2 });
  [[1.0, 'D4'], [1.5, 'A4'], [2.0, 'F4'], [2.5, 'A4']].forEach(([t, n], i) =>
    pluck(t, nz(n), 0.055, i % 2 ? 0.25 : -0.25, 0.55, 2400, 0.3));
  pluck(cu.vs, nz('A4'), 0.06, 0, 0.5, 2800, 0.3);
  ['D4', 'F4', 'A4', 'D5'].forEach((n, i) => pluck(4.6 + i * 0.8, nz(n), 0.05, -0.2, 0.5, 3000, 0.3));
  chime(cu.ponto1, [nz('A5'), nz('D6')], 0.045);
  // era 2 — cabeça + eco: pad um tom acima, pings agudos do ultrassom
  pad(8.68, 18.05, ['D3', 'A3', 'C4'], 0.018, { cut: 900, att: 0.3, rel: 0.3, send: 0.3 });
  [9.4, 10.4].forEach((t, i) => pluck(t, nz(i ? 'F4' : 'A4'), 0.045, i ? 0.2 : -0.2, 0.45, 2600, 0.3));
  [cu.eco, cu.eco + 1.15, cu.eco + 2.3, 16.2].forEach((t) =>
    chime(t, [nz('D7'), nz('A6')], 0.035));
  chime(cu.ponto2, [nz('C6'), nz('F6')], 0.045);
  // era 3 — silêncio + orelhas: pad bem baixo, quase sem batida
  pad(17.95, 25.6, ['F3', 'A3', 'C4'], 0.015, { cut: 1000, att: 0.4, rel: 0.35, send: 0.35 });
  [19.0, 20.6].forEach((t, i) => pluck(t, nz(i ? 'C5' : 'A4'), 0.04, -0.2, 0.6, 2800, 0.3));
  chime(cu.ponto3, [nz('A5'), nz('D6')], 0.045);
  [cu.som, cu.som + 1.3].forEach((t) => pluck(t, nz('E6'), 0.03, 0.3, 0.35, 3400, 0.25));
  // era 4 — mergulho, captura e empate: acorde quente final
  pad(25.49, 32.88, ['D3', 'A3', 'D4', 'Fs4'], 0.02, { cut: 1100, att: 0.25, rel: 0.3, send: 0.35 });
  [26.0, 26.7, 27.4].forEach((t, i) => pluck(t, nz(['D5', 'F5', 'A5'][i]), 0.045, 0.15, 0.4, 3200, 0.3));
  chime(cu.captura, [nz('A5'), nz('E6'), nz('A6')], 0.055);
  chime(cu.empate, [nz('D6'), nz('Fs6'), nz('A6')], 0.06);
  sub(29.6, 0.1);
  to = 's';
  // swish de papel nos morphs e cortes de round
  sweep(8.3, 8.75, 0.007, 500, 2400, 0);
  sweep(17.55, 18.0, 0.007, 500, 2400, 0);
  sweep(25.1, 25.55, 0.007, 500, 2400, 0);
  sweep(11.45, 11.8, 0.006, 600, 2200, 0);
  sweep(27.9, 28.3, 0.008, 700, 2800, 0.1);
