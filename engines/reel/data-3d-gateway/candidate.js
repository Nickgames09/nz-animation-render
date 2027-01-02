/* Neutral stage plan; original technical candidate, not a historical chart. */
(()=>{
 const T=THREE, N=540, FPS=60, D=9, W=720,H=1280;
 const configs={
   prismas:{shape:'bevel-box',xs:[-1.7,0,1.7],width:1.12,height:.60,dist:13.6,colors:['#317f9d','#d9a456','#7e88be']},
   discos:{shape:'cylinder',xs:[-2.19,-.73,.73,2.19],width:.93,height:.48,dist:15.55,colors:['#a067b1','#639d81','#d39b57','#558bb9']}
 };
 const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
 const fail=msg=>{throw Error(msg)};
 const near=(a,b,eps=1e-6)=>Math.abs(a-b)<eps;
 function compile(raw){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).sort().join(',')!=='duration,fps,profile,values,version'||raw.version!==1||raw.fps!==FPS||raw.duration!==D||!Object.hasOwn(configs,raw.profile))fail('schema');
  const c=configs[raw.profile];if(!Array.isArray(raw.values)||raw.values.length!==c.xs.length||raw.values.some(x=>!Number.isSafeInteger(x)||x<1||x>5))fail('values');
  const values=Array.from(raw.values),total=values.reduce((s,x)=>s+x,0);
  if(total<8||total>16)fail('total');
  const starts=values.map(()=>[]),tasks=[];for(let j=0;j<5;j++)for(let i=0;i<values.length;i++)if(j<values[i])tasks.push([i,j]);
  // Pure successive placements, previous block is seated before next reaches its own footprint.
  const spacing=8.97/total,landing=spacing;
  tasks.forEach(([i,j],k)=>{starts[i][j]=k*spacing});
  return Object.freeze({...c,values,starts,landing,profile:raw.profile,fps:FPS,duration:D,baseY:.18,frames:N});
 }
 function at(p,f){
  if(!Number.isSafeInteger(f)||f<0||f>=N)fail('frame');
  const t=f/FPS,az=-.11+.22*t/D,dist=p.dist-.20*Math.sin(t*.43);
  const blocks=p.values.map((n,i)=>Array.from({length:n},(_,j)=>{const elapsed=t-p.starts[i][j],progress=elapsed>=p.landing-1e-9?1:smooth(elapsed/p.landing);
   return {visible:t>=p.starts[i][j],p:progress,y:p.baseY+(j+.5)*p.height+(1-progress)*2.5};}));
  const counts=blocks.map(a=>a.filter(b=>b.p===1).length);
  return {f,t,blocks,counts,cam:{pos:[Math.sin(az)*dist,5.6+.25*Math.sin(t*.68),Math.cos(az)*dist],target:[0,2.65,0],fov:39}};
 }
 function geometry(p){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(39,W/H,.08,100),mat=c=>new T.MeshStandardMaterial({color:c,roughness:.75});
  const floor=R3.box(14,.20,14,mat('#e4e7ed'),0,-.13,0);floor.castShadow=false;scene.add(floor);
  const deck=R3.rbox(p.xs.at(-1)-p.xs[0]+p.width+.35,.18,2.30,.04,mat('#c6cbd9'),0,.06,0);scene.add(deck);
  const bases=p.xs.map((x,i)=>{let m=R3.box(p.width+.17,.10,p.width+.17,mat('#a9b0bf'),x,.13,0);scene.add(m);return m});
  const blocks=p.values.map((n,i)=>Array.from({length:n},()=>{
   const m=p.shape==='cylinder'?R3.cyl(p.width/2,p.width/2,p.height,32,mat(p.colors[i]),p.xs[i],0,0):
      R3.rbox(p.width,p.height,p.width,.025,mat(p.colors[i]),p.xs[i],0,0);
   scene.add(m);return m
  }));
  scene.add(new T.HemisphereLight('#ffffff','#b9c3da',2.1));R3.sun(scene,{color:'#fff4e0',power:2.4,pos:[-9,18,12],size:11,map:1024,soft:5,bias:-.0005});
  return {scene,camera,bases,blocks};
 }
 function apply(p,g,f){const q=at(p,f);g.blocks.forEach((a,i)=>a.forEach((m,j)=>{m.visible=q.blocks[i][j].visible;m.position.y=q.blocks[i][j].y;}));g.camera.position.set(...q.cam.pos);g.camera.lookAt(...q.cam.target);g.camera.updateMatrixWorld();g.scene.updateMatrixWorld(true);return q;}
 const box=m=>new T.Box3().setFromObject(m), corners=b=>{let a=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])a.push(new T.Vector3(x,y,z));return a};
 function proj(v,cam){const c=v.clone().applyMatrix4(cam.matrixWorldInverse),r=v.clone().project(cam);return [(r.x+1)*360,(1-r.y)*640,-c.z,r.z]}
 function check(p,g){
  let history=[],minGap=Infinity,groundErr=0,minDepth=Infinity,maxCamStep=0,minMotion=Infinity,maxStep=0,prev,finalCount=0,visible=0,minScreenGap=Infinity;
  let heads=[],maxDropStep=0,minDropTravel=Infinity; const trajectories=p.values.map(n=>Array.from({length:n},()=>[]));
  const signature=q=>JSON.stringify([q,g.camera.matrixWorld.elements,g.blocks.flat().map(m=>[m.visible,m.matrixWorld.elements])]);
  for(let f=0;f<N;f++){
   let q=apply(p,g,f),stage=[],screen=[];
   for(let i=0;i<g.bases.length;i++){
    const b=box(g.bases[i]);if(!near(b.max.y,p.baseY,1e-5))fail('base anchor');
    stage.push(b.clone());let top=b.max.y;
    for(let j=0;j<g.blocks[i].length;j++){
     const m=g.blocks[i][j],s=q.blocks[i][j];if(!s.visible)continue;
     visible++;const bb=box(m);const tr=trajectories[i][j];if(tr.length){const delta=tr.at(-1)-bb.min.y;if(delta< -1e-6||delta>.12)fail("drop trajectory");maxDropStep=Math.max(maxDropStep,delta);}tr.push(bb.min.y);if(bb.min.y<top-1e-5)fail('penetration');if(j&&q.blocks[i][j-1].p!==1)fail('unseated predecessor');
     if(s.p===1){let e=Math.abs(bb.min.y-top);groundErr=Math.max(groundErr,e);if(e>1e-5)fail('contact');}
     top=bb.max.y;stage[i].union(bb);
    }
    const pp=corners(stage[i]).map(v=>proj(v,g.camera));for(const c of pp){minDepth=Math.min(c[2],minDepth);if(c[0]<=20||c[0]>=700||c[1]<=215||c[1]>=1050||c[2]<=0||Math.abs(c[3])>1)fail('crop/depth '+f+' '+JSON.stringify(c));}
    screen.push([Math.min(...pp.map(x=>x[0])),Math.max(...pp.map(x=>x[0]))]);
   }
   for(let i=1;i<stage.length;i++){const gap=stage[i].min.x-stage[i-1].max.x;minGap=Math.min(minGap,gap);if(gap<.10)fail('world collision');const sg=screen[i][0]-screen[i-1][1];minScreenGap=Math.min(minScreenGap,sg);if(sg<1)fail('projected overlap '+f+' '+sg);}
   const anchor=proj(new T.Vector3(p.xs[0],p.baseY,0),g.camera);heads.push(anchor);
   if(prev){maxCamStep=Math.max(maxCamStep,Math.hypot(...q.cam.pos.map((x,i)=>x-prev.cam.pos[i])));if(maxCamStep>=.2)fail('camera step');let step=Math.hypot(anchor[0]-heads[f-1][0],anchor[1]-heads[f-1][1]);maxStep=Math.max(maxStep,step);if(f>=30){const a=heads[f-30];minMotion=Math.min(minMotion,Math.hypot(anchor[0]-a[0],anchor[1]-a[1]));}}
   const counts=q.blocks.map(a=>a.filter(b=>b.p===1).length);if(JSON.stringify(counts)!==JSON.stringify(q.counts)||prev&&counts.some((v,i)=>v<prev.counts[i]))fail('counts');
   history.push(signature(q));prev=q;
  }
  if(prev.counts.some((x,i)=>x!==p.values[i]))fail('incomplete');
  for(const row of trajectories)for(const tr of row){const travel=tr[0]-tr.at(-1);if(travel<.80)fail("insufficient drop");minDropTravel=Math.min(minDropTravel,travel);}
  for(let f=N-1;f>=0;f--)if(history[f]!==signature(apply(p,g,f)))fail('non-deterministic');
  finalCount=prev.counts.reduce((a,b)=>a+b,0);
  return {frames:N,reverseEqual:N,finalCount,minGap,minScreenGap,maxGroundError:groundErr,minDepth,maxCamStep,maxStep,minMotion,maxDropStep,minDropTravel,visibleSamples:visible};
 }
 globalThis.NZ_DATA={compile,geometry,at,apply,check};
})();
