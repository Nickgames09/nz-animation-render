// Analytic source-only gate. No browser, no Canvas shim used as proof. State functions exactly pinned scene.
const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const brief=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),profile=brief.cartoon.acao;
assert.ok(['guardar','examinar','transportar'].includes(profile));assert.equal(brief.fps,60);assert.equal(brief.beats.length,6);
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,E={io3:t=>t<.5?4*t**3:1-(-2*t+2)**3/2};let def;
const ctx={RS:{story:brief,TAU:Math.PI*2,clamp,lerp,E,seg:(t,a,b,e='io3')=>E[e](clamp((t-a)/(b-a))),define:d=>{def=d}}};vm.createContext(ctx);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);assert.equal(def.scenes.length,6);assert.deepEqual(Array.from(ctx.RS.cues()),[]);
const len=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),finite=v=>v.every(Number.isFinite),q=v=>Math.round(v*1e6)/1e6,quant=v=>JSON.stringify(v,(_,w)=>typeof w==='number'?q(w):w),sha=x=>crypto.createHash('sha256').update(x).digest('hex');
let prev=null,maxGrip=0,maxFootSlip=0,maxStep=0,maxArmErr=0,maxLegErr=0,minBodyGap=Infinity,maxReach=0,maxLegReach=0,planted=0,grips=0,angleMax=0,canMin=Infinity,canMax=-Infinity,states=[];
const sub={samples:0,grips:0,contacts:0,shelfContacts:0,minShoeGap:Infinity,minBodyGap:Infinity,maxGroundPenetration:0,maxShelfPenetration:0,minHeadMargin:Infinity};
function geometry(m){
 for(const k of ['can','handle','spout','shoulder','elbow','hand','leftS','leftE','leftH'])assert(finite(m[k]));assert.equal(m.legs.length,2);assert(m.legs.some(l=>l.planted));
 for(const [a,b,c] of [[m.shoulder,m.elbow,m.hand],[m.leftS,m.leftE,m.leftH]]){maxArmErr=Math.max(maxArmErr,Math.abs(len(a,b)-63),Math.abs(len(b,c)-61));maxReach=Math.max(maxReach,len(a,c));}
 for(const l of m.legs){maxLegErr=Math.max(maxLegErr,Math.abs(len(l.hip,l.knee)-64),Math.abs(len(l.knee,l.foot)-63));if(l.planted){planted++;assert(Math.abs(l.foot[1]+27.5-865)<1e-7);}assert(l.foot[1]<=865-27.5+1e-8);maxLegReach=Math.max(maxLegReach,len(l.hip,l.foot));}
 if(m.grip){grips++;maxGrip=Math.max(maxGrip,len(m.hand,m.handle));assert(len(m.hand,m.handle)<1e-7);}
 const cos=Math.cos(m.angle),sin=Math.sin(m.angle),corners=[[-57,-55],[57,-55],[57,55],[-57,55]].map(([x,y])=>[m.can[0]+x*cos-y*sin,m.can[1]+x*sin+y*cos]);const minX=Math.min(...corners.map(p=>p[0]));minBodyGap=Math.min(minBodyGap,minX-(m.bx+83));assert(minX-m.bx-83>25);assert([...corners,m.handle,m.spout,...m.legs.flatMap(l=>[l.hip,l.knee,l.foot])].every(p=>p[0]>=18&&p[0]<=702&&p[1]>=0&&p[1]<=866));assert(m.legs[1].foot[0]-m.legs[0].foot[0]+16>=75);
 angleMax=Math.max(angleMax,Math.abs(m.angle));canMin=Math.min(canMin,m.can[0]);canMax=Math.max(canMax,m.can[0]);
 if(prev){for(let j=0;j<2;j++)if(prev.legs[j].planted&&m.legs[j].planted)maxFootSlip=Math.max(maxFootSlip,len(prev.legs[j].foot,m.legs[j].foot));for(const k of ['hand','elbow','can','handle'])maxStep=Math.max(maxStep,len(m[k],prev[k]));}prev=m;
}
for(let i=0;i<576;i++){const m=ctx.nzCartoonState(i/60);geometry(m);states.push(quant(m));}
assert(maxGrip<1e-7&&maxFootSlip<1e-7&&maxArmErr<1e-6&&maxLegErr<1e-6&&maxStep<12&&grips===256);assert.equal(new Set(states).size,576);assert(profile==='examinar'?angleMax>.30&&canMax-canMin<1:canMax-canMin>=100&&angleMax<1e-8);
for(let i=575;i>=0;i--)assert.equal(quant(ctx.nzCartoonState(i/60)),states[i]);
for(let i=0;i<1152;i++){const m=ctx.nzCartoonState(i/120);sub.samples++;const cs=Math.cos(m.angle),sn=Math.sin(m.angle),pts=[[-57,-55],[57,-55],[57,55],[-57,55]].map(([x,y])=>[m.can[0]+x*cs-y*sn,m.can[1]+x*sn+y*cs]);const bottom=Math.max(...pts.map(p=>p[1]))+4.5,lo=Math.min(...pts.map(p=>p[0]))-4.5,hi=Math.max(...pts.map(p=>p[0]))+4.5;sub.maxGroundPenetration=Math.max(sub.maxGroundPenetration,bottom-865);assert(bottom<=865+1e-7);if(profile==='guardar'&&hi>448&&lo<643){sub.maxShelfPenetration=Math.max(sub.maxShelfPenetration,bottom-835);assert(bottom<=835+1e-7);if(Math.abs(bottom-835)<1e-6)sub.shelfContacts++;}else if(Math.abs(bottom-865)<1e-6)sub.contacts++;
 const gap=m.legs[1].foot[0]-m.legs[0].foot[0]+16-75;sub.minShoeGap=Math.min(sub.minShoeGap,gap);assert(gap>=0);sub.minBodyGap=Math.min(sub.minBodyGap,lo-(m.bx+87));assert(lo-(m.bx+87)>20);assert(m.legs.some(l=>l.planted));if(m.grip){sub.grips++;assert(len(m.hand,m.handle)<1e-7);}
 const hx=m.bx-2+8*m.crouch,marginL=360+(hx-132-360)*m.cam,marginR=720-(360+(hx+145-360)*m.cam);sub.minHeadMargin=Math.min(sub.minHeadMargin,marginL,marginR);assert(marginL>=12&&marginR>=12);
}
assert(sub.samples===1152&&sub.grips===511&&sub.contacts>0);if(profile==='guardar')assert(sub.shelfContacts===366);
console.log(JSON.stringify({profile,frames:576,reverse:576,unique:576,subframes:sub,planted,grips,maxGrip,maxFootSlip,maxArmErr,maxLegErr,maxReach,maxLegReach,minBodyGap,maxStep,angleMax,canMin,canMax,state_sha256:sha(states.join('\n'))}));
