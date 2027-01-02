  const ink = (g, w = 5) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.stroke(); };
  const chip = (g, s, x, y, fill, size = 28, rot = 0, maxX = 1e9) => { g.save(); g.font = `900 ${size}px ${F}`; const w = g.measureText(s).width + 28; x = Math.min(x, maxX - w / 2); g.translate(x, y); g.rotate(rot); rr(g, -w / 2, -size * 0.8, w, size * 1.6, 12, fill); ink(g, 4); text(g, s, 0, size * 0.36, { font: F, size, align: 'center', color: INK }); g.restore(); };
  const bg = (g, k, col) => {
    g.fillStyle = col; g.fillRect(0, 0, 720, 1280); g.fillStyle = 'rgba(29,36,51,.12)'; for (let y = 0; y < 900; y += 60) for (let x = -60; x < 780; x += 60) { const X = x + ((k.t * 12 + y) % 60), a = 4; g.fillRect(X - a, y + 28, a * 2, 2); g.fillRect(X - 1, y + 28 - a + 1, 2, a * 2 - 2); }
    g.fillStyle = 'rgba(29,36,51,.16)'; g.fillRect(0, 905, 720, 375); g.fillStyle = INK; g.fillRect(0, 903, 720, 4);
  };
  const scene = (g, k) => {
    const T = TOOL[k.i], q = seg(k.u, 0, 0.4, 'back'), s = lerp(0.9, 1, q), X = 36, Y = 150, W = 648, H = 510; bg(g, k, T.col);
    g.save(); g.translate(X + W / 2, Y + H / 2); g.scale(s, s); g.translate(-X - W / 2, -Y - H / 2); g.globalAlpha = clamp(q * 3);
    rr(g, X + 12, Y + 14, W, H, 26, INK); rr(g, X, Y, W, H, 26, PAPER); ink(g, 6);
    g.save(); g.beginPath(); g.roundRect(X, Y, W, 66, [26, 26, 0, 0]); g.fillStyle = INK; g.fill(); g.restore();
    disc(g, X + 46, Y + 33, 25, T.col); g.lineWidth = 3; g.strokeStyle = PAPER; g.stroke(); text(g, String(k.i + 1), X + 46, Y + 47, { font: F, size: 36, align: 'center', color: INK }); text(g, T.name, X + 90, Y + 46, { font: F, size: 38, color: PAPER });
    text(g, T.does, X + 28, Y + 112, { font: F, size: 29, weight: 400, color: INK });
    g.save(); g.translate(X + 24, Y + 134); g.beginPath(); g.roundRect(0, 0, 600, 354, 18); g.clip(); SCREEN[k.i](g, k, 600, 354); g.restore(); g.beginPath(); g.roundRect(X + 24, Y + 134, 600, 354, 18); ink(g, 5);
    g.restore();
    const a = seg(k.u, 0.7, 1.1, 'back'); if (a > 0) { g.save(); g.translate(540, 128); g.scale(a, a); g.translate(-540, -128); chip(g, T.tag, 540, 128, PAPER, 26, 0.06, 700); g.restore(); }
  };


  const arm = (g, side, raise, bend) => {
    const s = side === 'L' ? -1 : 1, sx = s * 62, sy = -122, a1 = (raise * Math.PI) / 180, a2 = ((raise + bend) * Math.PI) / 180, ex = sx + s * Math.sin(a1) * 62, ey = sy + Math.cos(a1) * 62, wx = ex + s * Math.sin(a2) * 58, wy = ey + Math.cos(a2) * 58;
    g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); g.moveTo(sx, sy); g.lineTo(ex, ey); g.lineTo(wx, wy); g.strokeStyle = INK; g.lineWidth = 26; g.stroke(); g.strokeStyle = C.teal; g.lineWidth = 14; g.stroke(); disc(g, wx, wy, 17, C.yellow); g.lineWidth = 5; g.strokeStyle = INK; g.stroke();
  };

  const bar = (g, k) => { text(g, 'ITEM ' + (k.i + 1) + ' / '+TOOL.length, 40, 96, { font: F, size: 32, color: INK }); for (let i = 0; i < TOOL.length; i++) { const x = 326 + i * 117; rr(g, x, 76, 106, 18, 9, 'rgba(29,36,51,.2)'); const f = i < k.i ? 1 : i === k.i ? k.p : 0; if (f > 0) rr(g, x, 76, 106 * f, 18, 9, INK); } };