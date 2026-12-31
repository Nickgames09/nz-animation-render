// NZ original topographic paper island: an illustrative river from high ground to sea, no real location.
const ids=['relevo','nascente','afluentes','vale','foz','mapa'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('brief');
const TAU=RS.TAU;
function height(x,y){
 const u=(x-245)/355,v=(y-365)/545,r=Math.hypot(u,v),a=Math.atan2(v,u);
 // Radial isobands with an irregular folded outline; no invented real elevations.
 return 1.10-r + .07*r*Math.cos(3*a+.8)+.045*r*Math.sin(5*a-1.1);
}
function main(u){return[245+250*u+45*u*Math.sin(u*Math.PI*3),365+565*u]}
const endL=.48,endR=.57;
function branchL(u){const z=main(endL),x=(z[0]-245)/355,y=(z[1]-365)/545,r=lerp(.20,Math.hypot(x,y),u),a=lerp(2.6,Math.atan2(y,x),u);return[245+355*r*Math.cos(a),365+545*r*Math.sin(a)]}
function branchR(u){const z=main(endR);return[lerp(365,z[0],u)+12*Math.sin(u*Math.PI),lerp(423,z[1],u)+8*Math.sin(u*Math.PI)]}
function place(p){const i=clamp((height(...p)-.12)/.125,0,6);return[p[0]-1.2*i,p[1]-2*i]}
function camera(t){
 const ease=(a,b)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
 const z=1+.20*ease(1.15,2.7)-.20*ease(7.25,9.45);
 const q=ease(2.1,7.45),a=(z-1)/.20;
 // Frame the whole useful valley between source and coast even during the close.
 return{x:lerp(360,lerp(310,380,q),a),y:lerp(620,lerp(510,605,q),a),z};
}
const crest=height(...main(0)),shoreLevel=.12;
let shoreU=0,grove=[];
function initNZ(){
 build();for(let i=0;i<=1000;i++){const u=i/1000;if(height(...main(u))>=shoreLevel)shoreU=u}
 const route=[...Array.from({length:101},(_,i)=>main(i/100)),...Array.from({length:61},(_,i)=>branchL(i/60)),...Array.from({length:61},(_,i)=>branchR(i/60))];
 for(let i=0;i<180&&grove.length<24;i++){const p=[35+RS.hash(i*5+12)*600,215+RS.hash(i*5+15)*680],h=height(...p);if(h<.19||h>.54||route.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<35)||grove.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<26))continue;grove.push([...p,.65+RS.hash(i*7)*.45])}
}
const slots=[['NASCENTE',1.15,3.35,'peak'],['AFLUENTES',3.50,5.42,'join'],['RIO',5.58,7.10,'river'],['FOZ',7.25,9.61,'mouth']];
function labelAt(t){const slot=slots.find(s=>t>=s[1]&&t<s[2]);if(!slot)return null;const [name,a,b,key]=slot;
 const alpha=seg(t,a,a+.20)*(key==='mouth'?1:1-seg(t,b-.23,b));
 const q=seg(t,a,a+.45,'io3');return{name,key,alpha,q};}
function labelPoint(key){if(key==='peak')return place(main(.025));if(key==='join')return place(main(endR));if(key==='river')return place(main(.64));return place(main(shoreU))}

