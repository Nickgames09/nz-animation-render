const R=.32,H=.65,CUP=-5.5;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function path(t){const u=clamp(t/6.4);return 6-11.5*(1.35*u-.35*u*u);}
function state(t){t=Math.max(0,Math.min(539/60,t));const z=path(t),y=R-H*ease((t-6.23)/.63),reveal=ease((t-6.7)/2.25);
const ghosts=Array.from({length:10},(_,i)=>({t:i*.64,z:path(i*.64)})).filter(g=>g.t<t-.05&&Math.abs(g.z-z)>.8);
const targetZ=z-.65+reveal*1.9,camX=4.15+reveal*3.6,camY=3.7+reveal*5.5,camZ=targetZ+4.4+reveal*2;
return {t,z,y,roll:(6-z)/R,ghosts,reveal,targetZ,camX,camY,camZ,done:t>=6.86};}
module.exports={state,R,H,CUP};