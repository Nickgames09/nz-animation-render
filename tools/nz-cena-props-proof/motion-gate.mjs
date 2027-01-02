// Diagnostic geometric motion guard, additive to actual strict freeze/black QA.
const px=(a,b)=>Math.hypot((a[0]-b[0])*360,(a[1]-b[1])*640),world=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const valid=a=>Array.isArray(a)&&a.length===3&&a.every(Number.isFinite);
const landmarks=['head','left','right'];
export function checkMotion(rows){
 if(!Array.isArray(rows)||rows.length!==240)throw Error('expected fixed proof: 240 pose states');
 if(rows.some((r,i)=>Math.abs(r.t-i/60)>1e-6||!Array.isArray(r.acting)||r.acting.length!==2||r.acting.some(a=>![...landmarks,'feetL','feetR'].every(k=>valid(a[k])))))throw Error('missing native acting state');
 const actors=[];
 for(let j=0;j<2;j++){
  const a=rows.map(r=>r.acting[j]);let maxStep=0,footDrift=0,minWindow=Infinity;
  const ranges=Object.fromEntries(landmarks.map(k=>[k,0]));
  for(let f=0;f<a.length;f++){
   for(const k of ['feetL','feetR'])footDrift=Math.max(footDrift,world(a[f][k],a[0][k]));
   for(const k of landmarks){
    if(f)maxStep=Math.max(maxStep,px(a[f][k],a[f-1][k]));
    for(let q=0;q<f;q++)ranges[k]=Math.max(ranges[k],px(a[f][k],a[q][k]));
   }
   if(f+30<=a.length){
    let d=0;for(let q=f;q<f+30;q++)for(let z=q+1;z<f+30;z++)for(const k of landmarks)d=Math.max(d,px(a[q][k],a[z][k]));
    minWindow=Math.min(minWindow,d);
   }
  }
  if(footDrift>1e-6||maxStep>5||minWindow<10)throw Error('native acting/foot continuity failed actor '+j+' '+JSON.stringify({footDrift,maxStep,minWindow}));
  actors.push({actor:j,footDrift,maxStepPx:maxStep,minWindowDiameterPx:minWindow,totalLandmarkRangesPx:ranges});
 }
 return {status:'GEOMETRIC_MOTION_PASS_NOT_PIXELS',frames:240,windowFrames:30,minimumWindowPx:10,maximumStepPx:5,actors,publication:false};
}
