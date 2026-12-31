/* Generic illustrative garden chart with fictional stage values, not a data source. */
globalThis.NZ_DATA_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Primeiros canteiros'},{t:3,d:3,label:'Ampliação'},{t:6,d:3,label:'Quatro etapas'}],values=[2,4,6,8],xs=[-2.10,-.70,.70,2.10],baseY=.18,h=.38,starts=[-.3,1.1,2.72,4.90],clamp=x=>Math.max(0,Math.min(1,x)),smooth=p=>{p=clamp(p);return p*p*(3-2*p);};
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),blocks=values.map((n,i)=>Array.from({length:n},(_,j)=>{const time=starts[i]+j*.34,p=smooth((t-time)/.29),y=baseY+(j+.5)*h+(1-p)*1.1;return{p,y,visible:t>time};})),counts=blocks.map(a=>a.filter(b=>b.p>=1).length),az=-.40+.85*t/9,d=15.0-.45*Math.sin(t*.43),cam={pos:[Math.sin(az)*d,5.5+.25*Math.sin(t*.68),Math.cos(az)*d],target:[0,1.50,0],fov:39};return{t,blocks,counts,cam,az};}
 return{duration,fps,beats,values,xs,baseY,h,starts,at};
})();
globalThis.STORY={title:'Horta em quatro etapas',duration:NZ_DATA_PLAN.duration,fps:NZ_DATA_PLAN.fps,beats:NZ_DATA_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};