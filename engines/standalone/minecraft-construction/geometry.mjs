import * as THREE from 'three';import {instancePose,MATERIAL_SHADES,materialIndex} from './timeline.mjs';
const boxGeo=new THREE.BoxGeometry(1,1,1);const localBox=new THREE.Box3().setFromBufferAttribute(boxGeo.attributes.position);
const m4=new THREE.Matrix4(),v4=new THREE.Vector3(),q4=new THREE.Quaternion(),s4=new THREE.Vector3();
export function blockMatrix(b){
 const p=instancePose(b);return m4.compose(v4.set(p.x,p.y,p.z),q4.identity(),s4.set(p.sxz,p.sy,p.sxz)).clone();
}
export function cameraPose(camera,q){camera.position.fromArray(q.camera);camera.lookAt(...q.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}
export function actualMatrices(q,meshes){
 const out=new Map(),m=new THREE.Matrix4();for(const im of meshes){im.userData.ids.forEach((id,j)=>{const b=q.blocks[id];im.getMatrixAt(j,m);const actual=m.clone(),expected=blockMatrix(b);if(!actual.elements.every((v,k)=>Math.abs(v-expected.elements[k])<1e-6))throw Error('actual instance transform mismatch '+id);if(b)out.set(id,actual);});}return out;
}
export function audit(q,camera,matrices=null){
 const live=q.blocks.filter(Boolean),rows=live.map(b=>({b,box:localBox.clone().applyMatrix4(matrices?matrices.get(b.i):blockMatrix(b))}));
 let contacts=0,maxGap=0,maxOverlap=0,pairs=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
 for(const {b,box} of rows){
  if(b.L>0){const support=rows.find(r=>r.b.x===b.x&&r.b.z===b.z&&r.b.L===b.L-1);if(!support||!support.b.settled)throw Error('unsupported block');maxGap=Math.max(maxGap,Math.abs(support.box.max.y-b.L));}
  if(b.settled){contacts++;maxGap=Math.max(maxGap,Math.abs(box.min.y-b.L),Math.abs(box.max.y-(b.L+1)));}
  if(box.min.y<b.L-1e-8)throw Error('ground penetration');
  for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);const u=(p.x*.5+.5)*720,v=(-p.y*.5+.5)*1280;minX=Math.min(minX,u);maxX=Math.max(maxX,u);minY=Math.min(minY,v);maxY=Math.max(maxY,v)}
 }
 for(let j=0;j<rows.length;j++)for(let k=j+1;k<rows.length;k++){pairs++;const a=rows[j].box,b=rows[k].box;const dx=Math.max(0,Math.min(a.max.x,b.max.x)-Math.max(a.min.x,b.min.x)),dy=Math.max(0,Math.min(a.max.y,b.max.y)-Math.max(a.min.y,b.min.y)),dz=Math.max(0,Math.min(a.max.z,b.max.z)-Math.max(a.min.z,b.min.z));maxOverlap=Math.max(maxOverlap,dx*dy*dz);}
 return{contacts,maxGap,maxOverlap,pairs,visible:rows.length,bounds:[minX,minY,maxX,maxY]};
}
export function visiblePick(q,camera,meshes){
 const ray=new THREE.Raycaster();const candidates=q.blocks.filter(Boolean).slice().reverse();
 for(const b of candidates){const v=new THREE.Vector3(b.x,b.base+b.sy/2,b.z).project(camera);ray.setFromCamera(new THREE.Vector2(v.x,v.y),camera);const hit=ray.intersectObjects(meshes,false)[0];if(hit?.object.userData.ids?.[hit.instanceId]===b.i)return {i:b.i,x:Math.round((v.x*.5+.5)*720),y:Math.round((-v.y*.5+.5)*1280)};}
 throw Error('no visible actual block ray');
}

// Actual ray footprint of the unchanged 3x3 180x320 optical patch.
export function rayFootprint(q,camera,meshes,p){
 const ray=new THREE.Raycaster(),rows=[];
 for(let y=Math.floor(p.y/4)-1;y<=Math.floor(p.y/4)+1;y++)for(let x=Math.floor(p.x/4)-1;x<=Math.floor(p.x/4)+1;x++){
  ray.setFromCamera(new THREE.Vector2(((x+.5)*4/720)*2-1,1-((y+.5)*4/1280)*2),camera);
  const hits=[],seen=new Set();
  for(const h of ray.intersectObjects(meshes,false)){const i=h.object.userData.ids?.[h.instanceId];if(i===undefined||seen.has(i)||!q.blocks[i])continue;seen.add(i);const b=q.blocks[i],tone=materialIndex(b.x,b.z),color=new THREE.Color();h.object.getColorAt(h.instanceId,color);const expected=new THREE.Color(MATERIAL_SHADES[tone]);if(Math.max(Math.abs(color.r-expected.r),Math.abs(color.g-expected.g),Math.abs(color.b-expected.b))>=1e-6)throw Error('actual instance material mismatch '+i);hits.push({i,L:b.L,tone,shade:MATERIAL_SHADES[tone],actualRGB:[color.r,color.g,color.b],normal:h.face?.normal.toArray()});if(hits.length===2)break;}
  rows.push({x,y,front:hits[0]||null,rear:hits[1]||null});
 }
 return rows;
}
