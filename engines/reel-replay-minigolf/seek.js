(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,120,240,360,374,411,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_REPLAY_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 const cupBeat=globalThis.STORY.beats.find(b=>b.id==="copo");
 const cupTime=cupBeat.words[0].start;
 const cupFrame=Math.round(cupTime*m.fps);
 if(!Number.isFinite(cupTime)||Math.abs(cupTime*m.fps-cupFrame)>1e-8)throw Error("off-grid caption");
 const cut=globalThis.STORY.beats.slice(0,2).reduce((s,b)=>s+b.seconds,0);
 if(!(411/60<cut&&cut<412/60))throw Error("caption boundary rounds into the next pose");
 let minFit=Infinity,minGhost=Infinity,firstDone=null,fall=0,prev=Infinity,bb=[Infinity,Infinity,-Infinity,-Infinity],minWidth=Infinity;
 for(let i=0;i<540;i++){
  const q=NZ_REPLAY.qa(i/60);if(q.z>prev+1e-9)throw Error("reversed");
  if(q.done!==(i>=cupFrame))throw Error("caption and scoreboard disagree at "+i);
  prev=q.z;if(q.cupFit!==null){fall++;minFit=Math.min(minFit,q.cupFit);}
  minGhost=Math.min(minGhost,q.minGhostGap);
  if(q.done&&firstDone===null)firstDone=i;
  const b=q.box;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];minWidth=Math.min(minWidth,b[2]-b[0]);if(b[0]<24||b[2]>696||b[1]<240||b[3]>960)throw Error("crop "+i+" "+b);
 }
 if(minFit<.07||minGhost<.15||firstDone!==412||fall<150||minWidth<100)throw Error("contact/framing "+[minFit,minGhost,firstDone,fall,minWidth]);
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,min_cup_fit:minFit,min_ghost_gap:minGhost,first_landed_frame:firstDone,fall_frames:fall,min_ball_width:minWidth,screen_bounds:bb};
})()