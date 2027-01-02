const R=.42,WIDTH=.60,N=540,FPS=60,INTERVAL=.64;
const clamp=x=>Math.max(0,Math.min(1,x)),rnd=x=>Math.round(x*1e9)/1e9;
function path(key,t){
 if(!['desacelerado','acelerado'].includes(key))throw Error('Closed replay profile');
 const u=clamp(t/9),d=key==='desacelerado'?20.5:22,v=key==='desacelerado'?1.25*u-.25*u*u:.75*u+.25*u*u;
 return -d/2+d*v;
}
function state(key,t){
 t=Math.max(0,Math.min(539/60,t));const x=rnd(path(key,t)),distance=x-path(key,0),a=t*2*Math.PI/9;
 const history=Array.from({length:14},(_,i)=>({t:i*INTERVAL,x:rnd(path(key,i*INTERVAL))})).filter(g=>g.t<t-.05&&x-g.x>=2*R+.15).slice(-6);
 return {x,y:R,roll:rnd(-distance/R),ghosts:history,camera:[rnd(x+1.8+.22*Math.sin(a)),rnd(3.35+.18*Math.cos(a)),rnd(4.8+.18*Math.sin(a+.3))],target:[rnd(x-.48),.35,0],fov:40};
}
module.exports={state,path,R,WIDTH,N,FPS,INTERVAL};
