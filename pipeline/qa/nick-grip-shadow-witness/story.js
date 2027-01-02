// NZ technical grip-contact calibration only, not an episode or office route.
import {leverPose,baselineHandle,nickAnchorLayout} from './lever-calibration.mjs';
import {drawNeutralGripHandle} from './grip-contact-shadow.mjs';
const {scenes,W,H,core}=TOON;
const cast=await (await fetch('/piece/elenco.json')).json();
const target=t=>({x:-5-8*(1-Math.cos(Math.PI*t/3))/2,y:-104+4*(1-Math.cos(Math.PI*t/3))/2});
let shadow=true;
scenes.grip_calibration=S=>{
  if(W!==1080||H!==1920||Math.abs(S.dur-3)>1e-8)throw Error('NZ grip calibration closed dimensions');
  S.look('morning');
  S.draw(c=>{c.fillStyle='#a8b7a6';c.fillRect(-800,-800,1600,1600);c.fillStyle='#8d9d89';c.fillRect(-800,0,1600,800)},{depth:.6});
  const A=S.char({...cast.nick,outfit:'farmerVest',colors:{...cast.nick.colors,vest:'#294f52',shoeColor:'#714936'},x:-14,y:0,scale:1,turn:.52,pose:'down',expr:'angry',headScale:1.24,spring:false,idle:0});
  const it=A.hold((c,t,info)=>drawNeutralGripHandle(c,info,shadow,baselineHandle),{hand:'both',grip:'wrap',anchors:[[-9,0],[9,0]],ha:180,box:[-14,-5,14,5],name:'calibrador'});
  for(let n=0;n<=90;n++){const t=n/30;A.pose('hold-both',t-1/30,1/30,leverPose(A,A.frame(t),target(t)))}
  S.draw((c,t)=>{const F=A.frame(t);c.save();c.translate(A.x+F.mx,A.y);c.scale(A.scale,A.scale*.21);const g=c.createRadialGradient(0,0,3,0,0,38);g.addColorStop(0,'rgba(26,34,27,.48)');g.addColorStop(.55,'rgba(26,34,27,.24)');g.addColorStop(1,'rgba(26,34,27,0)');c.fillStyle=g;c.beginPath();c.ellipse(0,0,38,38,0,0,Math.PI*2);c.fill();c.restore()},{depth:.999});
  S.cam.keys([[0,{x:-4,y:-83,h:240,rot:0}],[1.5,{x:-8,y:-118,h:190,rot:0}],[3,{x:-10,y:-116,h:165,rot:0}]]);
  const tagAt=t=>{const h=A.headBox(t);return nickAnchorLayout({...h,x0:h.x0-3,x1:h.x1+3,y0:h.y0-3,y1:h.y1+3},S.cam.get(t),W,H)};
  S.layer(3,(c,t)=>{const tag=tagAt(t);c.save();c.strokeStyle='#95b195';c.fillStyle='#222e2bea';c.lineWidth=3;c.beginPath();c.roundRect(tag.x,tag.y,tag.w,tag.h,12);c.fill();c.stroke();c.textAlign='center';c.textBaseline='middle';c.font='43px ToonHead';c.fillStyle='#fff7da';c.fillText('NICK · NV.1',tag.x+tag.w/2,tag.y+tag.h/2,tag.w-14);c.restore()},{screen:true,post:true});
  S.captions({hide:true});
  // This proof-only control does not alter actor state, pose, camera, or ordinary renderer.
  window.NZGripEvidence={
    setShadow(v){if(v!==true&&v!==false)throw Error('closed shadow toggle');shadow=v},
    state(t){if(!Number.isFinite(t)||t<0||t>=3)throw Error('closed calibration seek');const F=A.frame(t),q=S.cam.get(t);return {t,shadow,root:[F.mx,F.my],grip:F.grip,curl:['L','R'].map(s=>[0,1,2,3].map(i=>F.P[s+'c'+i])),held:F.held.length,camera:q,head:A.headBox(t),tag:tagAt(t),target:target(t)}},
    mask(t,part){if(!Number.isFinite(t)||t<0||t>=3||!['item','L','R'].includes(part))throw Error('closed calibration mask');const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true}),q=S.cam.get(t);if(q.rot)throw Error('unexpected camera rotation');g.translate(W/2,H/2);g.scale(H/q.h,H/q.h);g.translate(-q.x,-q.y);const saved=shadow;shadow=false;try{A.draw(g,t,part==='item'?{item:it}:{hand:part})}finally{shadow=saved}return g.getImageData(0,0,W,H).data}
  };
};
