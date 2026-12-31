const {seg,lerp,clamp,hash,E,disc,rr,text}=RS,F='"Arial Black", Arial, sans-serif',INK='#1d2433',PAPER='#fff9ec',C={teal:'#2ec4b6',yellow:'#ffd166',coral:'#ff6b5e',blue:'#4d8bff',purple:'#8a6bf0',green:'#5dd68a'};
const {state,SCALE,FLOOR}=NZTool;
const TOOL=[{name:'RÉGUA',does:'Guia um traço reto.',col:C.yellow,tag:'LINHA RETA',say:'Olha só!'},{name:'MARCADOR',does:'Deixa o sinal visível.',col:C.teal,tag:'DESTAQUE',say:'Bem claro!'},{name:'BORRACHA',does:'Remove o grafite.',col:C.coral,tag:'SEM MARCA',say:'Prontinho!'}];
// NATIVE_TOOL_HELPERS
function line(g,pts,w,col=INK){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=col;g.lineWidth=w;g.lineCap=g.lineJoin='round';g.stroke();}
function paper(g){g.fillStyle='#e9e5d9';g.fillRect(0,0,600,354);rr(g,36,30,528,288,8, '#fffdf4');ink(g,3);}
function pen(g,x,y,angle,color){g.save();g.translate(x,y);g.rotate(angle);rr(g,-14,-108,28,89,6,color);ink(g,3);rr(g,-10,-20,20,16,3,INK);g.beginPath();g.moveTo(-7,-6);g.lineTo(0,0);g.lineTo(7,-6);g.closePath();g.fillStyle=INK;g.fill();g.restore();}
const SCREEN=[
(g,k)=>{paper(g);const u=clamp((k.u-.30)/2.63),x=74+451*u;rr(g,64,179,475,69,8,'#ffd166');ink(g,4);for(let i=0;i<=22;i++){const xx=78+i*20;line(g,[[xx,180],[xx,180+(i%5===0?22:12)]],2.5);}
line(g,[[74,171],[x,171]],5,INK);pen(g,x,170,.48,C.coral);},
(g,k)=>{paper(g);const u=clamp((k.u-.24)/2.65),a=[116,178],b=[252,267],c=[484,89],q=clamp(u/.39),p=u<.39?[lerp(a[0],b[0],q),lerp(a[1],b[1],q)]:[lerp(b[0],c[0],(u-.39)/.61),lerp(b[1],c[1],(u-.39)/.61)];line(g,u<.39?[a,p]:[a,b,p],19,'#2d9a92');pen(g,p[0],p[1],.40,C.teal);},
(g,k)=>{paper(g);const u=clamp((k.u-.28)/2.68),x=80+438*u;const scribble=Array.from({length:91},(_,i)=>[70+i*5,178+19*Math.sin(i*.42)+10*Math.sin(i*.19)]);g.save();g.beginPath();g.rect(Math.max(70,x+32),40,540-Math.max(70,x+32),270);g.clip();line(g,scribble,8,'#606470');g.restore();g.save();g.translate(x,180+13*Math.sin(k.u*3));g.rotate(.10*Math.sin(k.u*3));rr(g,-36,-24,72,48,9,'#f4a6a2');ink(g,4);rr(g,-36,-24,21,48,5,PAPER);ink(g,2);g.restore();}
];
function object(g,q){
 const o=q.object;g.save();g.translate(o.gx,o.gy);g.rotate(o.rot);
 if(q.index===0){rr(g,o.dx-o.w/2,-o.h/2,o.w,o.h,3,C.yellow);ink(g,3);for(let i=0;i<9;i++)line(g,[[o.dx-o.w/2+5+i*10,-o.h/2+1],[o.dx-o.w/2+5+i*10,-o.h/2+5+(i%3===0?4:0)]],1.7);}
 else if(q.index===1){rr(g,o.dx-o.w/2,-o.h/2,o.w,o.h,6,C.teal);ink(g,3);rr(g,o.dx+o.w/2-21,-o.h/2,21,o.h,4,INK);ink(g,2);}
 else {rr(g,o.dx-o.w/2,-o.h/2,o.w,o.h,8,'#f4a6a2');ink(g,3);rr(g,o.dx-o.w/2,-o.h/2,15,o.h,5,PAPER);ink(g,2);}
 g.restore();
}
function drawHost(g,k){
 const q=state(k.t);g.fillStyle='rgba(30,35,51,.15)';g.fillRect(0,FLOOR,720,145);line(g,[[22,FLOOR],[698,FLOOR]],4,INK);
 // Physical tray: supported item bottom is exactly the top y=942; hand takes over during lift.
 rr(g,224,q.trayY,151,14,5,'#566273');ink(g,3);rr(g,238,q.trayY+14,12,FLOOR-q.trayY-14,4,'#566273');ink(g,3);rr(g,347,q.trayY+14,12,FLOOR-q.trayY-14,4,'#566273');ink(g,3);
 g.fillStyle='rgba(29,36,51,.20)';g.beginPath();g.ellipse(150,1006,44,9,0,0,Math.PI*2);g.fill();
 for(const l of q.legs){line(g,[[l.start.x,l.start.y],[l.mid.x,l.mid.y],[l.end.x,l.end.y]],15,INK);line(g,[[l.start.x,l.start.y],[l.mid.x,l.mid.y],[l.end.x,l.end.y]],9,C.teal);}
 for(const f of q.feet){rr(g,f.x-18,FLOOR-17,36,17,6,C.yellow);ink(g,3);}
 g.save();g.translate(q.rootX,q.rootY);g.scale(SCALE,SCALE);
 // Native robot silhouette, expressive eyes and antenna; no ungrounded body hop.
 rr(g,-62,-160,124,156,36,C.teal);ink(g,6);rr(g,-34,-104,68,46,12,PAPER);ink(g,4);disc(g,-14,-81,7,C.coral);disc(g,14,-81,7,C.yellow);
 arm(g,'L',...q.leftAngles);arm(g,'R',...q.rightAngles);
 g.save();g.translate(0,-186);g.rotate(.12*q.lift-.05*Math.sin(k.t*3)*q.pick);g.translate(0,186);
 rr(g,-14,-190,28,34,8,'#59607a');ink(g,4);line(g,[[0,-300],[0,-336]],7,INK);disc(g,Math.sin(k.t*4)*2,-342,11,C.coral);ink(g,4);
 rr(g,-74,-304,148,122,40,PAPER);ink(g,6);rr(g,-58,-286,116,86,26,INK);
 const blink=(k.t+.8)%3.3<.11,eye=blink?3:20+12*q.lift;
 for(const ex of [-27,27])rr(g,ex-9,-250-eye/2,18,eye,9,'#7dffb2');
 if(q.lift>.2&&q.lift<.8){rr(g,-14,-226,28,13+10*q.lift,9,'#7dffb2');}else{g.beginPath();g.arc(0,-232,15,.15*Math.PI,.85*Math.PI);g.lineWidth=5;g.lineCap='round';g.strokeStyle='#7dffb2';g.stroke();}
 g.restore();g.restore();
 object(g,q);
 if(q.attached){disc(g,q.right.end.x,q.right.end.y,10.3,C.yellow);ink(g,3);}
 const message=TOOL[q.index].say,bt=clamp(q.lift*2.5);if(bt>.02){g.save();g.globalAlpha=bt;const bx=407,by=770,bw=264,bh=95;rr(g,bx+8,by+8,bw,bh,20,INK);rr(g,bx,by,bw,bh,20,PAPER);ink(g,4);
 const p=RS.poly([[bx,by+62],[bx-20,by+82],[bx+22,by+76]],true);g.fillStyle=PAPER;g.fill(p);g.strokeStyle=INK;g.lineWidth=3;g.stroke(p);text(g,message,bx+bw/2,by+59,{font:F,size:30,align:'center',color:INK});g.restore();}
}
function qa(t){const q=state(t);const a=q.rightAngles[0]*Math.PI/180,b=(q.rightAngles[0]+q.rightAngles[1])*Math.PI/180,s=q.right.start,fx=s.x+SCALE*(62*Math.sin(a)+58*Math.sin(b)),fy=s.y+SCALE*(62*Math.cos(a)+58*Math.cos(b));const handFK=Math.hypot(fx-q.right.end.x,fy-q.right.end.y);
 const {object:o}=q,co=Math.cos(o.rot),si=Math.sin(o.rot),points=[];for(const x of [o.dx-o.w/2,o.dx+o.w/2])for(const y of [-o.h/2,o.h/2])points.push([o.gx+x*co-y*si,o.gy+x*si+y*co]);const box=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 const bound=[Math.min(q.rootX-74*SCALE,q.left.end.x-12),q.rootY-355*SCALE,Math.max(q.rootX+74*SCALE,q.right.end.x+12,box[2]),FLOOR];
 return {q,handFK,handGap:q.attached?Math.hypot(fx-o.gx,fy-o.gy):null,supportGap:q.attached?null:Math.abs(box[3]-q.trayY),bounds:bound,objectBox:box,cardClearance:Math.min(bound[1],box[1])-687,captionClearance:1080-bound[3],camera:[1,0,0,1,0,0]};}
function draw(g,k){scene(g,{...k,t:0});bar(g,k);drawHost(g,k);}
globalThis.NZ_TOOL={qa};
RS.define({step:60,scenes:Array(3).fill(draw),transition:'cut',transDur:0,caption:{font:F,size:43,y:1100,color:PAPER,hi:C.yellow,weight:900,stroke:INK,sw:9,maxw:640}});
