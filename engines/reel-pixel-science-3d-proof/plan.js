/* Fictional decorative crystal growth illustration. Not a physical simulation. */
globalThis.NZ_PSC_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Nucleo'},{t:3,d:3,label:'Formas'},{t:6,d:3,label:'Revelacao'}],clamp=x=>Math.max(0,Math.min(1,x)),smooth=q=>{q=clamp(q);return q*q*(3-2*q);};
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),main=.12+.88*smooth(t/3.5),side=smooth((t-2.2)/3.4),extra=smooth((t-4.8)/2.7),progress=Math.min(1,(main+side+extra)/3),turn=t*.94,cameraDist=9.2-.55*Math.sin(t*.31),cam={position:[0,4.1+.3*Math.sin(t*.7),cameraDist],target:[0,1.54+.12*main,0],fov:41};return{t,main,side,extra,progress,turn,cam};}
 return{duration,fps,beats,at};
})();
globalThis.STORY={title:'Cristal de fantasia',duration:NZ_PSC_PLAN.duration,fps:NZ_PSC_PLAN.fps,beats:NZ_PSC_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};