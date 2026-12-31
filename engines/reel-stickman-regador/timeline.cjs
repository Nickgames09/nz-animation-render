const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,u)=>a+(b-a)*u;
const POINTS={potX:1.27,radius:.22,soilY:.36},L=.385,START=-1.25,STOP=.16,END=-.94,W1=3.6,W2=7,FINAL=9;
const ax=t=>t<W1?mix(START,STOP,ease(t/W1)):t<W2?STOP:mix(STOP,END,ease((t-W2)/(FINAL-W2)));
function phase(t,j,start,duration,n,initial,dir){let x=initial,y=.035,swing=false,dt=duration/n;
 for(let i=j;i<n;i+=2){const a=start+i*dt,b=start+(i+1)*dt,off=j===0?-.07:.07,goal=ax(b+(i<n-1?dt*.40:0))+off+(i<n-2?dir*.025:0);if(t>=b){x=goal;continue;}if(t>a){const u=clamp((t-a)/dt);x=mix(x,goal,ease(u));y=.035+.105*Math.sin(Math.PI*u)**2;swing=true;}break;}
 return {x,y,swing};}
function feetAt(t,j){const initial=START+(j===0?-.07:.07),p=phase(Math.min(t,W1),j,0,W1,6,initial,1);if(t<W2)return p;return phase(t,j,W2,FINAL-W2,4,p.x,-1);}
function solve(a,b,l1,l2,dir){const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=l1+l2-.001||d<=Math.abs(l1-l2)+.001)throw Error("IK distance "+d);const ux=dx/d,uy=dy/d,along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));return {start:a,mid:{x:a.x+ux*along-dir*uy*h,y:a.y+uy*along+dir*ux*h},end:b,angle:Math.acos((l1*l1+l2*l2-d*d)/(2*l1*l2))*180/Math.PI,d};}
function pose(t){t=Math.max(0,Math.min(539/60,t));const x=ax(t),fs=[feetAt(t,0),feetAt(t,1)],dir=t<W2?1:-1,limits=fs.map((f,j)=>{const dx=f.x-(x+(j===0?-.055:.055));return f.y+Math.sqrt(Math.max(.01,.762**2-dx*dx));}),lo=Math.min(...limits),hipY=lo-Math.log(limits.reduce((s,v)=>s+Math.exp(-80*(v-lo)),0))/80;
 const hip={x,y:hipY},shoulder={x:x+.05*dir,y:hipY+.48},head={x:x+.07*dir,y:hipY+.77};
 const legs=fs.map((f,j)=>solve({x:x+(j===0?-.055:.055),y:hipY},f,L,L,dir));
 const lift=ease((t-3.6)/.62)*(1-ease((t-6.20)/.65)),hx=x+.36+.15*lift,hy=hipY+.19+.20*lift,handle={x:hx,y:hy};
 const tilt=-.55*lift,rot=(a,b)=>({x:handle.x+a*Math.cos(tilt)-b*Math.sin(tilt),y:handle.y+a*Math.sin(tilt)+b*Math.cos(tilt)}),spout=rot(.43,-.17),can={handle,tilt,spout};
 const armR=solve(shoulder,handle,.32,.33,-1),free={x:x-.18+.065*Math.sin(t*10)*(t<W1||t>=W2?1:0),y:shoulder.y-.51+.065*Math.sin(t*5)},armL=solve(shoulder,free,.32,.33,1);
 return {t,x,hipY,hip,shoulder,head,feet:fs,legs,armR,armL,can,dir,lift};}
const events=Array.from({length:22},(_,i)=>{const at=4.25+i*.082,s=pose(at).can.spout,vx=.66,vy=-.06,g=3.8,hit=(-.06+Math.sqrt(.06**2+2*g*(s.y-POINTS.soilY)))/g;return {at,x:s.x,y:s.y,vx,vy,g,hit,hitX:s.x+vx*hit};});
function state(t){const q=pose(t),drops=[],impacts=[];for(const e of events){const dt=q.t-e.at;if(dt>=0&&dt<e.hit){drops.push({x:e.x+e.vx*dt,y:e.y+e.vy*dt-.5*e.g*dt*dt});}else if(dt>=e.hit&&dt<e.hit+.20)impacts.push({x:e.hitX,age:dt-e.hit});}return {...q,drops,impacts};}
module.exports={state,POINTS,events,solve};