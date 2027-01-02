const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const [source,briefFile,mode]=process.argv.slice(2),sourceBytes=fs.readFileSync(source),briefBytes=fs.readFileSync(briefFile),brief=JSON.parse(briefBytes),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
let def;const c={NZ_LINE_TEST:{},RS:{story:brief,seg:()=>0,lerp:(a,b,u)=>a+(b-a)*u,clamp:(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),text:()=>{},E:{},disc:()=>{},define:d=>def=d}};vm.createContext(c);vm.runInContext(sourceBytes.toString(),c);def.init();const x=c.NZ_LINE_TEST;
assert(x.arcs.every((v,i)=>Number.isFinite(v)&&(i===0||v>x.arcs[i-1])));assert.equal(x.breaks.length,6);assert(x.breaks.every((v,i)=>v>(i?x.breaks[i-1]:0)));assert.equal(x.breaks.at(-1),x.length);assert.ok(x.pts.length>=150&&x.pts.length<=1000);
let bounds=[Infinity,-Infinity,Infinity,-Infinity],maxStep=0,minStep=Infinity,prev=null,maxCamStep=0,pc=null,lastProgress=0;const states=[];
for(let i=0;i<576;i++){
 const t=i/60,q=x.progress(t),p=x.point(q),cv=x.camera(t),sx=360+(p[0]-cv.x)*cv.z,sy=555+(p[1]-cv.y)*cv.z;
 assert(q>lastProgress&&q<1);lastProgress=q;bounds=[Math.min(bounds[0],sx),Math.max(bounds[1],sx),Math.min(bounds[2],sy),Math.max(bounds[3],sy)];
 if(prev){let d=Math.hypot(p[0]-prev[0],p[1]-prev[1]);maxStep=Math.max(maxStep,d);minStep=Math.min(minStep,d);maxCamStep=Math.max(maxCamStep,Math.hypot(cv.x-pc.x,cv.y-pc.y));}prev=p;pc=cv;states.push(JSON.stringify({q,p,cv}));
}
assert(bounds[0]>30&&bounds[1]<690&&bounds[2]>160&&bounds[3]<900,JSON.stringify(bounds));assert(maxStep<12&&maxCamStep<15&&minStep>0.05,JSON.stringify({maxStep,minStep,maxCamStep}));
for(let f=575;f>=0;f--){const t=f/60,q=x.progress(t);assert.equal(JSON.stringify({q,p:x.point(q),cv:x.camera(t)}),states[f])}
assert.equal(new Set(states).size,576);assert.equal(x.progress(9.6),1);
console.log(JSON.stringify({samples:576,state_unique:576,reverse_seeks:576,points:x.pts.length,length:x.length,breaks_count:x.breaks.length,breaks:x.breaks,bounds,maxStep,minStep,maxCamStep,path_sha256:sha(JSON.stringify(x.pts)),state_sha256:sha(states.join('\n')),source_sha256:sha(sourceBytes),brief_sha256:sha(briefBytes),preset:mode==='historical'?'historical':brief.singleLine.preset,pixel_qa:false}));
