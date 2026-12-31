// Original two independent tabletop experiments, fixed camera, nonviolent ceramic marbles.
export const FPS=60,DURATION=9,FRAMES=FPS*DURATION,TRACK_R=2.10,RADIUS=.28,TRACK_Y=2.30,TRACK_LIMIT=.91;
const CENTER_R=TRACK_R-RADIUS,G=9.81,THETA0=-.74,DT=1/600;
export const CAM={pos:[0,2.65,8.1],look:[0,1.46,.0],fov:49};
export const EXPERIMENTS=[
 {id:'leve',offset:[0,1.47,-.34],loss:.07,phase:.79,label:'Atrito leve',color:0x276d83},
 {id:'maior',offset:[0,0,.39],loss:.32,phase:0,label:'Atrito maior',color:0xb55636}
];
const add=(a,b,k)=>a.map((v,i)=>v+b[i]*k);
function tableFor(loss){
 const acc=([th,w])=>[w,-(5/7)*G/CENTER_R*Math.sin(th)-loss*w];
 const integrate=(a,h)=>{const k1=acc(a),k2=acc(add(a,k1,h/2)),k3=acc(add(a,k2,h/2)),k4=acc(add(a,k3,h));return a.map((v,i)=>v+h*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6)};
 const t=[[THETA0,0]];for(let i=1;i<=Math.round((DURATION+1)/DT);i++)t.push(integrate(t[i-1],DT));return t;
}
const tables=EXPERIMENTS.map(e=>tableFor(e.loss));
export function stateAt(t){
 t=Math.max(0,Math.min(DURATION,t));
 const experiments=EXPERIMENTS.map((e,j)=>{
  const q=(t+e.phase)/DT,i=Math.min(tables[j].length-1,Math.floor(q+1e-8)),a=tables[j][i],b=tables[j][Math.min(i+1,tables[j].length-1)],u=Math.max(0,Math.min(1,q-i));
  const theta=a[0]+u*(b[0]-a[0]),omega=a[1]+u*(b[1]-a[1]),sin=Math.sin(theta),cos=Math.cos(theta),arc=CENTER_R*(theta-THETA0),v=CENTER_R*omega;
  const center=[CENTER_R*sin,TRACK_Y-CENTER_R*cos,0].map((v,i)=>v+e.offset[i]),contact=[TRACK_R*sin,TRACK_Y-TRACK_R*cos,0].map((v,i)=>v+e.offset[i]);
  return {...e,theta,omega,center,contact,arc,angle:-arc/RADIUS,angleVelocity:-v/RADIUS,linearSpeed:v,energy:G*(center[1]-e.offset[1])+.7*v*v}
 });
 return {frame:Math.round(t*FPS),t,experiments,camera:CAM};
}
const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>a.map(v=>v/Math.hypot(...a));
const forward=norm(sub(CAM.look,CAM.pos)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),f=Math.tan(CAM.fov*Math.PI/360);
export function project(p){const r=sub(p,CAM.pos),d=dot(r,forward);if(d<=0)throw Error('behind camera');const x=dot(r,right)/(d*f*720/1280),y=dot(r,up)/(d*f);return [x,y,d]}
export function ballProjected(p){const [x,y,d]=project(p);return {x:(x*.5+.5)*720,y:(.5-y*.5)*1280,r:640*RADIUS/(d*f)}}
export function sceneEnvelope(s){const corners=[],boxes=EXPERIMENTS.map(e=>[-1.72,0,-.53,1.72,1.20,.55].map((v,i)=>v+e.offset[i%3]));
 boxes.push([-1.8,0,-.90,1.8,1.47,.16]); // rear frame and physical support
 for(const e of s.experiments)boxes.push([e.center[0]-RADIUS,e.center[1]-RADIUS,e.center[2]-RADIUS,e.center[0]+RADIUS,e.center[1]+RADIUS,e.center[2]+RADIUS]);
 for(const b of boxes)for(const x of [b[0],b[3]])for(const y of [b[1],b[4]])for(const z of [b[2],b[5]])corners.push(project([x,y,z]));
 return {minX:Math.min(...corners.map(p=>p[0])),maxX:Math.max(...corners.map(p=>p[0])),minY:Math.min(...corners.map(p=>p[1])),maxY:Math.max(...corners.map(p=>p[1]))};
}
