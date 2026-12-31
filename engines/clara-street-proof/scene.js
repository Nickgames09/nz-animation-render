// Original NZ story and scene direction. Clara's Apache-2 visual modules remain generic.
import * as THREE from 'three';
import { Avatar } from './engine/avatar/build.js';
import { evalClip } from './engine/anim/clips.js';
import { evalCamera } from './engine/camera/eval.js';
import { applyLook, contactShadow } from './engine/looks/index.js';
import { buildTownStreet } from './engine/sets/townStreet.js';
const W=720,H=1280,DUR=6,FPS=60;
const V=(x,y,z)=>new THREE.Vector3(x,y,z),rad=x=>x*Math.PI/180,clamp=x=>Math.min(1,Math.max(0,x));
const ease=(a,b,t)=>{let u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
const mix=(a,b,u)=>a+(b-a)*u;
const scene=new THREE.Scene(), camera=new THREE.PerspectiveCamera(47,W/H,.1,200);
const renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#view'),antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.20;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
const look={sky:{top:'#778ec2',horizon:'#f0bc9a',gradientHeight:.45,haze:'#e7b293',hazeHeight:.045,cloudLight:'#f6cdbc',cloudDark:'#a997ad',cloudCover:.20,cloudScale:1.2,cloudSeed:71},fog:{color:'#a8aabf',density:.011},lights:{hemi:{sky:'#cbdafa',ground:'#76606c',intensity:1.45},key:{color:'#ffe1b3',intensity:2.7,from:[-.72,.56,.62],shadow:true}}};
const sun=applyLook(scene,look,V(-1,2,0),17);sun.shadow.mapSize.set(1024,1024);sun.shadow.bias=-.00025;
buildTownStreet(scene,{seed:721,ground:{stone:'#b9ada2',stoneDark:'#827d80',gap:'#635e69',repeat:19,sett:16},
 houses:{sides:['left','right'],x:7.5,z0:12,z1:-62,gap:3,width:[9,13],depth:8,height:[7,10],roof:[2.6,4.3],wall:'#d4b7a6',wallDark:'#98828e',roofColor:'#52746f',roofDark:'#465762',window:'#30465a',windowLit:'#f6cc92',lit:.48,trim:'#ede4d7'},kerb:{x:6.0,height:.22,color:'#c7b3a4'},bowls:null});
// Distinct original square props, all made from geometry, no stock photos/textures.
const mat=(color,roughness=.78)=>new THREE.MeshStandardMaterial({color,roughness});
const dark=mat('#45566a'),trim=mat('#735748'),wood=mat('#a47754'),gold=mat('#f6bc64'),cream=mat('#f5dfbc'),teal=mat('#397b7c');
function mesh(geo,m,x,y,z,parent=scene,shadow=true){const o=new THREE.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;parent.add(o);return o}
const box=(x,y,z,w,h,d,m,parent=scene)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z,parent);
for(const side of [-1,1])for(const z of [-18,-2,9]){
 const x=side*6.25;mesh(new THREE.CylinderGeometry(.16,.22,4.7,10),dark,x,2.35,z);
 box(x,4.86,z,.86,.19,.83,dark);box(x,4.59,z,.62,.47,.62,cream);
 const gl=mesh(new THREE.SphereGeometry(.10,7,5),new THREE.MeshBasicMaterial({color:'#ffe2ba'}),x,4.58,z);
}
for(const [x,z] of [[-6.2,-7],[6.1,-4],[-6.0,6],[6.2,9]]){
 box(x,.38,z,2.8,.75,1.45,wood);for(let j=0;j<5;j++){const h=1+j%3*.35;mesh(new THREE.DodecahedronGeometry(.55*h,0),mat(j%2?'#597d67':'#6b9477'),x+(j-2)*.45,1.0+.3*h,z);}
}
const lia=new Avatar({skin:'#d4a178',hair:{style:'ponytail',color:'#54413f'},outfit:{torso:{kind:'varsity',color:'#198d90',strip:'#e2d2ab',trim:'#f8ecce'},sleeves:{color:'#198d90',length:.93},legs:{color:'#344c69',length:1,shoes:'#f3e4d2'}}},'blank');
const ivo=new Avatar({skin:'#b77f57',hair:{style:'spikyTop',color:'#302f46'},outfit:{torso:{kind:'stripes',color:'#c56955',color2:'#f1d0a2',bands:5},sleeves:{color:'#c56955',length:.92},legs:{color:'#384961',length:1,shoes:'#f5e4d1'}}},'worried');
scene.add(lia.root,ivo.root);
const lh=lia.handAnchor('R'),ih=ivo.handAnchor('L');
const sh1=contactShadow(3.45,.50),sh2=contactShadow(3.45,.50);scene.add(sh1,sh2);
const parcel=new THREE.Group();scene.add(parcel);
box(0,0,0,.80,.64,.70,gold,parcel);box(0,0,0,.11,.67,.73,teal,parcel);box(0,0,0,.83,.67,.11,teal,parcel);
box(0,.36,0,.34,.06,.30,cream,parcel);
const pickupT=2.20, transferT=4.55;
function setActors(t){
 let approach=ease(0,1.40,t),carry=ease(2.36,4.0,t);
 let x=-7.4+2.9*approach+3.2*carry, dist=2.9*approach+3.2*carry;
 let w=(ease(0,.17,t)*(1-ease(1.19,1.4,t)))+(ease(2.36,2.52,t)*(1-ease(3.82,4,t)));
 let pose=evalClip('walk',dist/4.6*20);for(let k in pose)pose[k]*=w;
 const groundOffset=h=>2-2*Math.cos(rad(h))-.5*Math.abs(Math.sin(rad(h)));
 pose.rootY=-Math.min(groundOffset(pose['L.hipPitch']||0),groundOffset(pose['R.hipPitch']||0));
 if(t>=1.4&&t<=transferT)pose['R.shoulderPitch']=65*ease(1.4,pickupT,t)+25*ease(4.0,transferT,t);
 else if(t>transferT)pose['R.shoulderPitch']=90*(1-ease(transferT,5.14,t));
 pose.headPitch=6*ease(1.4,1.76,t)-6*ease(2.15,2.48,t);
 pose.headYaw=mix(-8,0,ease(4.0,4.55,t));pose.headRoll=3*Math.sin(t*2)*w;
 const z=-.74*Math.sin(Math.PI*carry);lia.root.position.set(x,0,z);lia.root.rotation.y=rad(90+12*Math.sin(2*Math.PI*carry));lia.setPose(pose);
 const ip={'L.shoulderPitch':90*ease(4.02,transferT,t)-25*ease(transferT,5.30,t),headYaw:mix(5,-13,ease(4.55,5.35,t)),headPitch:6*ease(4.0,4.4,t)-10*ease(4.55,5.2,t),headRoll:2*Math.sin(t*3)};
 if(t>=5.15)ip['R.shoulderPitch']=20*Math.sin(Math.PI*ease(5.15,5.98,t));
 ivo.root.position.set(2.7,0,0);ivo.root.rotation.y=rad(-90);ivo.setPose(ip);
 lia.setExpression(t<1.4?'blank':t<2.24?'mouthSmall':t<4.45?'neutralTalk':'happyArcs',{blink:(t%2.6)>.0&&(t%2.6)<.08,look:[.01,.02]});
 ivo.setExpression(t<4.05?'worried':t<transferT?'stunned':'bigHappy',{blink:(t+1.05)%2.8<.08,look:[-.015,0]});
 sh1.position.x=x;sh1.position.z=z;sh2.position.x=2.7;sh2.position.z=0;
 scene.updateMatrixWorld(true);
}
const offset=V(0,.32,0);setActors(pickupT);const pickup=lh.getWorldPosition(V(0,0,0)).add(offset);
const top=pickup.y-.32;box(pickup.x,top-.19,pickup.z,1.8,.38,1.55,teal);
box(pickup.x,(top-.38)/2,pickup.z,.58,top-.38,.58,dark);box(pickup.x,.12,pickup.z,1.10,.24,1.05,dark);
setActors(transferT);const handoffA=lh.getWorldPosition(V(0,0,0));const handoffB=ih.getWorldPosition(V(0,0,0));const transferError=handoffA.distanceTo(handoffB);
const shots=[
 {a:0,b:1.40,fov:51,cam0:[-1.8,6.5,23],t0:[-2.0,2.65,0],cam1:[-1.1,5.8,19.6],t1:[-2.15,2.7,0],cap:'UM PACOTE PERDIDO'},
 {a:1.40,b:2.36,fov:41,cam0:[1.1,4.8,8.7],t0:[-3.45,3.55,.8],cam1:[.3,4.45,7.55],t1:[-3.52,3.47,1.05],cap:'LIA ENCONTROU'},
 {a:2.36,b:4.0,fov:48,cam0:[3.1,5.65,14],t0:[-3.0,2.7,.1],cam1:[3.55,5.1,13.0],t1:[.0,2.8,0],cap:'ELA LEVOU DE VOLTA'},
 {a:4.0,b:4.95,fov:48,cam0:[.7,4.65,13.5],t0:[.70,3.0,0],cam1:[.4,4.3,12.2],t1:[.70,3.15,.05],cap:'ERA DE IVO!'},
 {a:4.95,b:6,fov:42,cam0:[-.8,5.1,8.5],t0:[2.65,4.02,.1],cam1:[-.75,5.02,7.1],t1:[2.65,4.05,.15],cap:'CHEGOU A TEMPO'}
];
const cap=document.querySelector('#cap');
function draw(t){
 t=Math.min(DUR-1/FPS,Math.max(0,t));setActors(t);
 const holder=t<pickupT?null:t<transferT?lh:ih;
 parcel.position.copy(holder?holder.getWorldPosition(V(0,0,0)).add(offset):pickup);
 parcel.rotation.set(0,t<transferT?0:.16,0);
 let shot=shots.find(q=>t>=q.a&&t<q.b)||shots.at(-1);camera.fov=shot.fov;camera.updateProjectionMatrix();
 evalCamera(camera,{fov:shot.fov,keys:[{f:0,pos:shot.cam0,target:shot.t0},{f:(shot.b-shot.a)*30,pos:shot.cam1,target:shot.t1,ease:'sine'}]},(t-shot.a)*30);
 renderer.render(scene,camera);renderer.getContext().finish();cap.textContent=shot.cap;
}
window.DUR=DUR;window.seek=draw;window.qa=()=>({transferError,pickup:pickup.toArray(),fps:FPS,shots:shots.length,renderer:renderer.getContext().getParameter(renderer.getContext().RENDERER)});draw(0);
