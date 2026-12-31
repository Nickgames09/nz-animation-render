// NZ original prop/character/story. Rendering idiom adapted from MIT Claude Animation Skills
// low-poly template at e225238a715e5533c0c8f1579eb159a2b849760a (LICENSE-upstream.txt).
import * as THREE from 'three';
import {sceneAt} from './timeline.mjs';
const W=360,H=640,renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#c'),antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
const scene=new THREE.Scene();scene.background=new THREE.Color('#18344a');scene.fog=new THREE.Fog('#18344a',11,40);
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
// NZ original art, staged from exact Geo P01. No existing robot/story assets.
const mats={rock:lam('#293642'),rock2:lam('#384d56'),sand:lam('#75574e'),wood:lam('#4b3944'),rope:lam('#91755d'),red:lam('#a84648'),cream:lam('#d6ccaf'),roof:lam('#382c3c'),metal:lam('#263640'),glass:basic('#a8e5c6'),dark:basic('#263646'),yellow:basic('#ffd88a'),coat:lam('#ddaa48'),coat2:lam('#b97c30'),pants:lam('#263a50'),boot:lam('#252835'),skin:lam('#b98057'),hair:lam('#342934'),boat:lam('#674445'),sail:lam('#c5bda4')};
function mesh(g,m,p,x=0,y=0,z=0){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a;}
const box=(p,m,x,y,z,w,h,d)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,x,y,z);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
const cyl=(p,m,x,y,z,r1,r2,h,n=8)=>mesh(new THREE.CylinderGeometry(r1,r2,h,n),m,p,x,y,z);
function join(p,m,a,b,r){const d=b.clone().sub(a),o=cyl(p,m,0,0,0,r,r,d.length(),6);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o}
scene.add(new THREE.HemisphereLight('#9ed8f0','#473644',2.0));
const sun=new THREE.DirectionalLight('#b5cfe7',1.9);sun.position.set(-6,8,4);scene.add(sun);
const flash=new THREE.DirectionalLight('#dbf7ff',0);flash.position.set(3,12,-7);scene.add(flash);
// Revolving lantern tower, clear red/cream stripes, angular rocks and sea.
const waterGeo=new THREE.PlaneGeometry(80,80,80,80);waterGeo.rotateX(-Math.PI/2);
const water=mesh(waterGeo,ps1(new THREE.MeshLambertMaterial({color:'#ffffff',vertexColors:true,flatShading:true})),scene,0,-.36,-10);const verts=waterGeo.attributes.position;const originals=Float32Array.from(verts.array);
const oceanColors=new Float32Array(verts.count*3);waterGeo.setAttribute('color',new THREE.BufferAttribute(oceanColors,3));
const darkWave=new THREE.Color('#123b58'),crestWave=new THREE.Color('#4a93a7'),tmpColor=new THREE.Color();
function wave(x,z,t){return .24*Math.sin(x*.68+z*.82+t*3.25)+.18*Math.cos(z*1.82-x*.41-t*3.8)}
const surf=[];const foamMaterial=basic('#bddbd9',{transparent:true,opacity:.60,depthWrite:false,side:THREE.DoubleSide});
for(let i=0;i<38;i++){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(new Float32Array(18),3));geo.setIndex([0,1,2,3,4,5]);const meshFoam=mesh(geo,foamMaterial.clone(),scene);meshFoam.material.customProgramCacheKey=foamMaterial.customProgramCacheKey;meshFoam.material.onBeforeCompile=foamMaterial.onBeforeCompile;meshFoam.frustumCulled=false;surf.push({o:meshFoam,x:(rnd()-.5)*12+1,z:-13+rnd()*13,phase:rnd()*Math.PI*2,w:.45+rnd()*1.1})}
const wake=[];for(let i=0;i<7;i++){const o=mesh(new THREE.PlaneGeometry(.80+i*.14,.16),basic('#83bbc6',{transparent:true,opacity:.30,side:THREE.DoubleSide,depthWrite:false}),scene);o.rotation.x=-Math.PI/2;wake.push(o)}

