const L = SPEC.labels.map((lb, i) => ['', lb[0], lb[1] || '', ANCHORS[i][0], ANCHORS[i][1]]).filter(l => l[1]);
const LX = 690; let LY = L.map((_, i) => 470 + i * 170);
const leads = document.getElementById('leads'), lab = document.getElementById('labels');
const NS = 'http://www.w3.org/2000/svg';
const lineEls = [], dotEls = [], labEls = [];
L.forEach(([n, t, s], i) => {
  const ln = document.createElementNS(NS, 'polyline'); ln.setAttribute('fill', 'none'); ln.setAttribute('stroke', '#c9ccd1'); ln.setAttribute('stroke-width', '2'); ln.setAttribute('opacity', 0);
  const dt = document.createElementNS(NS, 'circle'); dt.setAttribute('r', 6); dt.setAttribute('fill', SPEC.accent); dt.setAttribute('opacity', 0);
  leads.appendChild(ln); leads.appendChild(dt); lineEls.push(ln); dotEls.push(dt);
  const d = document.createElement('div'); d.className = 'lb'; d.innerHTML = `<div class="n">${n}</div><div class="t">${t}</div><div class="s">${s}</div>`;
  d.style.transform = `translate(${LX + 22}px,${LY[i] - 34}px)`; lab.appendChild(d); labEls.push(d);
});
const v = new THREE.Vector3();
const proj = (obj, p) => { v.set(p[0], p[1], p[2]); obj.localToWorld(v); v.project(camera); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; };
