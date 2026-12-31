// Original synthetic low-poly hinge-and-grip fixture. MIT PS1 shader from audited template.
// low-poly template at e225238a715e5533c0c8f1579eb159a2b849760a (LICENSE-upstream.txt).
import * as THREE from 'three';
import {stateAt,preflight,NATIVE_START,NATIVE_END} from './timeline.mjs';
const W=360,H=640,renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#c'),antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
const scene=new THREE.Scene();scene.background=new THREE.Color('#a6b3b7');scene.fog=new THREE.Fog('#a6b3b7',11,40);
const camera=new THREE.PerspectiveCamera(48,W/H,.08,75);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
let seed=3107;
const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
// MIT shader adapted verbatim in substance; original composition/models below.
function ps1(m){
 m.onBeforeCompile=sh=>{
  sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
  if(gl_Position.w>0.0){vec2 sn=vec2(180.0,320.0);gl_Position.xy=floor(gl_Position.xy/gl_Position.w*sn+0.5)/sn*gl_Position.w;}`);
  sh.fragmentShader=sh.fragmentShader.replace('#include <dithering_fragment>',`#include <dithering_fragment>
  {const float BY[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.);
  ivec2 q=ivec2(mod(gl_FragCoord.xy,4.0));float th=(BY[q.x+q.y*4]+0.5)/16.0-0.5;
  gl_FragColor.rgb=clamp(floor(gl_FragColor.rgb*31.0+th+0.5)/31.0,0.0,1.0);}`);
 };m.customProgramCacheKey=()=>'nz-ps1';return m;
}
const lam=(color,map=null)=>ps1(new THREE.MeshLambertMaterial({color,map,flatShading:true}));
const basic=(color,opts={})=>ps1(new THREE.MeshBasicMaterial({color,...opts}));
// Generic cabinet fixture. All movable geometry corresponds to the analytic contact model.
const preset=window.__NZ_PS1_PALETTE__||'sage-terracotta';if(!['sage-terracotta','indigo-ivory'].includes(preset))throw Error('invalid palette');const alt=preset==='indigo-ivory';
const mats={rock:lam('#abc4bb'),rock2:lam('#768b8b'),cream:lam('#ded5bc'),red:lam('#c47d63'),wood:lam('#7b5640'),metal:lam('#3e5460'),gold:lam('#d6a564'),coat:lam(alt?'#5067a0':'#377d87'),coat2:lam(alt?'#37467e':'#244a5b'),pants:lam('#405d69'),boot:lam('#263b49'),skin:lam('#e8d7aa'),hair:lam('#64898e'),glass:basic('#344853')};
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const vec=a=>V(...a);
function mesh(g,m,p,x=0,y=0,z=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);p.add(o);return o;}
const box=(p,m,x,y,z,w,h,d)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,x,y,z);
const sphere=(p,m,r,x=0,y=0,z=0)=>mesh(new THREE.IcosahedronGeometry(r,1),m,p,x,y,z);
const cylinder=(p,m,r)=>mesh(new THREE.CylinderGeometry(r,r,1,8),m,p);
function segment(o,a,b){const x=vec(a),y=vec(b);o.position.copy(x).lerp(y,.5);o.scale.y=x.distanceTo(y);o.quaternion.setFromUnitVectors(V(0,1,0),y.sub(x).normalize())}
function fromBox(lo,hi,m){return box(scene,m,...lo.map((v,i)=>(v+hi[i])/2),...lo.map((v,i)=>hi[i]-v))}
scene.add(new THREE.HemisphereLight('#f3f2de','#a1acb6',2.2));
const sun=new THREE.DirectionalLight('#fff1cc',2.7);sun.position.set(-6,8,4);scene.add(sun);
// Bright little neutral atelier with a display niche, warm timber and contrasting materials.
const floor=box(scene,lam('#7e9d97'),0,-.07,0,8,.14,7.8);
const back=box(scene,lam('#adb6ad'),1.22,1.5,-.9,.22,3,6.8);
box(scene,lam('#e1c498'),0.1,2.35,-1.52,1.6,.16,3.1);
for(let i=0;i<6;i++)box(scene,lam(i%2?'#7e9d97':'#829f9b'),-3+i*.8,.004,0,.010,.012,7.5);
for(let j=0;j<2;j++){box(scene,mats.wood,.25,.40+j*.75,-1.33,1.4,.095,.56);for(let i=0;i<3;i++){const o=mesh(new THREE.CylinderGeometry(.11,.15,.25,7),lam(['#cb9579','#6e999a','#d5c49a'][i]),scene,-.24+i*.41,.58+j*.75,-1.32);}}
const windowGlass=box(scene,basic('#d8e8d7'),1.08,1.85,-1.85,.04,1.0,.75);box(scene,mats.wood,1.04,2.35,-1.85,.07,.07,.8);box(scene,mats.wood,1.04,1.34,-1.85,.07,.07,.8);
 // Cabinet solid colliders used by physics fixture.
const stones=[[[.48,0,-1.25],[1.0,.76,1.25]],[[.48,1.48,-1.25],[1,2.4,1.25]],[[.48,.76,-1.25],[1,1.48,-.35]],[[.48,.76,.35],[1,1.48,1.25]],[[.97,.76,-.35],[1,1.48,.35]]];
const cabinetMeshes=stones.map(([lo,hi],i)=>fromBox(lo,hi,i===1?mats.cream:mats.wood));box(scene,mats.cream,.45,1.72,0,.07,.22,2.50);box(scene,mats.rock2,.45,2.10,0,.070,.19,2.5);
box(scene,mats.rock,.401,1.93,.54,.025,.29,.22);box(scene,mats.metal,.39,2.08,.54,.025,.04,.28);
box(scene,mats.rock2,.50,2.42,0,.51,.17,2.73);
const hatch=new THREE.Group();hatch.position.set(.44,1.10,-.35);scene.add(hatch);const doorPanel=box(hatch,mats.wood,0,0,.35,.05,.68,.70);
for(const y of [-.23,.23])box(hatch,mats.metal,-.03,y,.15,.035,.10,.30);
box(hatch,mats.gold,-.03,0,.69,.04,.06,.12);const knob=sphere(hatch,mats.gold,.045,-.040,0,.735);
const hinge1=mesh(new THREE.CylinderGeometry(.045,.045,.15,8),mats.metal,hatch,0,-.22,0);
const hinge2=mesh(new THREE.CylinderGeometry(.045,.045,.15,8),mats.metal,hatch,0,.22,0);
// Neutral synthetic articulated demonstration mannequin: no existing characters.
const pelvis=V(-.23,.68,.14),shoulderMid=V(-.10,1.32,.14),coat=mesh(new THREE.CylinderGeometry(.24,.34,1,7),mats.coat,scene);
const hip=mesh(new THREE.CylinderGeometry(.28,.27,.13,7),mats.coat2,scene,-.23,.68,.14);hip.scale.z=.85;
const legs=[0,1].map(i=>cylinder(scene,mats.pants,.10));
const shoes=[0,1].map(i=>box(scene,mats.boot,0,.10,0,.35,.20,.22));
const faceRoot=new THREE.Group();scene.add(faceRoot);const head=mesh(new THREE.BoxGeometry(.40,.43,.38),mats.hair,faceRoot,.02,.06,0);const face=box(faceRoot,mats.cream,.222,.07,0,.026,.26,.30);
const faceTrim=box(faceRoot,mats.coat2,.244,.12,0,.022,.095,.25);for(const z of [-.063,.063])box(faceRoot,basic('#e7f4d1'),.260,.12,z,.015,.038,.048);
const earMaterial=mats.metal;for(const z of [-.195,.195])sphere(faceRoot,earMaterial,.05,.02,.07,z);
const armMeshes=[0,1].map(()=>({upper:cylinder(scene,mats.coat,.043),lower:cylinder(scene,mats.coat,.036),palm:sphere(scene,mats.skin,.052),fingers:Array.from({length:3},()=>({a:cylinder(scene,mats.skin,.015),b:cylinder(scene,mats.skin,.015),tip:sphere(scene,mats.skin,.015)}))}));
const gemMaterial=ps1(new THREE.MeshStandardMaterial({color:alt?'#eee1ad':'#dc894a',emissive:alt?'#c1a26d':'#a2602f',emissiveIntensity:.16,roughness:.58,flatShading:true}));
const gem=mesh(new THREE.OctahedronGeometry(1,0),gemMaterial,scene);gem.scale.set(.15,.23,.15);
const light=new THREE.PointLight('#ffad43',1.4,3,2);scene.add(light);
const cap=document.querySelector('#caption');
function bounds(o){const b=new THREE.Box3().setFromObject(o),p=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push(V(x,y,z).project(camera));return [Math.min(...p.map(x=>x.x)),Math.min(...p.map(x=>x.y)),Math.max(...p.map(x=>x.x)),Math.max(...p.map(x=>x.y))]}
// Actual renderer transform instrumentation after scene.updateMatrixWorld, before screenshot.
const worldPos=o=>o.getWorldPosition(V(0,0,0)).toArray();
const worldQuat=o=>o.getWorldQuaternion(new THREE.Quaternion()).toArray();
const endpoint=(o,y)=>o.localToWorld(V(0,y,0)).toArray();
const boxData=b=>({min:b.min.toArray(),max:b.max.toArray()});
function physicalState(m,n,projected){
 const objectP=worldPos(gem),objectQ=worldQuat(gem),inv=new THREE.Quaternion(...objectQ).invert();
 const feet=shoes.map(o=>{const b=new THREE.Box3().setFromObject(o),c=b.getCenter(V(0,0,0));return [c.x,b.min.y,c.z]});
 doorPanel.geometry.computeBoundingBox();const panel=boxData(doorPanel.geometry.boundingBox.clone().applyMatrix4(doorPanel.matrix));
 const arms=armMeshes.map((o,i)=>({shoulder:endpoint(o.upper,-.5),elbow:endpoint(o.upper,.5),palm:worldPos(o.palm),lowerStart:endpoint(o.lower,-.5),lowerEnd:endpoint(o.lower,.5),fingers:o.fingers.map((r,j)=>{const f=m.grips[i].fingers[j],active=m.grips[i].closed;
 return {id:'hand-'+i+'-finger-'+j,knuckle:endpoint(r.a,-.5),bend:endpoint(r.a,.5),bendNext:endpoint(r.b,-.5),tipEndpoint:endpoint(r.b,.5),tip:worldPos(r.tip),active,normal:active?[...f.normal]:null,anchorLocal:active?vec(f.point).sub(vec(objectP)).applyQuaternion(inv).toArray():null}})}));
 return {frame:m.globalNativeFrame,t:m.globalT,pelvis:worldPos(hip),floorY:new THREE.Box3().setFromObject(floor).max.y,feet,arms,object:{p:objectP,q:objectQ,owner:m.ornament.owner},hatch:{p:worldPos(hatch),q:worldQuat(hatch),knob:worldPos(knob),gripped:m.hatch.gripped,panel},cabinet:cabinetMeshes.map(o=>boxData(new THREE.Box3().setFromObject(o))),camera:{p:worldPos(camera),matrix:camera.matrixWorld.toArray(),bounds:projected}};
}
function draw(n,render=true){
 const m=stateAt(n),t=m.globalT;hatch.rotation.y=m.hatch.angle;
 const top=shoulderMid.clone().add(vec(m.bodyShift));segment(coat,pelvis.toArray(),top.toArray());coat.scale.x=1.15;coat.scale.z=1;
 for(let i=0;i<2;i++){const foot=m.feet[i];shoes[i].position.set(foot[0],.10,foot[2]);segment(legs[i],[foot[0],.20,foot[2]],[pelvis.x,.68,foot[2]])}
 faceRoot.position.copy(top).add(V(-.04,.21,0));faceRoot.rotation.z=m.headTilt;
 for(let i=0;i<2;i++){const a=m.arms[i],g=m.grips[i],o=armMeshes[i];segment(o.upper,a.shoulder,a.elbow);segment(o.lower,a.elbow,a.palm);o.palm.position.copy(vec(a.palm));for(let j=0;j<3;j++){let f=g.fingers[j],r=o.fingers[j];segment(r.a,f.knuckle,f.bend);segment(r.b,f.bend,f.tip);r.tip.position.copy(vec(f.tip))}}
 gem.position.copy(vec(m.ornament.position));gemMaterial.emissiveIntensity=.12+.20*m.underlight;light.position.copy(gem.position);light.intensity=.28+.75*m.underlight;
 // Physical action carries the motion; no unrelated ambient movement to conceal freeze.
 // Medium lateral dolly to hand/ornament. Niche face and visor remain legible.
 const u=m.cameraPush;camera.position.set(mix(-2.90,-2.00,u),mix(2.10,1.87,u),mix(3.75,3.12,u));camera.lookAt(mix(.05,.16,u),mix(1.10,1.23,u),.02);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 cap.textContent=m.hatch.gripped?'DOBRADIÇA · CONTATO':m.ornament.owner==='both_hands'?'PEÇA · APOIO BILATERAL':'ENSAIO DE MANIPULAÇÃO';
 if(render){renderer.render(scene,camera);renderer.getContext().finish()}
 const handBounds=armMeshes.map(a=>bounds(a.palm)),gemBounds=bounds(gem),faceBounds=bounds(face),knobBounds=bounds(knob);
 return {globalNativeFrame:n,nativeFrame:m.nativeFrame,handBounds,gemBounds,faceBounds,knobBounds,hatchAngle:m.hatch.angle,owner:m.ornament.owner,underlight:m.underlight,physics:physicalState(m,n,[...handBounds,gemBounds,faceBounds,knobBounds])};
}
window.seekFrame=n=>draw(n);window.preflightFrame=n=>draw(n,false);window.mathPreflight=preflight;draw(NATIVE_START);
