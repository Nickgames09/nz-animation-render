(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==8||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,48,160,302,303,400,479],order=[...frames,...[...frames].reverse()],warm=window.NZ_BILL_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let attached=0,maxHandGap=0,plantPairs=0,maxPlantDrift=0,prev=null,screen=[Infinity,Infinity,-Infinity,-Infinity],hatScreen=[Infinity,Infinity,-Infinity,-Infinity],overlap=0;
 for(let i=0;i<480;i++){
  const s=NZ_BILLBOARD.qa(i/60);
  if(s.frontOverlap)overlap+=s.frontOverlap;
  for(const [b,target] of [[s.heroBox,screen],[s.hatBox,hatScreen]]){target[0]=Math.min(target[0],b[0]);target[1]=Math.min(target[1],b[1]);target[2]=Math.max(target[2],b[2]);target[3]=Math.max(target[3],b[3]);if(b[0]<15||b[2]>705||b[1]<125||b[3]>1000)throw Error("crop "+i+" "+b);}
  for(const l of [...s.legs,...s.arms])if(Math.abs(Math.hypot(l.e[0]-l.a[0],l.e[1]-l.a[1])-l.L)>1e-8||Math.abs(Math.hypot(l.b[0]-l.e[0],l.b[1]-l.e[1])-l.M)>1e-8)throw Error("bone stretch");
  if(s.attached){attached++;maxHandGap=Math.max(maxHandGap,Math.hypot(s.hat.x-s.x-s.hands[1][0],s.hat.y-s.hands[1][1]-.13));}
  if(prev)for(let j=0;j<2;j++)if(s.blend===1&&prev.blend===1&&s.feet[j].stance&&prev.feet[j].stance){plantPairs++;maxPlantDrift=Math.max(maxPlantDrift,Math.abs(s.x+s.feet[j].x-prev.x-prev.feet[j].x));}
  prev=s;
 }
 const a=NZ_BILLBOARD.qa(0),b=NZ_BILLBOARD.qa(479/60),near=Math.abs(b.parallax[0]-a.parallax[0]),far=Math.abs(b.parallax[1]-a.parallax[1]);
 if(overlap||attached<60||maxHandGap>1e-8||plantPairs<100||maxPlantDrift>1e-8||near<=far*1.3)throw Error("contact/occlusion/parallax");
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate native seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek failed "+round+" "+f);}
 return {poses:480,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,attached_frames:attached,max_hand_gap:maxHandGap,planted_pairs:plantPairs,max_plant_drift:maxPlantDrift,front_overlap:overlap,hero_screen_bounds:screen,hat_screen_bounds:hatScreen,parallax_near_pixels:near,parallax_far_pixels:far,layers:a.layers};
})()