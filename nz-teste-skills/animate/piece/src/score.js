
  // =====================================================================
  //  SCORE — roda dentro de buildScore() (kit/score-head.js).
  //  to = 'm' (música) ou 's' (sfx). Volume baixo de propósito: a
  //  narração pt-BR entra depois por cima (o kit já faz ducking pelos
  //  tempos de TIMELINE.narration). Sem ElevenLabs, nada pago.
  // =====================================================================
  const T = TIMELINE, cu = T.cues;
  to = 'm';
  // era 1 — noite: pad grave + motivo de 3 notas do gato
  pad(0.0, 7.1, ['D3', 'A3', 'F4'], 0.032, { type: 'triangle', cut: 800, att: 0.05, rel: 0.2 });
  [['D4', 1.0], ['A4', 1.5], ['F4', 2.0]].forEach(([n, t], i) => pluck(t, nz(n), 0.16, 0.1 - i * 0.1, 0.6, 2600, 0.35));
  pluck(cu.poster, nz('A4'), 0.12, 0, 0.5, 3000, 0.3);
  // era 2 — pupila: pad um tom acima + notas subindo enquanto dilata
  pad(7.0, 14.1, ['D3', 'A3', 'C4'], 0.036, { cut: 1000, att: 0.3, rel: 0.3, send: 0.35 });
  ['D4', 'E4', 'Fs4', 'A4'].forEach((n, i) => pluck(cu.pupila + i * 0.7, nz(n), 0.1, 0.25 - i * 0.15, 0.5, 3400, 0.3));
  chime(cu.luz, [nz('D6'), nz('A6')], 0.05);
  // era 3 — tapetum: pad claro, plucks nos raios, chime no reflexo
  pad(14.0, 21.1, ['F3', 'A3', 'C4'], 0.036, { cut: 1200, att: 0.3, rel: 0.3, send: 0.4 });
  [0, 0.35, 0.7, 1.1, 1.4].forEach((dt, i) => pluck(cu.raio + dt, nz(['C5', 'D5', 'E5', 'G5', 'A5'][i]), 0.07, 0.3 - i * 0.12, 0.4, 4200, 0.3));
  chime(cu.reflexo, [nz('A5'), nz('E6'), nz('A6')], 0.09);
  // era 4 — manhã: acorde quente, sub no sol, flores em escadinha
  pad(21.0, 28.05, ['D3', 'A3', 'D4', 'Fs4'], 0.045, { cut: 1400, att: 0.25, rel: 0.3, send: 0.4 });
  sub(21.0, 0.22);
  chime(21.05, [nz('D6'), nz('Fs6')], 0.06);
  for (let i = 0; i < 5; i++) pluck(cu.flores + i * 0.25, nz(['D5', 'E5', 'Fs5', 'A5', 'D6'][i]), 0.08, 0.3 - i * 0.12, 0.4, 4200, 0.3);
  to = 's';
  // swish de papel entrando em cada morph
  sweep(6.6, 7.05, 0.011, 500, 2600, 0);
  sweep(13.6, 14.05, 0.011, 500, 2600, 0);
  sweep(20.6, 21.05, 0.013, 600, 3200, 0);