function inkPath(g,p,q,c,w){
 if(q<=0)return;const n=Math.max(2,Math.ceil(96*q));const points=Array.from({length:n+1},(_,i)=>place(p(i/n*q)));
 g.save();g.lineWidth=w+6;g.strokeStyle='rgba(42,72,83,.35)';g.lineCap=g.lineJoin='round';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x+2,y+3):g.moveTo(x+2,y+3));g.stroke();
 g.lineWidth=w;g.strokeStyle=c;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
 g.lineWidth=Math.max(1.3,w*.20);g.strokeStyle='rgba(218,247,243,.52)';g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x-1,y-1):g.moveTo(x-1,y-1));g.stroke();g.restore()
}
function waterDots(g,fn,q,t,n=9,r=3.3){
 if(q<.03)return;for(let j=0;j<n;j++){const u=((t*.39+j/n)%1)*q,p=place(fn(u));g.save();g.shadowColor='rgba(24,72,79,.38)';g.shadowBlur=4;g.shadowOffsetY=3;disc(g,p[0],p[1],r,'#e4f8f3');g.restore()}
}
function boat(g,x,y,s,rot){
 g.save();g.translate(x,y);g.rotate(rot);g.scale(s,s);drop(g,.40,8,5,6);g.fillStyle='#f8efcf';g.fill(RS.poly([[-25,2],[25,2],[14,14],[-13,14]]));g.fillStyle='#e89168';g.fill(RS.poly([[-3,-27],[-3,1],[22,1]]));g.shadowColor='transparent';g.strokeStyle='#8b644b';g.lineWidth=2;g.stroke(RS.poly([[-25,2],[25,2],[14,14],[-13,14]]));g.restore()
}
function forest(g,t){const a=seg(t,1.50,2.45,'io3');if(a<=0)return;for(const [x,y,s] of grove){const p=place([x,y]);g.save();g.translate(...p);g.scale(s,s);g.globalAlpha=a;drop(g,.32,5,3,4);disc(g,0,0,11,'#5f946a');disc(g,-5,-4,7,'#78aa79');disc(g,6,-3,6,'#93b787');g.restore()}}
function title(g,k){
 g.save();drop(g,.30,8,5,6);g.fillStyle=C.cream;g.fill(RS.poly([[35,57],[690,57],[682,164],[39,170]]));g.shadowColor='transparent';text(g,'O CAMINHO DE UM RIO',360,111,{font:F,size:37,weight:700,align:'center',color:C.ink});text(g,'RELEVO • MAPA ILUSTRATIVO',360,146,{font:F,size:23,weight:700,align:'center',color:'#556970'});g.restore();
 const stages=['RELEVO','NASCENTE','AFLUENTES','VALE','FOZ','MAR'];for(let i=0;i<6;i++){const x=83+i*112;disc(g,x,1138,i===k.i?9:6,i<=k.i?C.red:'#78959a');text(g,stages[i],x,1167,{font:F,size:16,weight:600,align:'center',color:C.ink})}
}
function section(g,t){
 // Tiny elevation key, explicitly schematic, from low to high.
 const x=48,y=952;g.save();drop(g,.24,5,3,3);g.fillStyle=C.cream;g.fillRect(x,y,230,55);g.shadowColor='transparent';
 C.band.forEach((c,i)=>{g.fillStyle=c;g.fillRect(x+13+i*29,y+9,29,13)});
 text(g,'BAIXO',x+13,y+43,{font:F,size:19,color:C.ink});text(g,'ALTO',x+219,y+43,{font:F,size:19,align:'right',color:C.ink});g.restore()
}
function frame(g,k){
 const t=k.t,c=camera(t),rise=3+6*seg(t,0,1.75,'io3'),q=shoreU*seg(t,1.30,7.05),qL=seg(t,2.75,5.40,'io3'),qR=seg(t,3.30,6.28,'io3');
 sea(g,k,c.x*.30,c.y*.18);
 g.save();g.beginPath();g.rect(0,174,720,766);g.clip();g.translate(360,585);g.scale(c.z,c.z);g.translate(-c.x,-c.y);
 // Pin and arrow labels sit on the same paper terrain as the water.
 land(g,0,0,rise);forest(g,t);
 inkPath(g,u=>main(u*endL),clamp(q/endL),'#4b91aa',10);
 if(q>endL)inkPath(g,u=>main(lerp(endL,endR,u)),clamp((q-endL)/(endR-endL)),'#4b91aa',14);
 if(q>endR)inkPath(g,u=>main(lerp(endR,shoreU,u)),clamp((q-endR)/(shoreU-endR)),'#4b91aa',18);inkPath(g,branchL,qL,'#73b3c5',8);inkPath(g,branchR,qR,'#73b3c5',8);
 waterDots(g,main,q,t,10,4.2);waterDots(g,branchL,qL,t+1.1,5,2.7);waterDots(g,branchR,qR,t+.4,5,2.7);
 // A forked delta is shown only after the main river reaches shore.
 const d=seg(t,7.25,8.5,'io3'),mouth=main(shoreU);
 if(d>0){for(const sign of [-1,1]){const fn=u=>[mouth[0]+sign*43*u,mouth[1]+70*u];inkPath(g,fn,d,'#6fa9bc',8);waterDots(g,fn,d,t,4,2.8)}}
 const phase=seg(t,7.55,9.60,'io3');if(phase>0){const p=main(1);boat(g,p[0]+18+28*phase,p[1]-10+10*phase,.71,.25)}
 const l=labelAt(t);if(l&&l.alpha>0){const p=labelPoint(l.key);g.save();g.globalAlpha=l.alpha;pin(g,l.name,p[0],p[1],l.q);g.restore()}
 g.restore();
 title(g,k);section(g,t);
}
RS.cues=()=>[];RS.define({init:initNZ,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:F,size:39,weight:700,y:1065,color:C.ink,hi:C.red,box:{fill:C.cream,r:4,px:18,py:9,shadow:'rgba(38,50,48,.35)',dy:5,dx:3,blur:8},maxw:620},sound:{}});
if(globalThis.NZ_RIVER_TEST)globalThis.NZ_RIVER_TEST={height,main,branchL,branchR,place,camera,endL,endR,labelAt,labelPoint,slots};
