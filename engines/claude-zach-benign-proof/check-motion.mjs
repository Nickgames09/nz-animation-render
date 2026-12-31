import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import * as T from './src/timeline.mjs';
const source=process.argv[2],actual=JSON.parse(fs.readFileSync(source));assert.equal(actual.length,T.FRAMES);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));let prev,contactError=0,rollingError=0,ndc={minX:2,minY:2,maxX:-2,maxY:-2},minPhysicalSeparation=Infinity,turns=[0,0],roi=[];
for(let f=0;f<T.FRAMES;f++){
 const s=actual[f],e=T.stateAt(f/T.FPS),p=T.sceneEnvelope(e);assert.equal(s.frame,f);assert.ok(Math.abs(s.t-f/T.FPS)<1e-7);assert.ok(dist(s.drawnCamera,T.CAM.pos)<1e-7&&Math.abs(s.drawnFov-T.CAM.fov)<1e-7);assert.ok(Object.keys(p).every(k=>Math.abs(p[k]-s.projectedEnvelope[k])<1e-7));
 assert.ok(p.minX>-.93&&p.maxX<.93&&p.minY>-.58&&p.maxY<.88);let r=[];
 for(let i=0;i<2;i++){const a=s.experiments[i],b=e.experiments[i];assert.equal(a.id,b.id);assert.ok(dist(a.drawnCenter,b.center)<1e-7&&Math.abs(a.drawnAngle-b.angle)<1e-7&&dist(a.contact,b.contact)<1e-7);
 contactError=Math.max(contactError,Math.abs(dist(a.drawnCenter,a.contact)-T.RADIUS));rollingError=Math.max(rollingError,Math.abs(a.angleVelocity*T.RADIUS+a.linearSpeed));
 if(prev){const q=prev.experiments[i];assert.ok(a.energy<=q.energy+1e-6);assert.ok(Math.abs((a.drawnAngle-q.drawnAngle)*T.RADIUS+(a.arc-q.arc))<1e-7);if(q.omega*a.omega<0)turns[i]++}
 r.push(T.ballProjected(a.drawnCenter))}
 minPhysicalSeparation=Math.min(minPhysicalSeparation,dist(s.experiments[0].drawnCenter,s.experiments[1].drawnCenter)-2*T.RADIUS);
 assert.ok(Math.hypot(r[0].x-r[1].x,r[0].y-r[1].y)>r[0].r+r[1].r+3);roi.push(r);prev=s;
 for(const k of ['minX','minY'])ndc[k]=Math.min(ndc[k],p[k]);for(const k of ['maxX','maxY'])ndc[k]=Math.max(ndc[k],p[k]);
}
assert.ok(contactError<1e-7&&rollingError<1e-7&&minPhysicalSeparation>0&&turns.every(x=>x>=4));
const receipt={frames:T.FRAMES,fps:T.FPS,actualDrawState:true,trace_sha256:createHash('sha256').update(fs.readFileSync(source)).digest('hex'),contactError,rollingError,minPhysicalSeparation,turns,ndc,cameraFixed:true,artistic_QA:'pending',limitations:'Applied sphere centers/angles and analytical track contact, not experimental physics or pixel segmentation'};
fs.writeFileSync(process.argv[3],JSON.stringify(receipt,null,2));fs.writeFileSync(process.argv[4],JSON.stringify(roi));console.log(receipt);
