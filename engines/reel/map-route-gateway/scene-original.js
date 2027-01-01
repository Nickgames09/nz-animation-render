(()=>{
// Original fictional night map; native route, pin and status chip.
const {seg,lerp,clamp,text,rr,disc,line,E}=RS,F='"Segoe UI", Arial, sans-serif',C={sea:'#0b1220',land:'#18233a',edge:'#2c3d60',grid:'#131d31',route:'#39ffb6',warm:'#ffb547',ink:'#eaf2ff'};
const start=[140,930],end=[560,395],SEG=[[[140,930],[140,710]],[[140,710],[140,640],[210,640]],[[210,640],[490,640]],[[490,640],[560,640],[560,570]],[[560,570],[560,395]]],END=575/60;
const BUILD=[[20,380,58,138],[20,555,58,126],[20,707,58,153],[222,350,135,211],[385,351,111,210],[626,350,74,205],[244,727,140,222],[412,728,140,220],[580,728,120,222]];
function point(P,t){if(P.length===2)return [lerp(P[0][0],P[1][0],t),lerp(P[0][1],P[1][1],t)];return [(1-t)**2*P[0][0]+2*(1-t)*t*P[1][0]+t*t*P[2][0],(1-t)**2*P[0][1]+2*(1-t)*t*P[1][1]+t*t*P[2][1]];}
const table=[{p:start,s:0}];for(const P of SEG)for(let j=1;j<=180;j++){const a=table.at(-1),p=point(P,j/180);table.push({p,s:a.s+Math.hypot(p[0]-a.p[0],p[1]-a.p[1])});}
const WHEEL_R=6.5*1.35,LEN=table.at(-1).s,P=(x,y)=>[x,y];
function track(q){const d=clamp(q)*LEN;let lo=0,hi=table.length-1;while(lo+1<hi){let m=(lo+hi)>>1;if(table[m].s<d)lo=m;else hi=m;}const a=table[lo],b=table[hi],v=(d-a.s)/(b.s-a.s);return [lerp(a.p[0],b.p[0],v),lerp(a.p[1],b.p[1],v)];}
function pose(t){const tt=Math.max(0,Math.min(END,t)),u=tt/END,acc=.60,weight=tt<acc?.5*tt*tt/acc:tt>END-acc?END-acc-.5*(END-tt)**2/acc:tt-acc/2,q=clamp(weight/(END-acc)),pos=track(q),a=track(Math.max(0,q-.0006)),b=track(Math.min(1,q+.0006)),heading=Math.atan2(b[1]-a[1],b[0]-a[0]),eta=END*(1-u);return {q,pos,heading,eta,speed:LEN/(END-acc)*Math.min(1,tt/acc,(END-tt)/acc),d:q*LEN,wheelAngle:q*LEN/WHEEL_R};}
const route = (g, a, b, col = C.route, w = 8) => { const pts = []; for (let i = 0; i <= 90; i++) pts.push(P(...track(lerp(a, b, i / 90)))); g.save(); g.shadowColor = col; g.shadowBlur = 26; RS.line(g, pts, col, w); g.restore(); RS.line(g, pts, '#eafff7', w * 0.3); return pts[90]; };
  const pin = (g, x, y, q, label, c = C.route) => { if (q <= 0) return; const s = E.back(clamp(q)); g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-8, -22, -30, -30, -30, -54); g.arc(0, -54, 30, Math.PI, 0); g.bezierCurveTo(30, -30, 8, -22, 0, 0); g.fill(); disc(g, 0, -54, 12, C.sea); g.restore(); if (label) { g.font = `600 26px ${F}`; const w = g.measureText(label).width + 32; rr(g, x - w / 2, y + 14, w, 44, 10, '#fff'); text(g, label, x, y + 45, { font: F, size: 26, weight: 600, align: 'center', color: '#14203a' }); } };
  const chip = (g, a, b) => { rr(g, 44, 180, 632, 96, 20, 'rgba(19,29,49,.94)'); g.strokeStyle = C.edge; g.lineWidth = 2; g.stroke(); text(g, a, 72, 240, { font: F, size: 34, weight: 600, color: C.ink }); text(g, b, 648, 242, { font: F, size: 40, weight: 700, color: C.route, align: 'right' }); };
function baseMap(g){g.fillStyle=C.sea;g.fillRect(0,0,720,1280);g.fillStyle=C.land;g.fillRect(0,312,720,692);for(let i=0;i<=720;i+=48)line(g,[[i,312],[i,1004]],C.grid,2);for(let y=312;y<=1004;y+=48)line(g,[[0,y],[720,y]],C.grid,2);
for(const [x,y,w,h] of BUILD){rr(g,x,y,w,h,8,'#263650');g.strokeStyle=C.edge;g.lineWidth=3;g.stroke();g.fillStyle='#344966';g.fillRect(x+9,y+10,w-18,14);for(let yy=y+45;yy<y+h-14;yy+=36)for(let xx=x+13;xx<x+w-15;xx+=28)rr(g,xx,yy,12,15,3,'#5b5960');}
g.save();g.strokeStyle='#3d4b62';g.lineWidth=110;g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(...start);for(const seg of SEG){if(seg.length===2)g.lineTo(...seg[1]);else g.quadraticCurveTo(...seg[1],...seg[2]);}g.stroke();g.strokeStyle='#223348';g.lineWidth=90;g.stroke();g.strokeStyle='#52627c';g.lineWidth=3;g.setLineDash([12,14]);g.stroke();g.restore();
for(let i=0;i<5;i++){let x=230+i*55;disc(g,x,315,10,'#315a51');}for(let i=0;i<3;i++)disc(g,610+i*28,607,9,'#315a51');
}
function car(g,p){g.save();g.translate(...p.pos);g.rotate(p.heading+Math.PI/2);g.scale(1.35,1.35);g.shadowColor='#0009';g.shadowBlur=7;rr(g,-18,-29,36,58,10,'#d5fff2');g.shadowBlur=0;rr(g,-13,-18,26,19,5,'#1d4a61');rr(g,-13,6,26,11,4,'#346477');for(const x of [-21,14])for(const y of [-18,12])rr(g,x,y,7,13,3,'#10171f');rr(g,-13,-27,9,5,2,'#fff3b2');rr(g,4,-27,9,5,2,'#fff3b2');g.restore();}
function frame(g,k){const p=pose(k.t);g.fillStyle=C.sea;g.fillRect(0,0,720,1280);g.save();g.translate(72,30);g.scale(.8,.8);g.beginPath();g.rect(0,312,720,692);g.clip();baseMap(g);if(p.q>0){const pts=Array.from({length:140},(_,i)=>track(p.q*i/139));g.save();g.strokeStyle='#2e8d7e';g.lineWidth=79;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();g.restore();route(g,0,p.q,C.route,15);}
disc(g,...start,12,C.route);disc(g,...end,12,C.warm);line(g,[[74,930],start],C.route,3,[4,5]);line(g,[end,[641,395]],C.warm,3,[4,5]);pin(g,74,930,1,'INÍCIO',C.route);pin(g,641,395,1,'FIM',C.warm);car(g,p);g.restore();
text(g,'BAIRRO FICTÍCIO',360,116,{font:F,size:48,weight:900,align:'center',color:C.ink});text(g,'BIBLIOTECA → JARDIM',360,154,{font:F,size:25,weight:700,align:'center',color:C.route});
chip(g,'TEMPO SIM.',p.eta.toFixed(1).replace('.',',')+' s');
// Vista lateral ampliada da roda do veículo: ângulo derivado da distância do próprio mapa.
rr(g,46,845,628,281,18,'#18233a');
text(g,'DETALHE DA RODA • SIM.',360,878,{font:F,size:25,weight:900,align:'center',color:C.ink});
g.save();g.translate(173,994);g.rotate(p.wheelAngle);
disc(g,0,0,108,'#090f1a');disc(g,0,0,99,'#bdcad4');disc(g,0,0,85,'#354963');
for(let j=0;j<6;j++){g.save();g.rotate(j*Math.PI/3);rr(g,-13,-84,26,70,7,'#eaf2ff');g.restore();}
disc(g,0,0,32,'#172338');disc(g,0,0,13,'#39ffb6');
for(let j=0;j<12;j++){g.save();g.rotate(j*Math.PI/6);rr(g,-9,-108,18,15,3,j===0?C.warm:'#60768c');g.restore();}
g.restore();
text(g,'DISTÂNCIA SIM.',307,930,{font:F,size:24,weight:900,color:C.ink});
text(g,Math.round(p.q*100)+'%',649,930,{font:F,size:35,weight:900,align:'right',color:C.route});
rr(g,308,945,341,30,7,'#344966');if(p.q>0)rr(g,308,945,341*p.q,30,Math.min(7,170.5*p.q),'#39ffb6');
text(g,(p.d/WHEEL_R/(2*Math.PI)).toFixed(1).replace('.',',')+' voltas',307,1009,{font:F,size:33,weight:800,color:C.ink});
text(g,'VEL. GRÁFICA',307,1047,{font:F,size:24,weight:700,color:C.ink});
text(g,Math.round(p.speed)+' u/s',649,1047,{font:F,size:28,weight:700,align:'right',color:C.route});
rr(g,308,1070,341,25,6,'#344966');if(p.speed>0)rr(g,308,1070,341*clamp(p.speed/(LEN/(END-.60))),25,6,C.warm);
text(g,'ÂNGULO = DISTÂNCIA / RAIO',307,1110,{font:F,size:17,weight:700,color:'#a3b4c6'});
}
RS.cues=()=>[];RS.define({scenes:['partida','acelerar','curvaum','prosseguir','curvadois','chegada'].map(()=>frame),transition:'cut',transDur:0,caption:{y:1160,size:41,weight:900,mode:'line',color:C.ink,key:C.route},sound:{}});
if(globalThis.NZ_ROUTE_TEST)globalThis.NZ_ROUTE_TEST={pose,track,point,SEG,BUILD,LEN,END,start,end,WHEEL_R};
})();
