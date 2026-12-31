// NZ original prop/character/story. Rendering idiom adapted from MIT Claude Animation Skills
// low-poly template at e225238a715e5533c0c8f1579eb159a2b849760a (LICENSE-upstream.txt).
import * as THREE from 'three';
import {sceneAt} from './timeline.mjs';
const W=360,H=640,renderer=new THREE.WebGLRenderer({canvas:document.querySelector('#c'),antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H,false);
const scene=new THREE.Scene();scene.background=new THREE.Color('#304761');scene.fog=new THREE.Fog('#304761',12,45);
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
const mats={shell:lam('#44b8ac'),rim:lam('#1a3547'),gold:lam('#dfa75c'),plate:lam('#b9c0b8'),steel:lam('#688293'),dust:lam('#b98b63'),rock:lam('#977453'),light:basic('#88fbe7'),dark:basic('#14283c')};
function mesh(g,m,p,x=0,y=0,z=0){const a=new THREE.Mesh(g,m);a.position.set(x,y,z);p.add(a);return a;}
const box=(p,m,x,y,z,w,h,d)=>mesh(new THREE.BoxGeometry(w,h,d),m,p,x,y,z);
const cylinder=(p,m,x,y,z,r,h,n=8)=>mesh(new THREE.CylinderGeometry(r,r,h,n),m,p,x,y,z);
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function link(o,a,b){o.position.copy(a).lerp(b,.5);o.scale.y=a.distanceTo(b);o.quaternion.setFromUnitVectors(V(0,1,0),b.clone().sub(a).normalize());}
scene.add(new THREE.HemisphereLight('#b6dce5','#6d442c',2.2));
const sun=new THREE.DirectionalLight('#ffe4bb',2.5);sun.position.set(-5,7,4);scene.add(sun);
// Seeded procedural texture, no downloaded image.
const texCanvas=document.createElement('canvas');texCanvas.width=texCanvas.height=32;
const ctx=texCanvas.getContext('2d');for(let y=0;y<32;y++)for(let x=0;x<32;x++){const k=Math.floor(rnd()*30);ctx.fillStyle='rgb('+String(143+k)+','+String(109+k)+','+String(82+k)+')';ctx.fillRect(x,y,1,1);}
const groundTex=new THREE.CanvasTexture(texCanvas);groundTex.wrapS=groundTex.wrapT=THREE.RepeatWrapping;groundTex.repeat.set(12,12);groundTex.magFilter=groundTex.minFilter=THREE.NearestFilter;groundTex.colorSpace=THREE.SRGBColorSpace;
const floor=mesh(new THREE.PlaneGeometry(45,45),lam('#fff',groundTex),scene,0,-.045,0);floor.rotation.x=-Math.PI/2;
for(let j=0;j<28;j++){const x=-18+rnd()*36,z=-8-rnd()*24,h=1.5+rnd()*3.7;mesh(new THREE.ConeGeometry(2+rnd()*3,h,4+rnd()*2|0),mats.rock,scene,x,h*.35,z).rotation.y=rnd()*6.3;}
for(let j=0;j<43;j++){let x=(rnd()-.5)*11,z=(rnd()-.55)*12;if(Math.abs(x)<3.2&&z>-.9&&z<1.6)continue;const n=.12+rnd()*.32;mesh(new THREE.DodecahedronGeometry(n,0),mats.rock,scene,x,n*.4,z).scale.set(1.6,.65,1);}
const pad=box(scene,mats.steel,-.42,.02,0,4.1,.10,2.30);
for(let x=-2.3;x<1.54;x+=.42){box(scene,mats.gold,x,.084,1.06,.26,.018,.12);box(scene,mats.gold,x,.084,-1.06,.26,.018,.12);}
for(let z=-.9;z<1;z+=.37)box(scene,mats.rim,-2.48,.085,z,.1,.018,.24);
// Station + rotating antenna. Crank is in a vertical plane, anchored to terminal.
const station=new THREE.Group();scene.add(station);
box(station,mats.rim,.83,.20,-.12,.8,.37,.78);cylinder(station,mats.steel,.83,.69,-.12,.13,.91);cylinder(station,mats.rim,.83,1.1,-.12,.21,.15);
const dishRoot=new THREE.Group();dishRoot.position.set(.83,1.24,-.12);station.add(dishRoot);
const dish=new THREE.Group();dishRoot.add(dish);dish.rotation.x=-.52;
const dishBody=mesh(new THREE.SphereGeometry(.62,8,4,0,Math.PI*2,0,Math.PI/2),mats.plate,dish,0,.12,0);dishBody.rotation.x=Math.PI;dishBody.scale.y=.34;
cylinder(dish,mats.steel,0,.24,0,.065,.48);mesh(new THREE.OctahedronGeometry(.11,0),mats.light,dish,0,.51,0);
for(let i=0;i<6;i++){const a=i*Math.PI/3;let bar=mesh(new THREE.CylinderGeometry(.025,.025,1,6),mats.gold,dish);link(bar,V(0,.30,0),V(.55*Math.cos(a),.17,.55*Math.sin(a)));}
const panel=box(station,mats.rim,-.02,.57,.27,.54,.98,.48);
box(station,mats.steel,-.02,.95,.52,.43,.29,.033);const statusLamp=box(station,mats.dark,-.02,.99,.546,.29,.075,.018);
const pivot=V(-.02,.63,.545);
const crank=new THREE.Group();crank.position.copy(pivot);station.add(crank);const axle=cylinder(crank,mats.plate,0,0,0,.1,.12);axle.rotation.x=Math.PI/2;
box(crank,mats.gold,.12,0,0,.24,.055,.055);const peg=cylinder(crank,mats.gold,.23,0,.07,.055,.15);peg.rotation.x=Math.PI/2;
// Original friendly rover. Wheel movement follows travel; arm meets actual crank target.
const rob=new THREE.Group();scene.add(rob);
box(rob,mats.rim,0,.26,0,.68,.31,.60);box(rob,mats.shell,0,.55,0,.62,.42,.53);box(rob,mats.gold,0,.66,.28,.48,.07,.06);
const neck=cylinder(rob,mats.steel,0,.80,0,.08,.12);
const head=new THREE.Group();head.position.set(0,.92,0);rob.add(head);
box(head,mats.shell,0,0,0,.52,.38,.45);box(head,mats.rim,0,.02,.235,.43,.24,.035);
const eyes=[box(head,mats.light,-.105,.025,.26,.105,.095,.02),box(head,mats.light,.105,.025,.26,.105,.095,.02)];
cylinder(head,mats.gold,.16,.29,0,.038,.21);mesh(new THREE.OctahedronGeometry(.065,0),mats.gold,head,.16,.42,0);
const wheels=[];for(const x of [-.29,.29])for(const z of [-.32,.32]){const w=cylinder(rob,mats.rim,x,.195,z,.19,.11,10);w.rotation.x=Math.PI/2;wheels.push(w);let hub=cylinder(w,mats.plate,0,.07,0,.10,.025,6);}
const arm0=mesh(new THREE.CylinderGeometry(.06,.06,1,6),mats.gold,scene),arm1=mesh(new THREE.CylinderGeometry(.047,.047,1,6),mats.steel,scene),claw=mesh(new THREE.BoxGeometry(.11,.10,.12),mats.shell,scene);
const shadowMat=new THREE.MeshBasicMaterial({color:'#302d33',transparent:true,opacity:.40,depthWrite:false});const shadow=mesh(new THREE.CircleGeometry(.47,16),shadowMat,scene,0,.092,0);shadow.rotation.x=-Math.PI/2;shadow.scale.set(1.05,.75,1);
const rings=[];for(let i=0;i<4;i++){const r=mesh(new THREE.TorusGeometry(.25,.018,5,16),basic('#83fbe1',{transparent:true,opacity:0}),scene);rings.push(r);}
const cap=document.querySelector('#caption'),status=document.querySelector('#status'),progress=document.querySelector('#progress i');
function draw(t){
 const p=sceneAt(t);
 rob.position.set(p.x,.075,.26);shadow.position.x=p.x;shadow.position.z=.26;for(const w of wheels)w.rotation.y=-p.wheel;
 head.rotation.y=mix(.17+.34*Math.sin(p.t*3.4),1.03+.09*Math.sin(p.t*5.2),p.contact);head.rotation.z=.075*Math.sin(p.t*4);head.rotation.x=.09*Math.sin(p.t*5.3);
 for(const e of eyes)e.scale.y=p.blink>.97?.24:1;
 dishRoot.rotation.y=mix(-1.15,.72,p.align);dish.rotation.x=-.52+.16*Math.sin(p.t*3.0)*(1-p.signal)+.22*p.align;crank.rotation.z=mix(-1.2,1.15,p.align);station.updateMatrixWorld(true);
 const pin=peg.getWorldPosition(new THREE.Vector3()),joint=V(p.x+.28,.67,.38);
 const rest=V(p.x+.43,.32,.41),hand=rest.lerp(pin,p.contact);
 const elbow=joint.clone().lerp(hand,.50).add(V(0,.10,.085));link(arm0,joint,elbow);link(arm1,elbow,hand);claw.position.copy(hand);
 statusLamp.material=p.signal>.95?mats.light:mats.dark;
 for(let i=0;i<rings.length;i++){const r=rings[i],s=((p.t-5.6)*.8+i*.25)%1;r.visible=p.signal>0&&s>=0;r.scale.setScalar(.7+s*3);r.position.set(.83,1.85+s*2.2,-.12-s*.70);r.rotation.x=-.6;r.material.opacity=(1-s)*p.signal*.85}
 const follow=Math.min(1,p.t/2.3);const targetX=mix(mix(-.88,-.40,follow),-.16,p.camera);camera.position.set(mix(2.45,1.20,p.camera)-.22*p.t,mix(2.85,2.26,p.camera)+.18*p.signal,mix(7.60,6.55,p.camera));camera.lookAt(mix(targetX,-.11,p.signal),mix(1.08,1.10,p.camera)+.36*p.signal,0);
 renderer.render(scene,camera);renderer.getContext().finish();cap.textContent=p.caption;
 status.textContent=p.signal>.95?'SINAL ✓  100%':p.align>0?'AJUSTE  '+Math.floor(p.align*100)+'%':'SINAL ×  0%';
 progress.style.width=Math.round(p.align*100)+'%';
}
window.seek=t=>draw(t);window.addEventListener('hf-seek',e=>draw(e.detail.time));draw(0);
