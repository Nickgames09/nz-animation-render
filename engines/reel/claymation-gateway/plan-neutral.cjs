'use strict';
const cfgs={longitudinal:{axis:'x',amplitude:1.45,travel:4.2,cycle:3.0,phase:.25},transversal:{axis:'z',amplitude:1.25,travel:3.6,cycle:2.25,phase:.70}};
function preset(p){if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||!Object.hasOwn(cfgs,p.perfil))throw Error('closed preset');return {...cfgs[p.perfil]};}
function nativeState(t,c){
 if(!Number.isFinite(t)||t<0||t>=9)throw Error('time');const cycle=((t+c.phase)%c.cycle)/c.cycle;
 // Smooth approach/hold/release, mechanically coupled to platen; no clipping or object pop.
 const smooth=x=>{x=Math.min(1,Math.max(0,x));return x*x*(3-2*x)};
 let compress=0,gap=.72;
 if(cycle<.24)gap=.72*(1-smooth(cycle/.24));
 else if(cycle<.55){gap=0;compress=.43*smooth((cycle-.24)/.31);}
 else if(cycle<.83){gap=0;compress=.43*(1-smooth((cycle-.55)/.28));}
 else gap=.72*smooth((cycle-.83)/.17);
 const s=1-compress,rs=1/Math.sqrt(s),x=c.amplitude*Math.sin(2*Math.PI*(t/c.travel+.09)),z=c.axis==='z'?x:0,xx=c.axis==='x'?x:0,top=1.1,h=1.62*s;
 const yaw=.12+.12*Math.sin(t*.70),radius=13.3-.45*Math.sin(t*.6);
 return {t,phase:cycle,x:xx,z,s,rs,y:top+h/2,top:top+h,padY:top+h+gap+.10,gap,cam:[radius*Math.sin(yaw),5.7,radius*Math.cos(yaw)]};
}
module.exports={preset,nativeState};
