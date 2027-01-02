const box3=new THREE.Box3(),p3=new THREE.Vector3(),rank=L.map((_,i)=>i);
// Project each original mesh's local box, not one loose world box per entire layer.
// Keeps the actual hardware silhouettes larger while giving labels a measured clear lane.
const partsMeshes=[];for(const part of parts)part.traverse(o=>{if(o.geometry){if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();partsMeshes.push(o)}});
function modelBounds(){
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const o of partsMeshes){const b=o.geometry.boundingBox;
  for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){
   p3.set(x,y,z).applyMatrix4(o.matrixWorld).project(camera);const px=(p3.x+1)*W/2,py=(1-p3.y)*H/2;
   x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);
  }
 }
 return [x0,y0,x1,y1];
}
