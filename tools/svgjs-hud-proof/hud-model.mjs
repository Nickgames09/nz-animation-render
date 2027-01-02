// Pure presentation model derived only from the unchanged original NZ_CYBER_PLAN.
export const WIDTH=720, HEIGHT=210, FPS=60, FRAMES=540;
const PHASES=Object.freeze(['ABRIR PARES','DESDOBRAR','ACOMODAR']);
function require(ok,msg='Invalid Cyber HUD state'){if(!ok) throw new Error(msg);}
const finite=(v,lo,hi)=>typeof v==='number'&&Number.isFinite(v)&&v>=lo&&v<=hi;
export function modelAt(frame, plan) {
 require(Number.isInteger(frame)&&frame>=0&&frame<FRAMES,'Frame must be integer 0..539');
 require(plan&&plan.duration===9&&plan.fps===FPS&&typeof plan.at==='function','Original plan required');
 const q=plan.at(frame/FPS);
 require(q&&Array.isArray(q.panels)&&q.panels.length===6&&finite(q.progress,0,1));
 const panels=Array.from(q.panels,(p,i)=>{
  require(p&&p.id===i&&finite(p.angle,0,Math.PI/2+1e-9)&&finite(p.open,0,1)&&finite(p.settle,0,1));
  const active=(p.open>0&&p.open<1)||(p.settle>0&&p.settle<1);
  return {id:i,x:78+i*94,label:'P'+(i+1),text:Math.round(p.angle*180/Math.PI)+'°',active};
 });
 require(Math.abs(q.panels.reduce((s,p)=>s+p.open,0)/6-q.progress)<1e-12,'Progress mismatch');
 return {frame,phase:PHASES[Math.floor(frame/180)],panels,progressWidth:440*q.progress};
}
