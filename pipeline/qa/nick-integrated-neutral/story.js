// Isolated neutral 10-second proof. Original native rig; no narrative, audio, or production route.
import {leverPose,baselineHandle} from './lever-calibration.mjs';
import {drawNeutralGripHandle} from './grip-contact-shadow.mjs';
import {orientationOptions} from './orientation.mjs';
import {chooseTextLayout,assertOverlayBox,rearTrackingCamera} from './proof-layout.mjs';
const {scenes,W,H,core}=TOON;
if(W!==1080||H!==1920)throw Error('integrated proof closed dimensions');
const cast=await (await fetch('/piece/elenco.json')).json();
const rows=[
 {key:'front_action',n:60,o:'frente',x:30,mode:'WS',words:['BRAÇOS','ABREM']},
 {key:'rear_left',n:75,o:'costas-3-4-esquerda',x:15,dx:-30,mode:'FS',words:['PASSO','ESQUERDO']},
 {key:'rear_right',n:75,o:'costas-3-4-direita',x:-15,dx:30,mode:'FS',words:['PASSO','DIREITO']},
 {key:'grip_action',n:90,x:-14,mode:'MS',words:['PEGA','FIRME']}
];
window.NZLayoutDiagnostic=Object.create(null);
const entries=new Map(),target=t=>({x:-5-8*(1-Math.cos(Math.PI*t/3))/2,y:-104+4*(1-Math.cos(Math.PI*t/3))/2});
let shadow=true,offset=0;
const clip=(r)=>[Math.max(0,Math.floor(r[0])),Math.max(0,Math.floor(r[1])),Math.min(W,Math.ceil(r[2])),Math.min(H,Math.ceil(r[3]))];
function boxOf(head){return [head.x0,head.y0,head.x1,head.y1]}
function screen(cam,r,pad=0){if(cam.rot||cam.h<=0||![cam.x,cam.y,cam.h].every(Number.isFinite))throw Error('unexpected native camera');
 const k=H/cam.h;return [(r[0]-cam.x)*k+W/2-pad,(r[1]-cam.y)*k+H/2-pad,(r[2]-cam.x)*k+W/2+pad,(r[3]-cam.y)*k+H/2+pad]}
