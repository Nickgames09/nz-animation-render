(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60||JSON.stringify(RS.def.res)!=='[360,640]')throw Error("grid");
 const frames=[0,1,100,200,250,350,440,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_PS_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let prev=null,maxWheel=0,maxCargo=0,maxRoll=0,minClear=Infinity,minCom=Infinity,bridge=0,minSpeed=Infinity,minWidth=Infinity,bb=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<540;i++){
  const q=NZ_PS.qa(i/60);maxWheel=Math.max(maxWheel,...q.wheelContact);maxCargo=Math.max(maxCargo,...q.cargoGap);minClear=Math.min(minClear,q.bridgeClearance);minCom=Math.min(minCom,q.comSupport);minSpeed=Math.min(minSpeed,q.speed);
  if(q.wheels.some(w=>Math.abs(w.z)<=2.8))bridge++;
  if(prev){if(q.z>=prev.z)throw Error('non-progress');maxRoll=Math.max(maxRoll,Math.abs((q.angle-prev.angle)*.32-(q.z-prev.z)));}
  const b=q.bounds;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];minWidth=Math.min(minWidth,b[2]-b[0]);if(b[0]<25||b[2]>695||b[1]<240||b[3]>922)throw Error('crop '+i+' '+b);
  prev=q;
 }
 if(maxWheel>1e-8||maxCargo>1e-8||maxRoll>1e-8||minClear<.75||minCom<.66||bridge<150||minSpeed<1.6||prev.distance<20||minWidth<450)throw Error("physics/framing "+[maxWheel,maxCargo,maxRoll,minClear,minCom,bridge,minSpeed,prev.distance,minWidth]);
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,max_wheel_error:maxWheel,max_cargo_gap:maxCargo,max_roll_error:maxRoll,min_bridge_clearance:minClear,min_com_support_margin:minCom,bridge_frames:bridge,min_speed:minSpeed,travel:prev.distance,min_cart_width:minWidth,screen_bounds:bb,source_raster:[360,640]};
})()