(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,120,198,278,318,390,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_ROB_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let maxDrift=0,maxGrip=0,planted=0,both=0,minGap=Infinity,maxLeg=0,maxArm=0,bb=[Infinity,Infinity,-Infinity,-Infinity],prev=null,minSteady=180,minSupport=180,minSwing=180,maxCOM=0,maxPelvisStep=0,minOpeningHeight=Infinity,cradle=0,maxCradleGap=0,minBodyClear=Infinity,minArmClear=Infinity,tailPx=0,tailMin=Infinity,tailFrames=0,tailCamera=0;
 for(let i=0;i<540;i++){
  const r=NZ_ROB.qa(i/60),q=r.q;
  if(q.both)both++;if(q.b.cradle){cradle++;maxCradleGap=Math.max(maxCradleGap,r.cradleGap);}if(!q.a.grip&&!q.b.grip)throw Error('unowned parcel');minBodyClear=Math.min(minBodyClear,r.bodyClear);minArmClear=Math.min(minArmClear,r.armClear);for(const g of r.gripGaps)maxGrip=Math.max(maxGrip,g);
  if(i>=500&&prev){const d=r.landmarks.reduce((s,v,j)=>s+Math.hypot(v[0]-prev.landmarks[j][0],v[1]-prev.landmarks[j][1]),0);tailPx+=d;tailMin=Math.min(tailMin,d);if(d>.4)tailFrames++;tailCamera=Math.max(tailCamera,...r.camera.map((v,j)=>Math.abs(v-prev.camera[j])));}
  for(const g of [r.ag,r.bg])if(g!==null)maxGrip=Math.max(maxGrip,g);
  for(const [actor,pose,pActor,pPose] of [[q.a,r.a,prev?.q.a,prev?.a],[q.b,r.b,prev?.q.b,prev?.b]]){
   maxLeg=Math.max(maxLeg,...pose.legs);maxArm=Math.max(maxArm,...pose.armDistances);const support=actor.feet.filter(f=>!f.swing);if(!support.length)throw Error('unsupported');maxCOM=Math.max(maxCOM,Math.min(...support.map(f=>Math.hypot(actor.x-f.x,actor.z-f.z))));if(pActor)maxPelvisStep=Math.max(maxPelvisStep,Math.abs(actor.y-pActor.y));
   for(let j=0;j<2;j++){const f=actor.feet[j],m=pose.feet[j],angle=pose.knees[j];if(actor===q.b||i>=192)minSteady=Math.min(minSteady,angle);else if(!f.swing)minSupport=Math.min(minSupport,angle);else minSwing=Math.min(minSwing,angle);if(m[1]<.12-1e-8)throw Error('floor penetration');if(pActor&&!f.swing&&!pActor.feet[j].swing){planted++;maxDrift=Math.max(maxDrift,Math.hypot(m[0]-pPose.feet[j][0],m[2]-pPose.feet[j][2]));}}
  }
  minGap=Math.min(minGap,r.bBB[0]-r.aBB[2]);if(i<90)minOpeningHeight=Math.min(minOpeningHeight,r.aBB[3]-r.aBB[1],r.bBB[3]-r.bBB[1]);
  for(const b of [r.aBB,r.bBB,r.boxBB,...r.armBoxes]){bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];if(b[0]<20||b[2]>700||b[1]<240||b[3]>980)throw Error('crop '+i+' '+b);}
  prev=r;
 }
 if(maxDrift>1e-8||maxGrip>1e-8||planted<1900||both!==40||minGap<60||maxLeg>.975||maxArm>1.05||minSteady<150||minSupport<132||minSwing<100||maxCOM>.68||maxPelvisStep>.025||minOpeningHeight<320||cradle<110||maxCradleGap>1e-8||minBodyClear<.04||minArmClear<.15||tailPx<180||tailMin<.4||tailFrames<35||tailCamera!==0)throw Error("contact/framing "+[maxDrift,maxGrip,planted,both,minGap,maxLeg,maxArm,minSteady,minSupport,minSwing,maxCOM,maxPelvisStep,minOpeningHeight,cradle,maxCradleGap,minBodyClear,minArmClear,tailPx,tailMin,tailFrames,tailCamera]);
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,max_foot_drift:maxDrift,max_grip_gap:maxGrip,planted_pairs:planted,dual_grip_frames:both,min_actor_projected_gap:minGap,max_leg_reach:maxLeg,max_arm_reach:maxArm,screen_bounds:bb,min_steady_knee_deg:minSteady,min_support_knee_deg:minSupport,min_swing_knee_deg:minSwing,max_com_to_support:maxCOM,max_pelvis_step:maxPelvisStep,min_opening_actor_height:minOpeningHeight,cradle_frames:cradle,max_cradle_gap:maxCradleGap,min_body_clearance:minBodyClear,min_arm_centerline_clearance:minArmClear,tail_world_projected_travel:tailPx,tail_min_landmark_step:tailMin,tail_active_frames:tailFrames,tail_camera_error:tailCamera};
})()