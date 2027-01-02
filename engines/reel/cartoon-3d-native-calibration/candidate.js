/* Neutral two-link laboratory calibration in native Toon R3: no old characters or story. */
(()=>{
const T=THREE,N=540,FPS=60,TAU=Math.PI*2,M={},A=[0,1.25,-.68],L=1.60,R=.29,H=.56,TOP=.36,LEFT=-1.45,RIGHT=1.45,Z=.62,JW=.11,INK='#27304b';let ramp;
// TOON_HELPERS_INSERT
const req=(v,s)=>{if(!v)throw Error(s)},v=(...a)=>new T.Vector3(...a),smooth=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
function compile(x){req(x&&Object.keys(x).sort().join(',')==='duration,fps,profile,version'&&x.version===1&&x.fps===60&&x.duration===9&&['bloco','cilindro'].includes(x.profile),'closed configuration');return Object.freeze({...x});}
function state(p,f){req(Number.isSafeInteger(f)&&f>=0&&f<N,'frame');const t=f/FPS,s=smooth(t/5.6),x=LEFT+(RIGHT-LEFT)*s,y=TOP+H/2+1.17*Math.sin(Math.PI*s)**1.35,attached=t<=5.6,pc=[attached?x:RIGHT,attached?y:TOP+H/2,Z],open=.19*smooth((t-5.6)/.46),lift=smooth((t-5.64)/.70),back=smooth((t-6.25)/2.75),w=[x+(0.15-RIGHT)*back,y+.55+.64*lift+.10*back,Z-.10*back];
const e=ik(A,w,L,L,[0,1,-.2]);return {f,t,pc,w,e,open,attached,cam:[2.65,3.1,9.85],look:[0,1.35,0]};}
function build(p,outline=true){
 ramp=new T.DataTexture(new Uint8Array([105,165,225,255]),4,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;for(const k of Object.keys(M))delete M[k];
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,720/1280,.08,100),g=scene;
 const bx=(w,h,d,c,x,y,z)=>{const m=R3.box(w,h,d,toon(c),x,y,z);g.add(m);return m},cy=(r,h,c,x,y,z,n=32)=>{const m=R3.cyl(r,r,h,n,toon(c),x,y,z);g.add(m);return m};
 const floor=bx(8,.20,7,'#c4dadd',0,-.10,0),padL=bx(1.10,TOP,.96,'#788bba',LEFT,TOP/2,Z),padR=bx(1.10,TOP,.96,'#788bba',RIGHT,TOP/2,Z);
 const base=cy(.46,.34,'#527e88',A[0],.17,A[2]),post=cy(.18,.91,'#88b3b5',A[0],.34+.91/2,A[2]);
 const link1=capsule(g,.126,L,'#f1b864',0,0,0),link2=capsule(g,.126,L,'#e59977',0,0,0),j0=sph(g,.19,'#596f9f',...A),j1=sph(g,.19,'#596f9f',0,0,0),j2=sph(g,.15,'#596f9f',0,0,0);
 const beam=bx(1.12,.12,.32,'#596f9f',0,0,0),jawL=bx(JW,.55,.28,'#9e7fc0',0,0,0),jawR=bx(JW,.55,.28,'#9e7fc0',0,0,0);
 const piece=p.profile==='bloco'?bx(R*2,H,R*2,'#db7a62',0,0,0):cy(R,H,'#d6a94d',0,0,0,32);
 const stripe=bx(.20,.04,.02,'#f4e6c8',0,0,0); // mounted marking, moved with specimen
 for(const x of [-2.2,2.2]){const m=bx(.10,.015,2.1,'#e7f5ef',x,.012,0);m.castShadow=false}
 scene.add(new T.HemisphereLight('#fff7ef','#658399',2.2));R3.sun(scene,{color:'#fff2db',power:2.7,pos:[-3,7,5],size:5,map:1024});
 if(outline)for(const m of [padL,padR,base,post,link1,link2,j0,j1,j2,beam,jawL,jawR,piece])R3.outline(m,.018,INK);
 return {scene,camera,floor,padL,padR,base,post,link1,link2,j0,j1,j2,beam,jawL,jawR,piece,stripe,visualOutline:outline};}
function apply(p,g,f){const q=state(p,f),a=v(...A),e=v(...q.e),w=v(...q.w);
 for(const [m,u,z] of [[g.link1,a,e],[g.link2,e,w]]){const d=z.clone().sub(u);m.position.copy(u.clone().add(z).multiplyScalar(.5));m.quaternion.setFromUnitVectors(v(0,1,0),d.normalize());}
 g.j1.position.copy(e);g.j2.position.copy(w);g.beam.position.set(w.x,w.y-.10,w.z);
 for(const [sign,m] of [[-1,g.jawL],[1,g.jawR]])m.position.set(w.x+sign*(R+JW/2+q.open),w.y-.39,w.z);
 g.piece.position.set(...q.pc);g.stripe.position.set(q.pc[0],q.pc[1]+.10,q.pc[2]+(p.profile==='cilindro'?R*.96:R+.011));g.camera.position.set(...q.cam);g.camera.lookAt(...q.look);g.camera.updateMatrixWorld(true);g.scene.updateMatrixWorld(true);return q;}
const box=m=>new T.Box3().setFromObject(m,true);
const corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
function check(p,g){const mat=g.link1.material;req(mat.type==='MeshToonMaterial'&&JSON.stringify(Array.from(mat.gradientMap.image.data))==='[105,165,225,255]'&&mat.gradientMap.minFilter===T.NearestFilter,'native cel bands');req(!g.visualOutline||g.link1.children.length>0,'native outline hull');let maxLinkError=0,maxGripError=0,maxSupportError=0,maxGroundError=0,minCrop=Infinity,minDepth=Infinity,minGripOverlap=Infinity,gripFrames=0,supportFrames=0,occluded=0,minStageMotion=Infinity,prev=null,history=[],landmarks=[],releaseRef=null,releaseProjection=null,postSupportRef=null,maxPostSupportDrift=0,cameraRef=null;const ray=new T.Raycaster();
 function sig(q){return JSON.stringify([q,...[g.link1,g.link2,g.j1,g.j2,g.beam,g.jawL,g.jawR,g.piece,g.camera].map(m=>m.matrixWorld.elements)]);}
 function project(q){const p=q.clone().project(g.camera),d=-q.clone().applyMatrix4(g.camera.matrixWorldInverse).z;minDepth=Math.min(minDepth,d);return [(p.x+1)*360,(1-p.y)*640,d];}
 for(let f=0;f<N;f++){const q=apply(p,g,f),pb=box(g.piece),a=v(...A),e=v(...q.e),w=v(...q.w);
 for(const [m,u,z] of [[g.link1,a,e],[g.link2,e,w]]){const lo=m.localToWorld(v(0,-L/2,0)),hi=m.localToWorld(v(0,L/2,0));const err=Math.max(lo.distanceTo(u),hi.distanceTo(z),Math.abs(u.distanceTo(z)-L));maxLinkError=Math.max(maxLinkError,err);req(err<1e-6,'rig linkage');req(box(m).min.y>0,'arm floor');}
 for(const d of [g.padL,g.padR,g.base]){const err=Math.abs(box(d).min.y-box(g.floor).max.y);maxGroundError=Math.max(maxGroundError,err);req(err<1e-6,'ground support');}
 if(q.attached){gripFrames++;const l=box(g.jawL),r=box(g.jawR),err=Math.max(Math.abs(l.max.x-pb.min.x),Math.abs(r.min.x-pb.max.x)),over=Math.min(l.max.y,pb.max.y)-Math.max(l.min.y,pb.min.y);maxGripError=Math.max(maxGripError,err);minGripOverlap=Math.min(minGripOverlap,over);req(err<1e-6&&over>.17,'grip contact');}
 else{const pad=box(g.padR),err=Math.abs(pb.min.y-pad.max.y);maxSupportError=Math.max(maxSupportError,err);req(err<1e-6&&pad.containsPoint(v(q.pc[0],pad.max.y,q.pc[2])),'specimen support');supportFrames++;req(box(g.jawL).max.x<=pb.min.x+1e-6||box(g.jawL).min.y>=pb.max.y-1e-6,'jaw collision');req(box(g.jawR).min.x>=pb.max.x-1e-6||box(g.jawR).min.y>=pb.max.y-1e-6,'jaw collision');}
 if(f===0){const err=Math.abs(pb.min.y-box(g.padL).max.y);maxSupportError=Math.max(maxSupportError,err);req(err<1e-6,'initial support');}
 for(const m of [g.padL,g.padR,g.base]){const b=box(m),sep=Math.max(b.min.x-pb.max.x,pb.min.x-b.max.x,b.min.z-pb.max.z,pb.min.z-b.max.z,b.min.y-pb.max.y,pb.min.y-b.max.y);req(sep>=-1e-6,'specimen solid penetration');}
 // Link center lines and actual capsule vertex samples must not enter rigid specimen or pedestal volumes.
 const solid=[g.padL,g.padR,g.piece];for(const [m,u,z] of [[g.link1,a,e],[g.link2,e,w]]){const delta=z.clone().sub(u),len=delta.length();ray.set(u,delta.normalize());req(!ray.intersectObjects(solid,false).some(h=>h.distance<len-1e-5),'rig segment collision '+f);
 const pts=m.geometry.attributes.position,bb=solid.map(box);for(let j=0;j<pts.count;j++){const pt=m.localToWorld(v(pts.getX(j),pts.getY(j),pts.getZ(j)));req(!bb.some(b=>pt.x>b.min.x+1e-5&&pt.x<b.max.x-1e-5&&pt.y>b.min.y+1e-5&&pt.y<b.max.y-1e-5&&pt.z>b.min.z+1e-5&&pt.z<b.max.z-1e-5),'rig vertex intersection '+f);}}
 req(box(g.beam).min.y>=pb.max.y-1e-6||box(g.beam).max.x<=pb.min.x||box(g.beam).min.x>=pb.max.x,'beam specimen collision');
 for(const m of [g.link1,g.link2,g.beam,g.jawL,g.jawR,g.piece])for(const pt of corners(box(m))){const [x,y,d]=project(pt);minCrop=Math.min(minCrop,x-13,707-x,y-50,1230-y);req(minCrop>0&&d>0,'crop '+f+' '+minCrop);}
 // Ray from actual camera to exposed specimen center: compare native first mesh intersection.
 const target=g.piece.getWorldPosition(v()),dir=target.clone().sub(g.camera.position);ray.set(g.camera.position,dir.normalize());const hit=ray.intersectObject(g.piece,false)[0];req(hit,'specimen ray');const blockers=ray.intersectObjects([g.padL,g.padR,g.base,g.post,g.link1,g.link2,g.beam,g.jawL,g.jawR],false);
 if(blockers.some(h=>h.distance<hit.distance-.02)){occluded++;req(false,'external specimen occlusion '+f);}
 // Measured recurrence at V2 source freeze f328..368: compare actual projected geometry
 // after deposit, not state-only targets or camera motion. Optical movement remains runner QA.
 const camSig=JSON.stringify(g.camera.matrixWorld.elements);if(cameraRef===null)cameraRef=camSig;req(camSig===cameraRef,'fixed camera');
 if(f===337)postSupportRef=g.piece.getWorldPosition(v());if(f>=337)maxPostSupportDrift=Math.max(maxPostSupportDrift,g.piece.getWorldPosition(v()).distanceTo(postSupportRef));
 if(f===338||f===368){
  const names=['j1','j2','beam','jawL','jawR','link1','link2','piece'],snap={centers:{},vertices:{}};
  for(const n of names){const m=g[n],a=m.geometry.attributes.position;snap.centers[n]=project(m.getWorldPosition(v()));snap.vertices[n]=Array.from({length:a.count},(_,i)=>project(m.localToWorld(v(a.getX(i),a.getY(i),a.getZ(i)))));}
  if(f===338)releaseRef=snap;else{const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),centers={},meanVertices={};for(const n of names){centers[n]=dist(releaseRef.centers[n],snap.centers[n]);meanVertices[n]=snap.vertices[n].reduce((s,q,i)=>s+dist(q,releaseRef.vertices[n][i]),0)/snap.vertices[n].length;}
   releaseProjection={from:338,to:368,centers,meanVertices};req(centers.j2>=55&&centers.beam>=55&&centers.link2>=25&&Math.min(centers.jawL,centers.jawR)>=55&&meanVertices.link2>=25&&meanVertices.beam>=55&&centers.piece<=1e-6,'measured release projection');
  }
 }
 const lm=[project(w),project(e),project(target),project(g.jawL.getWorldPosition(v())),project(g.jawR.getWorldPosition(v()))];landmarks.push(lm);
 if(f>=30){let move=0;for(let i=f-29;i<=f;i++)move+=Math.max(...landmarks[i].map((a,j)=>Math.hypot(a[0]-landmarks[i-1][j][0],a[1]-landmarks[i-1][j][1])));minStageMotion=Math.min(minStageMotion,move);}
 history.push(sig(q));prev=q;}
 for(let f=N-1;f>=0;f--)req(sig(apply(p,g,f))===history[f],'exact reverse');req(gripFrames>300&&supportFrames>180&&minStageMotion>1&&releaseProjection&&maxPostSupportDrift<=1e-6,'contact/motion '+JSON.stringify({gripFrames,supportFrames,minStageMotion}));
 return {config:p,frames:N,reverse:N,occluded,gripFrames,supportFrames,maxLinkError,maxGripError,maxSupportError,maxGroundError,minCrop,minDepth,minGripOverlap,minStageMotion,celBands:4,outline:g.visualOutline,releaseProjection,maxPostSupportDrift,cameraFixed:true};}
globalThis.NZ_ARM={compile,state,build,apply,check};
})();
