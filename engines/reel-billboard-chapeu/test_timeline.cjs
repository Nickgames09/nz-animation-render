const assert=require('node:assert/strict'),{state}=require('./timeline.cjs');
let prev;
for(let i=0;i<480;i++){
 const s=state(i/60);
 if(prev){assert.ok(s.x>=prev.x-1e-8);assert.ok(s.cameraX>prev.cameraX);for(let j=0;j<2;j++)if(s.feet[j].stance&&prev.feet[j].stance&&s.blend===1&&prev.blend===1)assert.ok(Math.abs((s.x+s.feet[j].x)-(prev.x+prev.feet[j].x))<1e-8,"planted footing");}
 for(const limb of [...s.legs,...s.arms]){assert.ok(Math.abs(Math.hypot(limb.e[0]-limb.a[0],limb.e[1]-limb.a[1])-limb.L)<1e-8);assert.ok(Math.abs(Math.hypot(limb.b[0]-limb.e[0],limb.b[1]-limb.e[1])-limb.M)<1e-8)}
 for(const f of s.feet){assert.ok(f.y>=.08-1e-8);if(f.stance)assert.ok(Math.abs(f.y-.08)<1e-8);}
 if(s.attached){assert.ok(Math.abs(s.hat.x-s.x-s.hands[1][0])<1e-8);assert.ok(Math.abs(s.hat.y-s.hands[1][1]-.13)<1e-8)}
 prev=s;
}
assert.equal(state(5.05).attached,true);assert.equal(state(7.9).hat.onHead,true);
for(const t of [0,1,2.5,5.05,6.2,7.9])assert.deepEqual(state(t),state(t));
console.log('480 source states: fixed bone lengths, contact feet, hand/hat attach, deterministic truck');
