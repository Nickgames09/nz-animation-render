/* Original neutral low-poly inspection apparatus; no historical scene/route or labels. */
(()=>{
 const T=THREE,N=540,FPS=60,W=720,H=1280,TAU=Math.PI*2,EPS=1e-6;
 const defs={solo:{angle:0,elev:.20,supports:0,blockZ:-4.1,rows:5,scheme:['#7d9ba1','#c2a178','#7f89a3']},elevado:{angle:.095,elev:1.77,supports:6,blockZ:-5.0,rows:4,scheme:['#98a58c','#9c91ae','#b7a07e']}};
 function fail(s){throw Error(s)}
 function compile(q){if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==FPS||q.duration!==9||!Object.hasOwn(defs,q.profile))fail('schema');return Object.freeze({...defs[q.profile],profile:q.profile,frames:N,fps:FPS,duration:9});}
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 function state(p,f){if(!Number.isSafeInteger(f)||f<0||f>=N)fail('frame');const t=f/FPS,s=-5.6+11.2*(.8*t/9+.2*smooth(t/9)),a=p.angle,y=p.elev+s*Math.sin(a),x=s*Math.cos(a),roll=-(s+5.6)/.27;
  const yaw=.13*Math.sin(t*.41),cam={pos:[x+4.7+1.5*Math.sin(yaw),y+4.5+.20*Math.sin(t*.32),8.0+.35*Math.cos(t*.4)],target:[x+.50,y+.68,0]};
  return {f,t,s,x,y,roll,cam};}
 function build(p){
  const M={}; // Exact native Low Poly City Lambert material helper (MIT, pinned pack).
  const f = (c, o = {}) => (M[c + JSON.stringify(o)] ||= new T.MeshLambertMaterial({ color: c, flatShading: true, side: T.DoubleSide, ...o }));
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(40,W/H,.08,100),obstacles=[],tracks=[],supports=[];
  const add=(parent,w,h,d,c,x,y,z)=>{const m=R3.box(w,h,d,f(c),x,y,z);parent.add(m);return m;};
  const floor=add(scene,25,.22,18,'#c1c6ca',0,-.11,0);floor.castShadow=false;
  const track=new T.Group();track.position.y=p.elev;track.rotation.z=p.angle;scene.add(track);
  const deck=add(track,17.5,.20,2.4,'#667883',0,-.10,0);tracks.push(deck);
  for(const z of [-1.07,1.07])tracks.push(add(track,17.5,.035,.09,'#d4c9a8',0,.018,z));
  for(let i=0;i<p.supports;i++){const x=-7.6+15.2*i/(p.supports-1),worldX=x*Math.cos(p.angle),h=p.elev+worldX*Math.tan(p.angle)-.2/Math.cos(p.angle);
   const m=add(scene,.67,h,1.68,'#9aa2a6',worldX,h/2,0);
   // Upright shaft, top face sloped exactly to the underside of the deck.
   const a=m.geometry.attributes.position;for(let j=0;j<a.count;j++)if(a.getY(j)>0)a.setY(j,h/2+a.getX(j)*Math.tan(p.angle));
   a.needsUpdate=true;m.geometry.computeVertexNormals();m.geometry.computeBoundingBox();m.geometry.computeBoundingSphere();supports.push(m);}
  for(let i=0;i<p.rows;i++){
    const x=-8.5+i*17/(p.rows-1),h=2.1+(i%3)*.65,w=p.profile==='solo'?2.6:2.3,d=p.profile==='solo'?2.5:3.1;
    const building=add(scene,w,h,d,p.scheme[i%3],x,h/2,p.blockZ);obstacles.push(building);
    // Small separate rooftop block (not a historic asset).
    const top=add(scene,w*.64,.22,d*.62,'#b4bac0',x,h+.11,p.blockZ);obstacles.push(top);
  }
  // Near row intentionally low and offset; ray QA measures blocking of the apparatus.
  for(const x of [-7.9,0,7.9])obstacles.push(add(scene,1.5,.42,1.05,'#a8b1ad',x,.21,3.9));
  const cart=new T.Group();track.add(cart);
  const body=add(cart,1.73,.37,1.25,'#d2a24f',0,.45,0),upper=add(cart,.9,.40,1.02,'#91b4bb',.12,.82,0);
  const wheels=[];
  for(const x of [-.60,.60])for(const z of [-.62,.62]){
   const w=R3.cyl(.27,.27,.18,48,f('#3d4851'),x,.27,z);cart.add(w);
   // Visible geometric spoke ensures actual wheel spin, not a rotationally symmetric placeholder.
   const spoke=add(w,.32,.026,.05,'#c5cfd2',0,.102,0);spoke.rotation.y=.24;
   wheels.push(w);
  }
  scene.add(new T.HemisphereLight('#ffffff','#82949d',2.0));R3.sun(scene,{power:2.3,pos:[-7,15,10],size:16,map:1024});
  return {scene,camera,deck,tracks,track,cart,wheels,body,upper,obstacles,supports,floor};
 }
 function apply(p,g,f){const q=state(p,f);g.cart.position.x=q.s;for(const w of g.wheels){w.rotation.set(Math.PI/2,0,0);w.rotateY(q.roll);}
  g.camera.position.set(...q.cam.pos);g.camera.lookAt(...q.cam.target);g.camera.updateMatrixWorld();g.scene.updateMatrixWorld(true);return q;}
 const box=m=>new T.Box3().setFromObject(m),vec=(...a)=>new T.Vector3(...a);
 const corners=b=>{let a=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])a.push(vec(x,y,z));return a};
 function check(p,g){
  let maxContactError=0,maxTreadGap=0,maxRollError=0,minCorridor=Infinity,minCameraGap=Infinity,maxCameraStep=0,minDepth=Infinity,occludedFrames=0,history=[],prev=null,maxPixelStep=0,prevPix=null,minActorHeight=Infinity,minParallax30=Infinity,framesLandmarks=[],maxSupportError=0,maxSupportGroundError=0;
  const ray=new T.Raycaster(),normal=vec(-Math.sin(p.angle),Math.cos(p.angle),0);
  function signature(q){return JSON.stringify([q,g.cart.matrixWorld.elements,g.camera.matrixWorld.elements,g.wheels.map(w=>w.matrixWorld.elements)]);}
  for(let f=0;f<N;f++){
   const q=apply(p,g,f),cb=box(g.cart),center=g.cart.getWorldPosition(vec()).addScaledVector(normal,.55);
   for(const w of g.wheels){
    if(w.scale.toArray().some(x=>Math.abs(x-1)>EPS)||w.geometry.parameters.radiusTop!==.27||w.geometry.parameters.radiusBottom!==.27)fail('wheel geometry');
    const wp=w.getWorldPosition(vec()),local=g.track.worldToLocal(wp.clone());
    ray.set(wp,normal.clone().negate());const hit=ray.intersectObject(g.deck,false)[0];if(!hit)fail('deck missing');
    const e=Math.max(Math.abs(hit.distance-.27),Math.abs(local.y-.27));maxContactError=Math.max(maxContactError,e);if(e>EPS)fail('wheel contact '+e);
    const vertices=w.geometry.attributes.position;let tread=Infinity;
    for(let vi=0;vi<vertices.count;vi++){const v=g.track.worldToLocal(w.localToWorld(vec(vertices.getX(vi),vertices.getY(vi),vertices.getZ(vi))));tread=Math.min(tread,v.y);}
    if(tread< -EPS||tread>.0006)fail('actual mesh tread contact '+tread);maxTreadGap=Math.max(maxTreadGap,tread);
    const target=new T.Quaternion().setFromEuler(new T.Euler(Math.PI/2,0,0)).multiply(new T.Quaternion().setFromAxisAngle(vec(0,1,0),q.roll));
    // Rotation compares exact local quaternion, not merely scalar declared roll.
    const re=w.quaternion.angleTo(target);maxRollError=Math.max(maxRollError,re);if(re>EPS)fail('wheel rotation');
   }
   if(prev){const d=Math.abs((q.s-prev.s)+.27*(q.roll-prev.roll));if(d>EPS||q.s<prev.s-EPS)fail('rolling law');maxRollError=Math.max(maxRollError,d);maxCameraStep=Math.max(maxCameraStep,g.camera.position.distanceTo(vec(...prev.cam.pos)));if(maxCameraStep>=.2)fail('camera speed');}
   const trackLocal=g.track.worldToLocal(g.cart.getWorldPosition(vec()));if(Math.abs(trackLocal.z)>.01||Math.abs(trackLocal.x)>7.5)fail('track exit');
   // Native obstacles from mesh bounds; conservative cart AABB includes wheel mesh and spokes.
   for(const m of g.obstacles){const b=box(m);if(b.intersectsBox(cb))fail('collision');const sep=Math.max(b.min.x-cb.max.x,cb.min.x-b.max.x,b.min.z-cb.max.z,cb.min.z-b.max.z,b.min.y-cb.max.y,cb.min.y-b.max.y);minCorridor=Math.min(minCorridor,sep);if(sep<.25)fail('clearance');const gap=b.distanceToPoint(g.camera.position);minCameraGap=Math.min(minCameraGap,gap);if(gap<1)fail('camera obstacle');}
   const samples=[center,...corners(box(g.body)),...g.wheels.map(w=>w.getWorldPosition(vec()))];let occ=false;
   for(const v of samples){const direction=v.clone().sub(g.camera.position),dist=direction.length();ray.set(g.camera.position,direction.normalize());const hit=ray.intersectObjects(g.obstacles,true)[0];if(hit&&hit.distance<dist-1e-5)occ=true;}
   if(occ){occludedFrames++;fail('external occlusion '+f);}
   let ys=[];for(const v of corners(cb)){const a=v.clone().project(g.camera),d=-v.clone().applyMatrix4(g.camera.matrixWorldInverse).z,x=(a.x+1)*360,y=(1-a.y)*640;ys.push(y);minDepth=Math.min(minDepth,d);if(x<18||x>702||y<210||y>1000||d<=0||Math.abs(a.z)>1)fail('crop');}
   minActorHeight=Math.min(minActorHeight,Math.max(...ys)-Math.min(...ys));
   const a=center.clone().project(g.camera),pix=[(a.x+1)*360,(1-a.y)*640];if(prevPix)maxPixelStep=Math.max(maxPixelStep,Math.hypot(pix[0]-prevPix[0],pix[1]-prevPix[1]));prevPix=pix;
   for(const s of g.supports){
    const b=box(s),groundError=Math.abs(b.min.y);maxSupportGroundError=Math.max(maxSupportGroundError,groundError);if(groundError>EPS)fail('support floor');
    const a=s.geometry.attributes.position;for(let j=0;j<a.count;j++)if(a.getY(j)>0){const point=s.localToWorld(vec(a.getX(j),a.getY(j),a.getZ(j)));ray.set(point.clone().add(vec(0,-.12,0)),vec(0,1,0));const hit=ray.intersectObject(g.deck,false)[0];if(!hit)fail('support deck');const e=Math.abs(hit.distance-.12);maxSupportError=Math.max(maxSupportError,e);if(e>EPS)fail('support deck contact '+e);}
   }
   if(!g.supports.length){const e=Math.abs(box(g.deck).min.y-box(g.floor).max.y);maxSupportGroundError=Math.max(maxSupportGroundError,e);if(e>EPS)fail('ground deck contact');}
   const lm=g.obstacles.map(m=>{const pt=m.getWorldPosition(vec()).project(g.camera);return {x:(pt.x+1)*360,y:(1-pt.y)*640,z:pt.z}});
   framesLandmarks.push(lm);
   if(f>=30){const past=framesLandmarks[f-30],visible=a=>a.x>18&&a.x<702&&a.y>90&&a.y<1190&&Math.abs(a.z)<1;
     const d=lm.map((v,i)=>visible(v)&&visible(past[i])?Math.hypot(v.x-past[i].x,v.y-past[i].y):0);
     const mx=Math.max(...d);minParallax30=Math.min(minParallax30,mx);if(mx<4)fail('visible background parallax '+f+' '+mx);
   }
   history.push(signature(q));prev=q;
  }
  for(let f=N-1;f>=0;f--)if(signature(apply(p,g,f))!==history[f])fail('reverse seek');
  return {frames:N,reverse:N,maxContactError,maxTreadGap,maxRollError,pathDistance:prev.s-state(p,0).s,minCorridor,minCameraGap,maxCameraStep,minDepth,maxPixelStep,minActorHeight,minParallax30,maxSupportError,maxSupportGroundError,occludedFrames};
 }
 globalThis.NZ_CITY_LIB={compile,state,build,apply,check};
})();
