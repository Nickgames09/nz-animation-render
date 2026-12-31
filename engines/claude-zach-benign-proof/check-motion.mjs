import fs from 'node:fs';import assert from 'node:assert/strict';import {createHash} from 'node:crypto';import {FPS,FRAMES,CAMS,RADIUS,stateAt,projectEnvelope} from './src/timeline.mjs';
const source=process.argv[2],actual=JSON.parse(fs.readFileSync(source));assert.equal(actual.length,FRAMES);
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));let prev,contactError=0,rollingError=0,speed=0,turns=0,ndc={minX:2,minY:2,maxX:-2,maxY:-2};
for(let f=0;f<FRAMES;f++){
 const s=actual[f],e=stateAt(f/FPS),cam=CAMS[e.shot],p=projectEnvelope(e);
 assert.equal(s.frame,f);assert.ok(Math.abs(s.t-f/FPS)<1e-7);assert.equal(s.shot,e.shot);
 assert.ok(dist(s.drawnCenter,e.center)<1e-7&&Math.abs(s.drawnAngle-e.angle)<1e-7&&dist(s.contact,e.contact)<1e-7);
 assert.ok(dist(s.drawnCamera,cam.pos)<1e-7&&Math.abs(s.drawnFov-cam.fov)<1e-7);
 assert.ok(Object.keys(p).every(k=>Math.abs(p[k]-s.projectedEnvelope[k])<1e-7));
 assert.ok(p.minX>-.9&&p.maxX<.9&&p.minY>-.58&&p.maxY<.9);
 contactError=Math.max(contactError,Math.abs(dist(s.drawnCenter,s.contact)-RADIUS));rollingError=Math.max(rollingError,Math.abs(s.angleVelocity*RADIUS+s.linearSpeed));
 speed=Math.max(speed,Math.abs(s.linearSpeed));
 if(prev){assert.ok(s.energy<=prev.energy+1e-6);assert.ok(Math.abs((s.drawnAngle-prev.drawnAngle)*RADIUS+(s.arc-prev.arc))<1e-7);if(prev.omega*s.omega<0)turns++}
 prev=s;for(const k of ['minX','minY'])ndc[k]=Math.min(ndc[k],p[k]);for(const k of ['maxX','maxY'])ndc[k]=Math.max(ndc[k],p[k]);
}
assert.ok(contactError<1e-7&&rollingError<1e-7&&turns>=4);
const receipt={frames:FRAMES,fps:FPS,actualDrawState:true,trace_sha256:createHash('sha256').update(fs.readFileSync(source)).digest('hex'),contactError,rollingError,speed,turns,ndc,artistic_QA:'pending',limitations:'Exact timeline and applied center/angle, not experimental validation or pixel segmentation'};
fs.writeFileSync(process.argv[3],JSON.stringify(receipt,null,2));console.log(receipt);
