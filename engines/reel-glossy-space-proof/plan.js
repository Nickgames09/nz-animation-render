/* NZ original fictional space illustration, not a real spacecraft design or ephemeris. */
globalThis.NZ_GLOSSY_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:2.45,label:'Satélite de fantasia'},{t:2.45,d:2.80,label:'Painéis se abrem'},{t:5.25,d:3.75,label:'Órbita ilustrativa'}];
 const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,p)=>a+(b-a)*p,smooth=p=>{p=clamp(p);return p*p*(3-2*p)},center=[-.28,-1.88,-.70],radius=4.45,tilt=.32,planetR=2.43;
 function orbital(a){return[center[0]+radius*Math.cos(a),center[1]+radius*Math.sin(a)*Math.cos(tilt),center[2]+radius*Math.sin(a)*Math.sin(tilt)];}
 function at(raw){const t=Math.max(0,Math.min(duration-.0001,raw)),i=t<2.45?0:t<5.25?1:2;
  const a=1.70-.57*t/9,pos=orbital(a),open=smooth((t-1.9)/2.62),reveal=smooth((t-4.40)/1.77);
  const yaw=.20-.30*t/9,roll=.10*Math.sin(t*.75),pitch=.045*Math.cos(t*.83);
  const target=[lerp(pos[0],.15,reveal),lerp(pos[1]+.10,.12,reveal),lerp(pos[2],-.02,reveal)];
  const distance=lerp(11.7-1.08*smooth(t/2.45),19.0,reveal)+.20*Math.sin(t*.8),az=lerp(.19,-.20,t/9);
  const cam={position:[target[0]+distance*Math.sin(az),target[1]+lerp(.78,.25,t/9),target[2]+distance*Math.cos(az)],target,fov:43};
  return{t,i,a,pos,open,reveal,yaw,roll,pitch,cam,wing:[-Math.PI/2*(1-open),Math.PI/2*(1-open)],planetSpin:.14*t,reveal};
 }
 function panelPoint(q,s,x,y,z){const th=q.wing[s===-1?0:1],u=s*x,dx=s*.66+u*Math.cos(th)+z*Math.sin(th),dz=-u*Math.sin(th)+z*Math.cos(th);return [dx,y,dz];}
 return{duration,fps,beats,center,radius,tilt,planetR,at,orbital,panelPoint};
})();
globalThis.STORY={title:'Lúmina — uma órbita de fantasia',duration:NZ_GLOSSY_PLAN.duration,fps:NZ_GLOSSY_PLAN.fps,beats:NZ_GLOSSY_PLAN.beats.map(b=>({...b,line:b.label,seconds:b.d,words:[]}))};
