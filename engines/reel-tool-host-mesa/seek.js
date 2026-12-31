(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,70,175,250,355,430,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_TOOL_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let prev=null,gripped=0,supported=0,minKnee=180,minCOM=Infinity,maxGrip=0,maxFK=0,maxFoot=0,maxSupport=0,minCard=Infinity,minCaption=Infinity,motion=[0,0,0],bb=[Infinity,Infinity,-Infinity,-Infinity],cam=null,cameraErr=0;
 for(let i=0;i<540;i++){
  const r=NZ_TOOL.qa(i/60),q=r.q;if(!cam)cam=r.camera;cameraErr=Math.max(cameraErr,...r.camera.map((v,j)=>Math.abs(v-cam[j])));
  minKnee=Math.min(minKnee,...q.legs.map(l=>l.angle));minCOM=Math.min(minCOM,q.comMargin);maxFK=Math.max(maxFK,r.handFK);
  if(q.attached){gripped++;maxGrip=Math.max(maxGrip,r.handGap);}else{supported++;maxSupport=Math.max(maxSupport,r.supportGap);}
  if(prev){maxFoot=Math.max(maxFoot,...q.feet.map((f,j)=>Math.hypot(f.x-prev.q.feet[j].x,f.y-prev.q.feet[j].y)));if(q.index===prev.q.index)motion[q.index]+=Math.hypot(q.object.gx-prev.q.object.gx,q.object.gy-prev.q.object.gy)+20*Math.abs(q.object.rot-prev.q.object.rot);}
  const b=r.bounds;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];if(b[0]<20||b[2]>700||b[1]<700||b[3]>1050)throw Error('crop '+i+' '+b);
  minCard=Math.min(minCard,r.cardClearance);minCaption=Math.min(minCaption,r.captionClearance);prev=r;
 }
 if(gripped<330||supported<150||minKnee<135||minCOM<12||maxGrip>1e-8||maxFK>1e-8||maxFoot>1e-8||maxSupport>1e-8||minCard<12||minCaption<50||motion.some(x=>x<=145)||cameraErr!==0)throw Error("physical/framing "+[gripped,supported,minKnee,minCOM,maxGrip,maxFK,maxFoot,maxSupport,minCard,minCaption,motion,cameraErr]);
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,gripped_frames:gripped,supported_frames:supported,min_knee_deg:minKnee,min_com_margin:minCOM,max_grip_gap:maxGrip,max_fk_error:maxFK,max_foot_drift:maxFoot,max_tray_support_gap:maxSupport,min_card_clearance:minCard,min_caption_clearance:minCaption,object_motion_by_card:motion,camera_error:cameraErr,screen_bounds:bb};
})()