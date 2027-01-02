const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{state,corners,N}=require(process.argv[2]),profile=process.argv[3],sha=s=>createHash('sha256').update(s).digest('hex');
let a=[],positions=[],minClear=1e9,maxGap=0,maxStep=0;
for(let i=0;i<N;i++){const q=state(i,profile),p=corners(q);for(const [x,y] of p)assert.ok(x>=20&&x<=700&&y>=240&&y<=960);for(const [x,y] of p.slice(2)){const gap=Math.abs(y-(730-.23*(x-360)));assert.ok(gap<1e-8);maxGap=Math.max(maxGap,gap)}minClear=Math.min(minClear,...p.map(([x,y])=>Math.min(x,720-x,y,1280-y)));a.push(sha(JSON.stringify(q)));positions.push(q.x);if(i)maxStep=Math.max(maxStep,Math.abs(q.x-state(i-1,profile).x))}
for(let i=N-1;i>=0;i--)assert.equal(sha(JSON.stringify(state(i,profile))),a[i]);
assert.equal(new Set(a).size,N);assert.ok(maxStep>0&&maxStep<1);assert.ok(minClear>=20);
console.log(JSON.stringify({unique:N,reverse:N,contacts:N*2,maxGap,maxStep,minClear,state_sha256:sha(JSON.stringify(a)),trajectory_sha256:sha(JSON.stringify(positions))}));
