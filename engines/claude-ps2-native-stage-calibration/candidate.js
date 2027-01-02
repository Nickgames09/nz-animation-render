/* Neutral vertical loop gauge, original geometry on exact native generic PS2 Stage. */
(()=>{
const N=360,R=.85,LOW=1.60,HIGH=4.05,L=HIGH-LOW,TAU=2*Math.PI,CIRC=2*L+TAU*R,THICK=.025,WIDTH=.12;
const need=(q,s)=>{if(!q)throw Error(s)},v=(...a)=>new THREE.Vector3(...a),bb=m=>new THREE.Box3().setFromObject(m,true);
function pathAt(raw){let s=((raw%CIRC)+CIRC)%CIRC;if(s<L)return{x:R,y:LOW+s,a:0};s-=L;if(s<Math.PI*R){const a=s/R;return{x:R*Math.cos(a),y:HIGH+R*Math.sin(a),a}}s-=Math.PI*R;if(s<L)return{x:-R,y:HIGH-s,a:Math.PI};s-=L;const a=Math.PI+s/R;return{x:R*Math.cos(a),y:LOW+R*Math.sin(a),a};}
function build(p,stage=null){
 const scene=stage?stage.scene:new THREE.Scene(),camera=stage?stage.cam:new THREE.PerspectiveCamera(47,9/16,.1,400);camera.fov=47;camera.updateProjectionMatrix();
 mood({sky:[.87,.92,.98],ground:[.62,.70,.78],key:[.75,.72,.69],fog:[.31,.42,.50],fogRange:[14,50],fill:[.28,.28,.30],keyDir:[-.35,.70,.45]});scene.background=new THREE.Color(.31,.42,.50);
 const plain=mat(),fixed=mat({baked:true}),g=scene;
 const bx=(c,w,h,d,x,y,z,parent=g)=>new Build().ink(c).box(w,h,d,x,y,z).mesh(plain,parent);
 const floorTex=stage?tex(8,8,(c)=>rect(c,0,0,8,8,'#8c9fa6')):WHITE;
 const floor=new Build().ink('#9eabb1').quad([-8,0,5],[8,0,5],[8,0,-8],[-8,0,-8],8,8).mesh(stage?wetMat(stage,floorTex,{metres:5,wet:.30}):fixed,g,{lamps:[],amb:.95});if(stage)stage.dry.push(floor);
 const base=bx('#526e81',3.50,.24,.42,0,.12,-.64),posts=[-1.50,1.50].map(x=>bx('#718b9d',.20,5.12,.26,x,2.80,-.64)),cross=[LOW,HIGH].map(y=>bx('#718b9d',3.2,.20,.24,0,y,-.64));
 const beltBuilder=new Build().ink('#364c66');const nodes=[pathAt(0),pathAt(L)];
 for(let i=1;i<=32;i++)nodes.push(pathAt(L+i*Math.PI*R/32));nodes.push(pathAt(2*L+Math.PI*R));for(let i=1;i<=32;i++)nodes.push(pathAt(2*L+Math.PI*R+i*Math.PI*R/32));
 function pt(q,r,z){return[q.x+r*Math.cos(q.a),q.y+r*Math.sin(q.a),z]}
 for(let j=0;j<nodes.length-1;j++){const a=nodes[j],b=nodes[j+1];beltBuilder.quad(pt(a,THICK,-WIDTH),pt(b,THICK,-WIDTH),pt(b,THICK,WIDTH),pt(a,THICK,WIDTH));beltBuilder.quad(pt(b,-THICK,-WIDTH),pt(a,-THICK,-WIDTH),pt(a,-THICK,WIDTH),pt(b,-THICK,WIDTH));beltBuilder.quad(pt(a,-THICK,WIDTH),pt(a,THICK,WIDTH),pt(b,THICK,WIDTH),pt(b,-THICK,WIDTH));beltBuilder.quad(pt(b,-THICK,-WIDTH),pt(b,THICK,-WIDTH),pt(a,THICK,-WIDTH),pt(a,-THICK,-WIDTH));}
 const belt=beltBuilder.mesh(plain,g);
 const pulleys=[];for(const y of [LOW,HIGH]){const parent=group(g,0,y,0),disk=new Build().ink('#c4b190').tube(R-THICK,R-THICK,.18,64,-.09).mesh(plain,parent);disk.rotation.x=Math.PI/2;
  for(let i=0;i<6;i++){const a=i*TAU/6,b=new Build().at(0,0,.101,0,0,a).ink(i===0?'#e9cb8a':'#60798b').box(.10,.53,.012,0,.27,0).mesh(plain,parent);}
  const axle=new Build().ink('#284358').tube(.12,.12,.66,16,-.55).mesh(plain,g);axle.rotation.x=Math.PI/2;axle.position.set(0,y,-.09);pulleys.push({parent,disk,axle,y});
 }
 const carriers=[];for(let i=0;i<2;i++){const root=group(g),clamp=bx('#778a9e',.16,.35,.28,.105,0,.06,root);let sample;
  const color=i?'#d6ab64':'#c37570';if(p.profile==='blocos')sample=bx(color,.40,.54,.34,.385,0,.12,root);
  else sample=new Build().at(.385,-.27,.12).ink(color).tube(.20,.20,.54,8).mesh(plain,root);
  const stripe=bx('#f0e7c4',.13,.35,.012,.385,0,.30,root);carriers.push({root,clamp,sample,stripe});}
 const marks=[];for(let i=0;i<12;i++){const root=group(g);bx(i%3===0?'#e6bf71':'#6c8ba0',.022,.13,.024,.035,0,.132,root);marks.push(root);}
 return {scene,camera,floor,base,posts,cross,belt,pulleys,carriers,marks};
}
function apply(p,g,q){for(let i=0;i<2;i++){const a=q.carrier[i],m=g.carriers[i].root;m.position.set(a.x,a.y,0);m.rotation.z=a.a;}for(let i=0;i<12;i++){const a=q.marks[i],m=g.marks[i];m.position.set(a.x,a.y,0);m.rotation.z=a.a;}for(const o of g.pulleys)o.parent.rotation.z=q.angle;g.camera.position.set(...q.cam);g.camera.lookAt(...q.look);g.camera.updateMatrixWorld(true);g.scene.updateMatrixWorld(true);return q;}
const corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
function frame(g){const m=[g.base,...g.posts,...g.cross,g.belt,...g.carriers.map(q=>q.root),...g.pulleys.map(q=>q.parent)];return m.flatMap(x=>corners(bb(x)).map(p=>{const q=p.project(g.camera);return[q.x,q.y]}));}
function check(p,g,state){
 let maxContactError=0,maxFixtureError=0,maxPulleyError=0,maxGroundError=0,maxRollError=0,minAxleOverlap=Infinity,contactRays=0,occluded=0,minCrop=Infinity,minMotion15=Infinity,minFloorClear=Infinity,prev=null,cameraRef=null,history=[],landmarks=[];const ray=new THREE.Raycaster();
 function project(w){const q=w.clone().project(g.camera),d=-w.clone().applyMatrix4(g.camera.matrixWorldInverse).z;need(d>0,'positive depth');return[(q.x+1)*360,(1-q.y)*640];}
 function sig(q){return JSON.stringify([q,...[...g.carriers.map(q=>q.root),...g.pulleys.map(q=>q.parent),...g.marks,g.camera].map(m=>m.matrixWorld.elements)])}
 for(let f=0;f<N;f++){
  const q=apply(p,g,state(f)),c=JSON.stringify(g.camera.matrixWorld.elements);if(cameraRef===null)cameraRef=c;need(c===cameraRef,'fixed camera actual');
  maxGroundError=Math.max(maxGroundError,Math.abs(bb(g.base).min.y),...g.posts.map(m=>Math.abs(bb(m).min.y-bb(g.base).max.y)));need(maxGroundError<1e-6,'frame ground/pedestal support');
  for(let i=0;i<2;i++){const a=q.carrier[i],o=g.carriers[i],n=v(Math.cos(a.a),Math.sin(a.a),0),origin=o.root.localToWorld(v(.105,0,.04));ray.set(origin,n.clone().negate());const hit=ray.intersectObject(g.belt,false)[0];need(hit,'belt contact ray '+f);const e=Math.abs(hit.distance-.08);maxContactError=Math.max(maxContactError,e);need(e<.003,'actual belt/clamp contact '+f+' '+e);contactRays++;
   const pc=o.root.localToWorld(v(.385,0,.12));ray.set(pc,n.clone().negate());const hc=ray.intersectObject(o.clamp,false)[0];need(hc,'fixture ray');const er=Math.abs(hc.distance-.20);maxFixtureError=Math.max(maxFixtureError,er);need(er<1e-6,'actual payload/clamp contact');
   const bounds=bb(o.root);minFloorClear=Math.min(minFloorClear,bounds.min.y);need(bounds.min.y>.06,'floor collision');for(const m of [g.base,...g.posts,...g.cross])need(!bounds.intersectsBox(bb(m)),'frame obstruction');need(!bounds.intersectsBox(bb(g.carriers[1-i].root)),'carrier collision');
   const dir=pc.clone().sub(g.camera.position);ray.set(g.camera.position,dir.normalize());const sampleHit=ray.intersectObject(o.sample,false)[0];need(sampleHit,'sample camera ray');const other=ray.intersectObjects([g.base,...g.posts,...g.cross,...g.pulleys.map(q=>q.disk),g.belt,g.carriers[1-i].sample],false);
   if(other.some(h=>h.distance<sampleHit.distance-.02)){occluded++;need(false,'external sample occlusion '+f);}
  }
  for(const o of g.pulleys){const ax=bb(o.axle),di=bb(o.disk),cross=bb(g.cross.find(x=>Math.abs(bb(x).getCenter(v()).y-o.y)<1e-5));const overlap=Math.min(ax.max.z,di.max.z)-Math.max(ax.min.z,di.min.z);minAxleOverlap=Math.min(minAxleOverlap,overlap);need(overlap>.04&&ax.intersectsBox(cross),'axle support/contact');need(Math.abs(o.parent.rotation.z-q.angle)<1e-9,'actual pulley angle');if(prev)maxRollError=Math.max(maxRollError,Math.abs((o.parent.rotation.z-prev.angle)*R-(q.travel-prev.travel)));
   // Native inner belt and pulley surface rays, measure at actual arc in same depth plane.
   for(let i=0;i<=8;i++){const a=(o.y===HIGH?0:Math.PI)+Math.PI*i/8,dir=v(Math.cos(a),Math.sin(a),0),origin=v(0,o.y,0);ray.set(origin,dir);const disk=ray.intersectObject(o.disk,false)[0],band=ray.intersectObject(g.belt,false)[0];need(disk&&band,'pulley/belt surface ray');
    const gap=Math.abs(band.distance-disk.distance);maxPulleyError=Math.max(maxPulleyError,gap);need(gap<.004,'actual pulley belt contact gap');}
  }
  for(const [x,y] of frame(g)){minCrop=Math.min(minCrop,(.94-Math.abs(x))*360,(.91-Math.abs(y))*640);need(minCrop>0,'historical crop '+f+' '+minCrop);}
  const lm=[...g.carriers.map(o=>project(o.root.localToWorld(v(.385,0,.12)))),...g.marks.map(m=>project(m.getWorldPosition(v())))];landmarks.push(lm);if(f>=15){let sum=0;for(let i=f-13;i<=f;i++)sum+=Math.max(...landmarks[i].map((a,j)=>Math.hypot(a[0]-landmarks[i-2][j][0],a[1]-landmarks[i-2][j][1])));minMotion15=Math.min(minMotion15,sum/2);}
  history.push(sig(q));prev=q;
 }
 for(let f=N-1;f>=0;f--)need(sig(apply(p,g,state(f)))===history[f],'reverse exact');
 need(contactRays===720&&maxRollError<1e-6&&minMotion15>8&&prev.travel>9&&minFloorClear>.06,'physical motion gates');
 return {config:p,frames:N,reverse:N,occluded,contactRays,maxContactError,maxFixtureError,maxPulleyError,maxGroundError,maxRollError,minAxleOverlap,minCrop,minMotion15,minFloorClear,cameraFixed:true,travel:prev.travel};
}
globalThis.NZ_STAGE_CAL={build,apply,frame,check};
})();
