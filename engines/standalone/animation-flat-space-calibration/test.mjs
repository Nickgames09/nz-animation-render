import assert from 'node:assert/strict';import {at,N,RADII,lanes} from './timeline.mjs';
const seen=new Set(),states=Array.from({length:N},(_,i)=>at(i));let clearance=Infinity,minStep=Infinity,maxStep=0,minWindow=Infinity;
for(let i=0;i<N;i++){let a=states[i];seen.add(JSON.stringify(a));const d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)-RADII[0]*1.4-RADII[1]*1.4;clearance=Math.min(clearance,d);assert.ok(d>100);for(let k=0;k<2;k++){const p=a[k],r=RADII[k]*1.4,l=lanes[k];assert.ok(p.x-r>l[0]&&p.x+r<l[2]&&p.y-r>l[1]&&p.y+r<l[3]);if(i){const s=Math.hypot(p.x-states[i-1][k].x,p.y-states[i-1][k].y);minStep=Math.min(s,minStep);maxStep=Math.max(s,maxStep);assert.ok(s>.7&&s<5);}if(i%30===0&&i<=480){let b=states[i+45][k];minWindow=Math.min(minWindow,Math.hypot(p.x-b.x,p.y-b.y));}}}
assert.equal(seen.size,N);for(let i=N-1;i>=0;i--)assert.deepEqual(at(i),states[i]);assert.ok(minWindow>35);assert.throws(()=>at(-1));console.log(JSON.stringify({frames:N,unique:seen.size,reverse:N,clearance,minStep,maxStep,minWindow}));

// Cross-engine source contract: every state is canonically authored to 1 micro-unit,
// not rounded per renderer after reading a floating timeline.
for(let i=0;i<N;i++){
 const a=2*Math.PI*i/N,b=.7-2*Math.PI*1.2*i/N;
 const fixed=x=>Math.round(x*1e6)/1e6;
 assert.deepEqual(at(i),[
  {x:fixed(360+220*Math.cos(a)),y:fixed(320+165*Math.sin(a)),angle:fixed(a),r:80},
  {x:fixed(360+215*Math.cos(b)),y:fixed(960+174*Math.sin(b)),angle:fixed(b),r:70}
 ],'canonical state '+i);
}
const {createHash}=await import('node:crypto');
const canonicalHash=createHash('sha256').update(JSON.stringify(Array.from({length:N},(_,i)=>at(i)))).digest('hex');
assert.equal(canonicalHash,'0b540da5dbdabd82b7ff57952ffd1b84dec4c595bdea87580397d0516e172bbf');
console.log(JSON.stringify({canonicalStates:N,canonicalHash,sourceUnits:1000000}));
