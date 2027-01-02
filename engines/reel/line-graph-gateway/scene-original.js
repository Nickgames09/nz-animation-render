(()=>{
// Original entirely fictional temperatures. Native plot and dot (line graph MIT).
const {lerp,clamp,text,line,disc,rr}=RS,C={bg:'#0d1526',grid:'#22304d',ink:'#e8eefb',dim:'#7d8db0',line:'#ffb02e',cool:'#4fc3f7',red:'#ff5d5d'},F='Bahnschrift, "Segoe UI", Arial, sans-serif';
const X0=92,X1=650,Y0=918,Y1=350,px=q=>lerp(X0,X1,q),py=v=>lerp(Y0,Y1,v);
const P=[0,3,6,9,12,15,18,21,24],A=[17,16,15,20,30,35,29,22,18],B=[24,23,22,25,27,28,26,24,22],END=575/60;
function interpolate(h,V){const t=clamp(h/24)*24,i=Math.min(7,Math.floor(t/3)),u=(t-P[i])/3,u2=u*u,u3=u2*u,sl=V.slice(1).map((v,j)=>(v-V[j])/3),m=[sl[0],...sl.slice(1).map((v,j)=>v*sl[j]>0?2/(1/v+1/sl[j]):0),sl.at(-1)];return (2*u3-3*u2+1)*V[i]+(u3-2*u2+u)*3*m[i]+(-2*u3+3*u2)*V[i+1]+(u3-u2)*3*m[i+1];}
const fnA=q=>interpolate(q*24,A)/40,fnB=q=>interpolate(q*24,B)/40;
const label=v=>v.toFixed(1).replace('.',',')+' °C';
function pose(t){const q=clamp(t/END),a=fnA(q)*40,b=fnB(q)*40,m=Math.round(q*24*60);return {q,a,b,x:px(q),ay:py(a/40),by:py(b/40),hour:String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0'),la:label(a),lb:label(b)};}
const plot = (g, fn, a, b, c, w = 7, fill) => { const pts = []; for (let i = 0; i <= 120; i++) { const q = lerp(a, b, i / 120); pts.push([px(q), py(fn(q))]); } if (fill) { g.fillStyle = RS.vgrad(g, [[0, fill], [1, 'rgba(0,0,0,0)']], Y1, Y0); g.beginPath(); g.moveTo(pts[0][0], Y0); pts.forEach((p) => g.lineTo(...p)); g.lineTo(pts[120][0], Y0); g.fill(); } line(g, pts, c, w); return pts[120]; };
  const dot = (g, p, q, c) => { if (q > 0) { disc(g, p[0], p[1], 17 * RS.E.back(clamp(q)), c); disc(g, p[0], p[1], 8 * clamp(q), C.bg); } };
function cardTemp(g,x,color,tag,v){rr(g,x,185,300,105,16,'#1b2741');disc(g,x+30,217,10,color);text(g,'CURVA '+tag,x+48,218,{font:F,size:26,weight:700,color:C.ink});text(g,v,x+150,262,{font:F,size:43,weight:900,align:'center',color});}
function frame(g,k){const p=pose(k.t);g.fillStyle=C.bg;g.fillRect(0,0,720,1280);
text(g,'UM DIA EM DUAS CURVAS',360,109,{font:F,size:42,weight:900,align:'center',color:C.ink});
text(g,'TEMPERATURAS FICTÍCIAS • SIMULAÇÃO',360,148,{font:F,size:23,weight:700,align:'center',color:C.dim});
cardTemp(g,45,C.line,'A',p.la);cardTemp(g,375,C.cool,'B',p.lb);
g.fillStyle='#355f87';g.fillRect(X0,Y1,p.x-X0,Y0-Y1);
for(let i=0;i<=4;i++){const y=py(i/4);line(g,[[X0,y],[X1,y]],i?C.grid:'#5a6b92',i?2:3);text(g,String(i*10),X0-17,y+4,{font:F,size:24,color:C.dim,align:'right'});}
for(let i=0;i<=4;i++){const x=px(i/4);line(g,[[x,Y1],[x,Y0]],C.grid,2);text(g,String(i*6).padStart(2,'0')+'h',x,Y0+34,{font:F,size:22,color:C.dim,align:'center'});}
text(g,'°C',45,320,{font:F,size:24,color:C.dim,align:'center'});text(g,'FAIXA OBSERVADA',X1,320,{font:F,size:21,weight:700,align:'right',color:C.dim});
if(p.q>0){plot(g,fnA,0,p.q,C.line,12,'rgba(255,176,46,.21)');plot(g,fnB,0,p.q,C.cool,11);}
line(g,[[p.x,Y1],[p.x,Y0]],'#dce6f6',5,[10,8]);
if(Math.abs(p.ay-p.by)>24){disc(g,p.x,p.ay,22,C.line);disc(g,p.x,p.by,22,C.cool);dot(g,[p.x,p.ay],1,C.line);dot(g,[p.x,p.by],1,C.cool);}else{dot(g,[p.x,p.ay],1,C.line);disc(g,p.x,p.by,10,C.cool);disc(g,p.x,p.by,4,C.bg);}
rr(g,208,988,304,78,16,'#1b2741');text(g,'HORA SIMULADA',360,1009,{font:F,size:19,weight:700,align:'center',color:C.dim});text(g,p.hour,360,1040,{font:F,size:37,weight:900,align:'center',color:C.ink});g.fillStyle=C.grid;g.fillRect(X0,1080,X1-X0,12);g.fillStyle=C.cool;g.fillRect(X0,1080,p.x-X0,12);
}
RS.cues=()=>[];RS.define({scenes:['madrugada','amanhecer','manha','pico','tarde','noite'].map(()=>frame),transition:'cut',transDur:0,caption:{y:1140,size:42,weight:900,mode:'line',color:C.ink,key:C.line},sound:{}});
if(globalThis.NZ_GRAPH_TEST)globalThis.NZ_GRAPH_TEST={pose,interpolate,fnA,fnB,P,A,B,X0,X1,Y0,Y1,END};
})();
