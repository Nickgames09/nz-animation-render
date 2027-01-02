import {stateAt,YAW,FPS,FRAME_COUNT,START,DIR} from './timeline.mjs';
import assert from 'node:assert/strict';
const D=Math.PI/180,add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),mul=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0),norm=a=>mul(a,1/Math.hypot(...a)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
function rx(v,a){let c=Math.cos(a),s=Math.sin(a);return[v[0],v[1]*c-v[2]*s,v[1]*s+v[2]*c]}
function ry(v,a){let c=Math.cos(a),s=Math.sin(a);return[v[0]*c+v[2]*s,v[1],-v[0]*s+v[2]*c]}
function rz(v,a){let c=Math.cos(a),s=Math.sin(a);return[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]}
const euler=(v,x,y,z)=>rx(ry(rz(v,z*D),y*D),x*D);
function project(p,c){let cam=c.slice(0,3),f=norm(sub(c.slice(3),cam)),r=norm(cross(f,[0,1,0])),u=cross(r,f),v=sub(p,cam),d=dot(v,f),tan=Math.tan(29*D);return[360+360*dot(v,r)/(d*tan*.5625),640-640*dot(v,u)/(d*tan)]}
// Approximate native arm/head landmarks (not a renderer, no image/freeze claims).
function landmarks(s){
 const g=s.gait,w=g.walk,ph=Math.sin(g.phase),t=s.t,mix=(a,b,w)=>a.map((v,i)=>v+(b[i]-v)*w);
 const A={root:[g.x,g.hip,g.z],yaw:YAW,lean:s.aLean,twist:4*ph*w+(25-YAW)*s.turn,roll:s.aRoll,head:s.aHead,L:mix(s.aFree,[19*ph,6,14],w),R:mix([-2*Math.sin(t*3),6,8],[-19*ph,6,14],w)};
 const B={root:[1.95,2,-.25],yaw:-18,lean:s.bLean,twist:0,roll:0,head:s.bHead,L:s.bLeft,R:s.bRight};
 const out={};
 for(const [id,q] of [['A',A],['B',B]]){const local=v=>add(q.root,ry(euler(v,q.lean,q.twist,q.roll),q.yaw*D));
  out[id+'face']=project(local(add([0,1.98,0],euler([0,.63,.78],...q.head))),s.camera);
  for(const [side,sg] of [['L',-1],['R',1]]){const sh=[sg*1.475,1.7,0],p=q[side],h=euler(add([0,-.68,0],rx([0,-.38,0],-p[2]*D)),-p[0],0,sg*p[1]);let world=local(add(sh,h));
   if(id==='A'&&side==='R'&&s.grip>0){let center=[.15,3.76,.65],shoulder=local(sh),toward=[shoulder[0]-center[0],0,shoulder[2]-center[2]],target=add(center,mul(norm(toward),.42));world=add(world,mul(sub(target,world),s.grip));}
   out[id+side]=project(world,s.camera);
  }out[id+'body']=project(local([0,1.0,0]),s.camera);
 }
 out.picture=project(add([.15,3.76,.35],rz([.79,.70,.2],s.pictureAngle)),s.camera);
 for(const [side,sg] of [['L',-1],['R',1]]){const a=g[side],long=a.s+.05;out['foot'+side]=project([START[0]+DIR[0]*long+Math.cos(YAW*D)*sg*.505,a.clearance+.065,START[1]+DIR[1]*long-Math.sin(YAW*D)*sg*.505],s.camera);}
 return out;
}
const data=Array.from({length:FRAME_COUNT},(_,f)=>landmarks(stateAt(f/FPS)));
function range(a,b){const i=Math.round(a*FPS),j=Math.min(FRAME_COUNT-1,Math.round(b*FPS)),first=data[i],hs=Object.fromEntries(Object.keys(first).map(k=>[k,0]));for(let f=i;f<=j;f++)for(const k of Object.keys(first))hs[k]=Math.max(hs[k],Math.hypot(...sub(data[f][k],first[k])));return {maxPx:+Math.max(...Object.values(hs)).toFixed(2),sumPx:+Object.values(hs).reduce((x,y)=>x+y,0).toFixed(2),byLandmark:hs};}
const windows=[[6.3,6.816667],[6.15,6.65],[6.25,6.75],[6.4,6.9],[6.5,7.0]],results=windows.map(([a,b])=>({from:a,to:b,...range(a,b)}));
const target=results[0];assert.ok(target.maxPx>2.5*9.90&&target.sumPx>2*44.80&&target.byLandmark.AL>4*4.462&&target.byLandmark.BR>3*8.707,'target reaction lacks meaningful projected movement');
for(const r of results)assert.ok(r.maxPx>=30&&r.sumPx>=100,'adjacent reaction motion too small');
const cam=stateAt(6.3).camera,px=[];for(let x of [.15-1.08,.15+1.08])for(let y of [3.76-1.0,3.76+1.0])for(let z of [.35-.35,.35+.35])px.push(project([x,y,z],cam)[0]);
const prop=[Math.min(...px),Math.max(...px)],rows=data.slice(368,423),al=[Math.min(...rows.map(r=>r.AL[0])),Math.max(...rows.map(r=>r.AL[0]))],br=[Math.min(...rows.map(r=>r.BR[0])),Math.max(...rows.map(r=>r.BR[0]))];
assert.ok(prop[0]-al[1]>60&&br[0]-prop[1]>60,'free hand overlaps picture proxy');assert.ok(al[0]-30>28.8&&br[1]+30<691.2,'hand screen margin proxy');
console.log(JSON.stringify({results,prop,al,br,notice:'Analytic projected landmarks only; strict actual pixel gate and visual review required.'}));
