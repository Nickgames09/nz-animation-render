export const FPS=30,DURATION=10,FRAME_COUNT=FPS*DURATION;
const clamp=x=>Math.min(1,Math.max(0,x)), ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const segments=[{a:0,b:1.95,x:-5.4,d:3.55,N:9},{a:5.0,b:6.57,x:-1.85,d:2.14,N:6},{a:7.83,b:9.72,x:.29,d:4.12,N:10}];
export const heading=t=>Math.PI*.5; // Local +Z is the front of the rig, +X in world.
export function at(t){
 let x=-5.4, segment=-1,n=-1,support=0,phase=0,bob=0,sway=0,moving=0,feet=[{x,lift:0,pitch:0},{x,lift:0,pitch:0}];
 for (let j=0;j<segments.length;j++){
  let s=segments[j]; if(t<s.a)break;
  if(t>=s.b){x=s.x+s.d; feet=[{x,lift:0,pitch:0},{x,lift:0,pitch:0}];continue}
  segment=j; moving=Math.sin(Math.PI*clamp((t-s.a)/(s.b-s.a))); let u=ease((t-s.a)/(s.b-s.a));
  x=s.x+s.d*u; let progress=Math.min(s.N-.00000001,u*s.N); n=Math.floor(progress);phase=progress-n;
  const active=n%2;support=1-active;const d=s.d/(s.N-1), prev=s.x+Math.min(s.d,Math.max(0,n-1)*d),next=s.x+Math.min(s.d,(n+1)*d), fixed=s.x+Math.min(s.d,n*d);
  const l=Math.sin(Math.PI*phase);
  feet[support]={x:fixed,lift:0,pitch:0};
  feet[active]={x:prev+(next-prev)*ease(phase),lift:.27*l, pitch:.24*Math.sin(2*Math.PI*phase)};
  bob=.045*l*moving; sway=(support===0?.042:-.042)*l*moving; break;
 }
 const mined=+(t>=3.17)+ +(t>=4.63),blocks=+(t>=6.83)+ +(t>=7.53);
 return {x,feet,segment,n,support,phase,bob,sway,moving,mined,blocks,stock:mined-blocks,done:t>=9.55};
}
