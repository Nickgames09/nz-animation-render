const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),T=require('./timeline.cjs');
const file=process.argv[2],m=JSON.parse(fs.readFileSync(file));assert.equal(m.length,T.FRAMES);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),cam=T.CAM,rad=Math.PI/180,eye=[cam.x,cam.y+cam.dist*Math.sin(cam.el*rad),cam.z+cam.dist*Math.cos(cam.el*rad)];
let prev,minBarrier=Infinity,minCordToken=Infinity,minCordBarrier=Infinity,maxStep=0,maxContact=0,envelope={minX:2,maxX:-2,minY:2,maxY:-2};
for(let f=0;f<m.length;f++){
 const a=m[f],s=T.stateAt(f/T.FPS),p=T.projectScene(s),hinge=-Math.PI/2*(1-s.hinge)-.30*s.hinge;
 assert.equal(a.frame,f);assert.ok(Math.abs(a.t-f/T.FPS)<1e-7);assert.ok(dist(a.drawnCamera,eye)<1e-7&&Math.abs(a.drawnFov-cam.fov)<1e-7);assert.ok(dist(a.drawnToken,s.token)<1e-7&&Math.abs(a.drawnHinge-hinge)<1e-7);
 assert.equal(a.cord.length,s.cord.length);a.cord.forEach((q,i)=>assert.ok(dist(q,s.cord[i])<1e-7));
 minBarrier=Math.min(minBarrier,T.clearance(a.drawnToken[0],a.drawnToken[2],.43));maxContact=Math.max(maxContact,Math.abs(a.drawnToken[1]-.035));
 for(const q of a.cord){minCordToken=Math.min(minCordToken,Math.hypot(q[0]-a.drawnToken[0],q[2]-a.drawnToken[2]));minCordBarrier=Math.min(minCordBarrier,T.clearance(q[0],q[2],.025))}
 if(prev)maxStep=Math.max(maxStep,dist(a.drawnToken,prev.drawnToken));prev=a;
 for(const k of ['title','origin','dest','footer'])assert.equal(T.overlapArea(p.token,p[k]),0);
 for(const k of ['minX','minY'])envelope[k]=Math.min(envelope[k],p.all[k]);for(const k of ['maxX','maxY'])envelope[k]=Math.max(envelope[k],p.all[k]);
}
assert.ok(minBarrier>.045&&minCordToken>.45&&minCordBarrier>.04&&maxStep<.055&&maxContact<1e-7);
assert.ok(envelope.minX>-.94&&envelope.maxX<.94&&envelope.minY>-.9&&envelope.maxY<.9);
const result={frames:m.length,fps:T.FPS,actualDrawState:true,trace_sha256:createHash('sha256').update(fs.readFileSync(file)).digest('hex'),minBarrier,minCordToken,minCordBarrier,maxStep,maxContact,envelope,screenTokenLabelOverlap:0,artistic_QA:'pending',limitations:'Applied token and hinge transform, conservative world/ROI envelopes; not per-pixel occlusion proof'};
fs.writeFileSync(process.argv[3],JSON.stringify(result,null,2));console.log(result);
