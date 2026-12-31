(async()=>{
 const m=window.SHOWCASE;if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60)throw Error("grid");
 const frames=[0,1,130,180,240,300,430,539],order=[...frames,...[...frames].reverse()],warm=window.NZ_LIQUID_PREWARM;
 if(!warm||warm.count!==16||JSON.stringify(warm.order)!==JSON.stringify(order))throw Error("prewarm");
 let prev=null,camref=null,maxCam=0,maxUniform=0,maxVolErr=0,minVol=Infinity,maxVol=0,minR=Infinity,maxR=0,maxStep=0,travel=[0,0,0,0,0,0,0,0,0],contacts=[],bb=[Infinity,Infinity,-Infinity,-Infinity],minWidth=Infinity;
 for(let i=0;i<540;i++){
  const q=NZ_LIQUID.qa(i/60);if(q.source[0]!==360||q.source[1]!==640||q.f!==i)throw Error("source grid");if(!camref)camref=q.camera;
  maxCam=Math.max(maxCam,...q.camera.map((v,j)=>Math.abs(v-camref[j])));maxUniform=Math.max(maxUniform,q.uniformErr);maxVolErr=Math.max(maxVolErr,Math.abs(q.auditVolume-q.base)/q.base);minVol=Math.min(minVol,q.auditVolume);maxVol=Math.max(maxVol,q.auditVolume);minR=Math.min(minR,q.r);maxR=Math.max(maxR,q.r);
  if(prev){const d=q.blobs.reduce((s,b,j)=>s+Math.hypot(b.x-prev.blobs[j].x,b.y-prev.blobs[j].y,b.z-prev.blobs[j].z),0);maxStep=Math.max(maxStep,d);travel[Math.min(8,Math.floor(i/60))]+=d;}
  if([0,180,300,539].includes(i))contacts.push(q.components);
  const b=q.bounds;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];minWidth=Math.min(minWidth,b[2]-b[0]);if(b[0]<=-3.35||b[2]>=3.35||b[1]<=-3.6||b[3]>=4.15)throw Error("world crop "+i+" "+b);
  prev=q;
 }
 if(maxCam!==0||maxUniform>1e-8||maxVolErr>=.03||maxStep>=.25||travel.some(d=>d<=.35)||minR<=.55||maxR>=1.10||minWidth<=3||contacts[0]!==5||contacts[1]!==1||contacts[2]!==1||contacts[3]<4)throw Error("world/contact/volume "+[maxCam,maxUniform,maxVolErr,maxStep,travel,contacts]);
 const canvas=document.querySelector(m.canvas),cap=async f=>{await window.renderAt(f/60);return canvas.toDataURL('image/png')};
 for(let round=0;round<2;round++){const first=new Map();for(const f of frames)first.set(f,await cap(f));if(new Set(first.values()).size!==8)throw Error("duplicate seeks");for(const f of [...frames].reverse())if(await cap(f)!==first.get(f))throw Error("exact reverse seek "+round+" "+f);}
 return {poses:540,fps:60,unique_seeks:8,deterministic:true,exact_rounds:2,warmup_frames:16,camera_error:maxCam,uniform_error:maxUniform,max_audit_volume_error:maxVolErr,audit_volume_range:[minVol,maxVol],radius_range:[minR,maxR],max_world_step:maxStep,world_travel_per_second:travel,contact_components:contacts,world_bounds:bb,min_shape_width:minWidth,source_raster:[360,640],volume_model:"coarse SDF order-statistic plus independent fine-grid estimate; not CFD"};
})()