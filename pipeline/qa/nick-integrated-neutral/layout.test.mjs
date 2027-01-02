import assert from 'node:assert/strict';
import {chooseTextLayout,assertOverlayBox,rearTrackingCamera} from './proof-layout.mjs';
const frames=[{actor:[620,320,1010,1630],head:[710,320,930,600]},{actor:[570,280,1030,1600],head:[690,280,950,580]}];
const cap=[-190,-60,190,60],tag=[-150,-35,150,35];
let c=chooseTextLayout(frames,cap,tag);
assert(c.caption.box[1]>=231&&c.caption.box[3]<=1536&&c.caption.box[2]<=540);
assert(c.tag.box[1]>=231&&c.tag.box[3]<=1536&&c.tag.box[2]<=540);
assert.deepEqual(c,chooseTextLayout([...frames].reverse(),cap,tag));
for(const f of frames)assert.equal(assertOverlayBox(c,c.caption.box,c.tag.box,f),true);
assert.throws(()=>chooseTextLayout([{actor:[0,150,1070,1700],head:[600,200,950,550]}],cap,tag),/no clear/);
assert.throws(()=>chooseTextLayout([{actor:[620,100,1010,1630],head:[700,-2,930,400]}],cap,tag),/head/);
assert.throws(()=>assertOverlayBox(c,[100,100,500,220],c.tag.box,frames[0]),/safe lane/);
assert.throws(()=>assertOverlayBox(c,[500,550,600,650],c.tag.box,frames[0]),/safe lane/);
assert.throws(()=>assertOverlayBox(c,c.tag.box,c.tag.box,frames[0]),/measured ink|collides/);
assert.throws(()=>chooseTextLayout([{actor:frames[0].actor,head:frames[0].head,prop:[0,231,540,1536]}],cap,tag),/no clear/);
console.log('9 deterministic source-only proof layout checks passed');
// Replay the five observed V1 failed centre values at the same 295cm framing.
for(const oldCentre of [.78,.71,.70,.78,.79]){
 const oldCam=-40,h=295,W=1080,H=1920,hb={cx:oldCam+(oldCentre-.5)*W*h/H};
 const cam=rearTrackingCamera(hb),centre=.5+(hb.cx-cam.x)*H/(W*cam.h);
 assert(Math.abs(centre-.65)<1e-12&&centre>=.30&&centre<=.70);
 assert.equal(cam.h,h);assert.equal(cam.y,-87);assert.equal(cam.rot,0);
}
// Both 30cm paths: test all 75 frames at a representative native head-box centre trajectory.
for(const sign of [-1,1])for(let n=0;n<75;n++){
 const hb={cx:sign*(-15+30*n/74)},cam=rearTrackingCamera(hb);
 assert(Math.abs(.5+(hb.cx-cam.x)*1920/(1080*cam.h)-.65)<1e-12);
}
assert.throws(()=>rearTrackingCamera({cx:NaN}),/centre unavailable/);
console.log('rear tracked-head replay and 150 trajectory states passed (source-only; actual native bounds pending)');

// V3 actual measured rear-left unions; round ink extents outward, do not weaken clearance.
const witness={actor:[418.1,398,996.9,1548.4],head:[586.6065,403.51732,817.3935,746.13985]};
const longInk=[-230,-88,230,87],nameInk=[-144.5,-37,144.5,37];
assert.throws(()=>chooseTextLayout([witness],longInk,nameInk),/no clear/);
const shift=25*1920/295,down=r=>r.map((v,i)=>v+(i%2?shift:0)),moved={actor:down(witness.actor),head:down(witness.head)};
assert(moved.actor[3]<1920&&moved.head[3]<1920*.8);
const stacked=chooseTextLayout([moved],longInk,nameInk,true);
assert.deepEqual(stacked.tag.box,[64,231,353,305]);
assert.deepEqual(stacked.caption.box,[64,335,524,510]);
assert.equal(assertOverlayBox(stacked,stacked.caption.box,stacked.tag.box,moved),true);
assert.equal(rearTrackingCamera({cx:0},true).y,-112);
assert.equal(rearTrackingCamera({cx:0}).y,-87);
console.log('V3 measured conservative rear-left union regression passed; V4 native all-frame QA pending');
