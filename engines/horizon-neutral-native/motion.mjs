// Finite closed neutral wheel calibration, no external scripts or story.
export const FPS=60,N=468,DURATION=7.8,RW=180, HZ_R=(540*540+77*77)/(2*77), CX=540,CY=960+HZ_R;
const need=(x,m)=>{if(!x)throw Error(m)};
const theta0=Math.asin((232-CX)/HZ_R),theta1=Math.asin((848-CX)/HZ_R),dTheta=(theta1-theta0)/(N-1);
export function compile(q){need(q&&Object.keys(q).sort().join(',')==='duration,fps,profile'&&q.profile==='wheel-arc-v1'&&q.fps===FPS&&q.duration===DURATION,'closed profile');return Object.freeze({...q})}
function at(f){
 const theta=theta0+f*dTheta,x=CX+HZ_R*Math.sin(theta),y=CY-HZ_R*Math.cos(theta);
 const roll=(theta-theta0)*HZ_R/RW, center=[CX+(HZ_R+RW)*Math.sin(theta),CY-(HZ_R+RW)*Math.cos(theta)];
 return {f,t:f/FPS,x,y,theta,roll,center,contact:[x,y],arc:(theta-theta0)*HZ_R};
}
export function state(q,f){need(q.profile==='wheel-arc-v1'&&Number.isInteger(f)&&f>=0&&f<N,'native grid');return at(f)}
export function check(q){
 let maxGap=0,maxSlip=0,minMargin=Infinity,minStep=Infinity,maxStep=0,old=null;
 const rows=[];
 for(let f=0;f<2*N-1;f++){
  const s=at(f/2),g=Math.hypot(s.center[0]-CX,s.center[1]-CY)-(HZ_R+RW);
  const c=[s.center[0]-RW*Math.sin(s.theta),s.center[1]+RW*Math.cos(s.theta)];
  maxGap=Math.max(maxGap,Math.abs(g),Math.hypot(c[0]-s.x,c[1]-s.y));
  minMargin=Math.min(minMargin,s.center[0]-RW,1080-s.center[0]-RW,s.center[1]-RW,1920-s.center[1]-RW);
  if(old){const ds=s.arc-old.arc;maxSlip=Math.max(maxSlip,Math.abs((s.roll-old.roll)*RW-ds),Math.abs((s.theta+s.roll-old.theta-old.roll)*RW-(HZ_R+RW)*dTheta/2));minStep=Math.min(minStep,ds);maxStep=Math.max(maxStep,ds)}
  if(f%2===0)rows.push(JSON.stringify(s));old=s;
 }
 for(let f=N-1;f>=0;f--)need(rows[f]===JSON.stringify(state(q,f)),'reverse analytical');
 const a={frames:N,unique:new Set(rows).size,reverse:N,halfFrames:2*N-1,maxGap,maxSlip,minMargin,minStep,maxStep,arc:at(N-1).arc,revolutions:at(N-1).roll/(2*Math.PI)};
 need(a.unique===N&&maxGap<1e-9&&maxSlip<1e-9&&minMargin>12&&minStep>.5&&maxStep<1,'rolling geometry');
 return a;
}
