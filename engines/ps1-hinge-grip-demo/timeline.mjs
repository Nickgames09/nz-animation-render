// Synthetic hinge-and-grip fixture in a neutral display cabinet. All times are local demo times.
export const FPS=60,DURATION=6,NATIVE_START=0,NATIVE_END=360,FRAME_COUNT=360;
const H=[.44,1.10,-.35],OPEN=-2.12,ARM=.40,HAND=.052,HANDLE=.045,FINGER=.015;
const OBJECT_REST=[.58,1.09,0],DISPLAY=[.13,1.31,.12],R=[.15,.23,.15],SHOULDERS=[[-.10,1.32,-.08],[-.10,1.32,.36]],FEET=[[-.23,.0,.02],[-.23,.0,.26]];
const add=(a,b)=>a.map((x,i)=>x+b[i]),sub=(a,b)=>a.map((x,i)=>x-b[i]),mul=(a,s)=>a.map(x=>x*s),dot=(a,b)=>a.reduce((n,x,i)=>n+x*b[i],0),norm=a=>Math.hypot(...a),unit=a=>mul(a,1/(norm(a)||1)),mix=(a,b,w)=>a.map((x,i)=>x+(b[i]-x)*w),clamp=x=>Math.max(0,Math.min(1,x)),S=(a,b,t)=>{const x=clamp((t-a)/(b-a));return x*x*(3-2*x)};
const yRot=(p,a)=>[p[0]*Math.cos(a)+p[2]*Math.sin(a),p[1],-p[0]*Math.sin(a)+p[2]*Math.cos(a)];
const EPS=1e-8;
const dist=(a,b)=>norm(sub(a,b));
function elbowFor(shoulder,palm,side){const d=sub(palm,shoulder),l=norm(d);if(l<.006||l>2*ARM-.001)throw Error('unreachable palm '+JSON.stringify({shoulder,palm,l}));const v=unit(d);let pole=side<0?[-1,0,0.6]:[-.10,-1,.65];pole=unit(sub(pole,mul(v,dot(pole,v))));return add(add(shoulder,mul(v,l/2)),mul(pole,Math.sqrt(ARM*ARM-l*l/4)))}
function faceTarget(center,side,dx,dy){
 const dz=side*R[2]*(1-Math.abs(dx)/R[0]-Math.abs(dy)/R[1]);const point=add(center,[dx,dy,dz]);
 const outward=unit([Math.sign(dx)/R[0],Math.sign(dy)/R[1],side/R[2]]);
 return {point,normal:outward,tip:add(point,mul(outward,FINGER))};
}
const gripAt=(center,side)=>{const palm=add(center,[0,0,side*.218]),fingers=[[-.035,-.028],[.032,-.027],[.018,.052]].map(([dx,dy])=>{const x=faceTarget(center,side,dx,dy),knuckle=add(palm,[dx*.63,dy*.80,-side*.018]),bend=mix(knuckle,x.tip,.5);return {...x,knuckle,bend}});return {palm,fingers,closed:true}};
function openGrip(palm,side){const fingers=[[-.035,-.028],[.032,-.027],[.018,.052]].map(([dx,dy])=>{const knuckle=add(palm,[dx*.63,dy*.80,side*.012]),bend=add(knuckle,[.025,0,side*.015]),tip=add(bend,[.027,.006,side*.007]);return {knuckle,bend,tip}});return {palm,fingers,closed:false}}
function blendGrip(a,b,w){return {palm:mix(a.palm,b.palm,w),closed:w>1-EPS,fingers:a.fingers.map((f,i)=>{const g=b.fingers[i];return {knuckle:mix(f.knuckle,g.knuckle,w),bend:mix(f.bend,g.bend,w),tip:mix(f.tip,g.tip,w),point:g.point,normal:g.normal}})}}
export function gripContactError(g,gem){if(!g.closed)return 0;return Math.max(...g.fingers.map((f)=>{const actual=sub(f.tip,mul(f.normal,FINGER)),q=sub(actual,gem.position);return Math.max(dist(actual,f.point),Math.abs(Math.abs(q[0])/R[0]+Math.abs(q[1])/R[1]+Math.abs(q[2])/R[2]-1)*Math.min(...R))}))}
const rests=[[-.02,1.04,-.07],[-.02,1.04,.42]],hatchHandle=(angle)=>add(H,yRot([-.040,0,.735],angle)),hatchPalm=(angle)=>add(hatchHandle(angle),mul(yRot([-.20,0,Math.sqrt(.96)],angle),HANDLE+HAND));
export function stateAt(n){
 if(!Number.isInteger(n)||n<NATIVE_START||n>=NATIVE_END)throw Error('outside synthetic native interval');
 const t=(n-NATIVE_START)/72,angle=OPEN*S(.60,1.55,t)||0,gripped=t>=.60-EPS&&t<=1.55+EPS,reachHatch=S(.05,.60,t);
 const hatchHand=mix(rests[0],hatchPalm(angle),reachHatch),hatchReturn=S(1.55,1.86,t);
 const gemPosition=add(mix(OBJECT_REST,DISPLAY,S(2.70,4.08,t)),mul([-.035,.05,.025],S(4.08,5,t))),owner=t>=2.70-EPS?'both_hands':'niche';
 const targetGrips=[gripAt(gemPosition,-1),gripAt(gemPosition,1)],w=S(1.98,2.50,t);
 const releaseWaypoint=[-0.38,1.08,-0.62],releaseHand=t<1.55?hatchHand:t<1.73?mix(hatchPalm(OPEN),releaseWaypoint,S(1.55,1.73,t)):mix(releaseWaypoint,rests[0],S(1.73,1.98,t));const palms=[releaseHand,rests[1]],grips=palms.map((p,i)=>{
  const side=i===0?-1:1,approach=mix(p,targetGrips[i].palm,w),base=openGrip(approach,side);
  return blendGrip(base,targetGrips[i],t<2.28?0:S(2.28,2.50,t));
 });
 const bodyShift=mul([-0.18,0,0.15],S(.75,1.00,t)*(1-S(1.20,1.48,t))),shoulders=SHOULDERS.map(v=>add(v,bodyShift));const arms=grips.map((g,i)=>({shoulder:shoulders[i],elbow:elbowFor(shoulders[i],gripped&&i===0?hatchHand:g.palm,i===0?-1:1),palm:g.palm}));
 // Handle interval: left hand's palm is at physical spherical knob surface, fingers folded away from panel.
 if(gripped){arms[0].palm=hatchHand;grips[0]=openGrip(hatchHand,-1);}
 const handle=hatchHandle(angle),contactError=gripped?Math.abs(dist(arms[0].palm,handle)-HANDLE-HAND):0;
 return {globalNativeFrame:n,nativeFrame:n,t,globalT:n/60,bodyShift,feet:FEET.map(v=>[...v]),hatch:{angle,hinge:[...H],handle,gripped,contactError},ornament:{position:gemPosition,owner,radii:[...R]},arms,grips,underlight:.32*S(1.7,2.6,t)+.68*S(2.50,3.1,t),headTilt:.18*S(2.7,4.4,t),cameraPush:t/5}
}
function boxPen(p,r,lo,hi){const d=p.map((x,i)=>Math.max(lo[i]-x,0,x-hi[i]));const outside=norm(d);if(outside>0)return Math.max(0,r-outside);return r+Math.min(...p.map((x,i)=>Math.min(x-lo[i],hi[i]-x)))}
const stones=[[[.48,0,-1.25],[1.0,.76,1.25]],[[.48,1.48,-1.25],[1,2.4,1.25]],[[.48,.76,-1.25],[1,1.48,-.35]],[[.48,.76,.35],[1,1.48,1.25]],[[.97,.76,-.35],[1,1.48,.35]]];
function pen(p,r,angle){const local=yRot(sub(p,H),-angle);return Math.max(0,...stones.map(([lo,hi])=>boxPen(p,r,lo,hi)),boxPen(local,r,[-.025,-.34,0],[.025,.34,.70]))}
function segmentPen(a,b,r,angle){let max=0;for(let i=0;i<=24;i++)max=Math.max(max,pen(mix(a,b,i/24),r,angle));return max}
function armPen(m){let max=0;for(let i=0;i<2;i++){const a=m.arms[i],g=m.grips[i];max=Math.max(max,segmentPen(a.shoulder,a.elbow,.043,m.hatch.angle),segmentPen(a.elbow,a.palm,.036,m.hatch.angle),pen(a.palm,HAND,m.hatch.angle));for(const f of g.fingers){max=Math.max(max,segmentPen(f.knuckle,f.bend,FINGER,m.hatch.angle),segmentPen(f.bend,f.tip,FINGER,m.hatch.angle))}}return max}
export function preflight(){const failures=[];let maxGripError=0,maxPenetration=0,maxFootDrift=0,maxArmResidual=0,maxElbowDelta=0,ownershipChanges=0,prev='niche',previousState=null;for(let n=NATIVE_START;n<NATIVE_END;n++){let m;try{m=stateAt(n)}catch(e){failures.push({n,error:e.message});continue}
 if(previousState){const d=Math.max(...m.arms.map((a,i)=>dist(a.elbow,previousState.arms[i].elbow)));maxElbowDelta=Math.max(maxElbowDelta,d);if(d>.065)failures.push({n,elbowDelta:d})}previousState=m;
 const residual=Math.max(...m.arms.flatMap(a=>[Math.abs(dist(a.shoulder,a.elbow)-ARM),Math.abs(dist(a.elbow,a.palm)-ARM)])),grip=Math.max(m.hatch.contactError,...m.grips.map(g=>gripContactError(g,m.ornament))),p=armPen(m),foot=Math.max(...m.feet.map((v,i)=>dist(v,FEET[i])));
 maxGripError=Math.max(maxGripError,grip);maxPenetration=Math.max(maxPenetration,p);maxFootDrift=Math.max(maxFootDrift,foot);maxArmResidual=Math.max(maxArmResidual,residual);
 if(m.ornament.owner!==prev){ownershipChanges++;if(!m.grips.every(g=>g.closed)||dist(m.ornament.position,OBJECT_REST)>.001)failures.push({n,ownership:true});prev=m.ornament.owner}
 if(residual>1e-6||grip>.008||p>.015||foot>.005||m.ornament.owner==='both_hands'&&!m.grips.every(g=>g.closed))failures.push({n,residual,grip,p,foot})
 }return {frames:FRAME_COUNT,failures,maxGripError,maxPenetration,maxFootDrift,maxArmResidual,maxElbowDelta,ownershipChanges}}
