// NZ Jar: deterministic physical motion, original SVG composition and story untouched.
// Absolute frame, world SVG units. Continuous easing between impulses, no state across seeks.
export const SCALE=.82, BASE=1250, STOP_X=880, HALF=238*SCALE, LID_HALF=260*SCALE;
export const BODY_Y=BASE-348*SCALE, LID_H=54*SCALE, ballRadius=60;
export const IMPACT=32, STOP=94, RELEASE=108, LAND=176;
const START=515, END=STOP_X-HALF, BALL_HIT=START-HALF-ballRadius, BALL_IN_V=7.4;
const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(u:number)=>{u=clamp(u);return u*u*(3-2*u);};
const integ=(u:number)=>{u=clamp(u);return u*u*u*(1-.5*u);};
function hermite(f:number,start:number,end:number,a:number,b:number,va=0,vb=0){
 const d=end-start,u=clamp((f-start)/d),u2=u*u,u3=u2*u;
 return (2*u3-3*u2+1)*a+(u3-2*u2+u)*d*va+(-2*u3+3*u2)*b+(u3-u2)*d*vb;
}
function keyed(f:number,t:number[],v:number[]) {
  if(f<=t[0])return v[0];
  for(let i=1;i<t.length;i++) if(f<=t[i]) return lerp(v[i-1],v[i],smooth((f-t[i-1])/(t[i]-t[i-1])));
  return v[v.length-1];
}
type Point={x:number;y:number};
export function rotateAbout(x:number,y:number,p:Point,degrees:number):Point{
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=x-p.x,dy=y-p.y;
  return {x:p.x+dx*c-dy*s,y:p.y+dx*s+dy*c};
}
// Stop the translational movement at the fixed calço with zero residual speed.
// Integral of the smooth acceleration/deceleration segments, normalized to exact travel.
const V=(END-START)/(3+44*.775+12*.275);
function slide(f:number){
 const t=clamp(f-IMPACT,0,STOP-IMPACT);
 if(t<=6)return START+V*6*integ(t/6);
 if(t<=50){const z=t-6;return START+V*(3+z-.45*44*integ(z/44));}
 const z=t-50;return START+V*(3+44*.775+.55*(z-12*integ(z/12)));
}
function pulse(t:number,d:number,a:number){
 if(t<=0||t>=d)return 0;
 const u=t/d;return a*Math.sin(Math.PI*u)**2*Math.exp(-.34*u);
}
function jarPose(f:number){
 const t=f-STOP;
 let jarX=slide(f),angle=0,pivot:Point={x:jarX+HALF,y:BASE};
 if(t<=0){
   // A small, damped response only after the ball has separated; body is supported at its base.
   angle=pulse(f-(IMPACT+7),17,-1.9);
   pivot={x:jarX+(angle<0?-HALF:HALF),y:BASE};
 }else if(t<24){
   angle=pulse(t,24,23);
   pivot={x:STOP_X,y:BASE-78};
 }else{
   jarX=END-12*smooth((t-24)/25);
   angle=pulse(t-24,16,-5)+pulse(t-40,14,1.8)+pulse(t-54,11,-.55);
   pivot={x:jarX+(angle<0?-HALF:HALF),y:BASE};
 }
 return {jarX,angle,pivot};
}
const attached=(f:number)=>{
 const p=jarPose(f),l=rotateAbout(p.jarX,BODY_Y-320*SCALE,p.pivot,p.angle);
 return {lidX:l.x,lidY:l.y,lidAngle:p.angle};
};
// Lift out of the mouth with the same position and speed as the attached lid.
// It turns only after clearing the rim, rather than using the end of the lid as a blade.
const CLEAR=RELEASE+6, LAND_X=240, landingY=BASE-LID_H, slideV=-1.1;
function takeoff(f:number){
 const t=f-RELEASE,a=attached(f);
 return {...a,lidX:a.lidX-.65*t*t,lidY:a.lidY-2.30*t*t};
}
const leave=takeoff(CLEAR),before=takeoff(CLEAR-.01),after=takeoff(CLEAR+.01);
const vx=(after.lidX-before.lidX)/.02,vy=(after.lidY-before.lidY)/.02,va=(after.lidAngle-before.lidAngle)/.02;
const flight=LAND-CLEAR, gravity=2*(landingY-leave.lidY-vy*flight)/(flight*flight);
const landVy=vy+gravity*flight;
function lidPose(f:number){
 if(f<=RELEASE)return attached(f);
 if(f<=CLEAR)return takeoff(f);
 if(f<LAND){
   const t=f-CLEAR,u=t/flight, lidX=hermite(f,CLEAR,LAND,leave.lidX,LAND_X,vx,slideV);
   const lidY=leave.lidY+vy*t+.5*gravity*t*t;
   const lidAngle=f<134?hermite(f,CLEAR,134,leave.lidAngle,-58,va,0):
    f<150?hermite(f,134,150,-58,-30,0,1.9):f<166?hermite(f,150,166,-30,0,1.9,0):0;
   return {lidX,lidY,lidAngle};
 }
 // Real collision preserves position while damping the vertical velocity. Motion on the wood
 // approaches zero continuously; two progressively smaller bounce arcs.
 const t=f-LAND,g=gravity,v1=Math.min(7.6,landVy*.17),T1=2*v1/g,v2=v1*.33,T2=2*v2/g;
 const y=t<T1?-v1*t+.5*g*t*t:t<T1+T2?-v2*(t-T1)+.5*g*(t-T1)*(t-T1):0;
 const lift=Math.max(0,-y);
 return {lidX:LAND_X+slideV*(1-Math.exp(-t/12))*12,lidY:landingY-lift,lidAngle:(t<T1?1:-1)*Math.min(1.8,lift/18)};
}
type ScenePose=ReturnType<typeof jarPose>&ReturnType<typeof lidPose>;
function bodyCorners(p:ScenePose){
 const body:Point[]=[];for(const dx of [-HALF,HALF])for(const y of [BODY_Y-288*SCALE,BASE])body.push(rotateAbout(p.jarX+dx,y,p.pivot,p.angle));
 return body;
}
function lidCorners(p:ScenePose){
 const lid:Point[]=[];for(const dx of [-LID_HALF,LID_HALF])for(const dy of [-LID_H,LID_H])lid.push(rotateAbout(p.lidX+dx,p.lidY+dy,{x:p.lidX,y:p.lidY},p.lidAngle));
 return lid;
}
export function boundsFor(p:ScenePose){
 const xs=[...bodyCorners(p),...lidCorners(p)].map(q=>q.x);return {left:Math.min(...xs),right:Math.max(...xs)};
}
function ballPose(f:number,jarX:number){
 // Hermite incoming roll with slight speed loss, a 6f compress/rebound, then friction.
 const t=f-IMPACT;
 const ballX=f<=IMPACT?hermite(f,0,IMPACT,64,BALL_HIT,4.85,BALL_IN_V):
  t<=6?hermite(f,IMPACT,IMPACT+6,BALL_HIT,BALL_HIT-7,BALL_IN_V,-6.7):
  BALL_HIT-7-6.7*55*(1-Math.exp(-(t-6)/55));
 const ballCompression=t>=0&&t<=6?clamp(ballX+ballRadius-(jarX-HALF),0,9):0;
 const ballAngle=(ballX-64)*180/(Math.PI*ballRadius);
 return {ballX,ballAngle,ballCompression};
}
export function motion(f:number){
 const p={...jarPose(f),...lidPose(f)},b=boundsFor(p),ball=ballPose(f,p.jarX);
 const targetZoom=keyed(f,[0,90,127,176,269],[.99,1.025,1.075,1.01,1.04]);
 const targetFocus=keyed(f,[0,90,128,176,269],[540,555,555,535,550]);
 const zoom=Math.min(targetZoom,988/(b.right-b.left));
 const focusX=clamp(targetFocus,b.right-495/zoom,b.left+495/zoom);
 const impulse=(start:number,amp:number,decay:number,freq:number)=>f>=start?amp*Math.sin((f-start)*freq)*Math.exp(-(f-start)/decay):0;
 const slosh=clamp(impulse(IMPACT,25,25,.28)+impulse(STOP,29,31,.29)-Math.tan(p.angle*Math.PI/180)*225,-76,76);
 const feet=bodyCorners(p).filter((q,i)=>i%2===1),contact=feet[0].y>feet[1].y?feet[0]:feet[1];
 const shadowX=(feet[0].x+feet[1].x)/2,jarLift=Math.max(0,BASE-(feet[0].y+feet[1].y)/2);
 const lidLift=Math.max(0,BASE-Math.max(...lidCorners(p).map(q=>q.y)));
 return {...p,...ball,stopX:STOP_X,zoom,focusX,slosh,shadowX,jarLift,contactX:contact.x,contactY:contact.y,lidLift};
}
