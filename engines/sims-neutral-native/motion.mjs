// Original neutral anchored two-hand gesture calibration; no externally supplied code or narrative.
export const N=270,FPS=30,DURATION=9;
const need=(x,m)=>{if(!x)throw Error(m)},TAU=2*Math.PI;
const d=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
export function compile(p){need(p&&typeof p==='object'&&Object.keys(p).sort().join(',')==='duration,fps,profile'&&p.profile==='anchored-gesture-v1'&&p.fps===30&&p.duration===9,'closed profile');return Object.freeze({...p})}
const stand=(t)=>{
 const a=TAU*t/2.25,b=a/2,c=TAU*t/9;
 const sway=[.065*Math.sin(b),.018*Math.cos(c)];
 const zero=[0,0,0],hand=(side,phase)=>[side*(.415+.060*Math.cos(phase))+sway[0]*.25,1.22+.24*Math.sin(phase),.18+.045*Math.cos(phase)];
 return {pos:[0,0,0],yaw:0,hips:zero,drop:.065+.037*Math.sin(a+Math.PI/4),sway,spine:zero,chest:zero,neck:zero,head:[.07*Math.sin(a),.105*Math.cos(c),.025*Math.sin(b)],handL:hand(1,a),handR:hand(-1,a+Math.PI/2),elbowL:[.8,-.2,-.35],elbowR:[-.8,-.2,-.35],bendL:.15*Math.sin(a),bendR:.15*Math.cos(a),curlL:.43+.18*Math.sin(a),curlR:.43+.18*Math.cos(a),footL:[.13,0,.05],footR:[-.13,0,-.02],toeL:[.1,0],toeR:[-.1,0]};
};
export function state(p,f){need(p.profile==='anchored-gesture-v1'&&Number.isInteger(f)&&f>=0&&f<N,'native frame');return stand(f/FPS)}
export function anchors(P){
 const h=.93-P.drop,s=P.sway;
 return {hipL:[s[0]+.088,h-.01,s[1]],hipR:[s[0]-.088,h-.01,s[1]],
 shoulderL:[s[0]+.172,h+.12+.17+.175,s[1]-.005],shoulderR:[s[0]-.172,h+.12+.17+.175,s[1]-.005],
 ankleL:[P.footL[0],.075,P.footL[2]],ankleR:[P.footR[0],.075,P.footR[2]]};
}
export function checkAnalytical(p){
 const q={frames:N,reverse:N,unique:0,halfFrames:2*N-1,maxLegReach:0,maxArmReach:0,minArmReach:Infinity,minStanceMargin:Infinity,maxFootDrift:0,minHandSeparation:Infinity,maxWristStep:0,minLag15:Infinity};
 const poses=[],encoded=[],first=state(p,0);
 for(let i=0;i<2*N-1;i++){
  const P=stand(i/(2*FPS)),A=anchors(P);
  for(const k of ['L','R']){
   const leg=d(A['hip'+k],A['ankle'+k]),arm=d(A['shoulder'+k],P['hand'+k]);
   need(leg<.841&&arm<.536&&arm>.05,'exact native IK reach');
   q.maxLegReach=Math.max(q.maxLegReach,leg);q.maxArmReach=Math.max(q.maxArmReach,arm);q.minArmReach=Math.min(q.minArmReach,arm);
   q.maxFootDrift=Math.max(q.maxFootDrift,d(P['foot'+k],first['foot'+k]));
   need(Math.abs(P['hand'+k][0])>=.32,'wrist side clearance');
  }
  q.minStanceMargin=Math.min(q.minStanceMargin,.13-Math.abs(P.sway[0]));
  q.minHandSeparation=Math.min(q.minHandSeparation,d(P.handL,P.handR));
  if(i%2===0){poses.push(P);encoded.push(JSON.stringify(P))}
 }
 for(let f=0;f<N;f++){need(JSON.stringify(state(p,f))===encoded[f],'analytic grid');if(f)q.maxWristStep=Math.max(q.maxWristStep,d(poses[f].handL,poses[f-1].handL),d(poses[f].handR,poses[f-1].handR));if(f>=15)q.minLag15=Math.min(q.minLag15,Math.max(d(poses[f].handL,poses[f-15].handL),d(poses[f].handR,poses[f-15].handR)))}
 for(let f=N-1;f>=0;f--)need(JSON.stringify(state(p,f))===encoded[f],'reverse analytic state');
 q.unique=new Set(encoded).size;need(q.unique===N&&q.maxFootDrift===0&&q.minStanceMargin>.05&&q.minHandSeparation>.55&&q.maxWristStep<.08&&q.minLag15>.065,'meaningful physical motion');return q;
}
