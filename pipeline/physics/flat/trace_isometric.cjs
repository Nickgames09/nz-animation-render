// Thin mapper for a trusted local procedural timeline callback: root only. No dynamic imports/payload code execution.
function traceIsometric(timeline,actorFields,{shot='fixture',scale=1}={}){
 const {stateAt,FPS,FRAME_COUNT}=timeline||{};
 if(typeof stateAt!=='function'||!Number.isFinite(FPS)||FPS<=0||!Number.isInteger(FRAME_COUNT)||FRAME_COUNT<=0||!Number.isFinite(scale)||scale<=0||!actorFields||typeof actorFields!=='object'||!Object.keys(actorFields).length||typeof shot!=='string'||!shot)throw TypeError('trusted timeline, explicit actor fields, scale and shot required');
 return Array.from({length:FRAME_COUNT},(_,i)=>{const s=stateAt(i/FPS);if(!Number.isFinite(s.t)||Math.abs(s.t-i/FPS)>.0001)throw TypeError('native timeline clock mismatch');
 const actors={};for(const [id,field] of Object.entries(actorFields)){if(typeof field!=='string'||!Number.isFinite(s[field]))throw TypeError('finite selected root field required');actors[id]={root:[s[field]*scale,0]}}
 return {frame:i,t:s.t,shot,actors};
 });
}
module.exports={traceIsometric};
