/* Original neutral pixel-science geometry calibration; no science/medical claim or prior model. */
(()=>{
 const T=THREE,N=540,FPS=60,D=9,PAD=.43,R=2.16;
 const ring=(a,r)=>[Math.cos(a)*r,Math.sin(a)*r];
 const configs={
  'duas-formas':[{x:-1.23,z:.10,w:1.15,d:.98,h:.91,shape:'prism',color:'#d46e4c'},{x:1.23,z:-.10,w:1.14,d:1.14,h:.72,shape:'round',color:'#59b5b5'}],
  'tres-formas':[{x:ring(.15,1.30)[0],z:ring(.15,1.30)[1],w:1.02,d:.90,h:.67,shape:'prism',color:'#b875ce'},{x:ring(.15+2*Math.PI/3,1.30)[0],z:ring(.15+2*Math.PI/3,1.30)[1],w:1.05,d:1.05,h:.80,shape:'round',color:'#d6a84e'},{x:ring(.15+4*Math.PI/3,1.30)[0],z:ring(.15+4*Math.PI/3,1.30)[1],w:.94,d:.98,h:.75,shape:'prism',color:'#659dbb'}]
 };
 const fail=s=>{throw Error(s)},v=(...x)=>new T.Vector3(...x);
 function compile(q){if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==60||q.duration!==9||!Object.hasOwn(configs,q.profile))fail('schema');return {profile:q.profile,markers:configs[q.profile],frames:N,fps:FPS,duration:D};}
 function state(p,f){if(!Number.isSafeInteger(f)||f<0||f>=N)fail('frame');const t=f/FPS,u=f/(N-1),turn=.18+.0255*f;
  return {f,t,turn,cam:{pos:[.28-.45*u,11.45+.35*u,7.95-.45*u],target:[0,.47,0],fov:41}};
 }
 function build(p){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(41,720/1280,.08,100),mat=c=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide,flatShading:true});
  const base=R3.cyl(2.18,2.23,.22,64,mat('#45586d'),0,.11,0);scene.add(base);
  const table=new T.Group();scene.add(table);
  const plate=R3.cyl(R,R,.21,64,mat('#8ba8b0'),0,.325,0);table.add(plate);
  // Fixed radial datum, flush to physical plate, rotates with it (not a HUD).
  const datum=R3.rbox(.15,.044,.30,.012,mat('#f0cb6f'),0,.41,1.94);table.add(datum);
  const markers=p.markers.map(q=>{const g=new T.Group();g.position.set(q.x,PAD,q.z);table.add(g);
   if(q.shape==='round'){
    g.add(R3.cyl(q.w/2,q.w/2,q.h,24,mat(q.color),0,q.h/2,0));
    g.add(R3.cyl(q.w*.34,q.w*.34,.075,24,mat('#e4e5cf'),0,q.h+.0375,0));
   }else{
    g.add(R3.rbox(q.w,q.h,q.d,.045,mat(q.color),0,q.h/2,0));
    g.add(R3.rbox(q.w*.72,.075,q.d*.68,.025,mat('#e4e5cf'),0,q.h+.0375,0));
   }
   return g;
  });
  scene.add(new T.HemisphereLight('#dfeaf2','#40576a',1.25));const sun=new T.DirectionalLight('#f4e4ca',2.25);sun.position.set(-8,14,11);scene.add(sun);const rim=new T.DirectionalLight('#b9dbed',.65);rim.position.set(8,5,-8);scene.add(rim);
  return {scene,camera,table,plate,base,datum,markers};
 }
 function apply(p,g,f){const q=state(p,f);g.table.rotation.y=q.turn;g.camera.position.set(...q.cam.pos);g.camera.lookAt(...q.cam.target);g.camera.updateMatrixWorld();g.scene.updateMatrixWorld(true);return q;}
 const box=m=>new T.Box3().setFromObject(m,true),corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
 function project(v,c){const q=v.clone().project(c),z=-v.clone().applyMatrix4(c.matrixWorldInverse).z;return[(q.x+1)*360,(1-q.y)*640,z,q.z]}
 function check(p,g){
  let history=[],prev=null,motions=[],maxSupportError=0,minGap=Infinity,minRadialGap=Infinity,minCrop=Infinity,minDepth=Infinity,occludedFrames=0,maxTurnStep=0,maxCamStep=0,minMotion30=Infinity,minActorHeight=Infinity,rayContacts=0;
  const ray=new T.Raycaster(),sig=q=>JSON.stringify([q,g.table.matrixWorld.elements,g.markers.map(m=>m.matrixWorld.elements),g.camera.matrixWorld.elements]);
  const centers=[];
  for(let f=0;f<N;f++){const q=apply(p,g,f),bs=g.markers.map(box),radii=[],currentCenters=[],floor=box(g.plate);let movement=0;
   if(Math.abs(floor.min.y-box(g.base).max.y)>1e-5)fail('turntable detached');
   for(let i=0;i<bs.length;i++){
    const m=g.markers[i],b=bs[i],err=Math.abs(b.min.y-floor.max.y);maxSupportError=Math.max(maxSupportError,err);if(err>1e-5)fail('support');
    const center=m.getWorldPosition(v());ray.set(center.clone().add(v(0,.2,0)),v(0,-1,0));const h=ray.intersectObject(g.plate,false)[0];if(!h||Math.abs(h.distance-.2)>1e-5)fail('actual plate ray');rayContacts++;
    let maxr=0;for(const ch of m.children){const a=ch.geometry.attributes.position;for(let j=0;j<a.count;j++){const point=g.table.worldToLocal(ch.localToWorld(v(a.getX(j),a.getY(j),a.getZ(j))));const local=g.table.worldToLocal(center.clone()),r=Math.hypot(point.x-local.x,point.z-local.z);maxr=Math.max(maxr,r);const radial=Math.hypot(point.x,point.z);minRadialGap=Math.min(minRadialGap,R-.004-radial);if(R-.004-radial<.07)fail('plate radius');}}
    radii.push(maxr);const sample=b.getCenter(v());currentCenters.push(sample.clone());
    const occluders=g.markers.filter((_,j)=>j!==i);for(const a of [sample,...corners(b)]){const d=a.clone().sub(g.camera.position),l=d.length();ray.set(g.camera.position,d.normalize());const hit=ray.intersectObjects(occluders,true)[0];if(hit&&hit.distance<l-1e-5){occludedFrames++;fail('occlusion '+f+' '+i);}}
    const pp=corners(b).map(a=>project(a,g.camera)),ys=pp.map(a=>a[1]);minActorHeight=Math.min(minActorHeight,Math.max(...ys)-Math.min(...ys));
    if(prev){const a=project(sample,g.camera),before=project(centers[i],g.camera);movement+=Math.hypot(a[0]-before[0],a[1]-before[1]);}
   }
   centers.length=0;centers.push(...currentCenters);
   for(let i=0;i<bs.length;i++)for(let j=i+1;j<bs.length;j++){const A=g.markers[i].getWorldPosition(v()),B=g.markers[j].getWorldPosition(v()),gap=Math.hypot(A.x-B.x,A.z-B.z)-radii[i]-radii[j];minGap=Math.min(minGap,gap);if(gap<.10)fail('physical footprint collision');}
   for(const m of [g.base,g.plate,...g.markers])for(const a of corners(box(m)).map(v=>project(v,g.camera))){minDepth=Math.min(minDepth,a[2]);minCrop=Math.min(minCrop,a[0]-28,692-a[0],a[1]-216,970-a[1]);if(a[0]<28||a[0]>692||a[1]<216||a[1]>970||a[2]<=0||Math.abs(a[3])>1)fail('crop '+f+' '+a);}
   if(prev){const dt=q.turn-prev.turn;maxTurnStep=Math.max(maxTurnStep,dt);if(dt<=0||dt>=.03)fail('rotation');maxCamStep=Math.max(maxCamStep,g.camera.position.distanceTo(v(...prev.cam.pos)));if(maxCamStep>=.2)fail('camera step');}
   motions.push(movement);if(f>=30){const sum=motions.slice(f-29,f+1).reduce((a,b)=>a+b,0);minMotion30=Math.min(minMotion30,sum);if(sum<25)fail('weak physical rotation');}
   history.push(sig(q));prev=q;
  }
  for(let f=N-1;f>=0;f--)if(history[f]!==sig(apply(p,g,f)))fail('reverse');
  return {frames:N,reverse:N,markers:p.markers.length,rayContacts,maxSupportError,minGap,minRadialGap,minCrop,minDepth,occludedFrames,maxTurnStep,maxCamStep,minMotion30,minActorHeight};
 }
 globalThis.NZ_PIXEL3D_LIB={compile,state,build,apply,check};
})();
