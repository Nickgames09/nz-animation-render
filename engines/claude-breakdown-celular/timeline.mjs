// Original NZ timing for the existing breakdown. Each seek is evaluated independently.
export const FPS=60,DURATION=8,FRAME_COUNT=480,T_EX=.65,T_EXD=2.35,STAGGER=.20,T_LABEL=3.95,LABEL_STEP=.27;
const c=u=>Math.max(0,Math.min(1,u));
export const q=u=>{u=c(u);return c(u*u*u*(10+u*(-15+6*u)))};
export const mix=(a,b,u)=>a+(b-a)*u;
export const Y0=[0,.07,0,.38,.44],Y1=[0,1.6,3.05,4.4,5.65],ORDER=[4,3,2,1,0];
export function motionAt(t){
 t=Math.max(0,Math.min(DURATION,t));
 const ex=q((t-T_EX)/(T_EXD+4*STAGGER)),rotation=t/DURATION;
 const y=Y0.map((a,i)=>mix(a,Y1[i],q((t-T_EX-ORDER.indexOf(i)*STAGGER)/T_EXD)));
 return {t,y,ex,rotationY:mix(-33,-20,rotation),rotationX:1.4*Math.sin(t*1.2),float:.065*Math.sin(t*1.45),
 lookY:.40+2.52*ex,distance:48.5+7.0*ex-.7*q((t-6.0)/2),elevation:34-7*ex};
}
export function labelAt(t,index){const start=T_LABEL+index*LABEL_STEP;return {leader:q((t-start)/.32),text:q((t-start-.16)/.36)}}
