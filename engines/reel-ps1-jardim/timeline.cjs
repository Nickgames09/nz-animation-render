const R=.32,HALFW=.79,HA=.72,BRIDGE=2.8,LOAD={deck:.79,bottom:.79},TAU=Math.PI*2;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
function state(t){t=Math.max(0,Math.min(539/60,t));const T=2.4,u=Math.min(1,t/T),speed=1.65+.8*ease(u),distance=1.65*t+.8*(t<=T?T*(u**3-.5*u**4):t-T/2),z=7.3-distance,x=0,angle=-distance/R;
const az=2.16-.83*ease(t/9),rad=8.15+.35*ease(t/9),targetZ=z-.12-.12*ease(t/9),camX=rad*Math.sin(az),camZ=targetZ+rad*Math.cos(az),camY=3.25+.55*ease(t/9);
const wheels=[-1,1].flatMap(s=>[-1,1].map(a=>({x:s*HALFW,y:R,z:z+a*HA})));
return {t,x,z,distance,speed,angle,wheels,com:{x:0,z:.035},camX,camY,camZ,targetZ,targetY:1.0};}
module.exports={state,R,HALFW,HA,BRIDGE,LOAD};