import assert from 'node:assert/strict';
import {joint,layer,leap,poseTime,camera} from './nz-motion.mjs';
const p={x:17,y:29}, q={x:140,y:30}, r={x:197,y:218};
const len=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
for(const side of [-1,1]) {
  for(const target of [p,q,r]) {
    const {middle,end,reachable}=joint(p,target,70,65,side);
    assert(Math.abs(len(p,middle)-70)<1e-5 && Math.abs(len(middle,end)-65)<1e-5);
    assert.equal(reachable,target===q);
  }
}
assert.deepEqual(joint(p,p,10,10).end,p);
assert.throws(()=>joint(p,q,0,20));
assert.equal(leap(0,0,2,p,q,80).y,p.y);
assert.equal(leap(2,0,2,p,q,80).y,q.y);
assert(leap(1,0,2,p,q,80).shadowOpacity < leap(2,0,2,p,q,80).shadowOpacity);
assert.equal(poseTime(1.05,12),1);
for(let frame=0;frame<90;frame++){
  const cam=camera(frame/30,0,2,{...p,zoom:1},{...r,zoom:1.2});
  for(const depth of [.18,.57,1.1])for(const pixel of [true,false]){
    const {x,y,scale}=layer({width:1080,height:1920,artW:1200,artH:2300,...cam,depth,pixel});
    assert(x<=0 && y<=0 && x+1200*scale>=1080 && y+2300*scale>=1920);
    if(pixel)assert([x,y,scale].every(Number.isInteger));
  }
}
console.log("OK | juntas, salto, cadência e enquadramento de 540 amostras de planos");
