// Original NZ suspense, every camera and light is a pure function of native time.
export const FPS=30,DURATION=14,FRAME_COUNT=420,CUT1=4.6,CUT2=9.2,STOP=12,LIGHT_OFF=12.3,SHADOW_ON=12.6;
const clip=u=>Math.max(0,Math.min(1,u)),L=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,t)=>{const u=clip((t-a)/(b-a));return u*u*(3-2*u)};
const Z0=-14.6,Z1=1.4,D=Z1-Z0;
export function stateAt(t){
 t=Math.max(0,Math.min(DURATION,t));const pass=t<CUT1?0:t<CUT2?1:2;
 const local=t-(pass===0?0:pass===1?CUT1:CUT2);let z,speed,acc,dist,cam;
 if(pass<2){
  let u=clip(local/4.6);z=L(Z0,Z1,u);speed=D/4.6;acc=0;dist=pass*D+z-Z0;
  if(pass===0)cam={x:L(2.9,2.25,u),y:L(3.0,2.85,u),z:z-L(9.1,8.7,u),lookX:0,lookY:1.70,lookZ:z+1.18,fov:59};
  else cam={x:L(-3.3,-2.65,u),y:L(2.44,2.78,u),z:z-L(9.0,8.7,u),lookX:0,lookY:1.66,lookZ:z+1.18,fov:59};
 }else{
  let u=clip((t-CUT2)/(STOP-CUT2)),v=1.4*u+.2*u*u-.6*u*u*u;
  z=t>=STOP?-4.8:L(Z0,-4.8,v);speed=t>=STOP?0:(-4.8-Z0)*(1.4+.4*u-1.8*u*u)/(STOP-CUT2);acc=t>=STOP?0:(-4.8-Z0)*(.4-3.6*u)/(STOP-CUT2)**2;dist=2*D+z-Z0;
  const push=ease(STOP,DURATION,t);cam={x:L(1.65,1.24,push),y:L(2.9,2.76,push),z:z-L(8.9,8.1,push),lookX:0,lookY:L(1.68,1.95,push),lookZ:z+L(1.6,2.60,push),fov:59};
 }
 let lamp=pass===0?1:pass===1?.67+.20*Math.sin(local*7.2):1;
 if(pass===2&&t>=11.7&&t<LIGHT_OFF)lamp=.28+.7*Math.pow(.5+.5*Math.sin(t*56),2);
 if(t>=LIGHT_OFF)lamp=0;
 const shadow=ease(SHADOW_ON,SHADOW_ON+.42,t);
 const caption=pass===0&&t>.22&&t<1.8?'QUILÔMETRO 13':pass===1&&local>.22&&local<1.8?'A MESMA PLACA.':t>13.05?'NÃO ESTAVA SOZINHO.':'';
 const cut=local<1/30+1e-7 && pass>0;
 return {t,pass,local,z,speed,acc,distance:dist,camera:cam,lamp,shadow,sign:pass,cut,caption,brake:pass===2?Math.max(0,Math.min(1,-acc*.18))+(t>=STOP?.55:0):0};
}
