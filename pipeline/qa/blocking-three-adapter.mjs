// Three.js adapter; pure normalized rectangle gate is independent of renderer.
import * as THREE from 'three';
export function projectedBounds(object,camera) {
 object.updateWorldMatrix(true,true);camera.updateMatrixWorld(true);camera.updateProjectionMatrix();
 const b=new THREE.Box3().setFromObject(object);
 if(b.isEmpty()) throw Error('empty actor bounds');
 const r={left:Infinity,right:-Infinity,top:Infinity,bottom:-Infinity};
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
  const p=new THREE.Vector3(x,y,z).project(camera);
  if(!Number.isFinite(p.z)||p.z < -1||p.z > 1)throw Error('actor outside camera depth');
  const u=(p.x+1)*.5,v=(1-p.y)*.5;
  r.left=Math.min(r.left,u);r.right=Math.max(r.right,u);r.top=Math.min(r.top,v);r.bottom=Math.max(r.bottom,v);
 }
 return r;
}
