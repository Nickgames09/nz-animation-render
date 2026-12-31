// NZ original everyday story: dois copos quase iguais, um engano e uma troca.
// Native /roblox STYLE KIT retained: makeStage, makeKid, face/pose and shapes.
import {stateAt} from './timeline.mjs';
const stage=makeStage({sky:'#eddbc2',sunFrom:[-8,19,18],sun:1.65,hemi:1.42,ground:'#ead6b8',shadow:[-13,13,16,-20],env:.34,glow:.30}),{scene,camera}=stage;
const cream='#fff4df',soft='#e5c8a2',oak='#c69462',dark='#526076',mint='#78bbb3',pink='#e7a6a3',gold='#f4c34f';
const n=makeKid({skin:'#f3b986',shirt:'#26a8cf',hoodie:true,pants:'#334d70',hair:['curly','#352638'],shoes:'#eef5f2',sole:'#fef6e4',string:'#ffffff',badge:['bolt','#ffcf49']});
const m=makeKid({skin:'#c98e62',shirt:'#e66e92',pants:'#6e547a',hair:['buns','#432a26'],shoes:'#f2dfda',sole:'#fff6e5',badge:['heart','#fff1d7']});
scene.add(n.root,m.root);
// A warm, entirely original café: tiled floor, pale walls, wooden shelves, rounded counter.
add(scene,block(18,.26,17,{r:.06}),soft,0,-.13,0);
for(let x=-4;x<=4;x++)for(let z=0;z<7;z++){
 const c=(x+z)%2?'#e9c9a7':'#f1d8b9';
 add(scene,block(1.94,.024,1.94,{r:.015}),c,x*2,-.006,z*2-6);
}
add(scene,block(18,10,.38),cream,0,5,-6.2);
add(scene,block(.3,10,13), '#ead7b9',-8.7,5,-.1);
add(scene,block(.3,10,13),'#ead7b9',8.7,5,-.1);
for(let x of [-5.9,5.9]){add(scene,block(.30,9,.20),oak,x,4.5,-5.94);}
add(scene,block(3.85,3.5,.20,{r:.18}),'#9ed4ed',5.15,5.55,-5.94);
for(let x of [-1.9,0,1.9])add(scene,block(.14,3.55,.25),oak,5.15+x,5.55,-5.78);
for(let y of [-1.7,0,1.7])add(scene,block(3.9,.13,.25),oak,5.15,5.55+y,-5.78);
add(scene,block(4.13,.24,.55),oak,5.15,3.86,-5.70);
add(scene,block(7.4,2.32,1.22,{r:.18}),mint,-2.85,1.16,-4.69);
add(scene,block(7.7,.23,1.46,{r:.08}),oak,-2.85,2.44,-4.69);
for(let y of [4.3,6.03]){
 add(scene,block(6.4,.20,.77,{r:.08}),oak,-2.8,y,-5.50);
 for(let i=0;i<5;i++){let x=-5.55+i*1.15;
  add(scene,tube(.28,.56,{top:.32}),i%2?pink:cream,x,y+.39,-5.45);
  add(scene,new THREE.TorusGeometry(.20,.055,8,24),i%2?pink:cream,x+.30,y+.39,-5.45,0,0,0);
 }
}
const machine=group(scene,-4.45,2.58,-4.58);
add(machine,block(2.15,1.55,1.05,{r:.16}),dark,0,.75,0);
add(machine,block(1.98,.30,1.10,{r:.07}),cream,0,1.45,0);
add(machine,block(.28,.48,.30,{r:.03}),gold,.65,.82,.58);
for(let x of [-.47,.13])add(machine,tube(.19,.39),cream,x,.20,.56);
for(let x of [-4.3,0,4.3]){
 add(scene,tube(.055,1.45),dark,x,8.8,-1.1);
 add(scene,tube(.66,.32,{top:.24}),oak,x,8.00,-1.1);
 add(scene,ball(.22),glowing('#fff0d7',1.22),x,7.80,-1.1);
}
// Furniture scale and hand contact: tabletop top is y=2.78, cup bases on exactly that plane.
const table=group(scene,0,0,1.11);
add(table,block(7.35,.22,2.28,{r:.14}),oak,0,2.67,0);
add(table,block(7.14,.17,2.10,{r:.06}),cream,0,2.52,0);
for(let x of [-3.28,3.28])for(let z of [-.8,.8])add(table,block(.28,2.55,.28,{r:.06}),dark,x,1.28,z);
function takeaway(mark){
 const k=group(scene);
 add(k,tube(.25,.70,{top:.36,seg:40}),cream);
 add(k,tube(.26,.09,{top:.265,seg:40}),soft,0,-.345,0);
 add(k,tube(.38,.12,{top:.36,seg:40}),whiteCup,0,.39,0);
 add(k,tube(.045,.42,{seg:16}),mark,-.11,.59,.015,-8);
 add(k,block(.15,.18,.024,{r:.035}),mark,0,.02,.337);
 return k;
}
const whiteCup='#fffdf7',cupA=takeaway('#f4bf36'),cupB=takeaway('#67a9d8');
const cap=[
 caption('IGUAIS?',{t0:.5,t1:2.04,y:1525,size:114,hit:1.12}),
 caption('LIMÃO?!',{t0:3.72,t1:5.35,y:1525,size:113,hit:1.12}),
 caption('É MEU!',{t0:6.57,t1:7.8,y:1525,size:112,hit:1.12}),
 caption('AGORA SIM!',{t0:10.36,y:1525,size:103,hit:1.13})
];
const footBox=new THREE.Box3(),down=new THREE.Vector3(0,-1,0);
function ground(K,q,x,z,yaw){
 // Native pose only updates elbow X; IK writes all axes. Clear previous seek state.
 K.elbowL.rotation.set(0,0,0);K.elbowR.rotation.set(0,0,0);
 pose(K,{...q,x,y:0,z,yaw,sq:1,air:false});
 K.root.updateMatrixWorld(true);
 const min=Math.min(footBox.setFromObject(K.kneeL).min.y,footBox.setFromObject(K.kneeR).min.y);
 K.root.position.y-=min;K.root.updateMatrixWorld(true);
 return Math.min(footBox.setFromObject(K.kneeL).min.y,footBox.setFromObject(K.kneeR).min.y);
}
// The native arm/elbow rig provides two bones. Solve both in trunk-local space to
// put the drawn hand block against the side of the held cup, leaving the cup upright.
function grip(K,side,center,weight){
 if(weight<1e-5)return 0;
 const arm=K['arm'+side],elbow=K['elbow'+side];
 K.root.updateMatrixWorld(true);
 const shoulder=arm.getWorldPosition(new THREE.Vector3()),cup=new THREE.Vector3(...center);
 const horiz=shoulder.clone().sub(cup);horiz.y=0;if(horiz.lengthSq()<1e-6)horiz.set(0,0,-1);else horiz.normalize();
 const desired=cup.clone().addScaledVector(horiz,.60);desired.y-=.105;
 const free=elbow.localToWorld(new THREE.Vector3(0,-.38,0));
 const wanted=free.lerp(desired,weight);
 const local=arm.parent.worldToLocal(wanted.clone()).sub(arm.position);
 const a=.68,b=.38,len=clamp(local.length(),a-b+.002,a+b-.001),dir=local.normalize();
 const pole=new THREE.Vector3(side==='R'?1:-1,-.32,.15);
 pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-4){pole.set(0,0,1).addScaledVector(dir,-dir.z);}
 pole.normalize();
 const along=(a*a-b*b+len*len)/(2*len),perp=Math.sqrt(Math.max(0,a*a-along*along));
 const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,perp);
 const lower=dir.clone().multiplyScalar(len).sub(upper);
 arm.quaternion.setFromUnitVectors(down,upper.normalize());
 elbow.quaternion.setFromUnitVectors(down,lower.applyQuaternion(arm.quaternion.clone().invert()).normalize());
 K.root.updateMatrixWorld(true);
 const actual=elbow.localToWorld(new THREE.Vector3(0,-.38,0));
 return weight>.998?actual.distanceTo(desired):0;
}
function actAt(t,s){
 const reaction=smooth(3.69,4.09,t)*(1-smooth(5.5,6.35,t));
 const solution=smooth(6.55,6.98,t)*(1-smooth(7.25,7.65,t));
 const laugh=smooth(10.36,10.78,t);
 const faceN=t<3.3?'grin':t<3.71?'focus':t<4.28?'wince':t<6.30?'worry':t<9.40?'sideeye':t<10.36?'focus':'happy';
 const faceM=t<3.72?'smile':t<4.35?'shock':t<6.52?'happy':t<7.35?'grin':t<10.36?'smile':'happy';
 let qn=mix(POSES.stand(t),{...POSES.shrug(),face:'worry'},reaction*.44);
 qn=mix(qn,{...POSES.stand(t),armL:[42,36,24],head:[-2,1,4],face:'happy'},laugh*.66);
 let qm=mix(POSES.stand(t,1.3),{...POSES.stand(t),armL:[18,25,55],armR:[52,16,45],lean:6,head:[1,-15,-6]},reaction*.77);
 qm=mix(qm,{...POSES.stand(t),armL:[58,-26,36],head:[6,-22,3],face:'grin'},solution);
 qm=mix(qm,{...POSES.stand(t),armR:[35,38,24],head:[-4,-8,-4],lean:-2},laugh*.7);
 const nFace={...qn,face:faceN,head:[(5+6*reaction)*(1-laugh),8*reaction+4*solution,-5*reaction+3*laugh]};
 const mFace={...qm,face:faceM,head:[3+2*solution,-6-18*reaction-8*solution,-3*reaction]};
 const feet=[ground(n,nFace,-1.92,.52,8+12*reaction),ground(m,mFace,1.92,.52,-11-9*reaction)];
 cupA.position.set(...s.A);cupB.position.set(...s.B);
 // Keep labels readable; one subtle tilt when the cup reaches the lips, not a spill.
 cupA.rotation.set(.03*smooth(3.18,3.55,t)*(1-smooth(3.87,4.2,t)),0,0);
 cupB.rotation.set(.025*smooth(10,10.24,t)*(1-smooth(10.36,10.58,t)),0,0);
 const errN=grip(n,'R',s[s.n.cup],s.n.weight),errM=grip(m,'L',s[s.m.cup],s.m.weight);
 if(Math.max(errN,errM)>.065)throw Error('grip unreachable '+JSON.stringify({t,errN,errM,s}));
 return {feet,errN,errM};
}
function renderAt(t){
 const s=stateAt(t);const act=actAt(s.t,s);
 // Two sustained views connected by a gentle move, not a gameplay camera.
 // First holds the pickup and reaction; second stays close on the swap and payoff.
 const C=track(t,[[0,[.12,5.60,12.6,.0,3.25,.50]],[4.75,[-.38,5.36,11.95,-.08,3.24,.50]],[6.2,[-1.50,5.55,12.1,-.03,3.24,.50]],[9.3,[-1.24,5.47,11.95,0,3.25,.45]],[12,[-1.10,5.40,11.80,0,3.22,.45]]]);
 camera.position.set(C[0],C[1],C[2]);camera.lookAt(C[3],C[4],C[5]);camera.updateMatrixWorld();
 stage.render();cap.forEach(f=>f(t));
 const nh=n.head.getWorldPosition(new THREE.Vector3()).project(camera),mh=m.head.getWorldPosition(new THREE.Vector3()).project(camera);
 return {t:s.t,feet:act.feet,grip:[act.errN,act.errM],head:[nh.x,nh.y,mh.x,mh.y],wrong:s.wrong,resolved:s.resolved,cupDist:Math.hypot(...s.A.map((a,i)=>a-s.B[i]))};
}
window.seek=renderAt;
window.addEventListener('hf-seek',(e)=>renderAt(e.detail.time));
renderAt(window.__hfThreeTime||0);
