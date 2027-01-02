/* Original neutral Miniature Room calibration; no previous room, props or story. */
(()=>{
 const T=THREE,N=600,FPS=60,D=10,W=720,H=1280,FLOOR=.24;
 const profiles={
  prismas:[{x:-2.32,w:1.44,d:1.35,h:1.35,from:0,to:589,start:2.18,end:-2.12,shape:'box',color:'#2b7590'},{x:0,w:1.36,d:1.46,h:1.53,from:6,to:594,start:2.22,end:-1.92,shape:'box',color:'#b56342'},{x:2.32,w:1.42,d:1.28,h:1.62,from:12,to:599,start:2.20,end:-2.13,shape:'box',color:'#6558a5'}],
  cilindros:[{x:-2.33,w:1.42,d:1.42,h:1.82,from:6,to:589,start:2.12,end:-2.17,shape:'cyl',color:'#527f66'},{x:0,w:1.28,d:1.28,h:1.24,from:0,to:599,start:2.28,end:-2.19,shape:'cyl',color:'#ad7c38'},{x:2.33,w:1.48,d:1.48,h:1.74,from:12,to:594,start:2.18,end:-2.10,shape:'cyl',color:'#4d739d'}]
 };
 const fail=s=>{throw Error(s)},clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
 function compile(q){if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==60||q.duration!==10||!Object.hasOwn(profiles,q.profile))fail('schema');return {profile:q.profile,props:profiles[q.profile],frames:N,fps:FPS,duration:D};}
 function state(p,f){if(!Number.isSafeInteger(f)||f<0||f>=N)fail('frame');const t=f/FPS;
 const states=p.props.map((s,i)=>{const v=clamp((f-s.from)/(s.to-s.from)),r=.8*v+.2*smooth(v);return {i,x:s.start+(s.end-s.start)*r,y:FLOOR,z:s.x,settled:v===1};});
 return {f,t,states,cam:{pos:[.82+.24*Math.sin(t*.38),18.4+.2*Math.sin(t*.33),10.4-.25*t/10],target:[0,1.05,.14-.16*t/10],fov:43}};
 }
 function build(p){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(43,W/H,.08,100),M={};
  const mat=c=>M[c]||=(new T.MeshStandardMaterial({color:c,roughness:.73}));
  const add=(g,w,h,d,c,x,y,z,r=0)=>{const m=r?R3.rbox(w,h,d,r,mat(c),x,y,z):R3.box(w,h,d,mat(c),x,y,z);g.add(m);return m};
  const shell=[],floor=add(scene,6.15,.24,7.7,'#b5c0c5',0,.12,0,.035);
  shell.push(add(scene,6.15,2.16,.12,'#c9d9dd',0,FLOOR+1.08,-3.78,.018));
  shell.push(add(scene,.12,1.10,3.4,'#d0dad7',-3.00,FLOOR+.55,-2.04,.018));
  // Stationary flush calibration marks, top at floor; no obstruction to sliding modules.
  for(const x of [-2.75,-.9,.9,2.75]){const m=add(scene,.025,.002,7.18,'#96a9ad',x,FLOOR-.001,0);m.material.polygonOffset=true;m.material.polygonOffsetFactor=-1;m.material.polygonOffsetUnits=-1;}
  const modules=[],feet=[];
  p.props.forEach((q,i)=>{
   const g=new T.Group();scene.add(g);modules.push(g);
   if(q.shape==='box'){
    const foot=add(g,q.w,.20,q.d,'#53656d',0,.10,0,.03);feet.push(foot);
    add(g,q.w*.85,q.h-.26,q.d*.85,q.color,0,.20+(q.h-.26)/2,0,.055);
    add(g,q.w*.76,.06,q.d*.76,'#e2e8e7',0,q.h-.03,0,.02);
   }else{
    const foot=R3.cyl(q.w/2,q.w/2,.20,40,mat('#53656d'),0,.10,0);g.add(foot);feet.push(foot);
    g.add(R3.cyl(q.w*.37,q.w*.42,q.h-.26,40,mat(q.color),0,.20+(q.h-.26)/2,0));
    g.add(R3.cyl(q.w*.36,q.w*.36,.06,40,mat('#e2e8e7'),0,q.h-.03,0));
   }
  });
  scene.add(new T.HemisphereLight('#ffffff','#788b9d',1.7));R3.sun(scene,{color:'#fff2da',power:3.1,pos:[-10,18,12],size:12,map:1024,soft:4,bias:-.0005});
  return {scene,camera,floor,shell,modules,feet};
 }
 function apply(p,g,f){const q=state(p,f);g.modules.forEach((m,i)=>m.position.set(q.states[i].x,q.states[i].y,q.states[i].z));g.camera.position.set(...q.cam.pos);g.camera.lookAt(...q.cam.target);g.camera.updateMatrixWorld();g.scene.updateMatrixWorld(true);return q;}
 const box=m=>new T.Box3().setFromObject(m),v=(...x)=>new T.Vector3(...x),corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
 const proj=(p,cam)=>{const c=p.clone().applyMatrix4(cam.matrixWorldInverse),r=p.clone().project(cam);return[(r.x+1)*360,(1-r.y)*640,-c.z,r.z]};
 function check(p,g){
  let prev,history=[],maxFloorError=0,minGap=Infinity,occludedFrames=0,minDepth=Infinity,minCrop=Infinity,maxWorldStep=0,maxCamStep=0,minProjectedMotion30=Infinity,realMotion=[],minActorHeight=Infinity;
  const ray=new T.Raycaster(),sig=q=>JSON.stringify([q,g.modules.map(m=>m.matrixWorld.elements),g.camera.matrixWorld.elements]);
  for(let f=0;f<N;f++){
   let q=apply(p,g,f),boxes=g.modules.map(box),shell=g.shell.map(box),floor=box(g.floor),motion=0;
   for(let i=0;i<boxes.length;i++){const b=boxes[i],foot=box(g.feet[i]);const e=Math.abs(foot.min.y-floor.max.y);maxFloorError=Math.max(maxFloorError,e);if(e>1e-5)fail('floor contact');
    const rayOrigin=g.feet[i].getWorldPosition(v());ray.set(rayOrigin,v(0,-1,0));const hit=ray.intersectObject(g.floor,false)[0];if(!hit||Math.abs(hit.distance-(rayOrigin.y-foot.min.y))>1e-5)fail('actual floor ray');
    if(b.min.x<floor.min.x+.04||b.max.x>floor.max.x-.04||b.min.z<floor.min.z+.04||b.max.z>floor.max.z-.04)fail('shell boundary');
    for(const o of shell){if(o.intersectsBox(b))fail('wall collision');}
    let pp=corners(b).map(a=>proj(a,g.camera)),ys=pp.map(a=>a[1]);minActorHeight=Math.min(minActorHeight,Math.max(...ys)-Math.min(...ys));
    for(const a of pp){minDepth=Math.min(minDepth,a[2]);minCrop=Math.min(minCrop,a[0]-10,710-a[0],a[1]-40,1240-a[1]);if(a[0]<10||a[0]>710||a[1]<40||a[1]>1240||a[2]<=0||Math.abs(a[3])>1)fail('module crop '+f+' '+a);}
    const ob=[...g.shell,...g.modules.filter((_,j)=>j!==i)];let occ=false;
    for(const a of [b.getCenter(v()),...corners(b)]){const dir=a.clone().sub(g.camera.position),l=dir.length();ray.set(g.camera.position,dir.normalize());const hit=ray.intersectObjects(ob,true)[0];if(hit&&hit.distance<l-1e-5)occ=true;}
    if(occ){occludedFrames++;fail('external occlusion '+f+' '+i);}
    if(prev){const dz=prev.states[i].x-q.states[i].x;if(dz< -1e-7||dz>.08)fail('slide step');maxWorldStep=Math.max(maxWorldStep,dz);if(prev.states[i].settled&&Math.abs(dz)>1e-8)fail('settled drift');
     const center=b.getCenter(v()),a=proj(center.clone(),g.camera),old=proj(center.clone().add(v(dz,0,0)),g.camera);motion+=Math.hypot(a[0]-old[0],a[1]-old[1]);}
   }
   for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){const A=boxes[i],B=boxes[j],sep=Math.max(A.min.x-B.max.x,B.min.x-A.max.x,A.min.z-B.max.z,B.min.z-A.max.z);minGap=Math.min(minGap,sep);if(sep<.10||A.intersectsBox(B))fail('module collision');}
   // Preserve opening/final overall silhouette; stage itself isn't cropped to hiding props.
   if(f===0||f===N-1)for(const m of [g.floor,...g.shell])for(const a of corners(box(m)).map(a=>proj(a,g.camera)))if(a[0]<10||a[0]>710||a[1]<40||a[1]>1240)fail('room crop '+f+' '+a);
   if(prev){maxCamStep=Math.max(maxCamStep,g.camera.position.distanceTo(v(...prev.cam.pos)));if(maxCamStep>=.2)fail('camera speed');}
   realMotion.push(motion);if(f>=30){const sum=realMotion.slice(f-29,f+1).reduce((a,b)=>a+b,0);minProjectedMotion30=Math.min(minProjectedMotion30,sum);if(sum<6)fail('weak physical slide');}
   history.push(sig(q));prev=q;
  }
  if(prev.states.some(s=>!s.settled))fail('incomplete');for(let f=N-1;f>=0;f--)if(history[f]!==sig(apply(p,g,f)))fail('exact reverse');
  return {frames:N,reverse:N,maxFloorError,minGap,occludedFrames,minDepth,minCrop,maxWorldStep,maxCamStep,minProjectedMotion30,minActorHeight,minWorldTravel:Math.min(...p.props.map(q=>q.start-q.end)),settled:prev.states.length};
 }
 globalThis.NZ_ROOM_LIB={compile,state,build,apply,check};
})();
