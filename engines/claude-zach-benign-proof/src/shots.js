// Recovery copy from prior public-safe design. No native demo props, characters or worked story imported.
import * as THREE from 'three';
import {cam,place} from './anim.js';
import {DURATION as LENGTH,TRACK_R,TRACK_Y,TRACK_LIMIT,RADIUS,CAM,EXPERIMENTS,stateAt,sceneEnvelope} from './timeline.mjs';
export const DURATION=LENGTH,FADES=[],CAPTIONS=[[0,'Dois testes',3],[3,'Atritos diferentes',6],[6,'Energia diminui',9]];
function material(c,roughness=.62){return new THREE.MeshStandardMaterial({color:c,roughness,metalness:0,side:THREE.DoubleSide})}
const wood=()=>material(0xf1d4a4,.56),supportM=()=>material(0x6d9b98,.72),railM=()=>material(0xe6ae64,.55);
function box(scene,w,h,d,x,y,z,m){const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh}
function arcStrip(scene,material,innerR,outerR,z0,z1){
 const n=128,pos=[],idx=[];
 for(let i=0;i<=n;i++){const a=-TRACK_LIMIT+2*TRACK_LIMIT*i/n,S=Math.sin(a),C=Math.cos(a);for(const [r,z] of [[innerR,z0],[innerR,z1],[outerR,z0],[outerR,z1]])pos.push(r*S,TRACK_Y-r*C,z);}
 for(let i=0;i<n;i++){const a=i*4,b=(i+1)*4;idx.push(a,a+1,b,a+1,b+1,b,a+2,b+2,a+3,a+3,b+2,b+3,a,b,a+2,a+2,b,b+2,a+1,a+3,b+1,a+3,b+3,b+1);}
 idx.push(0,2,1,1,2,3,n*4,n*4+1,n*4+2,n*4+1,n*4+3,n*4+2);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const mesh=new THREE.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
function plaque(scene,g,text){
 const c=document.createElement('canvas');c.width=640;c.height=126;const k=c.getContext('2d');k.fillStyle='#e3eadf';k.fillRect(0,0,640,126);k.font='bold 49px Arial';k.textAlign='center';k.textBaseline='middle';k.fillStyle='#25494b';k.fillText(text,320,63,605);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 // Fixed sign on a low crossbar, not HUD. Its back meets the supporting beam.
 box(g,1.12,.17,.08,0,.11,.46,material(0x6d9b98));
 const p=new THREE.Mesh(new THREE.PlaneGeometry(1.05,.16),new THREE.MeshBasicMaterial({map:t,side:THREE.DoubleSide}));p.position.set(0,.11,.501);g.add(p);
}
function makeOriginalShot({makeStage}){
 const scene=makeStage({shadowSize:4.2,sunDir:[-4,7,5],sun:2.1}),u=scene.userData.sky.material.uniforms;
 u.top.value.set(0x8ebcb4);u.mid.value.set(0xc7ded7);u.horizon.value.set(0xf2eee4);u.floorC.value.set(0xece9df);
 const camera=cam(CAM.fov);place(camera,CAM.pos,CAM.look);
 // Upper shelf and rear posts are separated from lower track in depth. No floating rig.
 const rack=material(0x6d9b98);
 box(scene,3.42,.06,.98,0,1.44,-.34,rack);
 for(const x of [-1.53,1.53])box(scene,.15,1.41,.15,x,.705,-.77,rack);
 box(scene,3.28,.10,.15,0,1.34,-.77,rack);
 const marbles=[];
 for(const e of EXPERIMENTS){
  const g=new THREE.Group();g.position.set(...e.offset);scene.add(g);
  arcStrip(g,wood(),TRACK_R,TRACK_R+.11,-.47,.47);for(const z of [-.43,.39])arcStrip(g,railM(),TRACK_R-.035,TRACK_R+.025,z,z+.04);
  const sm=supportM();for(const a of [-.67,0,.67]){const x=TRACK_R*Math.sin(a),y=TRACK_Y-(TRACK_R+.11)*Math.cos(a);box(g,.16,Math.max(.03,y),.78,x,Math.max(.03,y)/2,0,sm);}
  plaque(scene,g,e.id==='leve'?'MENOR ATRITO':'MAIOR ATRITO');
  const marble=new THREE.Group(),shell=new THREE.Mesh(new THREE.SphereGeometry(RADIUS,40,24),material(e.color,.29));shell.castShadow=shell.receiveShadow=true;marble.add(shell);
  const dotM=material(0xe9d2a0,.48);for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,r=RADIUS*.71,dot=new THREE.Mesh(new THREE.SphereGeometry(.017,12,8),dotM);dot.position.set(r*Math.cos(a),r*Math.sin(a),Math.sqrt(RADIUS*RADIUS-r*r)-.005);marble.add(dot)}
  scene.add(marble);marbles.push(marble);
 }
 return {scene,camera,update(local,global){const t=global??local,s=stateAt(t);
  const measured=s.experiments.map((e,i)=>{const m=marbles[i];m.position.set(...e.center);m.rotation.set(0,0,e.angle);m.updateWorldMatrix(true,false);return {...e,drawnCenter:m.getWorldPosition(new THREE.Vector3()).toArray(),drawnAngle:m.rotation.z}});
  window.NZ_BENIGN_MOTION_LAST={...s,experiments:measured,drawnCamera:camera.position.toArray(),drawnFov:camera.fov,projectedEnvelope:sceneEnvelope(s)};
  return {dof:{focus:8,aperture:0,maxblur:0},bloom:.12,exposure:1};
 }};
}
export const SHOTS=[{start:0,end:DURATION,build:makeOriginalShot}];
