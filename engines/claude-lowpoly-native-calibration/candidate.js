/* Neutral lift/turntable calibration, no historical artwork or narrative. */
(()=>{
// SHADER_HELPERS_INSERT
const T=THREE,N=240,TAU=Math.PI*2,R=.12,L=2.6,HALF=1.24,Z=.55,DZ=.09,DECK=.18;
const req=(q,s)=>{if(!q)throw Error(s)},v=(...a)=>new T.Vector3(...a);
function build(p){
 const scene=new T.Scene();scene.background=new T.Color('#8ba4b5');scene.fog=new T.Fog('#8ba4b5',12,40);
 const camera=new T.PerspectiveCamera(48,360/640,.08,75),g=scene;
 const colors={floor:lam('#afc4c9'),base:lam('#506c7b'),rail:lam('#7095a5'),arms:lam('#d99b58'),dark:lam('#43586b'),deck:lam('#8cb1b3'),wheel:lam('#343e54'),pin:lam('#d9ceb0'),sample:lam(p.profile==='bloco'?'#cd7863':'#b99b61'),accent:lam('#f2e5b4')};
 const B=(m,x,y,z,w,h,d)=>box(g,colors[m],x,y,z,w,h,d),C=(m,x,y,z,r,h,n)=>cylinder(g,colors[m],x,y,z,r,h,n);
 const floor=B('floor',0,-.12,0,10,.24,9),base=B('base',0,.10,0,3.30,.20,1.92);
 // Non-moving geometric background relief, no stock scene.
 for(const z of [-3.4,-2.8])for(const x of [-3.6,-2.1,2.15,3.7])B('rail',x,.28,z,.8,.56,.66);
 const deck=B('deck',0,0,0,3.30,DECK,1.8);
 const links=[],rollers=[],pins=[];
 for(const z of [-Z,Z])for(const side of [-1,1]){
  const zz=z+side*DZ,arm=mesh(new T.CylinderGeometry(.065,.065,1,8),colors.arms,g);links.push({arm,z:zz,side});
  for(const upper of [false,true]){
   const group=new T.Group();scene.add(group);const main=cylinder(group,colors.wheel,0,0,0,R,.12,24);main.rotation.x=Math.PI/2;
   const axle=cylinder(group,colors.pin,0,0,0,.06,.15,8);axle.rotation.x=Math.PI/2;
   const stripe=box(group,colors.accent,0,.045,.081,.027,.085,.012);
   rollers.push({group,main,upper,side,z:zz});
  }
 }
 for(const z of [-Z,Z]){const pin=C('pin',0,0,z,.11,.32,12);pin.rotation.x=Math.PI/2;pins.push(pin);}
 const turn=new T.Group();scene.add(turn);const disc=cylinder(turn,colors.dark,0,.09,0,.69,.18,20);
 const sample=p.profile==='bloco'?box(turn,colors.sample,0,.18+.36,0,.76,.72,.70):cylinder(turn,colors.sample,0,.18+.36,0,.49,.72,8);
 // Physical asymmetric inspection marking fixed to sample; true turntable movement, not fake jitter.
 const mark=box(turn,colors.accent,p.profile==='bloco'?.24:.28,.18+.72+.018,0,.19,.036,.19);
 const sideMarks=[];if(p.profile==='bloco'){sideMarks.push(box(turn,colors.accent,.07,.18+.36,.351,.20,.46,.008));const m=box(turn,colors.rail,-.381,.18+.36,.08,.008,.46,.24);sideMarks.push(m);}else for(const [i,a] of [[0,Math.PI/8],[1,Math.PI/8+Math.PI*3/4]]){const r=.49*Math.cos(Math.PI/8)+.002,m=box(turn,i?colors.rail:colors.accent,r*Math.sin(a),.18+.36,r*Math.cos(a),.22,.46,.008);m.rotation.y=a;sideMarks.push(m);}
 // Asymmetric physical sample markings expose genuine rotation even at the lift turnaround.

 scene.add(new T.HemisphereLight('#e8f8fb','#526b85',2.2));const sun=new T.DirectionalLight('#fff1d1',2.4);sun.position.set(-5,7,4);scene.add(sun);
 return {scene,camera,floor,base,deck,links,rollers,pins,turn,disc,sample,mark,sideMarks};
}
function apply(p,g,q){
 for(const {arm,z,side} of g.links){const a=v(side*q.h,q.bottom,z),b=v(-side*q.h,q.top,z);link(arm,a,b);}
 for(const {group,upper,side,z} of g.rollers){const x=(upper?-side:side)*q.h,dx=x-(upper?-side:side)*HALF;group.position.set(x,upper?q.top:q.bottom,z);group.rotation.z=(upper?1:-1)*dx/R;}
 for(const p of g.pins)p.position.y=(q.bottom+q.top)/2;
 g.deck.position.y=q.top+R+DECK/2;g.turn.position.y=q.top+R+DECK;g.turn.rotation.y=q.theta;
 g.camera.position.set(...q.cam);g.camera.lookAt(...q.look);g.camera.updateMatrixWorld(true);g.scene.updateMatrixWorld(true);return q;
}
const bb=m=>new T.Box3().setFromObject(m,true);
const corners=b=>[b.min.x,b.max.x].flatMap(x=>[b.min.y,b.max.y].flatMap(y=>[b.min.z,b.max.z].map(z=>v(x,y,z))));
function check(p,g,state){
 let maxLinkError=0,maxSupportError=0,maxRollError=0,maxTurnError=0,turnTravel=0,maxTreadGap=0,maxGroundError=0,minDepth=Infinity,minCrop=Infinity,minMotion15=Infinity,minClear=Infinity,occluded=0,contacts=0,travel=0,minHeight=Infinity,maxHeight=-Infinity,prev=null,camRef=null,history=[],landmarks=[];const ray=new T.Raycaster();
 function project(v){const a=v.clone().project(g.camera),d=-v.clone().applyMatrix4(g.camera.matrixWorldInverse).z;minDepth=Math.min(minDepth,d);return [(a.x+1)*540,(1-a.y)*960,d]}
 function sig(q){return JSON.stringify([q,...[g.deck,g.turn,g.sample,...g.links.map(x=>x.arm),...g.rollers.map(x=>x.group),g.camera].map(m=>m.matrixWorld.elements)])}
 for(let f=0;f<N;f++){
  const q=apply(p,g,state(f)),deck=bb(g.deck),base=bb(g.base),disc=bb(g.disc),sample=bb(g.sample);const camera=JSON.stringify(g.camera.matrixWorld.elements);if(camRef===null)camRef=camera;req(camRef===camera,'fixed camera');
  const baseGround=Math.abs(base.min.y-bb(g.floor).max.y);maxGroundError=Math.max(maxGroundError,baseGround);
  maxSupportError=Math.max(maxSupportError,Math.abs(disc.min.y-deck.max.y),Math.abs(sample.min.y-disc.max.y));req(maxSupportError<1e-6&&maxGroundError<1e-6,'turntable/ground support');
  minHeight=Math.min(minHeight,deck.max.y);maxHeight=Math.max(maxHeight,deck.max.y);if(prev){travel+=Math.abs(q.top-prev.top);turnTravel+=Math.abs(q.theta-prev.theta);}maxTurnError=Math.max(maxTurnError,Math.abs(g.turn.rotation.y-q.theta),g.sample.position.distanceTo(v(0,.54,0)));req(maxTurnError<1e-6,'specimen attached to turntable');
  for(const {arm,z,side} of g.links){const a=v(side*q.h,q.bottom,z),b=v(-side*q.h,q.top,z),lo=arm.localToWorld(v(0,-.5,0)),hi=arm.localToWorld(v(0,.5,0));const e=Math.max(lo.distanceTo(a),hi.distanceTo(b),Math.abs(a.distanceTo(b)-L));maxLinkError=Math.max(maxLinkError,e);req(e<1e-6,'actual fixed linkage');
   // the two crossing links use parallel depth planes and a deliberate pivot pin, not interpenetration
   req(bb(arm).min.y>=base.max.y-1e-6&&bb(arm).max.y<=deck.min.y+1e-6,'arm intersects plates');
  }
  for(const z of [-Z,Z]){const pair=g.links.filter(q=>Math.abs(q.z-z)<.1).map(q=>bb(q.arm)).sort((a,b)=>a.min.z-b.min.z);req(pair.length===2,'paired layers');const sep=pair[1].min.z-pair[0].max.z;minClear=Math.min(minClear,sep);req(sep>=.04,'actual crossing arm layer clearance');}
  for(const {group,main,upper,side} of g.rollers){const wp=group.getWorldPosition(v()),dir=upper?v(0,1,0):v(0,-1,0);ray.set(wp,dir);const hit=ray.intersectObject(upper?g.deck:g.base,false)[0];req(hit,'slider ray');const e=Math.abs(hit.distance-R);maxSupportError=Math.max(maxSupportError,e);contacts++;const b=bb(main),tread=upper?deck.min.y-b.max.y:b.min.y-base.max.y;maxTreadGap=Math.max(maxTreadGap,tread);req(tread>=-1e-6&&tread<=.0011,'tread condition');
   if(prev){const oldX=(upper?-side:side)*prev.h,oldAngle=(upper?1:-1)*(oldX-(upper?-side:side)*HALF)/R;maxRollError=Math.max(maxRollError,Math.abs((group.rotation.z-oldAngle)*R-(upper?1:-1)*(wp.x-oldX)));}
   req(wp.x>=base.min.x+.14&&wp.x<=base.max.x-.14,'slider track boundary');
  }
  const origin=g.sample.getWorldPosition(v()),dir=origin.clone().sub(g.camera.position);ray.set(g.camera.position,dir.normalize());const hit=ray.intersectObject(g.sample,false)[0];req(hit,'specimen ray');const other=ray.intersectObjects([g.base,g.deck,...g.links.map(x=>x.arm),...g.rollers.map(x=>x.main)],false);
  if(other.some(h=>h.distance<hit.distance-.02)){occluded++;req(false,'sample occlusion '+f)}
  const meshes=[g.base,g.deck,g.sample,g.mark,g.disc,...g.sideMarks,...g.links.map(x=>x.arm),...g.rollers.map(x=>x.main)];for(const m of meshes)for(const u of corners(bb(m))){const [x,y,d]=project(u);minCrop=Math.min(minCrop,x-25,1055-x,y-60,1860-y);req(minCrop>0&&d>0,'crop '+f+' '+minCrop);}
  const lm=[project(g.deck.getWorldPosition(v())),project(origin),project(g.mark.getWorldPosition(v())),...g.sideMarks.map(m=>project(m.getWorldPosition(v()))),...g.rollers.map(x=>project(x.group.getWorldPosition(v())))];landmarks.push(lm);
  if(f>=15){let motion=0;for(let i=f-14;i<=f;i++)motion+=Math.max(...landmarks[i].map((a,j)=>Math.hypot(a[0]-landmarks[i-1][j][0],a[1]-landmarks[i-1][j][1])));minMotion15=Math.min(minMotion15,motion);}
  req(g.sample.material.type==='MeshLambertMaterial'&&g.sample.material.customProgramCacheKey()==='nz-ps1'&&g.sample.material.flatShading,'historical shader binding');
  history.push(sig(q));prev=q;
 }
 for(let f=N-1;f>=0;f--)req(sig(apply(p,g,state(f)))===history[f],'reverse exact');
 req(maxSupportError<1e-6&&maxRollError<1e-6&&maxLinkError<1e-6&&contacts===1920&&travel>3&&turnTravel>8&&maxTurnError<1e-6&&maxHeight-minHeight>1.6&&minMotion15>8,'native geometry/motion '+JSON.stringify({contacts,maxSupportError,maxRollError,travel,minMotion15,maxHeight,minHeight}));
 return {config:p,frames:N,reverse:N,occluded,contacts,maxLinkError,maxSupportError,maxRollError,maxTreadGap,maxGroundError,minCrop,minDepth,minClear,minMotion15,travel,turnTravel,maxTurnError,stroke:maxHeight-minHeight,cameraFixed:true,shader:'nz-ps1'};
}
globalThis.NZ_LP={build,apply,check};
})();
