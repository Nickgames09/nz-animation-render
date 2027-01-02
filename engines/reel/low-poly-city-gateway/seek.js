(async()=>{
 const m=window.SHOWCASE;
 if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error('grid');
 const frames=[0,1,120,240,360,461,462,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_CITY_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error('prewarm');
 const physical=NZ_CITY.check();
 if(physical.frames!==540||physical.reverse!==540||physical.occludedFrames!==0)throw Error('native physical gate');
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error('duplicate seeks');for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error('exact reverse seek '+round+' '+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,physical};
})()
