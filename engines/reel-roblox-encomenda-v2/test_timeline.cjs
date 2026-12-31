const assert=require('node:assert/strict'),{state,S}=require('./timeline.cjs');let prev=null,steady=[],walking=[],minSwing=180,maxReach=0,maxCOM=0,maxPelvisStep=0,planted=0,dual=0;
for(let i=0;i<540;i++){const q=state(i/60);assert(Math.abs(q.a.z)<=.085&&Math.abs(q.b.z)<=.085);if(q.both)dual++;
for(const [a,key] of [[q.a,'a'],[q.b,'b']]){
 const support=a.feet.filter(f=>!f.swing);assert(support.length);const com=Math.min(...support.map(f=>Math.hypot(a.x-f.x,a.z-f.z)));maxCOM=Math.max(maxCOM,com);
 for(let j=0;j<2;j++){const sign=j===0?-1:1,f=a.feet[j],hip=[a.x+sign*.52*S*Math.cos(a.yaw),a.y+2.05*S,a.z-sign*.52*S*Math.sin(a.yaw)],d=Math.hypot(hip[0]-f.x,hip[1]-f.y-.10,hip[2]-f.z);const angle=Math.acos((.49**2+.49**2-d*d)/(2*.49*.49))*180/Math.PI;assert(Number.isFinite(angle));maxReach=Math.max(maxReach,d);if(key==='b'||i>=192)steady.push(angle);else if(!f.swing)walking.push(angle);else minSwing=Math.min(minSwing,angle);
 if(prev&&!f.swing&&!prev[key].feet[j].swing){assert(Math.hypot(f.x-prev[key].feet[j].x,f.z-prev[key].feet[j].z)<1e-9);planted++;}
 }
 if(prev)maxPelvisStep=Math.max(maxPelvisStep,Math.abs(a.y-prev[key].y));}
 prev=q;}
assert(Math.min(...steady)>=145&&Math.min(...walking)>=132&&minSwing>=100&&maxReach<.975&&maxCOM<.68&&maxPelvisStep<.025&&planted>=1900&&dual===40);
console.log({steadyMin:Math.min(...steady),supportMin:Math.min(...walking),swingMin:minSwing,maxReach,maxCOM,maxPelvisStep,planted,dual});