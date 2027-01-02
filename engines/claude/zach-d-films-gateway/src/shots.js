import * as THREE from 'three';
import {cam,place} from './anim.js';
import {stateAt,preset,WIDTH,HEIGHT,DEPTH,BASE_TOP,BASE_W,BASE_D,DURATION as SECONDS} from './timeline.mjs';
import {PARAMS} from './brief.js';
export const DURATION=SECONDS,CAPTIONS=[],FADES=[];
const cfg=preset(PARAMS);
const makeBox=(w,h,d,color,metal=.1,rough=.55)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough}));m.castShadow=m.receiveShadow=true;return m;};
function hull(p){const q=[...p].sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),lo=[],hi=[];for(const a of q){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),a)<=0)lo.pop();lo.push(a);}for(const a of [...q].reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),a)<=0)hi.pop();hi.push(a);}return lo.slice(0,-1).concat(hi.slice(0,-1));}
export const SHOTS=[{start:0,end:9,build({makeStage,W,H}){
 const scene=makeStage({shadowSize:5,sunDir:[-3,6,4],sun:2.3}),camera=cam(35);
 const base=makeBox(BASE_W,BASE_TOP,BASE_D,0x5e6570,.65,.46);base.position.y=BASE_TOP/2;scene.add(base);
 // Embedded, flush guide strips mark the support but never penetrate the jaw contact plane.
 for(const z of [-.93,.93]){const g=makeBox(5.2,.02,.035,0xc4c8ce,.6,.38);g.position.set(0,BASE_TOP-.011,z);scene.add(g);}
 const blocks=[makeBox(WIDTH,HEIGHT,DEPTH,0x007cb5,.02,.60),makeBox(WIDTH,HEIGHT,DEPTH,0xe45d16,.02,.60)];
 blocks.forEach(x=>scene.add(x));
 return{scene,camera,update(lt,t){
 const q=stateAt(t,cfg);blocks.forEach((b,i)=>b.position.set(...q.centers[i]));place(camera,q.camera,q.look,0);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);
 const support=new THREE.Box3().setFromObject(base,true),boxes=blocks.map(o=>new THREE.Box3().setFromObject(o,true));
 const projected=blocks.map(b=>{b.geometry.computeBoundingBox();const g=b.geometry.boundingBox,a=[];for(const x of [g.min.x,g.max.x])for(const y of [g.min.y,g.max.y])for(const z of [g.min.z,g.max.z]){const v=new THREE.Vector3(x,y,z).applyMatrix4(b.matrixWorld).project(camera);a.push([(v.x+1)*W/2,(1-v.y)*H/2]);}const poly=hull(a);return{poly,roi:[Math.min(...a.map(v=>v[0])),Math.min(...a.map(v=>v[1])),Math.max(...a.map(v=>v[0])),Math.max(...a.map(v=>v[1]))]};});
 const applied=blocks.map(b=>b.getWorldPosition(new THREE.Vector3()).toArray()),contact=boxes.map(b=>b.min.y-support.max.y),margins=boxes.map(b=>Math.min(b.min.x-support.min.x,support.max.x-b.max.x,b.min.z-support.min.z,support.max.z-b.max.z));
 window.NZ_NEUTRAL_MOTION={q,applied,contact,margins,separation:boxes[1].min.x-boxes[0].max.x,projected,camera:camera.position.toArray(),fov:camera.fov};
 return{dof:{focus:18,aperture:.0003,maxblur:.004},bloom:.16,exposure:1.0};
 }};}}];
