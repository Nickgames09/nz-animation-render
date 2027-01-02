const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
let seed = 11;
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const pg = document.getElementById('planets');
let uid = 0;
function planet(cx, cy, r, cols, opts = {}) {
  const g = el('g', {}, pg);
  const id = 'cp' + (uid++);
  const cp = el('clipPath', { id }, g); el('circle', { cx, cy, r }, cp);
  el('circle', { cx, cy, r: r * 1.12, fill: cols[0], opacity: .5, filter: 'url(#glow)' }, g);       // halo
  if (opts.rings) el('ellipse', { cx, cy, rx: r * 2.15, ry: r * .42, fill: 'none', stroke: '#e7c98d', 'stroke-width': r * .2, opacity: .85, transform: `rotate(-14 ${cx} ${cy})` }, g);
  const body = el('g', { 'clip-path': `url(#${id})` }, g);
  el('circle', { cx, cy, r, fill: cols[0] }, body);
  if (cols.length > 2) {          // bands
    for (let k = 0; k < 7; k++) {
      const yy = cy - r + (k + .5) * (2 * r / 7);
      el('rect', { x: cx - r, y: yy - r * .06 - (k % 2) * r * .03, width: 2 * r, height: r * (.1 + (k % 3) * .05), fill: cols[1 + (k % (cols.length - 1))], opacity: .8 }, body);
    }
  } else {                        // blotches
    for (let k = 0; k < 5; k++) el('ellipse', { cx: cx + (rnd() - .3) * r * 1.2, cy: cy + (rnd() - .5) * r * 1.4, rx: r * (.18 + rnd() * .2), ry: r * (.1 + rnd() * .12), fill: cols[1], opacity: .75 }, body);
  }
  if (opts.earth) for (const [dx, dy, a, b] of [[-.3, -.2, .5, .35], [.35, .25, .4, .3], [.1, -.55, .3, .18]]) el('ellipse', { cx: cx + dx * r, cy: cy + dy * r, rx: a * r, ry: b * r, fill: '#3fd28f' }, body);
  el('ellipse', { cx: cx - r * .55, cy, rx: r * 1.02, ry: r * 1.25, fill: '#1c1653', opacity: .78 }, body);   // night side (lit from the right)
  el('circle', { cx: cx + r * .35, cy: cy - r * .38, r: r * .22, fill: '#fff', opacity: .16, filter: 'url(#soft)' }, body);
  if (opts.rings) el('path', { d: `M${cx - r * 2.15},${cy} A${r * 2.15},${r * .42} 0 0 0 ${cx + r * 2.15},${cy}`, fill: 'none', stroke: '#f3dca7', 'stroke-width': r * .2, opacity: .95, transform: `rotate(-14 ${cx} ${cy})` }, g);
  return g;
}
