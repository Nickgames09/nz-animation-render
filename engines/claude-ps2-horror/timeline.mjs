// Original NZ suspense, every camera and light is a pure function of native time.
export const FPS=30,DURATION=12,FRAME_COUNT=360,CUT1=3.1,CUT2=6.2,STOP=9.1,LIGHT_OFF=9.65,SHADOW_ON=10.0;
const clip=u=>Math.max(0,Math.min(1,u)),L=(a,b,u)=>a+(b-a)*u;
const ease=(a,b,t)=>{const u=clip((t-a)/(b-a));return u*u*(3-2*u)};
const Z0=-11.6,Z1=1.4,D=Z1-Z0;
export function stateAt(t){
 t=Math.max(0,Math.min(DURATION,t));const pass=t<CUT1?0:t<CUT2?1:2;
 const local=t-(pass===0?0:pass===1?CUT1:CUT2);let z,speed,acc,dist,cam;
 if(pass<2){
  let u=clip(local/3.1);z=L(Z0,Z1,u);speed=D/3.1;acc=0;dist=pass*D+z-Z0;
  if(pass===0)cam={x:L(3.7,2.1,u),y:L(3.9,3.05,u),z:z-L(8.9,8.5,u),lookX:0,lookY:2.40,lookZ:z+2.1,fov:61};
  else cam={x:L(-5.4,-3.25,u),y:L(2.08,2.85,u),z:z-L(7.9,8.3,u),lookX:0,lookY:2.35,lookZ:z+2.0,fov:63};
 }else{
  let u=clip((t-CUT2)/(STOP-CUT2)),v=1.4*u+.2*u*u-.6*u*u*u;
  z=t>=STOP?-4.8:L(Z0,-4.8,v);speed=t>=STOP?0:(-4.8-Z0)*(1.4+.4*u-1.8*u*u)/(STOP-CUT2);acc=t>=STOP?0:(-4.8-Z0)*(.4-3.6*u)/(STOP-CUT2)**2;dist=2*D+z-Z0;
  const push=ease(STOP,DURATION,t);cam={x:L(1.9,2.6,push),y:L(3.1,3.25,push),z:z-L(8.3,7.5,push),lookX:0,lookY:L(2.1,2.40,push),lookZ:z+L(1.6,3.2,push),fov:61};
 }
 let lamp=pass===0?1:pass===1?.75-.12*ease(.8,2.5,local):1;
 if(pass===2&&t>=STOP&&t<LIGHT_OFF)lamp=1-.84*ease(STOP,LIGHT_OFF,t);
 if(t>=LIGHT_OFF)lamp=0;
 const shadow=ease(SHADOW_ON,SHADOW_ON+.42,t);
 const caption=pass===0&&t<1.45?'ELE JÁ PASSOU AQUI.':pass===1&&local>.12&&local<1.7?'A MESMA PLACA.':t>10.85?'NÃO ESTAVA SOZINHO.':'';
 const cut=local<1/30+1e-7 && pass>0;
 return {t,pass,local,z,speed,acc,distance:dist,camera:cam,lamp,shadow,sign:pass,cut,caption,brake:pass===2?Math.max(0,Math.min(1,-acc*.18))+(t>=STOP?.55:0):0};
}
