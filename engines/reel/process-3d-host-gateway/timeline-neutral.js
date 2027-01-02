// Neutral test data only: staged gauge blocks seat before clamp and rotation.
// Trapezoidal velocity with continuous acceleration/deceleration to exact stops.
function travel(q){q=clamp(q);const r=.14;if(q<=0)return 0;if(q>=1)return 1;if(q<r)return q*q/(2*r*(1-r));if(q>1-r)return 1-(1-q)*(1-q)/(2*r*(1-r));return (q-r/2)/(1-r);}
function state(t){
 if(!Number.isFinite(t)||t<0||t>=9)throw Error('time outside calibration');
 const offsets=[0,1,2,3].map(i=>CFG.offset*(1-travel((t-CFG.start-CFG.order.indexOf(i)*CFG.stagger)/CFG.dock)));
 const alignEnd=CFG.capEnd-.18,xEnd=CFG.capStart+(alignEnd-CFG.capStart)*.64,yStart=CFG.capStart+(alignEnd-CFG.capStart)*.58;
 const capX=-1.15*(1-travel((t-CFG.capStart)/(xEnd-CFG.capStart))),capY=1.35*(1-travel((t-yStart)/(alignEnd-yStart)));
 const capZ=t>=CFG.capEnd?.195:t>=alignEnd?mix(.42,.195,travel((t-alignEnd)/(CFG.capEnd-alignEnd))):mix(1.38,.42,travel((t-CFG.capStart)/(alignEnd-CFG.capStart)));
 const u=Math.max(0,t-CFG.spin),D=CFG.ramp,w=CFG.w,q=clamp(u/D),angle=u<D?w*D*(q*q*q-.5*q*q*q*q):w*(u-D*.5);
 const point=.5+.42*Math.sin(t*2.4),a=[.20,.50],b=[mix(.43,.84,point),mix(.18,.91,point)],arm=ik(a,b,.42,.41,-1);
 // Deliberate eased camera push toward the clamp/rotation handoff, followed by a slower return.
 // The original path is exact before 4.42s and from 7.0s onward.
 const orbitU=clamp((t-4.8)/2),yaw=.018+.044*Math.min(t,4.8)+.044*(orbitU+Math.sin(Math.PI*orbitU)/Math.PI),radius=24-.9*travel(Math.min(t/4.8,1))-.75*travel((t-4.42)/.86)+.75*travel((t-5.3)/1.7);
 return {t,offsets,capX,capY,capZ,angle,arm,headTilt:.36*Math.sin(t*1.8),cameraX:radius*Math.sin(yaw),cameraZ:radius*Math.cos(yaw),step:t<CFG.capStart?1:t<CFG.spin?2:3};
}
