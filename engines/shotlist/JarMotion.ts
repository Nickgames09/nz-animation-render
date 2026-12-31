// Motion-only model for the existing NZ jar. All positions use world SVG coordinates
// and the absolute 30fps frame; no state survives between Remotion seeks.
export const SCALE=.82, BASE=1250, STOP_X=880, HALF=238*SCALE, LID_HALF=260*SCALE;
export const BODY_Y=BASE-348*SCALE, LID_H=54*SCALE, ballRadius=60;
export const IMPACT=32, STOP=94, RELEASE=108, LAND=170;
const START=515, END=STOP_X-HALF, BALL_HIT=START-HALF-ballRadius;
const clamp=(n:number,a=0,b=1)=>Math.min(b,Math.max(a,n));
const lerp=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(u:number)=>(1-Math.cos(Math.PI*clamp(u)))/2;
function keyed(f:number,t:number[],v:number[]) {
  if(f<=t[0])return v[0];
  for(let i=1;i<t.length;i++) if(f<=t[i]) return lerp(v[i-1],v[i],ease((f-t[i-1])/(t[i]-t[i-1])));
  return v[v.length-1];
}
type Point={x:number;y:number};
export function rotateAbout(x:number,y:number,p:Point,degrees:number):Point{
  const a=degrees*Math.PI/180,c=Math.cos(a),s=Math.sin(a),dx=x-p.x,dy=y-p.y;
  return {x:p.x+dx*c-dy*s,y:p.y+dx*s+dy*c};
}
function jarPose(f:number){
  const u=clamp((f-IMPACT)/(STOP-IMPACT));
  const jarX=f<STOP?START+(END-START)*(1.34*u-.34*u*u):END-12*ease((f-STOP)/21);
  const angle=f<STOP?
    keyed(f,[IMPACT,40,51,61,STOP],[0,-4,2,0,0]):
    keyed(f,[STOP,104,115,124,135,147,160],[0,19,8,-6,3,-1,0]);
  const positive=angle>=0;
  const pivot={x:jarX+(positive?HALF:-HALF),y:positive&&f>=STOP?BASE-78*(1-ease((f-112)/12)):BASE};
  return {jarX,angle,pivot};
}
const attached=(f:number)=>{
  const p=jarPose(f), l=rotateAbout(p.jarX,BODY_Y-320*SCALE,p.pivot,p.angle);
  return {lidX:l.x,lidY:l.y,lidAngle:p.angle};
};
const launch=attached(RELEASE), landingY=BASE-LID_H, flight=LAND-RELEASE, initialVy=-14;
const gravity=2*(landingY-launch.lidY-initialVy*flight)/(flight*flight);
function lidPose(f:number){
  if(f<=RELEASE) return attached(f);
  if(f<LAND){
    const t=f-RELEASE,u=t/flight;
    return {lidX:lerp(launch.lidX,236,u),lidY:launch.lidY+initialVy*t+.5*gravity*t*t,
      lidAngle:keyed(f,[RELEASE,132,151,LAND],[launch.lidAngle,-75,-32,0])};
  }
  // Two diminishing ballistic bounces; horizontal speed is dissipated by the wood.
  const t=f-LAND,g=.72,v1=5.4,T1=2*v1/g,v2=2.15,T2=2*v2/g;
  const dy=t<T1? -v1*t+.5*g*t*t : t<T1+T2? -v2*(t-T1)+.5*g*(t-T1)*(t-T1):0;
  return {lidX:236+9*ease(t/24),lidY:landingY+Math.min(0,dy),lidAngle:0};
}
type ScenePose=ReturnType<typeof jarPose>&ReturnType<typeof lidPose>;
export function boundsFor(p:ScenePose){
  const body:Point[]=[], lid:Point[]=[];
  for(const dx of [-HALF,HALF]) for(const y of [BODY_Y-288*SCALE,BASE]) body.push(rotateAbout(p.jarX+dx,y,p.pivot,p.angle));
  for(const dx of [-LID_HALF,LID_HALF]) for(const dy of [-LID_H,LID_H]) lid.push(rotateAbout(p.lidX+dx,p.lidY+dy,{x:p.lidX,y:p.lidY},p.lidAngle));
  const xs=[...body,...lid].map(q=>q.x);
  return {left:Math.min(...xs),right:Math.max(...xs)};
}
export function motion(f:number){
  const ballX=f<=IMPACT?lerp(64,BALL_HIT,f/IMPACT):BALL_HIT-(f-IMPACT)*5.75;
  const ballAngle=(ballX-64)*180/(Math.PI*ballRadius);
  const p={...jarPose(f),...lidPose(f)}, b=boundsFor(p);
  const shot=Math.min(2,Math.floor(f/90)), u=clamp((f-shot*90)/89);
  const targetZoom=shot===0?lerp(.99,1.025,u):shot===1?1.045+.045*Math.sin(Math.PI*u):lerp(.99,1.03,u);
  const targetFocus=shot===0?lerp(540,560,u):shot===1?lerp(575,540,u):lerp(540,550,u);
  const zoom=Math.min(targetZoom,988/(b.right-b.left));
  const focusX=clamp(targetFocus,b.right-495/zoom,b.left+495/zoom);
  const slosh= f<IMPACT?0: f<STOP?Math.sin((f-IMPACT)*.32)*Math.exp(-(f-IMPACT)/23)*30:
    Math.sin((f-STOP)*.35)*Math.exp(-(f-STOP)/31)*35;
  return {...p,ballX,ballAngle,stopX:STOP_X,zoom,focusX,slosh};
}
