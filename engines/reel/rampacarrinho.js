// Original paper cut-out cart. Native engraving, chart, detector chip.
const ids=['rampa','descer','acelerar','medir','rodar','final'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const start=[40,420],finish=[700,865],len=Math.hypot(finish[0]-start[0],finish[1]-start[1]),ux=(finish[0]-start[0])/len,uy=(finish[1]-start[1])/len,theta=Math.atan2(uy,ux),SCALE=1.2,R=27*SCALE,AX=43*SCALE,S0=90,V0=20,ACC=6.5;let bg;
function point(s,n=0){return [start[0]+ux*s+uy*n,start[1]+uy*s-ux*n];}
function pose(t){const q=Math.max(0,t),s=S0+V0*q+.5*ACC*q*q,speed=V0+ACC*q,base=point(s),center=point(s,52*SCALE),wheels=[-AX,AX].map(o=>({c:point(s+o,R),contact:point(s+o),s:s+o}));return {s,speed,base,center,wheels,rot:(s-S0)/R};}
function init(){bg=chart(43,'sky');}
function shape(g,path,color,bounds,d=8,weight=4){g.save();g.shadowColor='#3b29184d';g.shadowOffsetX=4;g.shadowOffsetY=7;g.shadowBlur=6;g.fillStyle=color;g.fill(path);g.restore();engrave(g,path,...bounds,1,d);g.strokeStyle=C.ink;g.lineWidth=weight;g.stroke(path);}
function circP(x,y,r){const p=new Path2D();p.arc(x,y,r,0,Math.PI*2);return p;}
function cart(g,p){g.save();g.translate(...p.base);g.rotate(theta);g.scale(SCALE,SCALE);
const base=RS.poly([[-80,-79],[71,-79],[83,-43],[-76,-41]]);shape(g,base,C.ochre,[-80,83,-79,-41],9,4);
const crate=RS.poly([[-57,-115],[49,-115],[56,-80],[-60,-80]]);shape(g,crate,C.teal,[-60,56,-115,-80],11,4);
line(g,[[-57,-102],[51,-102]],C.cream,3);line(g,[[-57,-89],[51,-89]],C.cream,3);
for(const a of [-AX/SCALE,AX/SCALE]){g.save();g.translate(a,-R/SCALE);g.rotate(p.rot);const r=circP(0,0,R/SCALE);shape(g,r,C.cream,[-R/SCALE,R/SCALE,-R/SCALE,R/SCALE],6,4);const m=circP(0,0,18);g.fillStyle=C.red;g.fill(m);g.strokeStyle=C.ink;g.lineWidth=3;g.stroke(m);for(let i=0;i<6;i++){const q=i*Math.PI/3;line(g,[[0,0],[Math.cos(q)*19,Math.sin(q)*19]],C.cream,3);}disc(g,0,0,5,C.ink);g.restore();}
g.restore();}
function frame(g,k){const t=k.t,p=pose(t);g.drawImage(bg,0,0,720,1280);
g.save();g.fillStyle='#f7ecd0e8';g.fillRect(18,108,684,170);g.restore();
text(g,'A DESCIDA',360,166,{font:S,size:61,weight:900,align:'center',color:C.ink});text(g,'MODELO ILUSTRATIVO',360,224,{font:M,size:25,weight:700,align:'center',color:C.teal});
const ground=RS.poly([start,finish,[720,1030],[0,1030],[0,420]]);shape(g,ground,'#d5bf91',[0,720,418,1030],22,2);g.save();g.strokeStyle=C.ink;g.lineWidth=9;g.beginPath();g.moveTo(...start);g.lineTo(...finish);g.stroke();g.restore();
for(let i=1;i<=8;i++){const v=len*i/9,pt=point(v),a=point(v,-14),b=point(v,-24);line(g,[pt,a],C.ink,3);if(i%2===0)text(g,String(i),b[0]+8,b[1]+8,{font:M,size:22,color:C.ink});}
cart(g,p);
box(g,{u:1},0,p.center[0],p.center[1],270,238,`v = ${p.speed.toFixed(0)} px/s`,'top');
const x=80,bar=520*Math.max(0,(p.s-S0)/(len-S0-AX));g.fillStyle='#f1e4c6';g.fillRect(53,969,614,91);text(g,'PERCURSO NO DESENHO',360,995,{font:M,size:22,weight:700,align:'center',color:C.ink});g.fillStyle='#b9a480';g.fillRect(x,1020,520,12);g.fillStyle=C.red;g.fillRect(x,1020,bar,12);disc(g,x+bar,1026,10,C.red);
}
RS.cues=()=>[];RS.define({init,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1128,size:42,weight:900,mode:'line',color:C.ink,key:C.red},sound:{}});
if(globalThis.NZ_COLLAGE_TEST)globalThis.NZ_COLLAGE_TEST={pose,start,finish,len,ux,uy,R,AX,theta,point};
