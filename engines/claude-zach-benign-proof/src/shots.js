// Recovery copy from prior public-safe design. No native demo props, characters or worked story imported.
import * as THREE from 'three';
import {cam,place} from './anim.js';
import {DURATION as LENGTH,TRACK_R,TRACK_Y,TRACK_LIMIT,RADIUS,CAMS,stateAt,projectEnvelope} from './timeline.mjs';
export const DURATION=LENGTH,FADES=[],CAPTIONS=[[0,'Altura inicial',3],[3,'Ganha velocidade',6],[6,'Sobe de novo',9]];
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
function makeOriginalShot({makeStage},id){
 const scene=makeStage({shadowSize:4.2,sunDir:[-4,7,5],sun:2.1}),u=scene.userData.sky.material.uniforms;
 u.top.value.set(0x8ebcb4);u.mid.value.set(0xc7ded7);u.horizon.value.set(0xf2eee4);u.floorC.value.set(0xece9df);
 const camera=cam(CAMS[id].fov);place(camera,CAMS[id].pos,CAMS[id].look);
 arcStrip(scene,wood(),TRACK_R,TRACK_R+.11,-.47,.47);for(const z of [-.43,.39])arcStrip(scene,railM(),TRACK_R-.035,TRACK_R+.025,z,z+.04);
 const sm=supportM();for(const a of [-.67,0,.67]){const x=TRACK_R*Math.sin(a),y=TRACK_Y-(TRACK_R+.11)*Math.cos(a);box(scene,.16,Math.max(.03,y),.78,x,Math.max(.03,y)/2,0,sm)}
 const marble=new THREE.Group(),shell=new THREE.Mesh(new THREE.SphereGeometry(RADIUS,40,24),material(0x276d83,.29));shell.castShadow=shell.receiveShadow=true;marble.add(shell);
 const dotM=material(0xe9d2a0,.48);for(let i=0;i<4;i++){const a=Math.PI/4+i*Math.PI/2,r=RADIUS*.71,dot=new THREE.Mesh(new THREE.SphereGeometry(.017,12,8),dotM);dot.position.set(r*Math.cos(a),r*Math.sin(a),Math.sqrt(RADIUS*RADIUS-r*r)-.005);marble.add(dot)}
 scene.add(marble);
 return {scene,camera,update(local,global){const t=global??CAMS[id].start+local,s=stateAt(t);marble.position.set(...s.center);marble.rotation.set(0,0,s.angle);marble.updateWorldMatrix(true,false);
 window.NZ_BENIGN_MOTION_LAST={...s,drawnCenter:marble.getWorldPosition(new THREE.Vector3()).toArray(),drawnAngle:marble.rotation.z,drawnCamera:camera.position.toArray(),drawnFov:camera.fov,projectedEnvelope:projectEnvelope(s)};return {dof:{focus:8,aperture:0,maxblur:0},bloom:.12,exposure:1}}};
}
export const SHOTS=CAMS.map((c,i)=>({start:c.start,end:c.end,build:ctx=>makeOriginalShot(ctx,i)}));
