(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==8||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 let minGap=Infinity,minShaft=Infinity,contact=0,lims=[Infinity,Infinity,-Infinity,-Infinity],firstMark=null;
 for(let i=0;i<480;i++){
  const q=NZ_HERO_STAMP.qa(i/60);
  if(q.gap<-.000001||q.shaftLength<=0||q.slide>0&&q.height<.95||q.markVisible!==q.mark)throw Error("contact/mark mismatch "+i);
  minGap=Math.min(minGap,q.gap);minShaft=Math.min(minShaft,q.shaftLength);
  if(q.gap<1e-8)contact++;if(q.mark&&firstMark===null)firstMark=i;
  for(const b of q.bounds){lims=[Math.min(lims[0],b[0]),Math.min(lims[1],b[1]),Math.max(lims[2],b[2]),Math.max(lims[3],b[3])];if(b[0]<18||b[2]>702||b[1]<210||b[3]>1000)throw Error("geometry crop "+i+" "+b);}
 }
 if(contact<8||firstMark!==237)throw Error("contact event");
 const frames=[0,1,80,236,237,350,478,479],first=new Map();
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(const f of frames)first.set(f,await cap(f));
 const unique=new Set(first.values()).size;if(unique!==frames.length)throw Error("repeated seek");
 for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("seek not deterministic");
 return {poses:480,fps:60,unique_seeks:unique,deterministic:true,min_gap:minGap,min_shaft:minShaft,contact_frames:contact,first_mark_frame:firstMark,screen_bounds:lims};
})()