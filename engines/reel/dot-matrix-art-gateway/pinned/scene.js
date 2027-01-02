(() => {
  const { lerp, clamp, seg, hash, noise2, TAU } = RS, GW = 120, GH = 213, D = 6; let small, sg;
  const SKY = [['#0c1f5c', '#2f6fd0', '#f2c14e', '#0a1238'], ['#30104a', '#8a2f6f', '#f28c4e', '#1a0a30'], ['#4a1020', '#c8402f', '#ffd25e', '#1c0a1c'], ['#0b3a6a', '#3fa8d8', '#fff0b0', '#0a1c40'], ['#140f3c', '#4a3fa8', '#ff9ad0', '#08061e'], ['#04102c', '#1c5a9c', '#ffd25e', '#020816']].map((p) => p.map(RS.rgb));
  /** flow: noise warped by swirls; stroke texture comes from sampling along the flow */
  const paint = (k, sw) => { const im = sg.createImageData(GW, GH), p = SKY[k.i], T = k.t * 0.22; for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let X = x, Y = y, tw = 0; for (const [cx, cy, r, s] of sw) { const dx = x - cx, dy = y - cy, d = Math.hypot(dx, dy), a = s * Math.exp(-(d * d) / (r * r)) * 3; const c = Math.cos(a), n = Math.sin(a); X = cx + (X - cx) * c - (Y - cy) * n; Y = cy + (X - cx) * n + (Y - cy) * c; tw += Math.exp(-(d * d) / (r * r * 0.25)); } const v = noise2(X * 0.022 + T, Y * 0.075, 3), s = noise2(X * 0.09 + T * 2, Y * 0.34, 8), q = clamp(v * 0.95 + (s - 0.5) * 0.75), i = (y * GW + x) * 4, hi = clamp((q - 0.62) * 3 + tw * 0.75); const a = p[3], b = p[0], c = p[1], e = p[2], u = clamp(q * 1.5), m = u < 0.5 ? [a, b, u * 2] : [b, c, u * 2 - 1]; for (let j = 0; j < 3; j++) im.data[i + j] = lerp(lerp(m[0][j], m[1][j], m[2]), e[j], hi * 0.85); im.data[i + 3] = 255; } sg.setTransform(1, 0, 0, 1, 0, 0); sg.putImageData(im, 0, 0); sg.setTransform(1 / D, 0, 0, 1 / D, 0, 0); };
// Original NZ scene: fish on a continuous circular swim in an LED aquarium.
const fishAt=t=>{const a=Math.PI+TAU*t/9;const x=360+205*Math.cos(a),y=625+170*Math.sin(a);const dx=-205*Math.sin(a),dy=170*Math.cos(a);return{x,y,a:Math.atan2(dy,dx)};};
const bubblesAt=t=>{const out=[];for(let j=0;j<22;j++){const e=.18+j*.4,d=t-e;if(d<0||d>4.3)continue;const p=fishAt(e),r=5+2*d,x=p.x+65*Math.cos(p.a)+Math.sin(d*2.1+j)*8*d,y=p.y+65*Math.sin(p.a)-42*d-3.5*d*d;if(y<286)continue;out.push({j,x,y,r,d});}return out;};
function fish(g,k){const p=fishAt(k.t);paint({...k,i:3},[[p.x/D,p.y/D,28,.36],[82,110,34,-.38]]);
  // Fixed ground/base and rooted reeds. No camera movement.
  g.fillStyle='#081d32';g.fillRect(0,1020,720,260);
  for(let i=0;i<7;i++){const x=65+i*98,h=90+55*hash(i+37);g.strokeStyle=i%2?'#46aa93':'#217c88';g.lineWidth=20;g.lineCap='round';g.beginPath();g.moveTo(x,1050);g.bezierCurveTo(x-26,1006,x+36,1050-h*.65,x+15*Math.sin(k.t*1.8+i),1050-h);g.stroke();}
  for(let i=0;i<22;i++){const x=14+i*34,y=1070+hash(i+15)*68;RS.disc(g,x,y,12+17*hash(i+99),i%3===0?'#b78567':'#315d74');}
  for(const b of bubblesAt(k.t)){g.strokeStyle='#b4faff';g.lineWidth=7;g.beginPath();g.arc(b.x,b.y,b.r,0,TAU);g.stroke();RS.disc(g,b.x-b.r*.35,b.y-b.r*.4,2.5,'#efffff');}
  g.save();g.translate(p.x,p.y);g.rotate(p.a);const w=18*Math.sin(k.t*TAU*2.7);
  g.fillStyle='#ff985e';g.beginPath();g.moveTo(-55,0);g.quadraticCurveTo(-90,-35+w,-113,-41+w);g.lineTo(-105,41+w);g.quadraticCurveTo(-90,35+w,-55,0);g.fill();
  g.fillStyle='#ffe092';g.beginPath();g.moveTo(-8,-25);g.quadraticCurveTo(-35,-69,-60,-32);g.lineTo(-18,-10);g.fill();
  const grad=g.createLinearGradient(0,-48,0,51);grad.addColorStop(0,'#ffe5a8');grad.addColorStop(.48,'#ffb94f');grad.addColorStop(1,'#ed7857');g.fillStyle=grad;g.beginPath();g.ellipse(0,0,72,43,0,0,TAU);g.fill();
  g.fillStyle='#fff6d5';g.beginPath();g.ellipse(29,-8,28,28,0,0,TAU);g.fill();RS.disc(g,39,-12,10,'#091e34');RS.disc(g,42,-15,3,'#fff');g.strokeStyle='#8c4c49';g.lineWidth=4;g.beginPath();g.arc(58,16,9,.1,2);g.stroke();
  g.strokeStyle='#e38f59';g.lineWidth=6;g.beginPath();g.arc(-12,2,27,-1.2,1.2);g.stroke();g.restore();
  RS.text(g,'AQUARIO DE LUZ',360,126,{size:52,weight:800,color:'#e5ffff',align:'center'});
  RS.text(g,'PINTURA EM PONTOS',360,172,{size:27,weight:600,color:'#ffd999',align:'center'});
  RS.text(g,'FLUXO DO AQUARIO',360,1182,{size:29,weight:700,color:'#b9f9f4',align:'center'});
}
const SC=[fish,fish,fish];
globalThis.nzState=()=>({fish:fishAt(globalThis.__sampleT||0),bubbles:bubblesAt(globalThis.__sampleT||0)});
window.nzStateAt=t=>({fish:fishAt(t),bubbles:bubblesAt(t)});
  RS.define({
    init() { small = RS.mk(GW, GH); sg = small.getContext('2d', { willReadFrequently: true }); },
    scenes: SC.map((fn) => (g, k) => { fn(sg, k); sg.globalAlpha = 1; const d = sg.getImageData(0, 0, GW, GH).data; g.fillStyle = '#000'; g.fillRect(0, 0, 720, 1280); for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = (y * GW + x) * 4, r = d[i], q = d[i + 1], b = d[i + 2], l = (r * 0.3 + q * 0.59 + b * 0.11) / 255; if (l < 0.03) continue; const m = Math.max(r, q, b), z = Math.min(1.7, 255 / m), s = 0.95 + Math.sqrt(l) * 2.35; g.fillStyle = `rgb(${r * z | 0},${q * z | 0},${b * z | 0})`; g.beginPath(); g.arc(x * D + 3, y * D + 4, s, 0, TAU); g.fill(); } }),
    transition:'cut', caption:()=>{} });
})();