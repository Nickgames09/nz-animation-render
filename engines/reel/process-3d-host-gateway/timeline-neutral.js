// Neutral test data only: staged gauge blocks seat before clamp and rotation.
function state(t){
 if(!Number.isFinite(t)||t<0||t>=9)throw Error('time outside calibration');
 const offsets=[0,1,2,3].map(i=>CFG.offset*(1-clamp(smooth((t-CFG.start-CFG.order.indexOf(i)*CFG.stagger)/CFG.dock))));
 const capZ=t>=CFG.capEnd?.195:mix(1.38,.195,clamp(smooth((t-CFG.capStart)/(CFG.capEnd-CFG.capStart))));
 const u=Math.max(0,t-CFG.spin),D=CFG.ramp,w=CFG.w,q=clamp(u/D),angle=u<D?w*D*(q*q*q-.5*q*q*q*q):w*(u-D*.5);
 const point=.5+.35*Math.sin(t*1.67),a=[.20,.50],b=[mix(.48,.78,point),mix(.28,.90,point)],arm=ik(a,b,.42,.41,-1);
 return {t,offsets,capZ,angle,arm,headTilt:.09*Math.sin(t*2.1),cameraX:.7*Math.sin(t*.50),cameraZ:24-1.2*t/9,step:t<CFG.capStart?1:t<CFG.spin?2:3};
}
