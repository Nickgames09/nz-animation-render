// Cena original NZ em shape-morph: polvo grande, tentaculos presos ao corpo,
// amassando para passar pelo anel do tamanho de uma moeda. Sem barra no topo.
(() => {
  const C = { bg: '#0b2a4a', deep: '#071c33', body: '#8b5cf6', dark: '#6d28d9', belly: '#c4b5fd', gold: '#f7b733', ink: '#ffffff' };
  const clamp01 = (v) => Math.max(0, Math.min(1, v));
  const ease = (v) => { v = clamp01(v); return v * v * (3 - 2 * v); };

  function octopus(g, cx, cy, sx, sy, t, squeeze) {
    g.save(); g.translate(cx, cy); g.scale(sx, sy);
    // tentaculos: tracos grossos saindo de dentro do corpo (conectados)
    g.strokeStyle = C.body; g.lineCap = 'round';
    for (let i = 0; i < 6; i++) {
      const a = Math.PI * (0.15 + i * 0.14);
      const sway = Math.sin(t * 3 + i * 1.3) * 26 * (1 - squeeze * 0.7);
      const x0 = Math.cos(a) * 90, y0 = 120;
      const x1 = Math.cos(a) * (210 - squeeze * 90) + sway, y1 = 300 + Math.sin(t * 2.4 + i) * 18;
      g.lineWidth = 52 - squeeze * 14;
      g.beginPath(); g.moveTo(x0, y0);
      g.quadraticCurveTo(x0 * 1.5 + sway, 230, x1, y1); g.stroke();
      g.fillStyle = C.body;
      g.beginPath(); g.arc(x1, y1, (52 - squeeze * 14) / 2, 0, 7); g.fill();
    }
    // corpo
    const grad = g.createLinearGradient(0, -260, 0, 220);
    grad.addColorStop(0, C.body); grad.addColorStop(1, C.dark);
    g.fillStyle = grad;
    g.beginPath(); g.ellipse(0, -20, 215, 265, 0, 0, 7); g.fill();
    g.fillStyle = C.belly;
    g.beginPath(); g.ellipse(0, 95, 130, 120, 0, 0, 7); g.fill();
    // olhos grandes
    for (const dx of [-78, 78]) {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(dx, -70, 46, 56, 0, 0, 7); g.fill();
      g.fillStyle = '#14141e'; g.beginPath(); g.arc(dx + Math.sin(t * 1.7) * 8, -62, 22, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(dx + 8, -72, 7, 0, 7); g.fill();
    }
    g.strokeStyle = '#3b1470'; g.lineWidth = 10;
    g.beginPath(); g.arc(0, 25, 52, 0.25, Math.PI - 0.25); g.stroke();
    g.restore();
  }

  function ring(g, cx, cy, r, t) {
    g.save(); g.translate(cx, cy);
    g.strokeStyle = C.gold; g.lineWidth = 34;
    g.shadowColor = 'rgba(247,183,51,.55)'; g.shadowBlur = 34;
    g.beginPath(); g.arc(0, 0, r + Math.sin(t * 4) * 4, 0, 7); g.stroke();
    g.restore();
  }

  function bubbles(g, t) {
    g.fillStyle = 'rgba(186,230,253,.5)';
    for (let i = 0; i < 26; i++) {
      const x = ((i * 173) % 720), y = 1280 - ((t * 55 + i * 211) % 1400);
      g.beginPath(); g.arc(x, y, 4 + (i % 5) * 3, 0, 7); g.fill();
    }
  }

  RS.define({
    before: (g, k) => {
      const grad = g.createLinearGradient(0, 0, 0, 1280);
      grad.addColorStop(0, C.bg); grad.addColorStop(1, C.deep);
      g.fillStyle = grad; g.fillRect(0, 0, 720, 1280);
      bubbles(g, k.t);
    },
    caption: { font: 'Arial', size: 54, weight: 800, color: '#ffffff', hi: '#ffd60a', y: 1060, align: 'center', maxw: 620, stroke: '#000000', sw: 6 },
    transition: 'fade', transDur: 0.35,
    sound: { music: 'lofi', bpm: 92, vol: 0.22 },
    scenes: [
      (g, k) => { // gancho: polvo gigante + anel-moeda
        ring(g, 360, 300, 92, k.t);
        octopus(g, 360, 640 + Math.sin(k.t * 2) * 14, 1, 1, k.t, 0);
      },
      (g, k) => { // amassa: morph estreito atravessando o anel
        const q = ease(k.p);
        ring(g, 360, 560, 120, k.t);
        octopus(g, 360, 760 - q * 330, 1 - q * 0.62, 1 + q * 0.35, k.t, q);
      },
      (g, k) => { // sai do outro lado, bico destacado
        const q = ease(Math.min(1, k.p * 1.6));
        ring(g, 360, 880, 110, k.t);
        octopus(g, 360, 560 - q * 60, 0.55 + q * 0.45, 1.25 - q * 0.25, k.t, 1 - q);
        g.strokeStyle = C.gold; g.lineWidth = 8;
        g.beginPath(); g.arc(360, 545 - q * 60, 74 + Math.sin(k.t * 5) * 6, 0, 7); g.stroke();
      },
    ],
  });
})();
