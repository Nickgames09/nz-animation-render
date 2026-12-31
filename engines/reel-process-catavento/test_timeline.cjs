const assert=require('node:assert/strict'),{state}=require('./timeline.cjs');
let prev;
for(let i=0;i<540;i++){
 const s=state(i/60);
 assert.ok(s.offsets.every(v=>v>=0&&v<=.93));assert.ok(s.capZ>=.195);
 if(prev){for(let j=0;j<4;j++)assert.ok(s.offsets[j]<=prev.offsets[j]+1e-9);assert.ok(s.capZ<=prev.capZ+1e-9);assert.ok(s.angle>=prev.angle);}
 if(s.angle>0){assert.ok(s.offsets.every(v=>v===0));assert.ok(Math.abs(s.capZ-.195)<1e-9);}
 assert.ok(Math.abs(Math.hypot(s.arm.a[0]-s.arm.e[0],s.arm.a[1]-s.arm.e[1])-.42)<1e-8);
 assert.ok(Math.abs(Math.hypot(s.arm.b[0]-s.arm.e[0],s.arm.b[1]-s.arm.e[1])-.41)<1e-8);
 prev=s;
}
assert.equal(state(5).capZ,.195);assert.ok(state(8.9).angle>10);
for(const t of [0,2,3.7,5,8.9])assert.deepEqual(state(t),state(t));
console.log('540 states: sequential docking, cap contact, rotor starts only after closure, fixed host rig and seeks');
