// NZ original schematic of a civilian bicycle transmission. Generic native blueprint grid/dimension/note/axis only.
const ids=['vista','pedal','corrente','pinhao','roda','conjunto'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('brief');
const {clamp}=RS,TAU=RS.TAU,REAR=[155,650],FRONT=[565,650],CRANK=[340,690],SMALL=22,LARGE=44,WHEEL=130;
const DX=CRANK[0]-REAR[0],DY=CRANK[1]-REAR[1],DD=Math.hypot(DX,DY),ang=Math.atan2(DY,DX),co=Math.cos(ang),si=Math.sin(ang);
const nX=-(LARGE-SMALL)/DD,nY=Math.sqrt(1-nX*nX),aT=Math.atan2(-nY,nX),aB=Math.atan2(nY,nX);
const t1=[SMALL*nX,-SMALL*nY],t2=[DD+LARGE*nX,-LARGE*nY],b2=[DD+LARGE*nX,LARGE*nY],b1=[SMALL*nX,SMALL*nY];
const L0=Math.hypot(t2[0]-t1[0],t2[1]-t1[1]),L1=LARGE*(aB-aT),L2=L0,L3=SMALL*(aT+TAU-aB),TOTAL=L0+L1+L2+L3,LINKS=Math.round(TOTAL/(TAU*LARGE/24));
const world=p=>[REAR[0]+co*p[0]-si*p[1],REAR[1]+si*p[0]+co*p[1]];
function chain(s){
 s=((s%TOTAL)+TOTAL)%TOTAL;
 if(s<L0){const u=s/L0;return[lerp(t1[0],t2[0],u),lerp(t1[1],t2[1],u)]}s-=L0;
 if(s<L1){const a=aT+s/LARGE;return[DD+LARGE*Math.cos(a),LARGE*Math.sin(a)]}s-=L1;
 if(s<L2){const u=s/L2;return[lerp(b2[0],b1[0],u),lerp(b2[1],b1[1],u)]}s-=L2;
 const a=aB+s/SMALL;return[SMALL*Math.cos(a),SMALL*Math.sin(a)]
}
const drive=t=>{const crank=1.85*t;return{crank,rear:crank*LARGE/SMALL,chain:crank*LARGE}};
function circle(g,x,y,r,c,w=3,fill=null){g.save();g.beginPath();g.arc(x,y,r,0,TAU);if(fill){g.fillStyle=fill;g.fill()}g.strokeStyle=c;g.lineWidth=w;g.stroke();g.restore()}
function wheel(g,p,t,opacity){
 const [x,y]=p,phase=drive(t).rear;g.save();g.globalAlpha=opacity;
 circle(g,x,y,WHEEL,W,5);circle(g,x,y,WHEEL-9,D,2);
 for(let i=0;i<12;i++){const q=phase+i*TAU/12;line(g,[[x,y],[x+Math.cos(q)*(WHEEL-12),y+Math.sin(q)*(WHEEL-12)]],D,2)}
 circle(g,x,y,12,W,3,BG);circle(g,x,y,5,A,2);g.restore()
}
function frameBike(g,t,opacity){
 wheel(g,REAR,t,opacity);wheel(g,FRONT,t,opacity);g.save();g.globalAlpha=opacity;
 const seat=[295,490],head=[485,514],head2=[505,560];
 for(const p of [[REAR,seat,CRANK,REAR],[seat,head,CRANK],[head,head2,FRONT],[seat,[298,450]],[[470,507],[452,466],[503,445],[546,449]]]){line(g,p,W,6);line(g,p,D,2)}
 line(g,[[260,451],[336,451]],W,8);line(g,[[45,782],[674,782]],D,2,[10,7]);g.restore()
}
function gearWheel(g,x,y,r,phase,z,color){
 g.save();g.translate(x,y);g.rotate(phase);
 const pts=[];for(let i=0;i<z*4;i++){const a=i/(z*4)*TAU,rr=(i%4===1||i%4===2)?r+3.5:r-2.8;pts.push([rr*Math.cos(a),rr*Math.sin(a)])}
 pts.push(pts[0]);line(g,pts,color,2.2);circle(g,0,0,r-8,D,2);
 for(let i=0;i<(z>12?5:4);i++){const a=i/(z>12?5:4)*TAU;line(g,[[0,0],[Math.cos(a)*(r-10),Math.sin(a)*(r-10)]],D,2)}
 circle(g,0,0,7,color,2,BG);g.restore()
}
function drivetrain(g,t){
 const a=drive(t);g.save();g.translate(...REAR);g.rotate(ang);
 // External tangent loop: outlines under the animated links; one travel direction, no crossing.
 const path=Array.from({length:241},(_,i)=>chain(i/240*TOTAL));line(g,path,D,4);
 gearWheel(g,0,0,SMALL,a.rear,12,A);gearWheel(g,DD,0,LARGE,a.crank,24,W);
 for(let i=0;i<LINKS;i++){let s=i*TOTAL/LINKS+a.chain,p=chain(s),next=chain(s+2.0),rot=Math.atan2(next[1]-p[1],next[0]-p[0]);g.save();g.translate(...p);g.rotate(rot);g.strokeStyle=i%4===0?A:W;g.lineWidth=1.8;g.beginPath();g.roundRect(-3.7,-2.2,7.4,4.4,1.8);g.stroke();g.restore()}
 // Crank and pedal rotate rigidly with the chainring.
 const tip=[DD+Math.cos(a.crank)*54,Math.sin(a.crank)*54];line(g,[[DD,0],tip],A,4);circle(g,...tip,5,A,2,BG);line(g,[[tip[0]-11,tip[1]],[tip[0]+11,tip[1]]],W,4);
 g.restore();
}
function camera(t){
 const close=seg(t,1.18,2.55,'io3')*(1-seg(t,7.30,8.72,'io3')),p=seg(t,2.0,7.5);
 return{x:lerp(360,lerp(275,250,p),close),y:lerp(620,665,close),z:lerp(1,2.26,close),close}
}
function screen(p,c){return[360+(p[0]-c.x)*c.z,610+(p[1]-c.y)*c.z]}
function rotationArrow(g,x,y,r,phase,c){
 const a=phase-.65,b=phase+.70;const p=Array.from({length:18},(_,i)=>{const q=lerp(a,b,i/17);return[x+Math.cos(q)*r,y+Math.sin(q)*r]});line(g,p,c,3);RS.arrow(g,...p.at(-3),...p.at(-1),c,3,9)
}
function frame(g,k){
 const t=k.t,c=camera(t),a=drive(t);grid(g);
 g.strokeStyle=W;g.lineWidth=3;g.strokeRect(24,60,672,1185);g.strokeRect(24,1096,672,149);
 line(g,[[24,1155],[696,1155]],D,2);line(g,[[460,1096],[460,1245]],D,2);
 T(g,'TRANSMISSÃO DA BICICLETA',44,105,{size:33,weight:700});T(g,'ESQUEMA DIDÁTICO • SEM ESCALA',44,148,{size:22,color:A});
 T(g,'NZ • MECANISMO CIVIL',42,1134,{size:24,weight:700});T(g,'PRANCHA '+(k.i+1)+' / 6',475,1134,{size:22});T(g,'MOVIMENTO E CONTATO',42,1198,{size:23});T(g,'VISTA LATERAL',475,1198,{size:22});
 const names=['VISTA GERAL','01 / PEDAL E COROA','02 / CORRENTE','03 / PINHÃO MENOR','04 / RODA TRASEIRA','CICLO COMPLETO'];T(g,names[k.i],360,214,{size:32,weight:700,align:'center',color:A});
 // Continuous camera follows the transmission, not a decorative shake.
 g.save();g.beginPath();g.rect(34,250,652,670);g.clip();g.translate(360,610);g.scale(c.z,c.z);g.translate(-c.x,-c.y);
 axis(g,REAR[0],455,805);axis(g,CRANK[0],455,805);frameBike(g,t,1-.77*c.close);drivetrain(g,t);
 g.restore();
 const r=screen(REAR,c),f=screen(CRANK,c);
 if(c.close>.3){
  rotationArrow(g,f[0],f[1],LARGE*c.z+17,a.crank,A);rotationArrow(g,r[0],r[1],SMALL*c.z+17,a.rear,A);
  const v=screen(world(chain(a.chain+L0*.40)),c);const w=screen(world(chain(a.chain+L0*.48)),c);
  if(t>=2.9&&t<=5.1)RS.arrow(g,230,405,500,405,A,4,17);
  note(g,'PINHÃO',135,354,r[0],r[1]-SMALL*c.z,seg(t,4.25,4.75));note(g,'COROA',590,354,f[0],f[1]-LARGE*c.z,seg(t,1.8,2.4));
  if(t<4.3)dim(g,r[0],812,f[0],812,'EIXOS',c.close);
  if(t>=4.3&&t<7.4)T(g,'PINHÃO MENOR GIRA MAIS RÁPIDO',360,872,{size:23,align:'center',color:A,alpha:c.close});
 }else if(t>7.6){note(g,'RODA TRASEIRA',200,335,r[0],r[1]-60,seg(t,7.9,8.65));RS.arrow(g,400,830,600,830,A,4,18)}
 else {note(g,'COROA E CORRENTE',440,350,f[0],f[1],seg(t,.25,1.2));}
 // Dedicated caption lane prevents crossing the drafting frame or components.
}
RS.cues=()=>[];RS.define({scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:M,size:38,weight:700,y:1005,color:W,hi:A,box:{fill:'rgba(16,52,110,.94)',stroke:W,sw:2,r:0,px:20,py:12},maxw:590},sound:{}});
if(globalThis.NZ_BP_TEST)globalThis.NZ_BP_TEST={chain,world,drive,camera,TOTAL,L0,L1,L2,L3,SMALL,LARGE,DD,LINKS,t1,t2,b1,b2,aT,aB};
