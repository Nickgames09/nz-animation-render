/* NZ design study: original fictional analog desk clock. Animated showcase, not a real-time clock. */
globalThis.NZ_PRODUCT_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Forma'},{t:3,d:3,label:'Acabamento'},{t:6,d:3,label:'Detalhes'}];
 const at=raw=>{const t=Math.max(0,Math.min(8.99999,raw)),az=-.82+1.57*t/9,d=10.0-.38*Math.sin(Math.PI*t/9)+.14*t/9,target=[0,1.63,0],cam={position:[Math.sin(az)*d,2.6+.35*Math.cos(t*2*Math.PI/9),Math.cos(az)*d],target,fov:40};
 return {t,az,cam,sec:.6+t*1.7,min:-.75+t*.12,hour:.89+t*.012,light:t*.65};};
 return {duration,fps,beats,at};
})();
globalThis.STORY={title:'Tempo Áureo',duration:NZ_PRODUCT_PLAN.duration,fps:NZ_PRODUCT_PLAN.fps,beats:NZ_PRODUCT_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};