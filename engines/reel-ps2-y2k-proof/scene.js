/* Original decorative disc transport kiosk, native Y2K chrome gradients, OS windows and liquid effect. No branding or real device design. MIT. */
(()=>{
 const {seg,lerp,clamp,hash,disc}=RS,UI='Tahoma, Verdana, Arial, sans-serif',PINK='#ff3fa4',ACID='#b8ff1f',BLUE='#2a6bff',CHROME=[[0,'#f9fdff'],[.22,'#9fc3e8'],[.42,'#eaf6ff'],[.5,'#0c1420'],[.56,'#34506e'],[.74,'#b9d6f0'],[1,'#ffffff']],P=NZ_Y2K_PLAN;
 let st;
   const chrome = (g, x0, y0, x1, y1, shift = 0) => { const l = g.createLinearGradient(x0, y0, x1, y1), s = ((shift % 1) + 1) % 1; const st = []; for (let j = -1; j < 2; j++) for (const [p, c] of CHROME) st.push([p + j + s, c]); st.filter(([p]) => p >= 0 && p <= 1).forEach(([p, c]) => l.addColorStop(p, c)); return l; };
  const spark = (g, x, y, s, t) => { const a = Math.max(0, Math.sin(t * 3 + x)); if (a < 0.1) return; g.save(); g.translate(x, y); g.scale(s * a, s * a); g.fillStyle = '#fff'; g.fill(new Path2D('M0 -30Q3 -3 30 0Q3 3 0 30Q-3 3 -30 0Q-3 -3 0 -30Z')); g.restore(); };
  const world = (g, k, a = '#8fd0ff', b = '#e9f7ff') => { g.fillStyle = RS.vgrad(g, [[0, a], [0.55, b], [1, a]]); g.fillRect(0, 0, 720, 1280); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 3; const hy = 700; g.beginPath(); for (let i = -12; i <= 12; i++) { g.moveTo(360 + i * 20, hy); g.lineTo(360 + i * 200, 1280); } for (let i = 0; i < 12; i++) { const q = ((i + (k.t * 0.8) % 1) / 12) ** 2.4; g.moveTo(0, hy + q * 580); g.lineTo(720, hy + q * 580); } g.stroke(); for (let i = 0; i < 3; i++) { g.strokeStyle = `rgba(255,255,255,${0.5 - i * 0.13})`; g.lineWidth = 16; g.beginPath(); g.ellipse(360, 480, 250 + i * 70, 90 + i * 26, -0.3 + k.t * 0.05, 0, 7); g.stroke(); } };
  /** OS window, hard pixels: 2 px bevels, a gradient title bar in the bitmap font. It appears on one frame. */
  const win = (g, k, at, x, y, w, h, title, body, hot = BLUE) => { if (k.u < at) return; x = Math.round(x / 2) * 2; y = Math.round(y / 2) * 2; const r = (a, b, c, d, f) => { g.fillStyle = f; g.fillRect(a, b, c, d); }; r(x + 10, y + 10, w, h, 'rgba(12,20,32,.35)'); r(x, y, w, h, '#0c1420'); r(x + 2, y + 2, w - 4, h - 4, '#ffffff'); r(x + 6, y + 6, w - 8, h - 8, '#7c8799'); r(x + 6, y + 6, w - 12, h - 12, '#d8dde6'); const l = g.createLinearGradient(x, 0, x + w, 0); l.addColorStop(0, hot); l.addColorStop(1, '#9fd4ff'); g.fillStyle = l; g.fillRect(x + 8, y + 8, w - 16, 38); PX.draw(g, title, x + 18, y + 17, 3, '#ffffff'); for (let i = 0; i < 3 && w - 44 - i * 34 > 26 + PX.width(title, 3); i++) { r(x + w - 44 - i * 34, y + 13, 28, 28, '#ffffff'); r(x + w - 42 - i * 34, y + 15, 26, 26, '#7c8799'); r(x + w - 42 - i * 34, y + 15, 24, 24, '#d8dde6'); } PX.draw(g, 'X', x + w - 37, y + 19, 2, '#0c1420'); g.save(); g.beginPath(); g.rect(x + 8, y + 50, w - 16, h - 58); g.clip(); g.translate(x + 8, y + 50); body(g, w - 16, h - 58, k.u - at); g.restore(); };
  const btn = (g, x, y, w, s, hot) => { g.fillStyle = '#0c1420'; g.fillRect(x, y, w, 46); g.fillStyle = hot ? ACID : '#f4f6fa'; g.fillRect(x + 3, y + 3, w - 6, 40); PX.draw(g, s, x + w / 2, y + 13, 3, '#0c1420', { align: 'center' }); }, say = (g, s, x, y, size = 30, c = '#0c1420', o = {}) => RS.text(g, s, x, y, { font: UI, size, color: c, weight: 700, ...o });
  const cursor = (g, x, y) => { g.save(); g.translate(Math.round(x / 2) * 2, Math.round(y / 2) * 2); const p = RS.poly([[0, 0], [0, 48], [12, 37], [20, 56], [30, 52], [22, 34], [37, 33]]); g.fillStyle = '#fff'; g.fill(p); g.strokeStyle = '#0c1420'; g.lineWidth = 4; g.stroke(p); g.restore(); };
  /** liquid chrome: blobs that melt together. A field is summed per pixel, cut hard at 1, and its slope picks the chrome stop: a real reflection, not a gradient on a shape. */
  const RAMP = CHROME.map(([p, c]) => [p, RS.rgb(c)]), ramp = (v) => { v = clamp(v); let i = 1; while (RAMP[i][0] < v) i++; const [a, A] = RAMP[i - 1], [b, B] = RAMP[i], q = (v - a) / (b - a); return [lerp(A[0], B[0], q), lerp(A[1], B[1], q), lerp(A[2], B[2], q)]; };
  const liquid = (g, blobs, shift) => {
    const w = 240, h = 120, y0 = 760, sc = 3, f = new Float32Array(w * h); for (const [bx, by, br] of blobs) { const x = bx / sc, y = (by - y0) / sc, r = (br * 1.05) / sc, R = r * 2.2; for (let j = Math.max(0, Math.floor(y - R)); j < Math.min(h, y + R); j++) for (let i = Math.max(0, Math.floor(x - R)); i < Math.min(w, x + R); i++) { const d = ((i - x) ** 2 + (j - y) ** 2) / (R * R); if (d < 1) f[j * w + i] += 1.6 * (1 - d) ** 3 * 1.6; } }
    const c = RS.mk(w, h), q = c.getContext('2d'), d = q.createImageData(w, h); for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const n = j * w + i, v = f[n]; if (v < 0.85) continue; const gx = f[n + 1] - f[n - 1], gy = f[n + w] - f[n - w], l = 0.5 + gy * 2.4 + gx * 0.7 + 0.1 * Math.sin(shift * 9 + i * 0.05), [a, b, e] = ramp(0.5 + (l - 0.5) * 0.95), m = n * 4; d.data[m] = a; d.data[m + 1] = b; d.data[m + 2] = e; d.data[m + 3] = clamp((v - 0.85) * 9) * 255; } q.putImageData(d, 0, 0);
    g.save(); g.imageSmoothingQuality = 'high'; g.shadowColor = 'rgba(12,20,60,.45)'; g.shadowOffsetY = 10; g.shadowBlur = 14; g.drawImage(c, 0, y0, w * sc, h * sc); g.restore();
  };

 function rr(g,x,y,w,h,r,fill,stroke='#0c1420',sw=3){g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}}
 function circle(g,x,y,r,fill,stroke='#0c1420',sw=3){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=fill;g.fill();if(stroke){g.lineWidth=sw;g.strokeStyle=stroke;g.stroke();}}
 function floor(g){g.fillStyle='rgba(31,55,95,.22)';g.fillRect(0,P.floor,720,3);g.fillStyle='#34506e';g.fillRect(0,P.floor+3,720,16);g.fillStyle='rgba(255,255,255,.8)';g.fillRect(0,P.floor+5,720,3);}
 function shadow(g,x,y,rx,ry){g.fillStyle='rgba(12,20,60,.25)';g.beginPath();g.ellipse(x,y,rx,ry,0,0,7);g.fill();}
 function wheel(g,x,y,r,a,t){circle(g,x,y,r,'#141d2a','#263b51',3);circle(g,x,y,r-6,chrome(g,x-r,y-r,x+r,y+r,.07*t),'#eaf6ff',2);g.save();g.translate(x,y);g.rotate(a);for(let i=0;i<6;i++){g.rotate(Math.PI/3);rr(g,-3,-(r-10),6,r-12,3,i%2?BLUE:ACID,null);}circle(g,0,0,8,'#f5fbff','#0e1826',2);g.restore();}
 function cart(g,q){const x=q.cartX,t=q.t;shadow(g,x,860,83,12);wheel(g,x-48,826,34,q.wheelAngle,t);wheel(g,x+48,826,34,q.wheelAngle,t);
  rr(g,x-76,700,152,106,24,chrome(g,x-65,700,x+65,806,t*.06));rr(g,x-64,713,128,34,10,'#183864','#f3fbff',2);rr(g,x-58,759,116,27,9,PINK,'#0c1420',2);rr(g,x-42,765,85,10,5,'#ffd7ee',null);
  rr(g,x-77,696,154,7,4,chrome(g,x,688,x,701,t*.07));circle(g,x-45,735,7,ACID,'#223246',2);circle(g,x+45,735,7,ACID,'#223246',2);
 }
 function dock(g,q){const x=P.dockX,t=q.t;shadow(g,x,860,102,15);
  rr(g,445,756,210,104,28,chrome(g,446,756,655,860,.08*t));rr(g,495,691,110,151,20,chrome(g,495,691,605,842,.06*t));rr(g,445,696,210,12,6,chrome(g,445,690,655,706,t*.05));rr(g,481,786,138,30,11,'#0c1420','#f0fbff',2);
  for(let i=0;i<5;i++)circle(g,501+i*24,801,6,q.docked?(i<Math.ceil(q.progress*5)?ACID:'#46643a'):'#34506e',null);
  // Decorative open circular receiving cradle with space for the disc to roll in from left.
  circle(g,x,620,101,chrome(g,x-100,520,x+100,720,.05*t),'#0c1420',4);circle(g,x,620,87,'#243c5a','#eaf6ff',3);circle(g,x,620,10,'#dbeaff','#101b2a',2);
  rr(g,x-103,684,206,12,5,chrome(g,x,684,x,696,.12*t));
  // Rail supported at both ends the moment the disc rolls across.
  if(q.rail>.001){rr(g,q.railLeft,696,457-q.railLeft+3,10,4,chrome(g,q.railLeft,685,457,707,t*.06));g.fillStyle=ACID;g.fillRect(q.railLeft+3,697,Math.max(0,449-q.railLeft),3);}
 }
 function discToy(g,q){const x=q.discX,y=P.discY,r=P.discR,t=q.t;
  g.save();g.translate(x,y);g.rotate(q.discAngle);
  circle(g,0,0,r,chrome(g,-r,-r,r,r,t*.045),'#101925',4);
  for(let i=0;i<9;i++){g.save();g.rotate(i*Math.PI*2/9);g.beginPath();g.arc(0,0,r-7,-.11,.19);g.arc(0,0,19,.19,-.11,true);g.closePath();g.fillStyle=[PINK,ACID,'#6cf5ff'][i%3];g.globalAlpha=.65;g.fill();g.restore();}
  circle(g,0,0,22,'#e4f4ff','#183651',3);circle(g,0,0,9,'#0c1420','#f2faff',3);g.restore();
 }
 function ui(g,q){const i=Math.min(2,Math.floor(q.t/3));say(g,'DISC.EXE',360,135,77,'#0c1420',{align:'center',stroke:'#f4fbff',sw:7});say(g,'OFICINA DIGITAL DE BRINQUEDO',360,174,24,'#18385b',{align:'center'});
  win(g,{u:q.t},0,58,210,604,254,q.docked?'LEITOR.EXE':'TRANSPORTE.EXE',(c,w,h)=>{
   const msg=q.docked?(q.progress===1?'CÓPIA CONCLUÍDA':'LENDO DISCO'):(q.transfer>0?'ENCAIXANDO DISCO':q.rail>0?'TRILHO CONECTANDO':'TRANSPORTANDO');
   say(c,msg,24,47,34,'#0c1420');
   const val=q.docked?q.progress:q.transfer>0?q.transfer:q.rail>0?q.rail:(q.cartX-P.x0)/(P.dockStart-P.x0);const bg='#f7faff';
   rr(c,24,70,w-48,43,4,bg,'#6a7d95',2);c.fillStyle=q.docked?ACID:BLUE;c.fillRect(28,75,Math.max(0,(w-56)*clamp(val)),33);
   say(c,Math.floor(clamp(val)*100)+'%',w-31,103,22,'#0c1420',{align:'right'});say(c,q.docked?'DISCO NO LEITOR':q.transfer>0?'APOIO NO TRILHO':'CARRINHO NO PISO',24,151,24,'#465068');
  },q.docked?'#58b800':i===1?PINK:BLUE);
 }
 function draw(g,k){const q=P.at(k.t);st=q;world(g,{t:0},k.t<3?'#9dd4fe':k.t<6?'#d9b5ef':'#9adbd7','#eef7ff');
  // Native liquid chrome treated as decorative footer motif, never as physical support.
  liquid(g,[[95+40*Math.sin(q.t*1.8),1045,42],[180+30*Math.sin(q.t*2+.8),1055,35]],q.t*.09);
  floor(g);dock(g,q);cart(g,q);discToy(g,q);
  if(q.docked){rr(g,448,687,204,9,4,'#acd8f4','#0c1420',2);circle(g,550,620,7,'#ebfaff','#223955',2);}
  ui(g,q);for(const [x,y,s] of [[91,506,.55],[620,492,.7],[670,932,.55]])spark(g,x,y,s,q.t);
  say(g,'ILUSTRAÇÃO FICTÍCIA',360,1170,26,'#17364d',{align:'center'});g.fillStyle='#34506e';g.fillRect(235,1197,250,4);g.fillStyle=ACID;g.fillRect(235,1197,250*q.t/9,4);
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',after:g=>{g.fillStyle='rgba(255,255,255,.055)';for(let y=0;y<1280;y+=6)g.fillRect(0,y,720,2);},caption:()=>{}});
 window.nzState=()=>st;
})();