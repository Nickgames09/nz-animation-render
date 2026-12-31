// Original NZ timing for the existing breakdown. Each seek is evaluated independently.
export const FPS=60,DURATION=8,FRAME_COUNT=480,T_EX=.35,T_EXD=2.40,STAGGER=.32,T_LABEL=4.17,LABEL_STEP=.27;
const c=u=>Math.max(0,Math.min(1,u));
export const q=u=>{u=c(u);return c(u*u*u*(10+u*(-15+6*u)))};
export const mix=(a,b,u)=>a+(b-a)*u;
export const Y0=[0,.07,0,.38,.44],Y1=[0,1.6,3.05,4.4,5.65],ORDER=[4,3,2,1,0];
export function motionAt(t){
 t=Math.max(0,Math.min(DURATION,t));
 const ex=q((t-T_EX)/(T_EXD+4*STAGGER)),rotation=t/DURATION,panel=q((t-.95)/3.1),late=q((t-4.10)/3.9);
 const y=Y0.map((a,i)=>mix(a,Y1[i],q((t-T_EX-ORDER.indexOf(i)*STAGGER)/T_EXD)));
 return {t,y,ex,rotationY:mix(-30,22,rotation),rotationX:-2.0*ex+1.5*late,float:0,
 lookY:.40+2.52*ex,distance:37+9*ex,elevation:58-34*q(t/4.10)+10*late,
 panel,centerX:mix(535,350,panel),centerY:905,layoutWidth:mix(820,550,panel),layoutHeight:mix(1060,1040,panel)};
}
export function labelAt(t,index){const start=T_LABEL+index*LABEL_STEP;return {leader:q((t-start)/.32),text:q((t-start-.16)/.36)}}
