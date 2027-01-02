const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{state,N}=require(process.argv[2]),p=process.argv[3],sha=s=>createHash('sha256').update(s).digest('hex');
let a=[],maxStep=0,minStep=1e9;
for(let i=0;i<N;i++){const q=state(i,p);assert.ok(Math.abs(q.x)<=.38&&Math.abs(q.z)<=2.6&&Math.abs(q.yaw)<=1.13);a.push(sha(JSON.stringify(q)));if(i){const b=state(i-1,p),d=Math.hypot(q.x-b.x,q.z-b.z);minStep=Math.min(minStep,d);maxStep=Math.max(maxStep,d);}}
for(let i=N-1;i>=0;i--)assert.equal(sha(JSON.stringify(state(i,p))),a[i]);
assert.equal(new Set(a).size,N);assert.ok(minStep>0&&maxStep<.02);
console.log(JSON.stringify({unique:N,reverse:N,minStep,maxStep,state_sha256:sha(JSON.stringify(a))}));
