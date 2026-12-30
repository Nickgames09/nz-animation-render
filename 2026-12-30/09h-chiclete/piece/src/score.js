
  // =====================================================================
  //  SCORE — roda dentro de buildScore() (kit/score-head.js).
  //  Volume BAIXO de propósito (correção do teste do gato: música alta):
  //  pads ~0.018, plucks ~0.05; a Voz C entra depois por cima e o kit
  //  já faz ducking pelos tempos de TIMELINE.narration. Sem ElevenLabs.
  // =====================================================================
  const T = TIMELINE, cu = T.cues;
  to = 'm';
  // era 1 — engoliu + mito: pad tenso, tique-taque de plucks, carimbo
  pad(0.0, 8.8, ['A3', 'E4', 'C4'], 0.018, { type: 'triangle', cut: 800, att: 0.05, rel: 0.2 });
  [0.5, 1.0, 1.5, 2.0, 2.5, 3.0].forEach((t, i) =>
    pluck(t, nz(i % 2 ? 'E5' : 'A4'), 0.045, i % 2 ? 0.25 : -0.25, 0.35, 3000, 0.25));
  pluck(cu.engole, nz('C5'), 0.06, 0, 0.5, 2800, 0.3);
  chime(cu.mitoX, [nz('E5'), nz('A5')], 0.05);
  pluck(cu.verdade, nz('Fs5'), 0.045, 0.2, 0.45, 3000, 0.3);
  // era 2 — barriga: pad quente, borbulhas, deslize da bolinha
  pad(8.646, 17.25, ['F3', 'C4', 'A3'], 0.018, { cut: 900, att: 0.3, rel: 0.3, send: 0.3 });
  [9.4, 10.2, 11.0, 11.8].forEach((t, i) =>
    pluck(t, nz(['F4', 'A4', 'C5', 'A4'][i]), 0.04, i % 2 ? 0.2 : -0.2, 0.4, 2600, 0.3));
  chime(cu.inteirinho, [nz('A5'), nz('C6')], 0.045);
  // era 3 — ondas e saída: pulso ondulado, chime de alívio no DIA 3
  pad(17.1, 25.4, ['D3', 'A3', 'F3'], 0.016, { cut: 1000, att: 0.35, rel: 0.35, send: 0.35 });
  [17.8, 18.8, 19.8, 21.4, 22.5].forEach((t, i) =>
    pluck(t, nz(['D4', 'F4', 'A4', 'C5', 'D5'][i]), 0.042, i % 2 ? 0.2 : -0.2, 0.45, 2800, 0.3));
  chime(23.6, [nz('D6'), nz('Fs6'), nz('A6')], 0.05);
  // era 4 — lixo e voto: acorde quente final
  pad(25.226, 33.55, ['F3', 'C4', 'A3', 'E4'], 0.02, { cut: 1100, att: 0.25, rel: 0.3, send: 0.35 });
  [26.2, 26.9, 27.6].forEach((t, i) =>
    pluck(t, nz(['F4', 'A4', 'C5'][i]), 0.045, 0.15, 0.4, 3000, 0.3));
  chime(cu.lixo, [nz('C6'), nz('F6')], 0.045);
  chime(cu.voto, [nz('F5'), nz('A5'), nz('C6')], 0.06);
  sub(30.7, 0.1);
  to = 's';
  // swish de papel nos morphs e cortes de cena
  sweep(8.25, 8.7, 0.007, 500, 2400, 0);
  sweep(16.7, 17.15, 0.007, 500, 2400, 0);
  sweep(24.85, 25.3, 0.007, 500, 2400, 0);
  sweep(4.15, 4.5, 0.006, 600, 2200, 0);
  sweep(26.0, 27.1, 0.008, 700, 2800, 0.1);
