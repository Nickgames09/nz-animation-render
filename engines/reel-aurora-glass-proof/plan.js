/* Stylized fictional fluid transfer illustration: normalized conserved display volume, not a real hydrodynamics simulation. */
globalThis.NZ_AURORA_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Origem'},{t:3,d:3,label:'Em fluxo'},{t:6,d:3,label:'Destino'}],total=.98,delay=.78,dt=.07,clamp=x=>Math.max(0,Math.min(1,x)),smooth=p=>{p=clamp(p);return p*p*(3-2*p);};
 const D=t=>.57*smooth((t-.36)/7.46);
 function path(u,lowerY){u=clamp(u);if(u<=.6){const v=u/.6;return[186+348*smooth(v),590+100*v];}const v=(u-.6)/.4,h=lowerY-690,k=(100/.6)*.4/h;return[534,690+h*(k*v+(1-k)*v*v)];}
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),depart=D(t),arrive=D(t-delay),upper=.80-depart,lower=.18+arrive,transit=depart-arrive,upperY=580-310*upper,lowerY=1030-310*lower,drops=[];
 for(let j=Math.max(0,Math.ceil((t-delay)/dt));j<=Math.floor(t/dt);j++){const ti=j*dt,u=(t-ti)/delay,mass=D(ti+dt/2)-D(ti-dt/2);if(mass>1e-8&&u>=0&&u<=1)drops.push({u,mass,pos:path(u,lowerY)});}
 return{t,depart,arrive,upper,lower,transit,upperY,lowerY,drops,progress:arrive/.57};}
 return{duration,fps,beats,total,delay,path,at};
})();
globalThis.STORY={title:'Aurora — fluxo de cor',duration:NZ_AURORA_PLAN.duration,fps:NZ_AURORA_PLAN.fps,beats:NZ_AURORA_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};