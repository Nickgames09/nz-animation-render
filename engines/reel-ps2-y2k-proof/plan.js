/* Fictional chrome toy disc-handling kiosk; all coordinates in animation space. */
globalThis.NZ_Y2K_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Transportar'},{t:3,d:3,label:'Encaixar'},{t:6,d:3,label:'Concluir'}],floor=860,wheelR=34,wheelY=826,discR=76,discY=620,railY=696,x0=145,dockStart=310,dockX=550;
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=p=>{p=clamp(p);return p*p*(3-2*p);};
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),cartX=x0+(dockStart-x0)*smooth(t/3)-78*smooth((t-6.35)/2.65),rail=smooth((t-3.05)/.57)*(1-smooth((t-6.10)/.60)),railLeft=457-92*rail,transfer=smooth((t-3.73)/2.07),discX=transfer>0?dockStart+(dockX-dockStart)*transfer:cartX,discAngle=transfer>0?(discX-dockStart)/discR+Math.max(0,t-5.8)*4.2*smooth((t-5.8)/.25):0,docked=transfer===1,wheelAngle=(cartX-x0)/wheelR,progress=docked?smooth((t-5.8)/2.12):0;return{t,cartX,rail,railLeft,discX,discAngle,transfer,docked,wheelAngle,progress};}
 return{duration,fps,beats,floor,wheelR,wheelY,discR,discY,railY,x0,dockStart,dockX,at};
})();
globalThis.STORY={title:'DISC.EXE',duration:NZ_Y2K_PLAN.duration,fps:NZ_Y2K_PLAN.fps,beats:NZ_Y2K_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};