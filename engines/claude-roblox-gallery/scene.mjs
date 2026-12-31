// Original generic NZ everyday short. Native /roblox STYLE KIT exactly retained.
import {stateAt,solveLeg,START,DIR,YAW} from './timeline.mjs';
const stage=makeStage({sky:'#dce9ef',sunFrom:[-10,19,14],sun:1.55,hemi:1.5,ground:'#e5d3bb',shadow:[-15,15,18,-23],env:.34,glow:.23}),{scene,camera}=stage;
const A=makeKid({skin:'#e2a879',shirt:'#567fa9',hoodie:true,pants:'#3d526c',hair:['swoop','#513b36'],shoes:'#f6efe5',sole:'#ffffff',string:'#d9e4ef'});
const B=makeKid({skin:'#b97e58',shirt:'#82b694',pants:'#5f5b79',hair:['bob','#403044'],shoes:'#eee8df',sole:'#ffffff',sleeveBand:'#d8e6d7'});
scene.add(A.root,B.root);
// Original neighborhood gallery, not a game map. Foreground open for readable feet.
add(scene,block(22,.26,17,{r:.06}),'#d9bd9e',0,-.13,0);
for(let x=-5;x<=5;x++)for(let z=-3;z<=4;z++)add(scene,block(1.97,.014,1.97,{r:.02}),(x+z)%2?'#dcc6aa':'#eddbc1',2*x,-.004,z*2);
add(scene,block(22,9,.35),'#e5e3d9',0,4.5,-5.6);
add(scene,block(.25,9,15),'#e3dac9',-10.8,4.5,0);add(scene,block(.25,9,15),'#d7dfd8',10.8,4.5,0);
add(scene,block(22,.23,.21),'#94aaa4',0,.25,-5.32);
for(let x of [-6.8,0,6.8]){
 add(scene,block(4.0,.12,.65,{r:.05}),'#b89a75',x,6.9,-5.0);
 add(scene,block(.12,1.0,.12),'#52606d',x,7.5,-5.1);
}
function wallArt(x,col,accent){
 const q=group(scene,x,4.6,-5.28);
 add(q,block(2.40,2.10,.15,{r:.07}),'#b9946c');add(q,block(2.17,1.87,.17,{r:.02}),col,0,0,.08);
 add(q,ball(.48),accent,-.42,.36,.22).scale.z=.10;add(q,block(1.55,.42,.08,{r:.08}),'#9fbaba',.1,-.48,.20,-2,0,-12);
}
wallArt(-6.7,'#f3e6cb','#d9a364');wallArt(6.5,'#d6e4e4','#a9b8db');
const stand=group(scene,.15,0,.35);
add(stand,block(2.1,.2,1.3,{r:.10}),'#b89472',0,.10,0);
for(const x of [-.52,.52])add(stand,block(.23,3.78,.22,{r:.06}),'#b89a78',x,1.89,-.10);
add(stand,block(1.5,.26,.22,{r:.05}),'#b89a78',0,3.63,-.13);
const pivot=group(scene,.15,3.76,.35);
// A little sun, meadow, and potted flower make the orientation readable without text.
add(pivot,block(1.83,1.71,.19,{r:.10}),'#9b6f4d',0,0,0);
add(pivot,block(1.59,1.47,.13,{r:.03}),'#afdbed',0,0,.12);
add(pivot,block(1.53,.47,.08,{r:.04}),'#8fbf83',0,-.465,.205);
add(pivot,ball(.22),'#ffd45c',-.48,.44,.22).scale.z=.12;
add(pivot,block(.12,.47,.07,{r:.03}),'#447c5b',.33,-.03,.22);
for(let k=0;k<6;k++){const a=k*Math.PI/3;add(pivot,ball(.17),'#ed8c80',.33+.19*Math.cos(a),.26+.19*Math.sin(a),.235).scale.z=.12;}
add(pivot,ball(.12),'#ffdc69',.33,.26,.25).scale.z=.15;
add(pivot,block(.43,.30,.08,{r:.03}),'#c27f64',.33,-.41,.23);
const knob=group(pivot,0,0,.30);add(knob,ball(.13),'#e7c882',0,0,0);
const cap=[
 caption('UÉ...',{t0:5.95,t1:7.48,y:1515,size:103,hit:1.05}),
 caption('AO CONTRÁRIO!',{t0:8.58,t1:10.27,y:1515,size:94,hit:1.05}),
 caption('AGORA SIM.',{t0:12.15,t1:14.95,y:1515,size:98,hit:1.05})
];
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),down=V(0,-1,0),footBox=new THREE.Box3();
const sole=(K,k)=>K['knee'+k].localToWorld(V(0,-.95,.05));
const floorY=(K,k)=>footBox.setFromObject(K['knee'+k]).min.y;
function resetIK(K){K.elbowL.rotation.set(0,0,0);K.elbowR.rotation.set(0,0,0);}
function animateWalker(s){
 const {gait:g,t}=s,step=Math.sin(g.phase),w=g.walk,breath=.75*Math.sin(t*2.0);
 // Quiet natural swing, no heroic native run. Native shoulders/elbows and geometry unchanged.
 const walk={...POSES.stand(t),armL:[19*step,6,14],armR:[-19*step,6,14],lean:4,twist:4*step,head:[-3,0,1.5*step]};
 const face=s.laugh>.3?'happy':s.notice>.38?'sideeye':s.grip>.2?'focus':'smile';
 let q=mix(POSES.stand(t),walk,w);
 q={...q,x:g.x,y:0,z:g.z,yaw:YAW,air:true,sq:1,tilt:0,side:0,
    twist:q.twist-49*s.turn,lean:q.lean+2*s.notice+breath,roll:2*s.notice,
    head:[-4*s.notice+3*s.laugh,-10*s.turn+7*s.notice,-5*s.notice+2*s.laugh],face};
 resetIK(A);pose(A,q);A.tilt.position.y=g.hip;
 for(const side of ['L','R']){
  const v=g[side],k=solveLeg(v.s-g.pelvis,g.hip,v.clearance);
  A['leg'+side].rotation.set(k.alpha,0,0);A['knee'+side].rotation.set(k.beta,0,0);
 }
 A.root.updateMatrixWorld(true);
 const planted=g.step<0?['L','R']:[g.support];
 const base=Math.min(...planted.map(k=>floorY(A,k)));A.root.position.y-=base;A.root.updateMatrixWorld(true);
 const err=[],feet=[];
 for(const side of ['L','R']){
  const sgn=side==='L'?-1:1,angle=YAW*Math.PI/180,a=g[side];
  const target=[START[0]+DIR[0]*a.s+Math.cos(angle)*sgn*.505,START[1]+DIR[1]*a.s-Math.sin(angle)*sgn*.505];
  const x=sole(A,side);err.push(Math.hypot(x.x-target[0],x.z-target[1]));feet.push(floorY(A,side));
 }
 return {err,feet,support:g.step<0?'both':g.support};
}
function animateFriend(s){
 const t=s.t,face=s.laugh>.25?'happy':s.notice>.45?'shock':s.point>.4?'grin':'smile';
 const base=POSES.stand(t,1.4),notice={...base,armL:[24,67,16],head:[2,-22,-8],lean:2,face:'shock'};
 let q=mix(base,notice,s.point);
 q=mix(q,{...base,armR:[12,24,19],head:[-4,-12,4],face:'happy'},s.laugh*.8);
 resetIK(B);pose(B,{...q,x:2.35,y:0,z:.30,yaw:-18,sq:1,face,legL:[0,0,4],legR:[0,0,4],head:[q.head[0],q.head[1],q.head[2]]});
 B.root.updateMatrixWorld(true);B.root.position.y-=Math.min(floorY(B,'L'),floorY(B,'R'));B.root.updateMatrixWorld(true);
 return [floorY(B,'L'),floorY(B,'R')];
}
// Same audited two-bone native hand contact concept as café; solve with exact
// shoulder→elbow .68, elbow→hand-center .38, and actual visible central pivot knob.
function contact(K,side,center,weight){
 if(weight<1e-6)return 0;
 const arm=K['arm'+side],el=K['elbow'+side];K.root.updateMatrixWorld(true);
 const shoulder=arm.getWorldPosition(V()),toward=shoulder.clone().sub(center);toward.y=0;
 if(toward.lengthSq()<1e-7)toward.set(0,0,1);else toward.normalize();
 const desired=center.clone().addScaledVector(toward,.42);
 const from=el.localToWorld(V(0,-.38,0));const wanted=from.lerp(desired,weight);
 const local=arm.parent.worldToLocal(wanted.clone()).sub(arm.position);
 const a=.68,b=.38,len=clamp(local.length(),a-b+.002,a+b-.001),dir=local.normalize();
 const pole=V(side==='R'?1:-1,-.34,.18);pole.addScaledVector(dir,-pole.dot(dir));
 if(pole.lengthSq()<1e-5)pole.set(0,0,1).addScaledVector(dir,-dir.z);pole.normalize();
 const along=(a*a-b*b+len*len)/(2*len),perp=Math.sqrt(Math.max(0,a*a-along*along));
 const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,perp),lower=dir.clone().multiplyScalar(len).sub(upper);
 arm.quaternion.setFromUnitVectors(down,upper.normalize());el.quaternion.setFromUnitVectors(down,lower.applyQuaternion(arm.quaternion.clone().invert()).normalize());
 K.root.updateMatrixWorld(true);const error=el.localToWorld(V(0,-.38,0)).distanceTo(desired);
 return weight>.995?error:0;
}
function screenBox(obj){
 const b=new THREE.Box3().setFromObject(obj),xs=[],ys=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
  const p=V(x,y,z).project(camera);xs.push(p.x);ys.push(p.y);
 }
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
function seekGallery(raw){
 const s=stateAt(raw),a=animateWalker(s),b=animateFriend(s);
 pivot.rotation.z=s.pictureAngle;pivot.updateMatrixWorld(true);
 const grip=contact(A,'R',knob.getWorldPosition(V()),s.grip);
 const c=s.camera;camera.position.set(...c.slice(0,3));camera.lookAt(...c.slice(3));camera.updateMatrixWorld();
 stage.render();cap.forEach(f=>f(s.t));
 const boxes=[screenBox(A.root),screenBox(B.root),screenBox(pivot)],head=[A.head.getWorldPosition(V()).project(camera),B.head.getWorldPosition(V()).project(camera)];
 // Actual rig contact and full character boxes, not just center of head.
 const info={t:s.t,feet:a.feet,footError:a.err,support:a.support,friendFeet:b,grip,pictureAngle:s.pictureAngle,gripWeight:s.grip,boxes,
  faceCenters:head.map(x=>[x.x,x.y]),solved:s.solved};
 return info;
}
window.seek=seekGallery;window.addEventListener('hf-seek',e=>seekGallery(e.detail.time));seekGallery(window.__hfThreeTime||0);
