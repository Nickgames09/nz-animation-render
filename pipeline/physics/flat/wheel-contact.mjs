// 2D rolling constraint and camera-stability checks in y-up scene coordinates.
// Relative center coordinates must be in support-local world units; angle radians continuous (positive CCW), radius fixed.
const finite=x=>typeof x==='number'&&Number.isFinite(x);
const req=(x,msg)=>{if(!x)throw Error(msg)};
export function measureWheel(samples,{fps,radius,groundY=0,maxSlipSpeed,maxContactError,minSamples=2}){
 req([30,60].includes(fps)&&finite(radius)&&radius>0&&finite(groundY)&&finite(maxSlipSpeed)&&maxSlipSpeed>=0&&finite(maxContactError)&&maxContactError>=0&&Number.isInteger(minSamples)&&minSamples>=2,'explicit rolling limits');
 req(Array.isArray(samples)&&samples.length>0,'samples required');let streak=0,longest=0,previous=null,active=0,continuous=0,maxSlip=0,maxGroundError=0,failures=[];
 for(const [i,s] of samples.entries()){
  req(Number.isInteger(s.frame)&&s.frame>=0&&(i===0||s.frame===samples[i-1].frame+1)&&Array.isArray(s.center)&&s.center.length===2&&Array.from(s.center).every(finite)&&finite(s.angle)&&typeof s.active==='boolean','invalid consecutive wheel state');
  if(!s.active){previous=null;streak=0;continue}
  active++;longest=Math.max(longest,++streak);
  const e=Math.abs(s.center[1]-radius-groundY);maxGroundError=Math.max(maxGroundError,e);if(e>maxContactError+1e-9)failures.push({frame:s.frame,reason:'ground contact',error:e});
  if(previous){continuous++;const travel=s.center[0]-previous.center[0],rot=s.angle-previous.angle,slip=Math.abs(travel+radius*rot)*fps;maxSlip=Math.max(maxSlip,slip);if(slip>maxSlipSpeed+1e-9)failures.push({frame:s.frame,reason:'rolling constraint',error:slip})}
  previous=s;
 }
 return {status:failures.length?'failed':longest<minSamples||!continuous?'unvalidated':'measured_pass',samples:active,longestContinuousSamples:longest,continuous,maxContactError:maxGroundError,maxSlipSpeed:maxSlip,failures,approval:false,visualQA:'PENDING'}
}
export function measureFixedCamera(samples,{tolerance=1e-8}={}){
 req(Array.isArray(samples)&&samples.length>=2&&finite(tolerance)&&tolerance>=0,'camera samples');let maxDelta=0;const first=samples[0];
 for(const s of samples){req(Array.isArray(s)&&s.length===6&&Array.from(s).every(finite),'actual 2d affine camera matrix');
  const det=s[0]*s[3]-s[1]*s[2];
  req(finite(det)&&det!==0,'singular camera matrix');
  maxDelta=Math.max(maxDelta,...s.map((x,i)=>Math.abs(x-first[i])))}
 return {status:maxDelta<=tolerance?'measured_pass':'failed',samples:samples.length,maxDelta,tolerance,approval:false,visualQA:'PENDING'}
}
