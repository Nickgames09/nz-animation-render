// NZ native P01: exact Geo visual-plan imported by adapter. No audio, no other shot implementation.
import visual from './visual-data.mjs';
import {createTimeline} from './timeline.mjs';
const pilot=createTimeline(visual,'P01'),plan=visual.pilot.plan;
const stage=makeStage({sky:'#eed9c5',sunFrom:[-7,15,13],sun:1.80,hemi:1.35,ground:'#e0c8ad',shadow:[-13,13,15,-18],env:.33,glow:.24}),{scene,camera}=stage;
const stone='#e8d8c3',warm='#f8e9d5',trim='#9f826d',wood='#a97555',doorMetal='#a9aba8',dark='#535d64',charcoal='#343e47',brass='#d7af65',skin='#ecb386';
// Hall architecture from Geo P01: elevator background center, corridor receding at right.
add(scene,block(18,.22,25,{r:.035}),stone,0,-.11,-3);
for(let ix=-4;ix<=4;ix++)for(let iz=-7;iz<=4;iz++)add(scene,block(1.97,.025,1.97,{r:.01}),((ix+iz)%2)?'#e5cdb5':'#f2dfc8',ix*2,-.006,iz*2);
add(scene,block(5.55,9,.38),warm,-5.14,4.5,-5.2);
add(scene,block(1.1,9,.38),warm,2.95,4.5,-5.2);
add(scene,block(3.36,9,.38),warm,7.38,4.5,-5.2);
add(scene,block(5.2,3.15,.38),warm,0,7.42,-5.2);
add(scene,block(.38,9,15),warm,-7.85,4.5,1.8);
add(scene,block(.44,9,14),warm,8.25,4.5,-.4);
add(scene,block(.35,9,12), '#d5c1a8',3.62,4.5,-11.28);
add(scene,block(.35,9,12),'#e3d0bb',5.95,4.5,-11.28);
add(scene,block(2.30,9,.38),'#cbb8a4',4.78,4.5,-17.1);
for(let z of [-6.8,-10.8,-14.8]){
 add(scene,block(.12,3.9,1.8,{r:.04}),wood,5.70,1.95,z);
 add(scene,ball(.075),brass,5.56,1.85,z+.6);
 add(scene,block(1.3,.11,.75,{r:.04}),glowing('#fff2d6',.9),4.7,7.7,z);
}
for(let z of [-2,2]){
 add(scene,tube(.055,1.3),trim,-.4,8.2,z);
 add(scene,tube(.75,.32,{top:.33}),wood,-.4,7.39,z);
 add(scene,ball(.23),glowing('#fff1d9',1.16),-.4,7.24,z);
}
// Closed elevator doors and visible seam. No cabin travel in this pilot.
const door=group(scene,0,0,-5.0);
add(door,block(4.7,5.95,.37,{r:.07}),trim,0,2.975,0);
const leftDoor=add(door,block(2.05,5.52,.20,{r:.045}),doorMetal,-1.04,2.76,.235);
const rightDoor=add(door,block(2.05,5.52,.20,{r:.045}),doorMetal,1.04,2.76,.235);
add(door,block(.08,5.42,.03),charcoal,0,2.76,.37);
for(let x of [-2.25,2.25])add(door,block(.23,5.8,.15,{r:.04}),brass,x,2.90,.37);
add(door,block(4.45,.25,.16,{r:.04}),brass,0,5.80,.37);
add(door,block(.92,.42,.10,{r:.055}),dark,0,6.34,.34);
add(door,block(.22,.08,.04,{r:.03}),glowing('#eedaa2',.42),0,6.34,.416);
// Beveled call panel housing and actual button travel; six status lights remain unlit in P01.
const panel=group(scene,-2.9,0,-4.15);panel.rotation.y=-Math.PI/4;
add(scene,block(.74,5.7,1.27,{r:.05}),trim,-2.7,2.85,-4.78);
const housing=add(panel,block(.72,2.80,.24,{r:.08}),dark,0,4.05,0);
const statusLights=[];
for(let i=0;i<6;i++){const y=5.02-i*.235;add(panel,tube(.127,.055,{seg:28}),brass,0,y,.135,90);const m=new THREE.MeshStandardMaterial({color:'#34434c',roughness:.70,emissive:'#000000',emissiveIntensity:0});statusLights.push(add(panel,tube(.087,.068,{seg:28}),m,0,y,.165,90));}
add(panel,new THREE.TorusGeometry(.198,.037,10,32),brass,0,3.38,.157);
const buttonMat=new THREE.MeshStandardMaterial({color:'#d1c1a5',roughness:.56,emissive:'#ffcf65',emissiveIntensity:.05});
const button=add(panel,tube(.163,.22,{seg:32}),buttonMat,0,3.38,.27,90);
// Soft foreground notice board and small plant: procedural alpha textures, no external images.
// This approximates out-of-focus foreground using texture blur; no change to native renderer.
function softSprite(x,y,z,w,h,draw){const tex=paint(192,256,(g,W2,H2)=>{g.clearRect(0,0,W2,H2);g.filter='blur(3px)';draw(g,W2,H2);g.filter='none'});const m=new THREE.SpriteMaterial({map:tex,transparent:true,depthWrite:false});const o=new THREE.Sprite(m);o.position.set(x,y,z);o.scale.set(w,h,1);scene.add(o);return o;}
softSprite(-5.31,3.56,-1.14,1.34,1.82,(g,w,h)=>{g.fillStyle='#90684b';g.fillRect(15,10,w-30,h-20);g.fillStyle='#b4936f';g.fillRect(25,20,w-50,h-40);for(let i=0;i<4;i++){let x=34+i%2*62,y=31+Math.floor(i/2)*94;g.fillStyle=i%2?'#f4e5ca':'#eddecd';g.fillRect(x,y,53,76);g.fillStyle='#a39c89';for(let l=0;l<4;l++)g.fillRect(x+8,y+12+l*12,36,3);}});
softSprite(-5.0,1.00,-.14,1.28,1.78,(g,w,h)=>{g.fillStyle='#b7734f';g.beginPath();g.moveTo(51,171);g.lineTo(145,171);g.lineTo(131,244);g.lineTo(67,244);g.closePath();g.fill();for(const a of [-1.05,-.46,0,.58,1.04]){g.save();g.translate(96,182);g.rotate(a);g.fillStyle='#5b8a65';g.beginPath();g.ellipse(0,-51,19,68,0,0,Math.PI*2);g.fill();g.restore()}});
const n=makeKid({skin,shirt:'#2f84cf',pants:'#485666',hair:['short','#48382e'],shoes:'#e9ebe4',sole:'#f9f3e9'});
const backwards=group(n.head);HATS.cap(backwards,plastic('#536b85'));backwards.rotation.y=Math.PI;scene.add(n.root);
// A single small block-shaped index fingertip: native hand geometry retained, no hand model swap.
const TIP=1.11;add(n.elbowR,block(.22,.24,.22,{r:.055}),skin,0,-.99,0);
const floorY=.007,footBox=new THREE.Box3(),down=new THREE.Vector3(0,-1,0);
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
let plantedAnchor;
function groundNico(s){
 n.elbowL.rotation.set(0,0,0);n.elbowR.rotation.set(0,0,0); // reset IK state after every seek (cafe fix)
 const q=POSES.stand(s.t);
 pose(n,{...q,x:-4.35,y:0,z:-2.47,yaw:80,air:false,sq:1,tilt:0,side:0,lean:0,twist:0,roll:0,legL:[0,0,0],legR:[s.footDeg,0,s.footDeg],armL:[5,8,10],armR:[4,8,10],head:[s.headPitch,s.headTurn,s.headTip],face:s.expression});
 n.root.updateMatrixWorld(true);
 const lowest=footBox.setFromObject(n.kneeL).min.y;n.root.position.y+=floorY-lowest;n.root.updateMatrixWorld(true);
 const l=footBox.setFromObject(n.kneeL).clone(),r=footBox.setFromObject(n.kneeR).clone(),center=l.getCenter(V());
 return {leftFoot:l.min.y-floorY,rightFoot:r.min.y-floorY,drift:plantedAnchor?center.distanceTo(plantedAnchor):0,center};
}
plantedAnchor=groundNico(pilot.stateAtFrame(0)).center.clone();
// Same two-bone shoulder/elbow method as native cafe, using fingertip length instead of cup-center length.
function reachTip(s){
 const arm=n.armR,elbow=n.elbowR;n.root.updateMatrixWorld(true);panel.updateMatrixWorld(true);
 const desired=panel.localToWorld(V(0,3.38,s.tipZ));const free=elbow.localToWorld(V(0,-TIP,0));const wanted=free.clone().lerp(desired,s.reach);
 if(s.reach>1e-7){
  const local=arm.parent.worldToLocal(wanted.clone()).sub(arm.position),a=.68,b=TIP,raw=local.length();
  const len=clamp(raw,Math.abs(a-b)+.002,a+b-.001),dir=local.clone().normalize(),pole=V(0,-1,.035);
  pole.addScaledVector(dir,-pole.dot(dir));if(pole.lengthSq()<1e-4)pole.set(1,0,0).addScaledVector(dir,-dir.x);pole.normalize();
  const along=(a*a-b*b+len*len)/(2*len),perp=Math.sqrt(Math.max(0,a*a-along*along));
  const upper=dir.clone().multiplyScalar(along).addScaledVector(pole,perp),lower=dir.clone().multiplyScalar(len).sub(upper);
  arm.quaternion.setFromUnitVectors(down,upper.normalize());
  elbow.quaternion.setFromUnitVectors(down,lower.applyQuaternion(arm.quaternion.clone().invert()).normalize());n.root.updateMatrixWorld(true);
 }
 const tip=elbow.localToWorld(V(0,-TIP,0)),face=panel.localToWorld(V(0,3.38,s.buttonFaceZ));
 return {tipError:s.reach>.998?tip.distanceTo(desired):0,contactError:s.press?tip.distanceTo(face):0,tip};
}
function boundsOf(o,relative=null){
 const box3=new THREE.Box3();o.traverse(m=>{if(!m.isMesh||!m.geometry)return;m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;if(!b)return;
  for(let x of [b.min.x,b.max.x])for(let y of [b.min.y,b.max.y])for(let z of [b.min.z,b.max.z]){const w=m.localToWorld(V(x,y,z));if(relative)relative.worldToLocal(w);box3.expandByPoint(w)}});
 return box3;
}
// Check the arm against panel housing in panel-local space, preserving intentional tip/button contact.
function armHousingPenetration(){
 let max=0;
 n.armR.traverse(m=>{if(!m.isMesh||!m.geometry)return;const b=boundsOf(m,panel);
  const overlaps=b.max.x>-.36&&b.min.x<.36&&b.max.y>2.65&&b.min.y<5.45&&b.max.z>-.12&&b.min.z<.12;
  if(overlaps)max=Math.max(max,Math.min(.12,b.max.z)-Math.max(-.12,b.min.z));});
 return max;
}
function screenBounds(o){
 const b=new THREE.Box3().setFromObject(o);let xs=[],ys=[];
 for(let x of [b.min.x,b.max.x])for(let y of [b.min.y,b.max.y])for(let z of [b.min.z,b.max.z]){const p=V(x,y,z).project(camera);xs.push(p.x);ys.push(p.y)}
 return [Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
}
// Preserve Geo's exact visual caption. Use native short-line overlay; no inferred audio synchronization.
const text=plan.texto;const pre=text.slice(0,text.indexOf(plan.destaque)).trim(),rest=text.slice(text.indexOf(plan.destaque));
const first='Nico apertou o botão',second=pre.slice(first.length).trim();if(first+' '+second+' '+rest!==text)throw Error('visual caption source mismatch');
const caps=[caption(first,{t0:.28,t1:5,y:1415,size:67,hit:1.04}),caption(second,{t0:.28,t1:5,y:1493,size:66,hit:1.04}),caption(rest,{t0:91/30,t1:5,y:1571,size:75,hit:1.08})];
svg.lastElementChild.style.fill='#ffd24e';
function renderAt(t,draw=true){
 const s=pilot.stateAt(t);button.position.z=.27-s.buttonDepression;buttonMat.emissiveIntensity=.035+.50*s.pressWeight;
 const feet=groundNico(s),contact=reachTip(s),c=track(t,[[0,[4.75,5.76,14.25,-1.91,3.15,-4]],[5,[4.13,5.54,13.1,-1.94,3.05,-4]]]); // Widen and center actual geometry; retain gentle push-in.
 camera.position.set(c[0],c[1],c[2]);camera.lookAt(c[3],c[4],c[5]);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);if(draw){stage.render();caps.forEach(fn=>fn(t))}
 const head=n.head.getWorldPosition(V()).project(camera),bp=button.getWorldPosition(V()).project(camera),l=n.kneeL.getWorldPosition(V()).project(camera),r=n.kneeR.getWorldPosition(V()).project(camera);
 return {global_frame:s.global_frame,t,feet:[feet.leftFoot,feet.rightFoot],plantDrift:feet.drift,
  tipError:contact.tipError,contactError:contact.contactError,press:s.press,pressCompleted:s.pressCompleted,buttonDepression:s.buttonDepression,
  panelLights:s.panelLights,doorClosed:s.doorClosed&&leftDoor.position.x===-1.04&&rightDoor.position.x===1.04,head:[head.x,head.y],headBounds:screenBounds(n.head),doorBounds:screenBounds(door),buttonScreen:[bp.x,bp.y],buttonBounds:screenBounds(button),feetScreen:[l.x,l.y,r.x,r.y],
  housingPenetration:armHousingPenetration(),pause:s.pause};
}
window.seek=renderAt;window.preflightGeometry=t=>renderAt(t,false);window.addEventListener('hf-seek',e=>renderAt(e.detail.time));renderAt(window.__hfThreeTime||0);
