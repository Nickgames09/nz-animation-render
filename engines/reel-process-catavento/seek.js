(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,95,199,291,300,420,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_PROCESS_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let maxRadius=0,minGap=Infinity,firstFullyDocked=null,firstCap=null,firstSpin=null,overlap=0,allBounds=[Infinity,Infinity,-Infinity,-Infinity],prev=null;
 for(let i=0;i<540;i++){
  const q=NZ_PROCESS.qa(i/60);
  maxRadius=Math.max(maxRadius,q.modelRadius);minGap=Math.min(minGap,q.capGap);
  if(q.hostOverlap)overlap++;
  for(const b of [q.glassBox,q.modelBox,q.hostBox]){allBounds=[Math.min(allBounds[0],b[0]),Math.min(allBounds[1],b[1]),Math.max(allBounds[2],b[2]),Math.max(allBounds[3],b[3])];if(b[0]<14||b[2]>706||b[1]<265||b[3]>1035)throw Error("crop "+i+" "+b);}
  if(q.offsets.every(v=>v===0)&&firstFullyDocked===null)firstFullyDocked=i;
  if(Math.abs(q.capGap)<1e-9&&firstCap===null)firstCap=i;
  if(q.angle>1e-8){if(firstSpin===null)firstSpin=i;if(q.offsets.some(v=>v>1e-9)||q.capGap>1e-9)throw Error("spin before mounted");}
  if(prev&&q.angle<prev.angle-1e-9)throw Error("rotor reversal");prev=q;
  if(Math.abs(Math.hypot(q.arm.e[0]-q.arm.a[0],q.arm.e[1]-q.arm.a[1])-.42)>1e-8||Math.abs(Math.hypot(q.arm.b[0]-q.arm.e[0],q.arm.b[1]-q.arm.e[1])-.41)>1e-8)throw Error("host stretch");
 }
 if(overlap||maxRadius>=3.05||minGap<-.000001||firstCap===null||firstSpin===null||firstFullyDocked>=firstCap||firstCap>=firstSpin)throw Error("assembly/occlusion gate");
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,max_model_radius:maxRadius,glass_radius:3.05,min_cap_gap:minGap,first_docked:firstFullyDocked,first_cap:firstCap,first_spin:firstSpin,host_overlap:overlap,screen_bounds:allBounds,final_angle:prev.angle};
})()