const rock=(x,y,z,sx,sy,sz)=>{const o=mesh(new THREE.DodecahedronGeometry(1,0),rnd()>.5?mats.rock:mats.rock2,scene,x,y,z);o.scale.set(sx,sy,sz);o.rotation.y=rnd()*6.28;return o};
for(let i=0;i<22;i++){const a=i*2.39996,r=.6+rnd()*2.5;rock(.35+Math.cos(a)*r,.06+rnd()*.30,-9.2+Math.sin(a)*r,1.2+rnd(),.65+rnd()*.50,1+rnd())}
rock(.35,.38,-9.2,2.35,1.05,2.50);
for(let i=0;i<10;i++){const f=i/9;rock(2.0+f*2.0+rnd()*.30,-.02+rnd()*.12,-11.0-f*4.8, .42+rnd()*.3,.28+rnd()*.4,.6+rnd()*.55)}
const tower=new THREE.Group();tower.position.set(.35,1.02,-9.2);scene.add(tower);
cyl(tower,mats.rock,0,.22,0,.83,1.03,.44,10);
for(let i=0;i<6;i++){const radB=.78-i*.035,radT=radB-.035;cyl(tower,i%2?mats.red:mats.cream,0,.44+i*.58+.29,0,radT,radB,.58,10)}
box(tower,mats.dark,0,.91,.70,.33,.73,.045);
for(let j=0;j<3;j++){const a=.68+j*2.094;box(tower,mats.dark,Math.cos(a)*.60,2.15,Math.sin(a)*.60,.15,.32,.10).rotation.y=Math.PI/2-a}
cyl(tower,mats.roof,0,4.05,0,.86,.76,.23,10);
const lampMat=basic('#ffd88c');const lantern=cyl(tower,lampMat,0,4.45,0,.49,.49,.64,8);
for(let i=0;i<8;i++){const a=i*Math.PI/4;cyl(tower,mats.metal,Math.cos(a)*.54,4.45,Math.sin(a)*.54,.035,.035,.73,5)}
cyl(tower,mats.roof,0,4.91,0,.03,.76,.49,8);
const ball=mesh(new THREE.OctahedronGeometry(.095),mats.roof,tower,0,5.18,0);
const beacon=new THREE.Group();beacon.position.set(0,4.45,0);tower.add(beacon);
const beamMat=basic('#ffdf96',{transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide});
const beam=cyl(beacon,beamMat,0,0,5.6,1.65,.09,10.3,7);beam.rotation.x=Math.PI/2;
const beaconLight=new THREE.PointLight('#ffe3ae',3,12,2);beacon.add(beaconLight);
// Vessel, bright navigational light and mast, positioned clear of tower silhouette.
const vessel=new THREE.Group();vessel.scale.setScalar(1.48);scene.add(vessel);
const hull=new THREE.Shape();hull.moveTo(-.38,-.68);hull.lineTo(.38,-.68);hull.lineTo(.48,.37);hull.lineTo(0,.82);hull.lineTo(-.48,.37);hull.closePath();
const hg=new THREE.ExtrudeGeometry(hull,{depth:.34,bevelEnabled:false});hg.rotateX(Math.PI/2);
mesh(hg,lam('#a46548'),vessel,0,.31,0);box(vessel,mats.sail,0,.38,-.12,.58,.46,.55);box(vessel,mats.wood,0,.46,.19,.67,.08,.16);box(vessel,basic('#f6bf73'),0,.48,-.405,.36,.19,.035);
join(vessel,mats.wood,V(0,.35,0),V(0,1.20,0),.035);
mesh(new THREE.OctahedronGeometry(.19),mats.yellow,vessel,0,1.18,0);
const lampGlow=mesh(new THREE.SphereGeometry(.26,8,5),basic('#ffe6a1',{transparent:true,opacity:.38,depthWrite:false}),vessel,0,1.18,0);
// Foreground bridge anchored in world. Left silhouette frames shot, wet rope appears in parallax.
const walkway=box(scene,mats.wood,-.55,.045,1.57,2.22,.18,4.9);
for(let i=0;i<10;i++)box(scene,mats.sand,-.55,.148,-.58+i*.44,2.15,.035,.39);
for(const z of [.35,2.55]){const x=-1.67;box(scene,mats.wood,x,.93,z,.16,1.58,.18);box(scene,mats.rock,x,1.74,z,.23,.10,.23)}
for(let k=0;k<12;k++){let a=k/12,b=(k+1)/12;join(scene,mats.rope,V(-1.67,1.37-.15*Math.sin(Math.PI*a),.35+2.2*a),V(-1.67,1.37-.15*Math.sin(Math.PI*b),.35+2.2*b),.036)}
// Original human low-poly Iara, seen from behind, yellow rain cape, articulated head, stable boots.
const iar=new THREE.Group();iar.position.set(-.63,.16,1.0);scene.add(iar);
for(const x of [-.15,.15]){box(iar,mats.boot,x,.11,.025,.23,.22,.36);join(iar,mats.pants,V(x,.21,0),V(x,.69,0),.10)}
const leanPivot=new THREE.Group();leanPivot.position.y=.66;iar.add(leanPivot);const torso=new THREE.Group();torso.position.y=-.66;leanPivot.add(torso);cyl(torso,mats.coat,0,.92,0,.27,.36,.70,7);
const cape=mesh(new THREE.ConeGeometry(.40,.65,7,1,true),mats.coat2,torso,0,.92,.10);const capePositions=cape.geometry.attributes.position,capeBase=Float32Array.from(capePositions.array);
const arms=[];for(const x of [-1,1]){const limb=new THREE.Group();limb.position.set(x*.24,1.16,0);torso.add(limb);join(limb,mats.coat,V(0,0,0),V(x*.12,-.37,.07),.096);mesh(new THREE.IcosahedronGeometry(.10,0),mats.skin,limb,x*.12,-.43,.07);arms.push(limb)}
const neck=new THREE.Group();neck.position.set(0,1.34,0);torso.add(neck);
const head=mesh(new THREE.IcosahedronGeometry(.28,1),mats.hair,neck,0,.15,0);head.scale.set(.92,1.10,.87);
const bun=mesh(new THREE.IcosahedronGeometry(.12,0),mats.hair,neck,0,.09,.22);
const hood=mesh(new THREE.TorusGeometry(.24,.065,5,7,Math.PI*1.62),mats.coat,neck,0,.05,.08);hood.rotation.z=.7;
const headAnchor=V(0,.15,0);const feet=[V(-.15,.0,.025),V(.15,.0,.025)];
// Two separate fog layers in world coordinates, vertex alpha approximated with transparent polygons.
const fog1=basic('#7193a5',{transparent:true,opacity:.19,side:THREE.DoubleSide,depthWrite:false});
const fog2=basic('#89a8b2',{transparent:true,opacity:.13,side:THREE.DoubleSide,depthWrite:false});
const layers=[];for(const [j,z,m] of [[0,-18,fog1],[1,-29,fog2]]){const g=new THREE.Group();scene.add(g);g.position.z=z;layers.push(g);for(let k=0;k<9;k++){const o=mesh(new THREE.PlaneGeometry(5+rnd()*5,.40+rnd()*.50),m,g,-20+k*5,.75+j*.65+rnd()*.8,0);o.rotation.z=(rnd()-.5)*.09}}
// Three depth-resolved inclined rain fields, stateless seek and continuous motion.
const rain=[];for(const [id,z0,z1,n,color,opacity] of [[0,1.8,5.5,42,'#c6e2e6',.49],[1,-9,1.8,84,'#aacbd5',.41],[2,-24,-9,102,'#90bace',.31]]){const p=new Float32Array(n*6),g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(p,3));let m=new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false});const o=new THREE.LineSegments(g,m);o.frustumCulled=false;scene.add(o);const drops=Array.from({length:n},()=>({x:(rnd()-.5)*(id===0?8:id===1?16:28),y:rnd()*12,z:z0+rnd()*(z1-z0),speed:6+rnd()*5,len:.12+rnd()*.30}));rain.push({id,g,p,drops})}
const cap=document.querySelector('#caption');
function bounds(o){const b=new THREE.Box3();o.traverse(m=>{if(!m.isMesh||m===beam)return;m.geometry.computeBoundingBox();b.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld))});const a=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const p=V(x,y,z).project(camera);a.push(p)}return [Math.min(...a.map(p=>p.x)),Math.min(...a.map(p=>p.y)),Math.max(...a.map(p=>p.x)),Math.max(...a.map(p=>p.y))]}
const anchorAt=(o,v)=>o.localToWorld(v.clone()).project(camera).toArray();
function draw(t,render=true){
 const p=sceneAt(t);for(let i=0;i<verts.count;i++){const x=originals[i*3],z=originals[i*3+2],h=wave(x,z,t);verts.setY(i,h);tmpColor.copy(darkWave).lerp(crestWave,clamp((h+.35)/.75,0,1));oceanColors[i*3]=tmpColor.r;oceanColors[i*3+1]=tmpColor.g;oceanColors[i*3+2]=tmpColor.b}verts.needsUpdate=true;waterGeo.attributes.color.needsUpdate=true;waterGeo.computeVertexNormals();
 for(const f of surf){let phase=(p.wavePhase+f.phase)%(Math.PI*2),sweep=(phase/Math.PI/2),waveZ=f.z+1.4*sweep,xx=f.x+Math.sin(phase)*.18;const a=f.o.geometry.attributes.position;const pts=[[xx-f.w/2,waveZ],[xx+f.w/2,waveZ-.07],[xx,waveZ+.17],[xx,waveZ+.17],[xx+f.w/2,waveZ-.07],[xx+f.w*.35,waveZ+.10]];
 for(let i=0;i<6;i++){let [x,z]=pts[i];a.setXYZ(i,x,-.36+wave(x,z+10,t)+.045,z)}a.needsUpdate=true;f.o.material.opacity=.65*Math.pow(Math.max(0,Math.sin(phase)),2)}
 
 lantern.material.color.set(p.lamp>0?'#ffdb83':'#283644');beam.visible=p.lamp>0;beamMat.opacity=.34*p.lamp;beacon.rotation.y=p.beamAngle;beaconLight.intensity=p.lamp*4;flash.intensity=p.lightning*3.1;
 vessel.position.set(p.boatX,.15+p.boatBob,p.boatZ);vessel.rotation.set(.09*Math.sin(t*3.8),.12,p.boatRoll);lampGlow.material.opacity=.30+.13*(.5+.5*Math.sin(t*3.9));for(let i=0;i<wake.length;i++){const o=wake[i],z=p.boatZ-.9-i*.42-.15*Math.sin(t*4+i),x=p.boatX+Math.sin(t*3.2+i)*.18;o.position.set(x,-.36+wave(x,z+10,t)+.06,z);o.material.opacity=(1-i/wake.length)*(.20+.22*(.5+.5*Math.sin(t*3.9+i)))}
 leanPivot.rotation.x=-.16*p.reaction;neck.rotation.x=p.headTilt;arms[0].rotation.x=-.16*p.reaction+.045*Math.sin(t*3.2);arms[1].rotation.x=-.21*p.reaction-.05*Math.sin(t*3.4);for(let i=0;i<capePositions.count;i++){const y=capeBase[i*3+1],w=clamp((.325-y)/.65,0,1);capePositions.setXYZ(i,capeBase[i*3]+.10*w*w*Math.sin(t*7+y*6),y,capeBase[i*3+2]+.17*w*w*(.5+.5*Math.sin(t*6+y*4)))}capePositions.needsUpdate=true;cape.geometry.computeVertexNormals();layers.forEach((o,i)=>o.position.x=(i===0?.26:-.19)*t);
 for(const r of rain){r.drops.forEach((d,i)=>{const shift=t*d.speed,yy=((d.y-shift)%12+12)%12;const x=d.x+(d.y-yy)*.18;const k=i*6;r.p[k]=x;r.p[k+1]=yy;r.p[k+2]=d.z;r.p[k+3]=x+.18*d.len;r.p[k+4]=yy+d.len;r.p[k+5]=d.z});r.g.attributes.position.needsUpdate=true}
 camera.position.set(mix(.25,-.10,p.push)+p.shake, mix(3.75,3.40,p.push)+p.shake*.36,mix(8.7,7.30,p.push));
 camera.lookAt(mix(.08,.33,p.push),mix(2.25,2.33,p.push),-6.9);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 // Source caption split only; not inferred narration synchronization.
 cap.innerHTML=t<2.8?'O <b>farol</b> apagou no meio<br>da tempestade.':'E um barco vinha direto<br>para as pedras.';
 if(render){renderer.render(scene,camera);renderer.getContext().finish()}
 return {sourceFrame:p.sourceFrame,head:bounds(neck),tower:bounds(tower),boat:bounds(vessel),headAnchor:anchorAt(neck,headAnchor),boatLight:anchorAt(vessel,V(0,1.18,0)),feet:feet.map(v=>iar.localToWorld(v.clone()).toArray()),lamp:p.lamp,beamVisible:beam.visible,beamAngle:p.beamAngle,boatZ:p.boatZ,boatX:p.boatX,headTilt:p.headTilt,rain:rainsample(),shake:p.shake};
}
function rainsample(){return rain.map(r=>[r.p[0],r.p[1],r.p[2]])}
window.seek=t=>draw(t);window.preflight=t=>draw(t,false);window.addEventListener('hf-seek',e=>draw(e.detail.time));draw(0);
