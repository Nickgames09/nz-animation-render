(()=>{
// Original two-wheel kinematic comparison; native diagonal split, headers and meters.
const {seg,lerp,clamp,text,rr,line,disc}=RS,F='"Arial Black", Impact, sans-serif',A={bg:'#ff5a36',deep:'#d93f1d',rim:'#7a1d08',light:'#fff4ec',mark:'#ffd23f'},B={bg:'#2451e6',deep:'#1a3bb4',rim:'#0b1a5c',light:'#eef3ff',mark:'#7fe0ff'},R=[60,120],CX=[185,538],GROUND=721,END=575/60,FINAL=4*Math.PI*R[1];
const CUT = (y) => 360 - (y - 640) * 0.1;
  const half = (g, side, fn) => { g.save(); g.beginPath(); const e = side < 0 ? 0 : 720; g.moveTo(e, 0); g.lineTo(CUT(0), 0); g.lineTo(CUT(1280), 1280); g.lineTo(e, 1280); g.closePath(); g.fillStyle = (side < 0 ? A : B).bg; g.fill(); g.clip(); fn((side < 0 ? A : B)); g.restore(); };
  const head = (g, s, x, q = 1) => { x = x < 360 ? 188 : 548; g.font = `400 52px ${F}`; text(g, s, x, 244, { font: F, weight: 400, size: 52 * Math.min(1, 262 / g.measureText(s).width), align: 'center', alpha: q }); };
  const meter = (g, x, v, label, c, win, k) => { const y0 = 925, h = 34, w = 236; rr(g, x - w / 2, y0, w, h, 17, c.deep); if (v > 0) rr(g, x - w / 2, y0, Math.max(1, w * v), h, Math.min(17,w*v/2), win && k.u > 2.6 && k.u < 2.8 ? '#ffe27a' : '#fff'); text(g, label, x, y0 - 18, { font: F, size: 32, align: 'center', color: '#fff' }); };
  const floor = (g, c, y = 740) => { g.fillStyle = c.deep; g.fillRect(0, y, 720, 600); };
function pose(t){const q=clamp(t/END),d=FINAL*q;return {q,d,w:R.map((r,i)=>({r,x:CX[i],y:GROUND-r,angle:d/r,turns:d/(2*Math.PI*r),contact:GROUND}))};}
const count=v=>v.toFixed(2).replace('.',',');
function wheel(g,w,c){g.save();g.translate(w.x,w.y);g.rotate(w.angle);
disc(g,0,0,w.r,c.rim);disc(g,0,0,w.r*.82,c.light);
for(let j=0;j<6;j++){let a=j*Math.PI/3;line(g,[[0,0],[Math.cos(a)*w.r*.72,Math.sin(a)*w.r*.72]],c.rim,w.r*.13);}
g.fillStyle=c.mark;g.beginPath();g.moveTo(0,0);g.arc(0,0,w.r*.75,-Math.PI*.18,Math.PI*.18);g.closePath();g.fill();disc(g,0,0,w.r*.17,c.rim);disc(g,0,0,w.r*.07,c.light);g.restore();}
function panel(g,k,p,i,c){const w=p.w[i],cx=w.x;
head(g,i===0?'RODA MENOR':'RODA MAIOR',cx);
text(g,'r = '+w.r+' u',cx,298,{font:F,size:32,align:'center',color:c.light});
floor(g,c,GROUND+74);
rr(g,24,GROUND,672,74,10,c.rim);g.save();g.beginPath();g.rect(0,GROUND,720,74);g.clip();
for(let j=-2;j<13;j++){let x=j*78-(p.d%78);g.fillStyle=c.light;g.fillRect(x,GROUND+10,34,54);}
g.restore();line(g,[[0,GROUND],[720,GROUND]],c.light,4);wheel(g,w,c);disc(g,cx,GROUND,6,c.mark);
meter(g,cx,w.turns/4,count(w.turns)+' voltas',c,false,k);text(g,'ESCALA COMUM: 4',cx,982,{font:F,size:19,align:'center',color:c.light});
}
function frame(g,k){const p=pose(k.t);half(g,-1,c=>panel(g,k,p,0,c));half(g,1,c=>panel(g,k,p,1,c));g.strokeStyle='#111';g.lineWidth=12;g.beginPath();g.moveTo(CUT(0),0);g.lineTo(CUT(1280),1280);g.stroke();
rr(g,28,115,664,79,16,'#111');text(g,'MESMA DISTÂNCIA',360,145,{font:F,size:45,weight:900,align:'center',color:'#fff'});text(g,'UNIDADES GRÁFICAS • MODELO ILUSTRATIVO',360,176,{font:F,size:18,align:'center',color:'#fff'});
rr(g,130,1023,460,64,14,'#111');text(g,'ESTEIRA: '+Math.round(p.d)+' u',360,1056,{font:F,size:33,weight:900,align:'center',color:'#fff'});
}
RS.cues=()=>[];RS.define({scenes:['inicio','menor','maior','distancia','comparar','resultado'].map(()=>frame),transition:'cut',transDur:0,caption:{y:1143,size:42,weight:900,mode:'line',color:'#fff',key:'#ffe27a'},sound:{}});
if(globalThis.NZ_VERSUS_TEST)globalThis.NZ_VERSUS_TEST={pose,R,CX,GROUND,END,FINAL,CUT};
})();
