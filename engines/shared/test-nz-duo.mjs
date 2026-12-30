import assert from 'node:assert/strict';
import {pose} from './nz-duo.mjs';
let n=0;
for(const role of ['Nick','Mira']) for(const mode of ['walk','run','idle','guard','strike','cast']) for(let i=0;i<180;i++){
 const t=i/60,p=pose(t,role,mode,t,Math.sin(t*Math.PI)**2);
 assert.deepEqual(p,pose(t,role,mode,t,Math.sin(t*Math.PI)**2));
 for(const a of [...p.legs,...p.arms]){
  const leg=p.legs.includes(a);
  assert(a.reachable,role+mode+i);
  for(const [u,v,d] of [[a.root,a.middle,leg?78:66],[a.middle,a.end,leg?78:65]]) assert(Math.abs(Math.hypot(u.x-v.x,u.y-v.y)-d)<1e-6);
 }
 assert(p.legs.some(a=>Math.abs(a.end.y+12)<1e-6));
 assert.equal(p.grip,p.arms[1].end);
 n++;
}
console.log(n,'poses OK');
