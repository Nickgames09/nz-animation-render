export const FPS=30,DURATION=12,FRAME_COUNT=360;
const S=(a,b,t)=>{const p=Math.max(0,Math.min(1,(t-a)/(b-a)));return p*p*(3-2*p);};
export const A0=[-1.1,3.17,.74],B0=[1.1,3.17,1.50],AC=[-.03,3.17,.74],BC=[.03,3.17,1.50],A1=[1.1,3.17,.74],B1=[-1.1,3.17,1.50];
const SIP=[-1.34,4.24,1.03],HOLD=[-1.04,3.67,1.0],OK=[-1.15,3.69,1.18];
const L=(a,b,u)=>a.map((x,i)=>x+(b[i]-x)*u);
const W=(a,b,c,d,t)=>S(a,b,t)*(1-S(c,d,t));
export function stateAt(t){
 t=Math.max(0,Math.min(DURATION-1/FPS,t));
 let A=A0.slice(),B=B0.slice();
 if(t<6.5){
  A=t<3.55?L(A0,SIP,S(2.05,3.32,t)):t<4.7?L(SIP,HOLD,S(3.92,4.58,t)):L(HOLD,A0,S(5.25,6.25,t));
 } else if(t<8.18){A=L(A0,AC,S(7.18,8.0,t));B=L(B0,BC,S(7.18,8.0,t));}
 else if(t<9.42){A=L(AC,A1,S(8.37,9.25,t));B=L(BC,B1,S(8.37,9.25,t));}
 else {A=A1.slice();B=t<10.36?L(B1,SIP,S(9.43,10.15,t)):L(SIP,OK,S(10.36,10.92,t));}
 let n={cup:'A',weight:W(1.43,2.05,6.25,6.5,t)+W(6.92,7.18,8.0,8.18,t)},m={cup:'B',weight:W(6.92,7.18,8.0,8.18,t)};
 if(t>=8.18){n={cup:'B',weight:S(8.18,8.37,t)};m={cup:'A',weight:S(8.18,8.37,t)*(1-S(9.25,9.48,t))};}
 return {t,A,B,n,m,wrong:t>=3.70&&t<6.65,resolved:t>=10.36};
}
