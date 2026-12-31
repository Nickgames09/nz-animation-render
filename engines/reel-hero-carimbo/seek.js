(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==8||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const expected=[0,1,80,236,237,350,478,479,479,478,350,237,236,80,1,0],warm=window.NZ_HERO_PREWARM;
 if(!warm||warm.count!==16||warm.fps!==60||JSON.stringify(warm.order)!==JSON.stringify(expected))throw Error("prewarm not completed before native seek");
 let minGap=Infinity,minShaft=Infinity,contact=0,lims=[Infinity,Infinity,-Infinity,-Infinity],firstMark=null;
 for(let i=0;i<480;i++){
  const q=NZ_HERO_STAMP.qa(i/60);
  if(q.gap<-.000001||q.shaftLength<=0||q.slide>0&&q.height<.95||q.markVisible!==q.mark)throw Error("contact/mark mismatch "+i);
  minGap=Math.min(minGap,q.gap);minShaft=Math.min(minShaft,q.shaftLength);
  if(q.gap<1e-8)contact++;if(q.mark&&firstMark===null)firstMark=i;
  for(const b of q.bounds){lims=[Math.min(lims[0],b[0]),Math.min(lims[1],b[1]),Math.max(lims[2],b[2]),Math.max(lims[3],b[3])];if(b[0]<18||b[2]>702||b[1]<210||b[3]>1000)throw Error("geometry crop "+i+" "+b);}
 }
 if(contact<8||firstMark!==237)throw Error("contact event");
 const frames=[0,1,80,236,237,350,478,479];
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 let unique=0,rounds=0;
 for(let round=0;round<2;round++){
  const first=new Map();
  for(let i=0;i<480;i++)NZ_HERO_STAMP.qa(i/60);
  for(const f of frames)first.set(f,await cap(f));
  unique=new Set(first.values()).size;if(unique!==frames.length)throw Error("repeated seek");
  for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("seek not deterministic after prewarm, round "+round+", frame "+f);
  rounds++;
 }
 return {poses:480,fps:60,unique_seeks:unique,deterministic:true,exact_rounds:rounds,warmup_frames:warm.count,min_gap:minGap,min_shaft:minShaft,contact_frames:contact,first_mark_frame:firstMark,screen_bounds:lims};
})()