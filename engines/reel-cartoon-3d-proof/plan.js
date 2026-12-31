/* NZ original courier story; analytic planted feet and two-link contact targets. */
globalThis.NZ_TOON_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Entrega'},{t:3,d:1.6,label:'Campainha'},{t:4.6,d:4.4,label:'O morador surpresa'}];
 const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,p)=>a+(b-a)*p,smooth=p=>{p=clamp(p);return p*p*(3-2*p)},mix=(a,b,p)=>a.map((v,i)=>lerp(v,b[i],p));
 const BUTTON=[1.06,1.65,.47],stride=.84;
 function feet(t){
   const f=[[-2.68,.15,.50],[-2.32,.15,.76]];
   const steps=Math.min(6,Math.floor(t/.5));for(let j=0;j<steps;j++)f[j%2][0]+=stride;
   if(steps<6){const p=clamp((t-steps*.5)/.5),a=f[steps%2];a[0]+=stride*smooth(p);a[1]+=.15*Math.sin(Math.PI*p);}
   return f;
 }
 function at(raw){
  const t=Math.max(0,Math.min(8.999999,raw)),i=t<3?0:t<4.6?1:2,foot=feet(t),x=(foot[0][0]+foot[1][0])/2,bodyZ=.63,bob=t<3?.045*Math.sin(Math.PI*clamp((t-Math.floor(t/.5)*.5)/.5)):0;
  const crouch=.44*smooth((t-5.85)/.86)*(1-smooth((t-7.12)/.75)),lean=.20*smooth((t-5.85)/.86)*(1-smooth((t-7.12)/.75)),root=[x,bob-crouch,bodyZ+lean];
  const yaw=.57*(1-smooth((t-2.65)/.55));let parcel=[x+.38*Math.sin(yaw),1.43+bob,.63+.38*Math.cos(yaw)],p=smooth((t-5.80)/1.30);
  if(t>=5.80)parcel=[lerp(x,.15,p),lerp(1.43,.335,p),lerp(1.01,1.19,p)];
  const L=[parcel[0]-.40*Math.cos(yaw),parcel[1]-.05,parcel[2]+.40*Math.sin(yaw)],R=[parcel[0]+.40*Math.cos(yaw),parcel[1]-.05,parcel[2]-.40*Math.sin(yaw)];
  const press=smooth((t-3.08)/.65)*(1-smooth((t-3.97)/.57));R.splice(0,3,...mix(R,BUTTON,press));
  // Both hands stay attached to the parcel until the placement, then release and wave.
  if(t>=7.10){const a=smooth((t-7.1)/.68),w=smooth((t-7.70)/.30);const leftRest=[x-.60,1.0,.72],rightRest=[x+.58,1.04,.77];L.splice(0,3,...mix(L,leftRest,a));R.splice(0,3,...mix(R,rightRest,a));R[0]=lerp(R[0],x+.55+.095*Math.sin(t*15)*w,w);R[1]=lerp(R[1],2.00+.10*Math.cos(t*15)*w,w);R[2]=lerp(R[2],.80,w);}
  const shoulders=[[-.43,1.36,0],[.43,1.36,0]].map(a=>[root[0]+a[0]*Math.cos(yaw)+a[2]*Math.sin(yaw),a[1]+root[1],root[2]-a[0]*Math.sin(yaw)+a[2]*Math.cos(yaw)]);
  const hips=[[-.18,.80,-.13],[.18,.80,.13]].map(a=>[root[0]+a[0]*Math.cos(yaw)+a[2]*Math.sin(yaw),a[1]+root[1],bodyZ-a[0]*Math.sin(yaw)+a[2]*Math.cos(yaw)]);
  // The dog walks out only after the hinged door opens, with alternating planted paws.
  const dogStart=4.68,dogEnd=6.00,du=clamp((t-dogStart)/(dogEnd-dogStart)),dogX=1.64;
  const dogPaws=[];for(let j=0;j<4;j++){const base=j<2?.34:-.34,side=j%2?1:-1;
   const group=(j===0||j===3)?0:1;let z=-2.52+base,yy=.095;
   for(let step=0;step<6;step++)if(step%2===group)z+=.69*smooth((du-step/6)*6);
   if(du>0&&du<1){const step=Math.floor(du*6);if(step%2===group)yy+=.065*Math.sin(Math.PI*(du*6-step));}
   dogPaws.push([dogX+side*.23,yy,z]);
  }
  // Body stays centered between the four planted targets, avoiding paw slide.
  const dogRoot=[dogX,.42,dogPaws.reduce((s,p)=>s+p[2],0)/4],dogVisible=true,door=smooth((t-4.15)/.55),sniff=smooth((t-5.85)/.85)*(1-smooth((t-7.35)/.7));
  const eyes=t<3?'smile':t<4.4?'up':t<5.7?'wow':'joy';const blink=Math.abs((t%2.7)-.63)<.065,headYaw=t<3?.18+Math.sin(t*1.5)*.08:t<4.55?.31:t<7.4?.24:-.07;
  const cam=i===0?{position:[x+.65,3.35,8.9-.25*t/3],target:[x+.47,1.35,.35],fov:47}:i===1?{position:[1.20,3.10,7.7],target:[.49,1.44,.35],fov:47}:{position:[1.35-.36*(t-4.6)/4.4,3.48,9.0-.42*(t-4.6)/4.4],target:[.78,1.40,.30],fov:47};
  return{t,i,root,yaw,foot,hips,shoulders,parcel,L,R,press,crouch,headYaw,eyes:blink?'blink':eyes,dogVisible,dogRoot,dogPaws,door,sniff,tail:Math.sin(t*12)*(.30+.65*dogVisible),cam};
 }
 return{duration,fps,beats,BUTTON,at};
})();
globalThis.STORY={title:'Uma entrega de surpresa',duration:NZ_TOON_PLAN.duration,fps:NZ_TOON_PLAN.fps,beats:NZ_TOON_PLAN.beats.map(b=>({...b,line:b.label,seconds:b.d,words:[]}))};
