/* Original CRT illustration, fictional digital aquarium. */
globalThis.NZ_CRT_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Varredura'},{t:3,d:3,label:'Nado'},{t:6,d:3,label:'Encontro'}];
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),progress=t/9,x=260+245*progress,y=618-136*Math.sin(t*.73),r=117+9*Math.sin(t*.53),tail=Math.sin(t*7.5),scan=300+(t*151)%680,swim=Math.cos(t*.73);return{t,x,y,r,tail,scan,progress,swim};}
 return{duration,fps,beats,at};
})();
globalThis.STORY={title:'Peixe de dados',duration:NZ_CRT_PLAN.duration,fps:NZ_CRT_PLAN.fps,beats:NZ_CRT_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};