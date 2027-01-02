const assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path');
const filename=path.resolve(process.argv[2]),{state,BASE_VOL}=require(filename);let prev=null,maxErr=0,maxStep=0,travel=[0,0,0,0,0,0,0,0,0],minR=Infinity,maxR=0,minWidth=Infinity,contacts=[],states=[],geometry=[],bounds=[Infinity,Infinity,-Infinity,-Infinity];
const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v);
for(let i=0;i<540;i++){
 const q=state(i/60);assert(q.f===i&&q.blobs.length===5&&q.blobs.every(b=>b.r>0&&Object.values(b).every(Number.isFinite)));
 maxErr=Math.max(maxErr,Math.abs(q.auditVolume-BASE_VOL)/BASE_VOL);minR=Math.min(minR,q.r);maxR=Math.max(maxR,q.r);
 assert(q.bounds[0]>-3.35&&q.bounds[2]<3.35&&q.bounds[1]>-3.6&&q.bounds[3]<4.15);minWidth=Math.min(minWidth,q.bounds[2]-q.bounds[0]);
 bounds=[Math.min(bounds[0],q.bounds[0]),Math.min(bounds[1],q.bounds[1]),Math.max(bounds[2],q.bounds[2]),Math.max(bounds[3],q.bounds[3])];
 if(prev){const d=q.blobs.reduce((s,b,j)=>s+Math.hypot(b.x-prev.blobs[j].x,b.y-prev.blobs[j].y,b.z-prev.blobs[j].z),0);assert(d>1e-6);maxStep=Math.max(maxStep,d);travel[Math.min(8,Math.floor(i/60))]+=d;}
 if([0,180,300,539].includes(i))contacts.push(q.components);
 states.push(quant(q));geometry.push(quant(q.blobs));prev=q;
}
assert(maxErr<.03&&maxStep<.25&&travel.every(v=>v>.35)&&minR>.55&&maxR<1.10&&minWidth>3&&contacts[0]===5&&contacts[1]===1&&contacts[2]===1&&contacts[3]>=4);
assert.equal(new Set(geometry).size,540);
delete require.cache[require.resolve(filename)];const reverse=require(filename).state;for(let i=539;i>=0;i--)assert.equal(quant(reverse(i/60)),states[i]);
const hash=a=>crypto.createHash('sha256').update(a.join('\n')).digest('hex');
console.log(JSON.stringify({frames:540,unique:540,reverse:540,maxErr,maxStep,travel,minR,maxR,minWidth,contacts,bounds,state_sha256:hash(states),geometry_sha256:hash(geometry)}));
