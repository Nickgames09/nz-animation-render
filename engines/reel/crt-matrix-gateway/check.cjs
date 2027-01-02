const assert=require('node:assert/strict'),crypto=require('node:crypto'),p=require(process.argv[2]);assert.equal(p.duration*p.fps,540);
const a=Array.from({length:540},(_,i)=>p.at(i/60)),h=x=>JSON.stringify(x);
let maxStep=0,physical=0,minStep=Infinity,bounds=[Infinity,Infinity,-Infinity,-Infinity];
for(let i=539;i>=0;i--)assert.deepEqual(a[i],p.at(i/60));
for(let i=0;i<540;i++){
 const q=a[i];assert(q.x-q.r*1.85>28&&q.x+q.r*1.2<692&&q.y-q.r*.90>240&&q.y+q.r*.9<990); // original conservative framing gate
 const ext=[q.x-q.r-8,q.y-q.r-8,q.x+q.r+8,q.y+q.r+8];assert(ext[0]>28&&ext[1]>240&&ext[2]<692&&ext[3]<990);
 bounds=[Math.min(bounds[0],ext[0]),Math.min(bounds[1],ext[1]),Math.max(bounds[2],ext[2]),Math.max(bounds[3],ext[3])];
 if(i){const v=a[i-1],step=Math.hypot(q.x-v.x,q.y-v.y);assert(q.x>v.x&&q.progress>v.progress&&step>0&&step<3&&q.phase>v.phase);maxStep=Math.max(maxStep,step);minStep=Math.min(minStep,step);physical++;}
}
assert(a.at(-1).progress>.99);assert.equal(new Set(a.map(h)).size,540);
console.log(JSON.stringify({states:540,unique:540,reverse:540,physical,maxStep,minStep,bounds,state_sha256:crypto.createHash('sha256').update(a.map(h).join('\n')).digest('hex')}));
