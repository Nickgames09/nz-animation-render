// Reconstructed unexecuted copy of the prior original nonviolent sphere/ramp candidate.
export const FPS=60,DURATION=9,FRAMES=FPS*DURATION,TRACK_R=2.10,RADIUS=.28,TRACK_Y=2.30,TRACK_LIMIT=.91;
const CENTER_R=TRACK_R-RADIUS,G=9.81,LOSS=.13,THETA0=-.74,DT=1/600;
export const CAMS=[
 {start:0,end:3,pos:[0,4.2,8.6],look:[0,.62,0],fov:45},
 {start:3,end:6,pos:[2.25,4.0,8.45],look:[0,.62,0],fov:46},
 {start:6,end:9,pos:[-2.15,3.9,8.65],look:[0,.62,0],fov:45}
];
const accel=([th,w])=>[w,-(5/7)*G/CENTER_R*Math.sin(th)-LOSS*w],add=(a,b,k)=>a.map((v,i)=>v+b[i]*k);
function integrate(a,h){const k1=accel(a),k2=accel(add(a,k1,h/2)),k3=accel(add(a,k2,h/2)),k4=accel(add(a,k3,h));return a.map((v,i)=>v+h*(k1[i]+2*k2[i]+2*k3[i]+k4[i])/6)}
const table=[[THETA0,0]];for(let k=1;k<=Math.round(DURATION/DT);k++)table.push(integrate(table[k-1],DT));
export function stateAt(t){
 t=Math.max(0,Math.min(DURATION,t));const q=t/DT,i=Math.min(table.length-1,Math.floor(q+1e-8)),a=table[i],b=table[Math.min(i+1,table.length-1)],u=Math.max(0,Math.min(1,q-i));
 const th=a[0]+u*(b[0]-a[0]),w=a[1]+u*(b[1]-a[1]),sin=Math.sin(th),cos=Math.cos(th),arc=CENTER_R*(th-THETA0),v=CENTER_R*w;
 const center=[CENTER_R*sin,TRACK_Y-CENTER_R*cos,0],contact=[TRACK_R*sin,TRACK_Y-TRACK_R*cos,0],energy=G*center[1]+.7*v*v,angle=-arc/RADIUS,shot=t<3?0:t<6?1:2;
 return {frame:Math.round(t*FPS),t,shot,theta:th,omega:w,center,contact,arc,angle,angleVelocity:-v/RADIUS,linearSpeed:v,energy};
}
const minus=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],normal=a=>a.map(v=>v/Math.hypot(...a));
export function projectEnvelope(s){
 const c=CAMS[s.shot],forward=normal(minus(c.look,c.pos)),right=normal(cross(forward,[0,1,0])),up=cross(right,forward),f=Math.tan(c.fov*Math.PI/360),q=[];
 const boxes=[[-1.70,0,-.53,1.70,1.20,.53],[s.center[0]-RADIUS,s.center[1]-RADIUS,s.center[2]-RADIUS,s.center[0]+RADIUS,s.center[1]+RADIUS,s.center[2]+RADIUS]];
 for(const b of boxes)for(const x of [b[0],b[3]])for(const y of [b[1],b[4]])for(const z of [b[2],b[5]]){const r=minus([x,y,z],c.pos),d=dot(r,forward);if(d<=0)throw Error('behind camera');q.push([dot(r,right)/(d*f*720/1280),dot(r,up)/(d*f)]);}
 return {minX:Math.min(...q.map(x=>x[0])),maxX:Math.max(...q.map(x=>x[0])),minY:Math.min(...q.map(x=>x[1])),maxY:Math.max(...q.map(x=>x[1]))};
}
