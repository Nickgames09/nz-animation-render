/* NZ original fictional retro arcade visual; native Reel neon grid and VHS post. */
(() => {
 const {seg,lerp,clamp,hash,noise}=RS,M='"Arial Black", Impact, sans-serif',V='Consolas, "Courier New", monospace',PK='#ff2fa8',CY='#2ff3ff',YE='#ffe14d';
   const glow = (g, c, b, fn) => { g.save(); g.shadowColor = c; g.shadowBlur = b; fn(); g.restore(); };
  const sun = (g, x, y, r) => { const L = RS.layer('sun'); L.fillStyle = RS.vgrad(L, [[0, YE], [0.45, '#ff8a3c'], [0.75, PK], [1, '#b01cff']], y - r, y + r); L.beginPath(); L.arc(x, y, r, 0, 7); L.fill(); L.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 8; i++) { const h = 5 + i * 3.4; L.fillRect(x - r, y + r * (0.02 + i * 0.13), 2 * r, h); } L.globalCompositeOperation = 'source-over'; glow(g, PK, 70, () => g.drawImage(L.canvas, 0, 0)); };
  const sky = (g, a = '#0d0430', b = '#4a0f7a', c = '#e0368f', hy = 760) => { g.fillStyle = RS.vgrad(g, [[0, a], [0.55, b], [1, c]], 0, hy); g.fillRect(0, 0, 720, hy); for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,255,${0.3 + hash(i) * 0.6})`; g.fillRect(hash(i) * 720, hash(i + 70) * hy * 0.6, 2.5, 2.5); } };
  const grid = (g, k, hy = 760, speed = 1.1, vx = 360) => { g.fillStyle = RS.vgrad(g, [[0, '#2a0650'], [1, '#090118']], hy, 1280); g.fillRect(0, hy, 720, 1280 - hy); glow(g, PK, 16, () => { g.strokeStyle = PK; g.lineWidth = 3; g.beginPath(); for (let i = -16; i <= 16; i++) { g.moveTo(vx + i * 26, hy); g.lineTo(vx + i * 210, 1280); } for (let i = 0; i < 14; i++) { const q = ((i + ((k.t * speed) % 1)) / 14) ** 2.6; g.moveTo(0, hy + q * (1280 - hy)); g.lineTo(720, hy + q * (1280 - hy)); } g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(0, hy); g.lineTo(720, hy); g.stroke(); }); };
  const ridge = (g, hy, side, h, seed) => { const p = []; for (let i = 0; i <= 9; i++) { const x = side < 0 ? i * 30 : 720 - i * 30; p.push([x, hy - h * (1 - i / 9) * (0.45 + 0.75 * hash(i + seed))]); } const path = RS.poly([...p, [side < 0 ? 270 : 450, hy], [side < 0 ? 0 : 720, hy]]); g.fillStyle = '#12042e'; g.fill(path); glow(g, CY, 12, () => { g.strokeStyle = CY; g.lineWidth = 2.5; g.beginPath(); p.forEach(([x, y], i) => { i ? g.lineTo(x, y) : g.moveTo(x, y); }); p.forEach(([x, y], i) => { if (i % 2 === 0) { g.moveTo(x, y); g.lineTo(x + side * -24, hy); } }); g.stroke(); }); };

   const title = (g, s, x, y, size, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.transform(1, 0, -0.16, 1, 0, 0); g.font = `400 ${size}px ${M}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.shadowColor = PK; g.shadowBlur = 30; g.lineWidth = size * 0.12; g.strokeStyle = '#1a0640'; g.strokeText(s, 0, 0); g.shadowBlur = 0; g.fillStyle = RS.vgrad(g, [[0, '#ffffff'], [0.45, '#7fd6ff'], [0.5, '#2a1a78'], [0.56, PK], [1, '#ffd9f0']], -size * 0.76, 0); g.fillText(s, 0, 0); g.restore(); };

 const finish=(g, k) => {
      const c = g.canvas, A = RS.layer('vhsA'), O = RS.layer('vhsB'); A.drawImage(c, 0, 0, 720, 1280); g.save(); g.setTransform(c.width / 720, 0, 0, c.height / 1280, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 720, 1280); g.globalCompositeOperation = 'lighter'; for (const [col, dx] of [['#ff0000', -4], ['#00ff00', 0], ['#0000ff', 4]]) { O.globalCompositeOperation = 'source-over'; O.fillStyle = '#000'; O.fillRect(0, 0, 720, 1280); O.drawImage(A.canvas, 0, 0); O.globalCompositeOperation = 'multiply'; O.fillStyle = col; O.fillRect(0, 0, 720, 1280); g.drawImage(O.canvas, dx, 0); } g.globalCompositeOperation = 'source-over';
      const by = ((k.t + 1.4) % 4) / 4 * 1700 - 200, f = Math.floor(k.t * 24); for (let y = by; y < by + 90; y += 6) if (y > 0 && y < 1274) { const sh = (noise(y * 0.07 + f, 3) + 0.4) * 20 * Math.sin(((y - by) / 90) * Math.PI); g.drawImage(A.canvas, 0, y, 720, 6, sh, y, 720, 6); if (hash(y + f) > 0.6) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(hash(y * 3 + f) * 600, y, 60 + hash(y + f * 2) * 160, 3); } } for (let y = 1228; y < 1280; y += 4) g.drawImage(A.canvas, 0, y, 720, 4, noise(y + f, 5) * 40, y, 720, 4);
      RS.scan(g, 0.18, 4); RS.grain(g, 0.16, k.t, { fps: 24 }); RS.vignette(g, 0.45, '8,0,24'); for (const [s, x, y] of [['PLAY ►', 44, 196], [`0:00:${String(Math.floor(k.t)).padStart(2, '0')}`, 560, 196]]) { g.font = `700 30px ${V}`; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillText(s, x + 3, y + 3); g.fillStyle = '#f3f3ff'; g.fillText(s, x, y); } g.restore();
    };
 const P=NZ_VHS_PLAN;let st;
 function path(g,pts){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));}
 function road(g,q){
  const A=[],B=[];for(let i=0;i<=60;i++){const d=i/60,y=lerp(q.hy,1280,d),x=P.center(q,d),w=P.half(d);A.push([x-w,y]);B.push([x+w,y]);}
  g.fillStyle=RS.vgrad(g,[[0,'#170c43'],[1,'#080518']],q.hy,1280);g.beginPath();A.concat([...B].reverse()).forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.closePath();g.fill();
  for(const [a,c] of [[A,PK],[B,CY]])glow(g,c,19,()=>{path(g,a);g.strokeStyle=c;g.lineWidth=4;g.stroke();path(g,a);g.strokeStyle='#f4e6ff';g.lineWidth=1;g.stroke();});
  for(let j=0;j<16;j++){const t=((j+(q.t*2.2)%1)/16),d=t**2.13,dd=Math.min(1,d+.018+.034*d),a=[P.center(q,d),lerp(q.hy,1280,d)],b=[P.center(q,dd),lerp(q.hy,1280,dd)];glow(g,CY,7,()=>{path(g,[a,b]);g.strokeStyle='rgba(137,226,255,.73)';g.lineWidth=1.2+4*d;g.stroke();});}
 }
 function gate(g,q,o){
  if(!o.visible||o.alpha<=.001)return;const d=o.d,cy=lerp(q.hy,1280,d),x=P.center(q,d),w=P.half(d)*.88,h=18+395*d**1.64,c=o.color==='cyan'?CY:o.color==='pink'?PK:YE;
  const pts=[[x-w,cy],[x-w,cy-h*.81],[x-w*.77,cy-h],[x+w*.77,cy-h],[x+w,cy-h*.81],[x+w,cy]];
  g.save();g.globalAlpha=o.alpha;glow(g,c,22,()=>{path(g,pts);g.lineWidth=3+10*d;g.strokeStyle=c;g.lineJoin='round';g.stroke();});path(g,pts);g.strokeStyle='#f9eaff';g.lineWidth=1+2.4*d;g.stroke();
  for(const s of [-1,1]){const at=x+s*w;glow(g,c,11,()=>{g.fillStyle=c;g.fillRect(at-4*d-1,cy-7,8*d+2,7);});}g.restore();
 }
 function palm(g,q,s,d){
  const y=lerp(q.hy,1280,d),x=P.center(q,d)+s*(P.half(d)+26+24*d),h=24+126*d,w=h*.50;
  if(x< -w||x>720+w)return;g.save();g.strokeStyle='#08031b';g.lineWidth=3+7*d;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x-s*h*.12,y-h*.55,x-s*h*.18,y-h);g.stroke();const xx=x-s*h*.18,yy=y-h;for(let j=0;j<5;j++){const a=j/4*Math.PI+Math.PI;g.strokeStyle='#170933';g.lineWidth=6+3*d;g.beginPath();g.moveTo(xx,yy);g.quadraticCurveTo(xx+Math.cos(a)*w*.55,yy+Math.sin(a)*w*.85,xx+Math.cos(a)*w,yy+Math.sin(a)*w*.39);g.stroke();}glow(g,PK,6,()=>{g.strokeStyle='rgba(255,47,168,.5)';g.lineWidth=1.5;g.beginPath();g.moveTo(x-2*s,y);g.quadraticCurveTo(x-s*h*.12-2*s,y-h*.55,xx-2*s,yy);g.stroke();});g.restore();
 }
 function car(g,q){
  const {x,foot,width}=q.car,s=width/280;
  g.save();g.translate(x,foot);g.scale(s,s);
  // Shadow and neon reflection make the wheel-ground line legible.
  g.fillStyle='rgba(1,0,16,.68)';g.beginPath();g.ellipse(0,-2,131,23,0,0,7);g.fill();
  for(const a of [-1,1]){const grad=g.createLinearGradient(a*82,0,a*82,51);grad.addColorStop(0,a<0?'rgba(255,47,168,.34)':'rgba(47,243,255,.28)');grad.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=grad;g.beginPath();g.ellipse(a*82,15,49,33,0,0,7);g.fill();}
  for(const xx of [-108,108]){g.fillStyle='#050211';g.beginPath();g.roundRect(xx-20,-52,40,52,11);g.fill();glow(g,CY,5,()=>{g.strokeStyle='#5a6cbd';g.lineWidth=2;g.stroke();});}
  const body=[[-138,-65],[-126,-107],[-87,-124],[-61,-156],[61,-156],[88,-124],[126,-106],[138,-65],[130,-36],[110,-25],[-110,-25],[-130,-36]];
  g.fillStyle=RS.vgrad(g,[[0,'#372075'],[.48,'#1a0c43'],[1,'#09051f']],-156,-25);path(g,body);g.closePath();g.fill();
  const rim=g.createLinearGradient(-140,0,140,0);rim.addColorStop(0,PK);rim.addColorStop(.5,'#a46deb');rim.addColorStop(1,CY);glow(g,PK,17,()=>{path(g,body);g.closePath();g.strokeStyle=rim;g.lineWidth=4;g.lineJoin='round';g.stroke();});
  const rear=[[-71,-119],[-50,-148],[50,-148],[71,-119]];path(g,rear);g.closePath();g.fillStyle='#30145b';g.fill();glow(g,CY,8,()=>{path(g,rear);g.closePath();g.strokeStyle='#64dcef';g.lineWidth=2.5;g.stroke();});
  path(g,[[-127,-88],[-72,-93],[72,-93],[127,-88]]);g.strokeStyle='#bd73c9';g.lineWidth=2;g.stroke();
  for(const xx of [-78,78]){glow(g,PK,23,()=>{g.fillStyle='#ff296e';g.beginPath();g.roundRect(xx-43,-75,86,18,5);g.fill();});g.fillStyle='#ffd1e2';g.fillRect(xx-36,-70,72,4);}
  g.fillStyle='#0b0724';g.beginPath();g.roundRect(-36,-53,72,24,5);g.fill();g.strokeStyle='#674ab5';g.lineWidth=1.8;g.stroke();g.font='700 12px '+V;g.textAlign='center';g.fillStyle='#f0d3ff';g.fillText('N Z',0,-37);
  path(g,[[-110,-37],[110,-37]]);g.strokeStyle='#8969b0';g.lineWidth=3;g.stroke();
  g.restore();
 }
 function draw(g,k){
  const q=P.at(k.t);st=q;sky(g,'#0d0430','#4a0f7a','#e0368f',q.hy);sun(g,360+48*Math.sin(q.t*.42),q.hy-92,175);
  ridge(g,q.hy,-1,113,17);ridge(g,q.hy,1,138,27);grid(g,k,q.hy,1.8,q.vx);road(g,q);
  for(let i=0;i<12;i++){const d=((i+q.t*.72)%12)/12;for(const s of [-1,1])if(d>.05&&d<.94)palm(g,q,s,d**1.45);}
  for(const o of [...q.gates].sort((a,b)=>a.d-b.d))gate(g,q,o);
  car(g,q);
  if(q.t<1.65){const a=1-seg(q.t,1.25,1.65);g.save();g.globalAlpha=a;title(g,'VILA NEON',360,328,71,-.035);g.restore();}
  if(q.t>7.32){const a=seg(q.t,7.32,7.90,'out3');g.save();g.globalAlpha=a;title(g,'CHEGAMOS!',360,323,75,-.035);g.restore();}
 }
 RS.cues=()=>[];RS.define({scenes:Array(3).fill(draw),transition:'cut',finish,caption:()=>{}});window.nzState=()=>st;
})();