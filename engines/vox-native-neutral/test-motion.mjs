import assert from 'node:assert/strict';import {compile,state,check,N,geometry,ROI} from './motion.mjs';
const cfg=compile({profile:'paper-hinges-v1',fps:60,duration:8});
for(const p of [{...cfg,fps:30},{...cfg,profile:'old'},{...cfg,story:'x'}])assert.throws(()=>compile(p));
for(const f of [N,-1,NaN,1.1])assert.throws(()=>state(cfg,f));
const r=check(cfg);assert(r.frames===480&&r.unique===480&&r.reverse===480&&r.halfFrames===959&&r.maxGap<1e-9&&r.minLag30>30);
for(let f=0;f<N;f++){const b=geometry(state(cfg,f)).bbox;assert(b[0]>ROI[0]&&b[1]>ROI[1]&&b[2]<ROI[0]+ROI[2]&&b[3]<ROI[1]+ROI[3])}
console.log(JSON.stringify(r));
