// Original NZ fixture: spinning a garden pinwheel by hand; no supplied story/characters.
export const FPS=60,TOTAL=540,SU=.00216;
export const anchor=[-.62,0,0] as const;
export type P=[number,number]; export type V3=[number,number,number];
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)};
const mix=(a:P,b:P,t:number):P=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
export const point=(p:P):V3=>[anchor[0]+(p[0]-300)*SU,(975-p[1])*SU,0];
const bend=(a:P,b:P,L:number,sign:number):P=>{const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);if(d>2*L||d<1e-9)throw Error('unreachable');const h=Math.sqrt(L*L-d*d/4);return [(a[0]+b[0])/2-sign*dy/d*h,(a[1]+b[1])/2+sign*dx/d*h]};
export function state(f:number){
 const t=f/FPS,angle=4*Math.PI*smooth((t-1.1)/5.7),knob:P=[520+40*Math.cos(angle),575-40*Math.sin(angle)];
 const lean=6*Math.sin(angle)*smooth((t-.3)/.8)*(1-smooth((t-6.8)/.8)),bob=2*Math.sin(t*2*Math.PI*.9);
 const center=296+lean, shoulder:P=[360+lean,485+bob], hipL:P=[252+lean,671+bob],hipR:P=[340+lean,671+bob],footL:P=[242,956],footR:P=[350,956];
 const rest:P=[390,680],reach=smooth(t/1.1),release=smooth((t-6.8)/.85);
 let hand=mix(rest,knob,reach*(1-release));
 if(t>7.65){const u=smooth((t-7.65)/.45),w=(1-smooth((t-8.6)/.4));const k=u*w;hand=mix(rest,[460+14*Math.sin(t*2*Math.PI*1.8),395],k);hand[0]+=60*4*k*(1-k);}
 return {t,angle,knob,center,shoulder,hand,elbow:bend(shoulder,hand,120,1),hipL,hipR,footL,footR,kneeL:bend(hipL,footL,147,-1),kneeR:bend(hipR,footR,147,-1),grip:t>=1.1&&t<=6.8,bob,lean};
}
export const SHOTS=[{id:1,a:0,b:TOTAL,light:'day' as const}];
export const FLASH_AT=-100;
export const layersAt=(_:number)=>[{id:1,alpha:1}];
export const dofAt=(_:number)=>({cInf:7,focus:(_:number):V3=>[.0,1.05,0]});
export function cameraAt(f:number){const u=smooth(f/450);return {position:[.2-.16*u,1.95,4.25-.12*u] as V3,look:[-.43,1.0,0] as V3,fov:34};}
