function measure(rows){if(!Array.isArray(rows)||rows.length!==540)throw Error('physical grid');
 let prev=null,gripped=0,supported=0,minKnee=180,minCOM=Infinity,maxGrip=0,maxFK=0,maxFoot=0,maxSupport=0,minCard=Infinity,minCaption=Infinity,motion=[0,0,0],bb=[Infinity,Infinity,-Infinity,-Infinity],cam=null,cameraErr=0;
 for(let i=0;i<540;i++){
  const r=rows[i],q=r.q;if(!cam)cam=r.camera;cameraErr=Math.max(cameraErr,...r.camera.map((v,j)=>Math.abs(v-cam[j])));
  minKnee=Math.min(minKnee,...q.legs.map(l=>l.angle));minCOM=Math.min(minCOM,q.comMargin);maxFK=Math.max(maxFK,r.handFK);
  if(q.attached){gripped++;maxGrip=Math.max(maxGrip,r.handGap);}else{supported++;maxSupport=Math.max(maxSupport,r.supportGap);}
  if(prev){maxFoot=Math.max(maxFoot,...q.feet.map((f,j)=>Math.hypot(f.x-prev.q.feet[j].x,f.y-prev.q.feet[j].y)));if(q.index===prev.q.index)motion[q.index]+=Math.hypot(q.object.gx-prev.q.object.gx,q.object.gy-prev.q.object.gy)+20*Math.abs(q.object.rot-prev.q.object.rot);}
  const b=r.bounds;bb=[Math.min(bb[0],b[0]),Math.min(bb[1],b[1]),Math.max(bb[2],b[2]),Math.max(bb[3],b[3])];if(b[0]<20||b[2]>700||b[1]<700||b[3]>1050)throw Error('crop '+i+' '+b);
  minCard=Math.min(minCard,r.cardClearance);minCaption=Math.min(minCaption,r.captionClearance);prev=r;
 }
 if(gripped<330||supported<150||minKnee<135||minCOM<12||maxGrip>1e-8||maxFK>1e-8||maxFoot>1e-8||maxSupport>1e-8||minCard<12||minCaption<50||motion.some(x=>x<=145)||cameraErr!==0)throw Error("physical/framing "+[gripped,supported,minKnee,minCOM,maxGrip,maxFK,maxFoot,maxSupport,minCard,minCaption,motion,cameraErr]);

 return {poses:540,gripped_frames:gripped,supported_frames:supported,min_knee_deg:minKnee,min_com_margin:minCOM,max_grip_gap:maxGrip,max_fk_error:maxFK,max_foot_drift:maxFoot,max_tray_support_gap:maxSupport,min_card_clearance:minCard,min_caption_clearance:minCaption,object_motion_by_card:motion,camera_error:cameraErr,screen_bounds:bb};
}
module.exports={measure};
