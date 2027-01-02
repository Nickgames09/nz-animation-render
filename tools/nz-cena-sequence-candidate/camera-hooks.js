// Native pose, prop and camera gates, one unchanged physical timeline through three named segments with smooth transitions.
const angle={'geral-frente':0,'obliquo-esq':-10,'obliquo-dir':10};
const d=18.122,propDeskBox=new THREE.Box3().setFromObject(propDesk),propTargetBox=new THREE.Box3().setFromObject(propTarget),propBox=propDeskBox.clone().union(propTargetBox);
const area=q=>Math.max(0,q[2]-q[0])*Math.max(0,q[3]-q[1]);
const inter=(a,b)=>[Math.max(a[0],b[0]),Math.max(a[1],b[1]),Math.min(a[2],b[2]),Math.min(a[3],b[3])];
const sep=(a,b)=>Math.max(a.min.x-b.max.x,b.min.x-a.max.x,a.min.y-b.max.y,b.min.y-a.max.y,a.min.z-b.max.z,b.min.z-a.max.z);
const inside=q=>q[0]>=-.98&&q[2]<=.98&&q[1]>=-.95&&q[3]<=.95;
// Exclude floor/contact surfaces and nongeometry; actual scene props/walls/counter must remain clear.
const obstacles=scenery.map(o=>new THREE.Box3().setFromObject(o)).filter(b=>!b.isEmpty()&&b.max.y>.10);
let obstacleProps=Infinity;
for(const b of obstacles)obstacleProps=Math.min(obstacleProps,sep(propBox,b));
if(obstacleProps<.08)throw Error('prop intersects native scenery '+obstacleProps);
function cameraCandidate(name,scale){
 const rad=angle[name]*Math.PI/180;return [Math.sin(rad)*d*scale,5.5,Math.cos(rad)*d*scale,0,3.05,0];
}
function interpolated(shots,f){
 const shot=shots[Math.floor(Math.min(239,Math.max(0,f))/80)];
 for(let i=1;i<3;i++){
  const b=shots[i],a=shots[i-1],lo=b.inicio-20,hi=b.inicio+20;
  if(f>=lo&&f<hi){const w=(f-lo)/(hi-lo),u=w*w*(3-2*w);return {...shot,transition:{from:a.camera,to:b.camera,u},xyz:a.cameraXYZ.map((x,k)=>x+(b.cameraXYZ[k]-x)*u)}}
 }
 return {...shot,transition:null,xyz:shot.cameraXYZ};
}
function layoutFor(){
 const states=[];
 for(let f=0;f<240;f++){poseCena(f/60,true);states.push(cast.map(a=>new THREE.Box3().setFromObject(a.K.root)))}
 const candidates=[];
 for(const gap of [2.35,2.65,2.95,3.25,3.55,3.85,4.15,4.45]){
  const shifted=states.map(state=>state.map((b,i)=>b.clone().translate(new THREE.Vector3(cast[i].lugar==='esquerda'?-gap:gap,0,0))));
  if(shifted.some(state=>state.some(b=>sep(propBox,b)<.08||obstacles.some(o=>sep(o,b)<.08))))continue;
  for(const scale of [1,1.08,1.16,1.24,1.28,1.32,1.36,1.40,1.48,1.56,1.64]){
   const shots=pedido.planos.map(q=>({...q,cameraXYZ:cameraCandidate(q.camera,scale),scale,maxOverlap:0,maxX:0,maxY:0,minHeight:Infinity,maxCover:0}));let ok=true;
   for(let f=0;f<240;f++){
    const cam=interpolated(shots,f);setCamera(cam.xyz);const q=shots[Math.floor(f/80)],pp=projectBox(propBox),target=projectBox(propTargetBox);
    if(!inside(pp)||!inside(target)){ok=false;break}
    const boxes=shifted[f].map(b=>projectBox(b));
    for(const b of boxes){q.maxX=Math.max(q.maxX,Math.abs(b[0]),Math.abs(b[2]));q.maxY=Math.max(q.maxY,Math.abs(b[1]),Math.abs(b[3]));q.minHeight=Math.min(q.minHeight,b[3]-b[1])}
    q.maxOverlap=Math.max(q.maxOverlap,overlapRatio(...boxes));q.maxCover=Math.max(q.maxCover,boxes.reduce((z,b)=>z+area(inter(target,b)),0)/area(target));
    if(q.maxOverlap>.025||q.maxX>.90||q.maxY>.88||q.minHeight<.45||q.maxCover>.50){ok=false;break}
   }
   if(ok)candidates.push({spacing:gap,shots,minHeight:Math.min(...shots.map(x=>x.minHeight)),transitionFrames:40})
  }
 }
 if(!candidates.length)throw Error('Nenhuma montagem 3 planos com transição passou QA original');
 candidates.sort((a,b)=>b.minHeight-a.minHeight||a.spacing-b.spacing);return {...candidates[0],frames:240}
}
const layoutProof=layoutFor();spacing=layoutProof.spacing;
function shotAt(t){const f=Math.min(239,Math.max(0,Math.floor(t*60+1e-6)));return layoutProof.shots.find(q=>q.inicio<=f&&f<q.fim)}
function cameraAt(t){const q=interpolated(layoutProof.shots,Math.max(0,Math.min(239,t*60)));setCamera(q.xyz);return q}
const front=layoutProof.shots.find(q=>q.camera==='geral-frente');setCamera(front.cameraXYZ);
const reference=camera.clone();reference.updateMatrixWorld(true);
function propsAt(){
 const screen=projectBox(propBox),targetScreen=projectBox(propTargetBox);let cover=0,minSeparation=Infinity,minObstacle=Infinity;
 for(const a of cast){
  const b=new THREE.Box3().setFromObject(a.K.root);minSeparation=Math.min(minSeparation,sep(propBox,b));
  cover+=area(inter(targetScreen,projectBox(b)));
  for(const obstacle of obstacles)minObstacle=Math.min(minObstacle,sep(b,obstacle));
 }
 return {minSeparation,cover:cover/area(targetScreen),deskSupport:propDeskBox.min.y,globeSupport:propTargetBox.min.y-propDeskBox.max.y,screen,targetScreen,minObstacle}
}
function propsGeometryGate(){
 if(Math.abs(propDeskBox.min.y)>.02||Math.abs(propTargetBox.min.y-propDeskBox.max.y)>.02)throw Error('prop support');
 let minSeparation=Infinity,maxCover=0,maxFoot=0,minObstacle=Infinity;const union=(a,b)=>a?[Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[2],b[2]),Math.max(a[3],b[3])]:b;let screen=null,targetScreen=null;
 for(let f=0;f<240;f++){
  const st=poseCena(f/60);cameraAt(f/60);const x=propsAt();const boxes=cast.map(a=>screenBox(a.K));if(overlapRatio(...boxes)>.025||boxes.some(b=>Math.max(Math.abs(b[0]),Math.abs(b[2]))>.90||Math.max(Math.abs(b[1]),Math.abs(b[3]))>.88||b[3]-b[1]<.45))throw Error('native transition actor layout frame '+f);
  if(x.minSeparation<.08||x.cover>.50||x.minObstacle<.08||!inside(x.screen)||!inside(x.targetScreen))throw Error('native scenery/prop/crop gate frame '+f+' '+JSON.stringify(x));
  for(const a of st.atores)maxFoot=Math.max(maxFoot,...a.feet.map(Math.abs));
  if(maxFoot>.025)throw Error('feet gate');
  minSeparation=Math.min(minSeparation,x.minSeparation);maxCover=Math.max(maxCover,x.cover);minObstacle=Math.min(minObstacle,x.minObstacle);screen=union(screen,x.screen);targetScreen=union(targetScreen,x.targetScreen)
 }
 return {frames:240,minSeparation,maxCover,maxFoot,deskSupport:propDeskBox.min.y,globeSupport:propTargetBox.min.y-propDeskBox.max.y,screen,targetScreen,minObstacle,obstacleProps}
}
const propsProof=propsGeometryGate();
function actingProbes(cam){
 return cast.map(a=>{const K=a.K,point=(o,v)=>o.localToWorld(new THREE.Vector3(...v)).project(cam).toArray(),world=(o,v)=>o.localToWorld(new THREE.Vector3(...v)).toArray();return {head:point(K.head,[0,0,.72]),left:point(K.elbowL,[0,-.66,0]),right:point(K.elbowR,[0,-.66,0]),feetL:world(K.kneeL,[0,-.95,.05]),feetR:world(K.kneeR,[0,-.95,.05]),worldHead:world(K.head,[0,0,.72]),worldLeft:world(K.elbowL,[0,-.66,0]),worldRight:world(K.elbowR,[0,-.66,0])}})
}
function seekCena(raw){
 const info=poseCena(raw),shot=cameraAt(info.t);
 stage.render();return {...info,boxes:cast.map(a=>screenBox(a.K)),layout:layoutProof,props:propsProof,propsFrame:propsAt(),threeRevision:THREE.REVISION,acting:actingProbes(reference),actingCamera:actingProbes(camera),camera_id:shot.camera,camera_inicio:shot.inicio,camera_fim:shot.fim,camera_transition:shot.transition,camera_xyz:shot.xyz};
}
