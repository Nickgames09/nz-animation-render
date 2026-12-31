(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,120,216,280,365,420,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_STICK_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let prev=null,camRef=null,maxDrift=0,planted=0,minIdle=180,minSupport=180,minSwing=180,com=0,hipStep=0,hand=0,water=0,impact=0,maxHit=0,bb=[Infinity,Infinity,-Infinity,-Infinity],cameraError=0,dual=0,maxSecondGap=0,winStart=null,winEnd=null,winMinDrops=Infinity;
 for(let i=0;i<540;i++){
  const r=NZ_STICK.qa(i/60),q=r.q;if(!camRef)camRef=r.camWorld;cameraError=Math.max(cameraError,...r.camWorld.map((v,j)=>Math.abs(v-camRef[j])));
  const support=q.feet.filter(f=>!f.swing);if(!support.length)throw Error('no support');com=Math.max(com,Math.min(...support.map(f=>Math.abs(q.x-f.x))));
  for(let j=0;j<2;j++){
   const f=q.feet[j],w=r.worldFeet[j],ang=q.legs[j].angle;if(!Number.isFinite(ang)||w[1]<.035-1e-9)throw Error('physical state');
   if(i>=216&&i<420)minIdle=Math.min(minIdle,ang);else if(!f.swing)minSupport=Math.min(minSupport,ang);else minSwing=Math.min(minSwing,ang);
   if(prev&&!f.swing&&!prev.q.feet[j].swing){planted++;maxDrift=Math.max(maxDrift,Math.hypot(w[0]-prev.worldFeet[j][0],w[2]-prev.worldFeet[j][2]));}
  }
  if(prev)hipStep=Math.max(hipStep,Math.abs(q.hipY-prev.q.hipY));hand=Math.max(hand,r.handGap);maxHit=Math.max(maxHit,r.maxHitError);water+=q.drops.length;impact+=q.impacts.length;
  if(r.secondGap!==null){dual++;maxSecondGap=Math.max(maxSecondGap,r.secondGap);}if(i>=305&&i<=350){if(!winStart)winStart=q;winEnd=q;winMinDrops=Math.min(winMinDrops,q.drops.length);}
  if(q.drops.some(d=>d.y<.36-1e-9))throw Error('below soil');
  const b=r.bounds;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];if(b[0]<25||b[2]>695||b[1]<240||b[3]>960)throw Error('crop '+i+' '+b);
  prev=r;
 }
 if(maxDrift>1e-8||planted<735||minIdle<145||minSupport<125||minSwing<95||com>=.40||hipStep>=.025||hand>1e-8||water<180||impact<50||maxHit>=.22||cameraError>0||dual<95||maxSecondGap>1e-8||winMinDrops<7||Math.abs(winEnd.shoulder.x-winStart.shoulder.x)<=.13||Math.abs(winEnd.can.tilt-winStart.can.tilt)<=.20)throw Error("physical/framing "+[maxDrift,planted,minIdle,minSupport,minSwing,com,hipStep,hand,water,impact,maxHit,cameraError,dual,maxSecondGap,winMinDrops,winEnd.shoulder.x-winStart.shoulder.x,winEnd.can.tilt-winStart.can.tilt]);
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,max_foot_drift:maxDrift,planted_pairs:planted,min_idle_knee:minIdle,min_support_knee:minSupport,min_swing_knee:minSwing,max_com_to_support:com,max_hip_step:hipStep,max_hand_gap:hand,drop_pose_count:water,impact_pose_count:impact,max_water_hit_error:maxHit,camera_matrix_error:cameraError,dual_grip_frames:dual,max_second_hand_gap:maxSecondGap,window_min_drops:winMinDrops,window_shoulder_travel:Math.abs(winEnd.shoulder.x-winStart.shoulder.x),window_tilt_delta:Math.abs(winEnd.can.tilt-winStart.can.tilt),screen_bounds:bb};
})()