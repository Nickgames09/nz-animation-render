/* Original neutral sectional guide and decorative sliding collars; no pressure, no measurement claim. */
(()=>{
 const T=THREE,N=540,FPS=60,D=9,TAU=Math.PI*2,OPEN=Math.PI/3,INNER=.43,OUTER=1.10,CASE_IN=1.31,CASE_OUT=1.44,H=2.92;
 const presets={
  'anel-unico':[{h:1.08,a:-2.25,b:2.25,color:'#d98a3c'}],
  'anel-duplo':[{h:.82,a:-2.34,b:-.14,color:'#db7540'},{h:.76,a:.10,b:2.30,color:'#328d9e'}]
 };
 const fail=x=>{throw Error(x)},smooth=v=>v*v*(3-2*v);
 function compile(q){if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==60||q.duration!==9||!Object.hasOwn(presets,q.profile))fail('schema');return {profile:q.profile,collars:presets[q.profile],frames:N,fps:FPS,duration:D};}
 function state(p,f){if(!Number.isSafeInteger(f)||f<0||f>=N)fail('frame');const u=f/(N-1),v=.85*u+.15*smooth(u),t=f/FPS,az=-.065+.13*u,dist=15.9-.28*Math.sin(Math.PI*u);
  return {f,t,collars:p.collars.map(a=>({y:a.a+(a.b-a.a)*v,h:a.h})),cam:{pos:[Math.sin(az)*dist,.28-.34*u,Math.cos(az)*dist],target:[0,0,0],fov:39}};
 }
 // Exact generic native lathe helper taken from the historical technical renderer.
 function lathe(pts,mat,phi=0,len=TAU,n=56){return R3.mesh(new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n,phi,len),mat);}
 function section(ri,ro,h,mat,edgeMat){const g=new T.Group(),lo=-h/2,hi=h/2;
  const body=lathe([[ri,lo],[ro,lo],[ro,hi],[ri,hi],[ri,lo]],mat,OPEN,TAU-2*OPEN,64);g.add(body);
  for(const phi of [OPEN,TAU-OPEN]){const xyz=(r,y)=>[Math.sin(phi)*r,y,Math.cos(phi)*r];const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute([...xyz(ri,lo),...xyz(ro,lo),...xyz(ro,hi),...xyz(ri,lo),...xyz(ro,hi),...xyz(ri,hi)],3));geo.computeVertexNormals();g.add(R3.mesh(geo,edgeMat));}
  return g;
 }
 function build(p){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,720/1280,.08,100);
  const mat=(color,o={})=>new T.MeshStandardMaterial({color,roughness:.57,metalness:.16,side:T.DoubleSide,...o});
  const shell=section(CASE_IN,CASE_OUT,2*H,mat('#65798b'),mat('#b9c9ca'));scene.add(shell);
  const shaft=R3.cyl(INNER,INNER,2*H,96,mat('#8ca4af'),0,0,0);scene.add(shaft);
  const ends=[];for(const sign of [-1,1]){const m=R3.cyl(CASE_OUT+.06,CASE_OUT+.06,.15,96,mat('#566b79'),0,sign*(H+.075),0);scene.add(m);ends.push(m);}
  const collars=p.collars.map(q=>{const g=section(INNER,OUTER,q.h,mat(q.color,{metalness:.08}),mat('#edc88e'));scene.add(g);return g;});
  scene.add(new T.HemisphereLight('#ffffff','#98b1bf',2.15));R3.sun(scene,{color:'#fff5df',power:2.7,pos:[-9,12,11],size:8,map:1024});
  return {scene,camera,shell,shaft,ends,collars};
 }
 function apply(p,g,f){const q=state(p,f);g.collars.forEach((m,i)=>m.position.y=q.collars[i].y);g.camera.position.set(...q.cam.pos);g.camera.lookAt(...q.cam.target);g.camera.updateMatrixWorld();g.scene.updateMatrixWorld(true);return q;}
 const v=(...x)=>new T.Vector3(...x),box=m=>new T.Box3().setFromObject(m),corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
 const project=(p,c)=>{const d=p.clone().applyMatrix4(c.matrixWorldInverse),q=p.clone().project(c);return[(q.x+1)*360,(1-q.y)*640,-d.z,q.z]};
 function check(p,g){
  let history=[],prev,motions=[],maxContactError=0,minCaseClearance=Infinity,minPairGap=Infinity,minEndGap=Infinity,minDepth=Infinity,minCrop=Infinity,maxStep=0,maxCamStep=0,minPhysicalMotion30=Infinity,minVisibleHeight=Infinity,occludedFrames=0,raySamples=0;
  const ray=new T.Raycaster(),sig=q=>JSON.stringify([q,g.camera.matrixWorld.elements,g.collars.map(c=>c.matrixWorld.elements)]);
  const angles=[Math.PI/2,Math.PI/2+.5*Math.PI/48,2*Math.PI/3,Math.PI,Math.PI+.5*Math.PI/48,4*Math.PI/3,3*Math.PI/2];
  for(let f=0;f<N;f++){const q=apply(p,g,f),bounds=g.collars.map(box);let mov=0;
   for(let i=0;i<g.collars.length;i++){const c=g.collars[i],s=q.collars[i],b=bounds[i];if(Math.abs((b.max.y-b.min.y)-s.h)>1e-5)fail('collar geometry');
    minEndGap=Math.min(minEndGap,b.min.y+H,H-b.max.y);if(minEndGap<.08)fail('end collision');
    // Actual faceted shaft and inner lathe mesh ray distances agree at both vertices and half-angles.
    for(const phi of angles){const origin=v(0,s.y,0),dir=v(Math.sin(phi),0,Math.cos(phi));ray.set(origin,dir);
     const sh=ray.intersectObject(g.shaft,true),co=ray.intersectObject(c,true),ca=ray.intersectObject(g.shell,true);
     if(!sh.length||co.length<2||ca.length<2)fail('section ray missing');
     const e=Math.abs(co[0].distance-sh[0].distance),gap=ca[0].distance-co.at(-1).distance;maxContactError=Math.max(maxContactError,e);minCaseClearance=Math.min(minCaseClearance,gap);raySamples++;
     if(e>1e-5||gap<.10)fail('guide contact or casing clearance '+e+' '+gap);}
    // Actual cut-edge landmarks on either collar half must have a clear ray through the opening.
    for(const phi of [OPEN,TAU-OPEN]){const target=v(Math.sin(phi)*.82,s.y,Math.cos(phi)*.82),dir=target.clone().sub(g.camera.position),d=dir.length();ray.set(g.camera.position,dir.normalize());const hit=ray.intersectObjects([g.shell,g.shaft,...g.ends,...g.collars.filter((_,j)=>j!==i)],true)[0];if(hit&&hit.distance<d-1e-5){occludedFrames++;fail('cut-edge occlusion '+f+' '+i);}}
    const pp=corners(b).map(v=>project(v,g.camera)),ys=pp.map(a=>a[1]);minVisibleHeight=Math.min(minVisibleHeight,Math.max(...ys)-Math.min(...ys));
    if(prev){const dy=s.y-prev.collars[i].y;if(dy< -1e-8||dy>.06)fail('slide step');maxStep=Math.max(maxStep,dy);
     const a=project(v(0,s.y,OUTER),g.camera),before=project(v(0,s.y-dy,OUTER),g.camera);mov+=Math.hypot(a[0]-before[0],a[1]-before[1]);}
   }
   for(let i=1;i<bounds.length;i++){const gap=bounds[i].min.y-bounds[i-1].max.y;minPairGap=Math.min(minPairGap,gap);if(gap<.15)fail('collars collide');}
   for(const m of [g.shell,g.shaft,...g.ends,...g.collars])for(const a of corners(box(m)).map(x=>project(x,g.camera))){minDepth=Math.min(minDepth,a[2]);minCrop=Math.min(minCrop,a[0]-16,704-a[0],a[1]-175,1045-a[1]);if(a[0]<16||a[0]>704||a[1]<175||a[1]>1045||a[2]<=0||Math.abs(a[3])>1)fail('crop '+f+' '+a);}
   if(prev){maxCamStep=Math.max(maxCamStep,g.camera.position.distanceTo(v(...prev.cam.pos)));if(maxCamStep>=.2)fail('camera step');}
   motions.push(mov);if(f>=30){const sum=motions.slice(f-29,f+1).reduce((a,b)=>a+b,0);minPhysicalMotion30=Math.min(minPhysicalMotion30,sum);if(sum<15)fail('weak physical motion');}
   history.push(sig(q));prev=q;
  }
  for(let f=N-1;f>=0;f--)if(history[f]!==sig(apply(p,g,f)))fail('reverse');
  return {frames:N,reverse:N,raySamples,maxContactError,minCaseClearance,minPairGap:Number.isFinite(minPairGap)?minPairGap:0,minEndGap,minDepth,minCrop,maxStep,maxCamStep,minPhysicalMotion30,minVisibleHeight,occludedFrames,collars:p.collars.length};
 }
 globalThis.NZ_SECTION_LIB={compile,state,build,apply,check};
})();
