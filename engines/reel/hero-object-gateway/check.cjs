const assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{state,P}=require(process.argv[2]),profile=process.argv[3];
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex'),p=P[profile];
let contacts=0,first=null,minGap=Infinity,minShaft=Infinity,maxStep=0,prev=null,states=[];
for(let i=0;i<480;i++){
 const s=state(i/60,profile),gap=s.height-s.contact,len=3.27-(s.height+1.185);
 assert.ok(gap>=-1e-9&&len>0&&(!s.slide||s.height>.95)&&Math.abs(s.slide)<=1.15&&Math.hypot(1.15,.975+Math.abs(s.slide))<2.8);
 if(Math.abs(gap)<1e-8)contacts++;if(s.mark&&first===null)first=i;
 if(prev){maxStep=Math.max(maxStep,Math.abs(s.height-prev.height),Math.abs(s.slide-prev.slide));assert.ok(Math.sign(s.angle-prev.angle)===Math.sign(p.angle1-p.angle0))}
 prev=s;minGap=Math.min(minGap,gap);minShaft=Math.min(minShaft,len);states.push(hash(s));
}
assert.equal(new Set(states).size,480);assert.ok(contacts>=8&&first===p.contact&&maxStep<.06);
for(let i=479;i>=0;i--)assert.equal(hash(state(i/60,profile)),states[i]);
console.log(JSON.stringify({unique:480,reverse:480,contacts,firstMark:first,minGap,minShaft,maxStep,state_sha256:hash(states),trajectory_sha256:hash(Array.from({length:480},(_,i)=>{const {height,slide,mark}=state(i/60,profile);return [height,slide,mark]}))}));