function makeCanvas(w=W,h=H){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function ink(c,words){
 c.save();c.font='74px ToonHead';c.textAlign='center';c.textBaseline='middle';c.direction='ltr';
 let r=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<words.length;i++){const m=c.measureText(words[i]),y=(i-.5)*88;const q=[-m.actualBoundingBoxLeft-10,y-m.actualBoundingBoxAscent-10,m.actualBoundingBoxRight+10,y+m.actualBoundingBoxDescent+10];if(!q.every(Number.isFinite)||m.width<=0)throw Error('missing real ToonHead metrics');r=[Math.min(r[0],q[0]),Math.min(r[1],q[1]),Math.max(r[2],q[2]),Math.max(r[3],q[3])]}
 c.restore();return r
}
const tagInk=[-W*.13-4,-H*.017-4,W*.13+4,H*.017+4];
function paint(c,e,which='both'){
 c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
 if(which==='both'||which==='tag'){
  const a=e.layout.tag,x=a.x,y=a.y,w=W*.26,h=H*.034;
  c.fillStyle='#222e2bea';c.strokeStyle='#95b195';c.lineWidth=3;
  c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,12);c.fill();c.stroke();
  c.font='43px ToonHead';c.fillStyle='#fff7da';c.fillText('NICK · NV.1',x,y,w-14)
 }
 if(which==='both'||which==='caption'){
  const a=e.layout.caption;c.font='74px ToonHead';c.strokeStyle='#18152d';c.lineWidth=10;
  for(let i=0;i<e.row.words.length;i++){const y=a.y+(i-.5)*88,s=e.row.words[i];c.strokeText(s,a.x,y);c.fillStyle=i?'#ffda47':'#fffaf1';c.fillText(s,a.x,y)}
 }
 c.restore()
}
function shadowFloor(S,A){
 S.draw((c,t)=>{const F=A.frame(t);c.save();c.translate(A.x+F.mx,A.y);c.scale(A.scale,A.scale*.21);const g=c.createRadialGradient(0,0,3,0,0,38);g.addColorStop(0,'rgba(26,34,27,.48)');g.addColorStop(.55,'rgba(26,34,27,.24)');g.addColorStop(1,'rgba(26,34,27,0)');c.fillStyle=g;c.beginPath();c.ellipse(0,0,38,38,0,0,Math.PI*2);c.fill();c.restore();
 if(F.rearStride)for(const foot of Object.values(F.rearStride.feet))if(foot.planted){const px=A.x+F.mx+F.sway*.5+F.tremble*.6+foot.ank[0]*A.scale*(F.mirror?-1:1);c.save();c.fillStyle='rgba(26,34,27,.34)';c.fill(core.ellipse(px,A.y,7*A.scale,1.6*A.scale).p);c.restore()}
 },{depth:.999})
}
for(const row of rows){row.start=offset;offset+=row.n;scenes[row.key]=S=>{
 if(Math.abs(S.dur-row.n/30)>1e-8)throw Error('closed native shot duration');
 S.look('morning');
 S.draw(c=>{c.fillStyle='#a8b7a6';c.fillRect(-800,-800,1600,1600);c.fillStyle='#8d9d89';c.fillRect(-800,0,1600,800)},{depth:.6});
 const grip=row.key==='grip_action',rear=!!row.dx;
 const base={...cast.nick,outfit:'farmerVest',colors:{...cast.nick.colors,vest:'#294f52',shoeColor:'#714936'},x:row.x,y:0,scale:1,turn:grip?.52:0,pose:'down',expr:grip?'angry':'neutral',headScale:1.24,spring:false,idle:grip?0:.16};
 const item={id:'nick',orientacao:row.o,x:row.x,escala:1,pose:'down',atuacao:rear?[[.1,'andar',row.x+row.dx,2]]:[]};
 const A=S.char(grip?base:orientationOptions(item,{frames:row.n,atores:[item]},base,true));
 let it=null;
 if(grip){
  it=A.hold((c,t,info)=>drawNeutralGripHandle(c,info,shadow,baselineHandle),{hand:'both',grip:'wrap',anchors:[[-9,0],[9,0]],ha:180,box:[-14,-5,14,5],name:'calibrador'});
  for(let n=0;n<=90;n++){const t=n/30;A.pose('hold-both',t-1/30,1/30,leverPose(A,A.frame(t),target(t)))}
  S.cam.keys([[0,{x:-40,y:-83,h:245,rot:0}],[1.5,{x:-37,y:-101,h:230,rot:0}],[3,{x:-35,y:-110,h:220,rot:0}]]);
 }else if(rear){
  A.move({to:[row.x+row.dx,0],t0:.1,t1:2.1,gait:'walk'});
  S.cam.fn(t=>rearTrackingCamera(A.headBox(t)));
 }else{
  A.pose('hips',.1,.75);A.pose('down',.95,.8);A.head({tilt:-5},0,.8);A.head({tilt:4},1,.8);
  S.cam.keys([[0,{x:-6,y:-90,h:350,rot:0}],[2,{x:-6,y:-90,h:322,rot:0}]])
 }
 shadowFloor(S,A);S.captions({hide:true});
 const e={row,S,A,it,layout:null};
 const geom=t=>{
  const cam=S.cam.get(t),b=S.bounds(A,t);
  if(!Array.isArray(b)||b.length!==4)throw Error('native subject bounds unavailable');
  const head=screen(cam,boxOf(A.headBox(t)),10),centre=(head[0]+head[2])/(2*W);
  if(rear&&(centre<.30||centre>.70))throw Error('native rear head off-centre');
  return {actor:screen(cam,b,10),head}
 };
 e.geom=geom;
 if(!Array.from(document.fonts).some(f=>f.family==='ToonHead'&&f.status==='loaded'))throw Error('font ToonHead absent');
 const c=makeCanvas().getContext('2d');core.setLook(S.lookName,S.lookOver);
 try{
  S.cam.get(0);
  const frames=Array.from({length:row.n},(_,n)=>geom(n/30)),captionInk=ink(c,row.words);
  const at={x:W/2,y:H/2},dummy={row,layout:{caption:at,tag:at}},raster=which=>{const z=makeCanvas();paint(z.getContext('2d'),dummy,which);const r=bbox(readCanvas(z));if(!r)throw Error('empty diagnostic overlay');return r.map((v,i)=>v-(i%2?at.y:at.x))};
  const diag={frames:frames.map((f,n)=>({...f,n,cam:S.cam.get(n/30),headCentre:(f.head[0]+f.head[2])/(2*W)})),captionInk,tagInk,rasterCaption:raster('caption'),rasterTag:raster('tag')};
  window.NZLayoutDiagnostic[row.key]=diag;
  e.layout=chooseTextLayout(frames,captionInk,tagInk,grid=>{diag.grid=grid});
 }finally{core.setLook('day')}
 entries.set(row.key,e);S.layer(3,c=>paint(c,e),{screen:true,post:true})
}}
if(offset!==300)throw Error('integrated native timeline mismatch');
function lookup(n){if(!Number.isInteger(n)||n<0||n>=300)throw Error('closed native frame');const row=rows.find(q=>n>=q.start&&n<q.start+q.n),e=entries.get(row.key);if(!e)throw Error('scene entry not initialized');return {e,t:(n-row.start)/30}}
function bbox(a,w=W,h=H){let x0=w,y0=h,x1=-1,y1=-1;for(let i=3;i<a.length;i+=4)if(a[i]){const n=(i-3)/4,x=n%w,y=Math.floor(n/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return x1<0?null:[x0,y0,x1+1,y1+1]}
function readCanvas(c){return c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height).data}
function mask(e,t,kind='actor',fixed=false){
 const c=makeCanvas(fixed?480:W,fixed?480:H),g=c.getContext('2d',{willReadFrequently:true}),cam=e.S.cam.get(t);
 if(fixed){g.translate(240,410);g.scale(2,2);g.translate(-e.row.x,0)}
 else{g.translate(W/2,H/2);g.scale(H/cam.h,H/cam.h);g.translate(-cam.x,-cam.y)}
 const saved=shadow;
 if(kind!=='actor')shadow=false;
 core.setLook(e.S.lookName,e.S.lookOver);
 try{if(kind==='item')e.A.draw(g,t,{item:e.it});else if(kind==='L'||kind==='R')e.A.draw(g,t,{hand:kind});else e.A.draw(g,t)}
 finally{shadow=saved;core.setLook(e.S.lookName,e.S.lookOver)}
 return readCanvas(c)
}
function overlayBox(e,which){const c=makeCanvas(),g=c.getContext('2d',{willReadFrequently:true});paint(g,e,which);return bbox(readCanvas(c))}
window.NZIntegrated={
 rows:rows.map(({key,n,start,mode,o})=>({key,n,start,mode,o:o??'grip-three-quarters'})),
 setShadow(v){if(v!==true&&v!==false)throw Error('closed shadow switch');shadow=v},
 inspect(n){
  const {e,t}=lookup(n),geom=e.geom(t),F=e.A.frame(t);
  const actor=bbox(mask(e,t)),caption=overlayBox(e,'caption'),tag=overlayBox(e,'tag');
  if(!actor)throw Error('empty actual subject mask');if(e.row.mode!=='MS'&&(geom.actor[0]<0||geom.actor[1]<0||geom.actor[2]>W||geom.actor[3]>H))throw Error('full/wide body outside native screen');const safe={actor,head:geom.head};
  assertOverlayBox(e.layout,caption,tag,safe);assertOverlayBox(e.layout,caption,tag,geom);
  const feet=F.rearStride?Object.fromEntries(Object.entries(F.rearStride.feet).map(([k,v])=>[k,{planted:v.planted,x:e.A.x+F.mx+F.sway*.5+F.tremble*.6+v.ank[0]*e.A.scale*(F.mirror?-1:1),lift:-(v.ank[1]+7*F.B.hs)}])):null;
  return {key:e.row.key,mode:e.row.mode,frame:n,t,caption,tag,actor,head:geom.head,root:[F.mx,F.my],grip:F.grip,held:F.held.length,curl:e.it?['L','R'].map(s=>[0,1,2,3].map(i=>F.P[s+'c'+i])):null,feet,target:e.it?target(t):null,camera:e.S.cam.get(t)}
 },
 isolated(n){const {e,t}=lookup(n);return mask(e,t,'actor',true)},
 part(n,kind){const {e,t}=lookup(n);if(!e.it||!['item','L','R'].includes(kind))throw Error('part proof scope');return mask(e,t,kind,false)},
 bbox,clip
};
