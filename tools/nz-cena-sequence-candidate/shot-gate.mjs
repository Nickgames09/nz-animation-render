// Same projected 10px/30f & max5px/step per real camera; physical continuity across hard cuts.
const keys=['head','left','right'],world=['worldHead','worldLeft','worldRight'],px=(a,b)=>Math.hypot((a[0]-b[0])*360,(a[1]-b[1])*640),dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])),vec=v=>Array.isArray(v)&&v.length===3&&v.every(Number.isFinite);
const allowed=new Set(['geral-frente','obliquo-esq','obliquo-dir']);
export function checkShots(rows){
 if(!Array.isArray(rows)||rows.length!==240)throw Error('shot count mismatch');
 const seen=new Set(),shots=[];let maxWorldStep=0,maxCameraStep=0,maxProjectionStep=0;const layout=rows[0]?.layout;
 if(layout?.transitionFrames!==40||!Array.isArray(layout.shots)||layout.shots.length!==3||layout.shots.some((q,i)=>!Array.isArray(q.cameraXYZ)||q.cameraXYZ.length!==6||!q.cameraXYZ.every(Number.isFinite)||q.inicio!==80*i||q.fim!==80*(i+1))||layout.shots.some((q,i)=>i>0&&dist(q.cameraXYZ,layout.shots[i-1].cameraXYZ)<1))throw Error('named camera layout invalid');
 for(let f=0;f<240;f++){
  const x=rows[f],i=Math.floor(f/80);
  if(Math.abs(x.t-f/60)>1e-6||x.camera_inicio!==i*80||x.camera_fim!==(i+1)*80||!allowed.has(x.camera_id)||x.camera_id!==rows[i*80].camera_id||!Number.isFinite(x.props?.obstacleProps)||!Number.isFinite(x.propsFrame?.minObstacle)||x.props.obstacleProps<.08||x.propsFrame.minObstacle<.08||!Array.isArray(x.actingCamera)||x.actingCamera.length!==2||x.actingCamera.some(a=>![...keys,...world].every(k=>vec(a[k]))))throw Error('native shot/obstacle evidence invalid frame '+f);
  if(f%80===0){if(seen.has(x.camera_id))throw Error('camera duplicate');seen.add(x.camera_id)}
  const expected=layout.shots[i];let xyz=expected.cameraXYZ,transition=null;
  for(let k=1;k<3;k++){const a=layout.shots[k-1],b=layout.shots[k],lo=b.inicio-20,hi=b.inicio+20;if(f>=lo&&f<hi){const w=(f-lo)/(hi-lo),u=w*w*(3-2*w);xyz=a.cameraXYZ.map((z,j)=>z+(b.cameraXYZ[j]-z)*u);transition={from:a.camera,to:b.camera,u}}}
  if(x.camera_id!==expected.camera||!Array.isArray(x.camera_xyz)||x.camera_xyz.length!==6||x.camera_xyz.some((v,j)=>!Number.isFinite(v)||Math.abs(v-xyz[j])>1e-6)||(!transition?x.camera_transition!==null:!x.camera_transition||x.camera_transition.from!==transition.from||x.camera_transition.to!==transition.to||Math.abs(x.camera_transition.u-transition.u)>1e-6))throw Error('camera jump/transition mismatch '+f);
  if(f){maxCameraStep=Math.max(maxCameraStep,dist(x.camera_xyz,rows[f-1].camera_xyz));
   for(let j=0;j<2;j++){for(const k of world)maxWorldStep=Math.max(maxWorldStep,dist(x.actingCamera[j][k],rows[f-1].actingCamera[j][k]));for(const k of keys)maxProjectionStep=Math.max(maxProjectionStep,px(x.actingCamera[j][k],rows[f-1].actingCamera[j][k]))}
  }
 }
 if(maxWorldStep>.10||maxCameraStep>.35||maxProjectionStep>5)throw Error('continuous camera/world movement failed '+JSON.stringify({maxWorldStep,maxCameraStep,maxProjectionStep}));
 for(let i=0;i<3;i++){
  const section=rows.slice(i*80,(i+1)*80);const actors=[];
  for(let j=0;j<2;j++){
   const a=section.map(x=>x.actingCamera[j]);let maxStep=0,minWindow=Infinity;
   for(let f=0;f<80;f++){
    if(f)for(const k of keys)maxStep=Math.max(maxStep,px(a[f][k],a[f-1][k]));
    if(f+30<=80){let d=0;for(let u=f;u<f+30;u++)for(let v=u+1;v<f+30;v++)for(const k of keys)d=Math.max(d,px(a[u][k],a[v][k]));minWindow=Math.min(minWindow,d)}
   }
   if(maxStep>5||minWindow<10)throw Error('actual shot acting failed '+section[0].camera_id+' actor '+j+' '+JSON.stringify({maxStep,minWindow}));
   actors.push({actor:j,maxStepPx:maxStep,minWindowDiameterPx:minWindow})
  }
  shots.push({camera:section[0].camera_id,inicio:i*80,fim:(i+1)*80,actors})
 }
 return {status:'CAMERA_GEOMETRY_QA_PASS_NOT_PIXELS',frames:240,shots,maxWorldStep,maxCameraStep,maxProjectionStep,transitionFrames:40,publication:false}
}
