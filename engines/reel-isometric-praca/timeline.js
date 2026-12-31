(function(g){
  const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},grow=(t,a,b)=>smooth((t-a)/(b-a));
  const FPS=60,DURATION=9,FRAME_COUNT=540;
  // The bus accelerates, cruises and brakes with a continuous speed. No artificial screen motion.
  const BUS_START=4.95,BUS_STOP=7.75,ACCEL=.64,BRAKE=.65,DIST=5.70,PEAK=DIST/(BUS_STOP-BUS_START-(ACCEL+BRAKE)/2);
  const radius=.145,roadZ=.012;
  function busMotion(t){
    const u=Math.max(0,t-BUS_START),T=BUS_STOP-BUS_START,b=T-BRAKE;let d,v;
    if(u<ACCEL){const q=u/ACCEL;d=PEAK*ACCEL*(q*q*q-.5*q*q*q*q);v=PEAK*smooth(q);}
    else if(u<b){d=PEAK*(u-ACCEL/2);v=PEAK;}
    else if(u<T){const q=(u-b)/BRAKE;d=PEAK*(b-ACCEL/2)+PEAK*BRAKE*(q-q*q*q+.5*q*q*q*q);v=PEAK*(1-smooth(q));}
    else {d=DIST;v=0;}
    const door=grow(t,BUS_STOP+.12,BUS_STOP+.74);
    return {x:-4.42+d,y:2.82,z:roadZ,distance:d,speed:v,radius,wheelZ:roadZ+radius,wheelAngle:-d/radius,door,brake:u>=b&&u<T?1:0};
  }
  // Contact positions are computed in WORLD before projection. Alternating stance anchors are fixed; swing interpolates to next anchor.
  const stride=.38,stance=.60,pathZ=.11;
  function walker(t,x0,y,start,end,cycles,signal=false){
    const d=cycles*stride*grow(t,start,end),p=d/stride,x=x0+d;
    const feet=[-1,1].map((side,i)=>{
      const offset=i*.5,k=p+offset,n=Math.floor(k+1e-9),q=k-n;
      const anchor=x0+(n-offset)*stride+.095;
      if(q<=stance+1e-9)return {x:anchor,y:y+.063*side,z:pathZ,contact:true};
      const u=clamp((q-stance)/(1-stance));
      return {x:anchor+stride*smooth(u),y:y+.063*side,z:pathZ+.09*Math.sin(Math.PI*u),contact:false};
    });
    const step=Math.sin(Math.PI*2*p),bob=.020*(1-Math.cos(Math.PI*4*p));
    const arm=signal?1.65*grow(t,6.15,6.55)*(1-grow(t,6.91,7.55)):0;
    const armNear=arm-.35*step,armFar=.35*step;
    return {x,y,z:pathZ,feet,bob,arm,armNear,armFar,pose:[...feet.flatMap(f=>[f.x-x,f.y-y,f.z-pathZ]),bob,armNear,armFar]};
  }
  const truckAt=t=>3.03-7.23*grow(t,-.35,3.6);
  function stateAt(t){t=clamp(t/DURATION)*DURATION;const vehicle=busMotion(t),passenger=walker(t,.02,2.06,5.55,8.15,5,true),gardener=walker(t,-2.92,1.94,4.3,8.5,3);
    return {t,truck:truckAt(t),path:grow(t,.22,1.62),lawn:grow(t,.95,2.13),fountain:grow(t,2.2,3.45),trees:grow(t,2.65,4.55),benches:grow(t,3.2,4.15),bus:vehicle.x,vehicle,passenger,gardener,walk:grow(t,7.4,8.98),ripple:t*1.2};}
  function traceFrame(t,s=stateAt(t)){
    const actors={truck:{root:[s.truck,0,3.80],world_box:[s.truck,0,3.80,s.truck+1.45,.80,4.42]}};
    const v=s.vehicle;
    if(t>=BUS_START-1e-9)actors.bus={root:[v.x,v.z,v.y],pose:[v.wheelAngle,v.door],
      anchors:{wheelL:[v.x+.24,v.wheelZ-v.radius,v.y+.895],wheelR:[v.x+1.36,v.wheelZ-v.radius,v.y+.895]},on_ground:['wheelL','wheelR'],world_box:[v.x,v.z,v.y,v.x+1.8,v.z+.95,v.y+.895]};
    for(const [name,p] of [['passenger',s.passenger],['gardener',s.gardener]])if(t>=4.3-1e-9){
      const anchors={},on_ground=[];
      p.feet.forEach((f,i)=>{anchors['foot'+i]=[f.x,f.z,f.y];if(f.contact)on_ground.push('foot'+i);});
      actors[name]={root:[p.x,p.z,p.y],pose:p.pose,anchors,on_ground,world_box:[p.x-.20,p.z,p.y-.18,p.x+.20,p.z+.67+p.bob,p.y+.18]};
    }
    return {frame:Math.round(t*FPS),t,shot:'bairro',camera:[360,640,38],actors};
  }
  const api={FPS,DURATION,FRAME_COUNT,stateAt,traceFrame,grow,BUS_START,BUS_STOP,ACCEL,BRAKE,PEAK};
  if(typeof module!=='undefined')module.exports=api;else g.NZISO=api;
})(globalThis);
