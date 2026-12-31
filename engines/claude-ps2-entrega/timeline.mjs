// PS2 native city courier, deterministic original NZ timeline. 30 unique render requests/s.
export const FPS=30,DURATION=10,FRAME_COUNT=300,STOP=3.4,OPEN_START=3.55,OPEN_END=5.05,GO=5.15,ARRIVE=8.5,GATE_Z=0,CAR_FRONT=2.44,CAR_HEIGHT=2.12;
const clamp=x=>Math.max(0,Math.min(1,x)),q=u=>{u=clamp(u);return u*u*u*(u*(u*6-15)+10);};
const dQ=u=>{u=clamp(u);return 30*u*u*(1-u)*(1-u)};
const ddQ=u=>{u=clamp(u);return 60*u*(1-u)*(1-2*u)};
const L=(a,b,u)=>a+(b-a)*u;
function travel(t,a,b,z0,z1){if(t<=a)return {z:z0,speed:0,acc:0};if(t>=b)return {z:z1,speed:0,acc:0};let u=clamp((t-a)/(b-a));return {z:L(z0,z1,q(u)),speed:(z1-z0)/(b-a)*dQ(u),acc:(z1-z0)/(b-a)**2*ddQ(u)}}
export function stateAt(t){
 t=Math.max(0,Math.min(DURATION,t));
 let p=t<=STOP?travel(t,0,STOP,-13.5,-4.2):t<GO?{z:-4.2,speed:0,acc:0}:travel(t,GO,ARRIVE,-4.2,5.4);
 const gate=3.45*q((t-OPEN_START)/(OPEN_END-OPEN_START)),arrived=t>=ARRIVE,open=gate>=3.4;
 const cut=t>=1.95, first=q(t/1.95), final=q((t-ARRIVE)/(DURATION-ARRIVE));
 const camera=cut?{x:L(-1.35,-.85,final),y:L(2.65,2.51,final),z:p.z-L(7.35,6.5,final),lookZ:p.z+.85,lookY:1.18,fov:52}:{x:L(2.55,2.05,first),y:L(1.82,1.93,first),z:p.z+6.3,lookZ:p.z+.05,lookY:.96,fov:55};
 return {...p,t,gate,open,arrived,camera,cut,distance:p.z+13.5,brake:Math.max(0,Math.min(1,-p.acc*.42))+(t>=STOP&&t<GO?.64:0),progress:t<STOP?0:t<OPEN_END?1:t<ARRIVE?2:3};
}
