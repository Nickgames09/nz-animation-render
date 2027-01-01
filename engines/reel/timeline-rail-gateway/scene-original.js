(()=>{
// Original six-step pottery diagram; native scrolling rail adapted to 1.6-second beats.
const {seg,lerp,clamp,text,rr,line,disc,E}=RS,M='Consolas, "Courier New", monospace',S='Georgia, serif',C={bg:'#14110f',card:'#211c18',ink:'#f3e9dc',dim:'#8c7f70',hot:'#ff9d3d',cool:'#7cc8ff'},STOP=[['01','ARGILA'],['02','CENTRAR'],['03','MODELAR'],['04','SECAR'],['05','QUEIMA'],['06','VASO PRONTO']],RX=96,GAP=150,TOP=255,H=510;
const smooth=q=>q*q*(3-2*q);
function stage(t){const i=Math.min(5,Math.floor(Math.max(0,t)/1.6)),u=clamp((t-i*1.6)/1.6),p=i+(i<5?smooth(clamp((u-.72)/.28)):0);return {i,u,pos:p};}
function ellipse(g,x,y,rx,ry,c,stroke=null){g.beginPath();g.ellipse(x,y,rx,ry,0,0,Math.PI*2);g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=4;g.stroke();}}
function wheel(g,cx,gy,t){ellipse(g,cx,gy+12,146,28,'#41332c');ellipse(g,cx,gy,136,25,'#8a7461','#b4a18b');for(let j=0;j<8;j++){const a=t*3+j*Math.PI/4;line(g,[[cx+Math.cos(a)*36,gy+Math.sin(a)*7],[cx+Math.cos(a)*117,gy+Math.sin(a)*20]],'#453b35',5);}rr(g,cx-72,gy+20,144,45,9,'#5d4939');}
function pot(g,cx,base,w,h,open,col='#bf714c',angle=0){const top=base-h;g.beginPath();g.moveTo(cx-w*.46,base);g.bezierCurveTo(cx-w*.92,base-h*.24,cx-w*.83,base-h*.65,cx-w*.62,top+5);g.quadraticCurveTo(cx,top+17,cx+w*.62,top+5);g.bezierCurveTo(cx+w*.83,base-h*.65,cx+w*.92,base-h*.24,cx+w*.46,base);g.closePath();g.fillStyle=col;g.fill();g.strokeStyle='#683d2f';g.lineWidth=4;g.stroke();
if(open>.01){ellipse(g,cx,top+5,w*.63,Math.max(3,16*open),'#e0a178','#6f4331');ellipse(g,cx,top+5,w*.48,Math.max(1.5,10*open),'#452b24');}
for(let j=1;j<=3;j++){const y=base-h*j/4;g.strokeStyle='#7a493433';g.lineWidth=3;g.beginPath();g.ellipse(cx,y,w*(.60+.12*Math.sin(j*Math.PI/4)),9,0,0,Math.PI);g.stroke();}
if(h>120){let x=cx+Math.cos(angle)*w*.45;g.save();g.globalAlpha=.4+.15*Math.sin(angle);rr(g,x-14,top+36,28,h*.48,10,'#f7c0a3');g.restore();}
}
const R0=87,RYEND=72.5,W1=Math.sqrt(R0**3/RYEND),H1=2*RYEND,VOLUME=W1*W1*H1;
function artPose(i,u,cx,gy){const q=smooth(clamp(u));if(i===0){const drop=smooth(clamp(u/.78)),ry=R0+(RYEND-R0)*smooth(clamp((u-.75)/.25)),r=Math.sqrt(R0**3/ry);return {x:cx,y:gy-ry-146*(1-drop),r,ry,base:gy};}if(i===1){const h=lerp(H1,50,q),w=Math.sqrt(VOLUME/h);return {x:cx,base:gy,w,h};}if(i===2)return {x:cx,base:gy,w:lerp(Math.sqrt(VOLUME/50),104,q),h:lerp(50,230,q),open:q};if(i===5)return {x:cx-108+193*clamp(u),base:gy,w:104,h:230,angle:clamp(u)*Math.PI*2.5,tray:116};return {x:cx,base:gy,w:104,h:230};}
function pic(g,i,k,x,y,w,h){const u=k.p,t=k.t,cx=x+w/2,gy=y+h-83,p=artPose(i,u,cx,gy);g.save();rr(g,x,y,w,h,14,C.card);g.clip();g.fillStyle='#302620';g.fillRect(x,gy+30,w,90);
if(i===0){wheel(g,cx,gy,t);ellipse(g,p.x,p.y,p.r,p.ry,'#ad684c','#6c4636');ellipse(g,p.x-16,p.y-16,22,11,'#c98b6a');}
if(i===1){wheel(g,cx,gy,t);pot(g,p.x,p.base,p.w,p.h,0,'#ad684c',t*3);}
if(i===2){wheel(g,cx,gy,t);pot(g,p.x,p.base,p.w,p.h,p.open,'#bf714c',t*3);}
if(i===3){let q=smooth(u),bx=cx-110+110*q;rr(g,x+42,gy+2,w-84,19,6,'#8a7461');rr(g,x+76,gy+20,18,60,5,'#665344');rr(g,x+w-96,gy+20,18,60,5,'#665344');pot(g,bx,gy,104,230,1,'#c28864');for(let j=0;j<4;j++){let v=clamp(u*1.15-j*.08);if(v>0&&v<1){let xx=bx-50+j*34,yy=gy-235-v*70;ellipse(g,xx,yy,7*(1-v*.3),10*(1-v*.2),'#82b8cf');}}}
if(i===4){let q=smooth(u);rr(g,cx-150,gy-286,300,311,28,'#665044');rr(g,cx-118,gy-250,236,263,20,'#39231d');rr(g,cx-96,gy-228,192,228,16,'#984a2c');let bx=cx-130+130*q;pot(g,bx,gy,92,204,1,'#d4865b');let shut=smooth(clamp((u-.57)/.43));if(shut>0){rr(g,cx-118,gy-250,236,263*shut,18,'#54413a');rr(g,cx-29,gy-250+263*shut-23,58,9,4,'#b9a38c');}}
if(i===5){rr(g,x+30,gy+16,w-60,18,7,'#8a7461');rr(g,x+55,gy+32,17,45,5,'#665344');rr(g,x+w-72,gy+32,17,45,5,'#665344');ellipse(g,p.x,gy+7,p.tray,19,'#5d4939');ellipse(g,p.x,gy,p.tray,17,'#af957b','#d6bba0');pot(g,p.x,p.base,p.w,p.h,1,'#d4865b',p.angle);text(g,'PEÇA FINAL',cx,y+40,{font:M,size:26,weight:700,align:'center',color:C.hot});}
g.restore();g.strokeStyle='#3c332b';g.lineWidth=2;rr(g,x,y,w,h,14);g.stroke();}
const rail = (g, k) => {
    const pos = stage(k.t).pos, open = (n) => clamp(1 - Math.abs(n - pos)); g.fillStyle = C.bg; g.fillRect(0, 0, 720, 1280);
    const y0 = TOP; line(g, [[RX, 190], [RX, 1000]], '#3c332b', 4); line(g, [[RX, 190], [RX, y0]], C.hot, 4); let y = y0 - pos * GAP; const ys = STOP.map((_, n) => { const at = y0 + (n - pos) * 74 + (n > pos ? clamp(n - pos) * H : 0); return at; });
    STOP.forEach(([t, s], n) => { const yy = ys[n], o = open(n), a = yy < 188 ? 0 : n < pos - 0.5 ? 0.4 : o > 0.5 ? 1 : 0.55; if (yy > 1000 || a === 0) return; g.globalAlpha = a; const r = lerp(9, 18, o) + (o > 0.9 ? 8 * Math.max(0, 1 - Math.abs(k.u - 0.45) * 5) : 0); if (o > 0.5) RS.disc(g, RX, yy, r + 12, 'rgba(255,157,61,.22)'); RS.disc(g, RX, yy, r, o > 0.5 ? C.hot : C.dim); text(g, t, RX + 44, yy + 12, { font: M, size: lerp(26, 34, o), color: o > 0.5 ? C.hot : C.dim }); text(g, s, 664, yy + 12, { font: S, size: lerp(28, 42, o), align: 'right', color: C.ink }); g.globalAlpha = 1; if (o > 0.02) { g.save(); g.globalAlpha = o; g.beginPath(); g.rect(0, yy, 720, 40 + H * o); g.clip(); pic(g, n, {t:k.t,p:clamp((k.t-n*1.6)/1.6)}, RX + 44, yy + 40, 536, H - 40); g.restore(); } });
  };
function frame(g,k){rail(g,k);text(g,'DA ARGILA AO VASO',360,119,{font:S,size:49,weight:900,align:'center',color:C.ink});text(g,'ETAPAS ILUSTRATIVAS • SEM TEMPOS REAIS',360,161,{font:M,size:20,weight:700,align:'center',color:C.dim});const p=stage(k.t);rr(g,120,1060,480,57,15,'#2f2722');text(g,'ETAPA '+(p.i+1)+' DE 6',360,1088,{font:M,size:27,weight:700,align:'center',color:C.hot});}
RS.cues=()=>[];RS.define({scenes:Array(6).fill(frame),transition:'cut',transDur:0,caption:{font:S,size:43,weight:900,y:1166,mode:'line',color:C.ink,key:C.hot},sound:{}});
if(globalThis.NZ_TIMELINE_TEST)globalThis.NZ_TIMELINE_TEST={stage,STOP,TOP,H,artPose,pic,VOLUME};
})();
