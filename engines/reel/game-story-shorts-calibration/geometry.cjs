'use strict';
function construct(T,mat){
 const group=new T.Group(),parts=[];function box(w,h,d,m,x,y,z){const q=new T.Mesh(new T.BoxGeometry(w,h,d),m);q.position.set(x,y,z);group.add(q);parts.push(q);return q;}
 const feet=[box(.32,.18,1.48,mat.foot,-.64,.09,0),box(.32,.18,1.48,mat.foot,.64,.09,0)];
 const plate=box(1.86,.25,1.86,mat.plate,0,.305,0);
 const payload=box(1.08,1,1.08,mat.payload,0,.93,0);
 return{group,parts,feet,plate,payload};
}
function pose(T,rig,camera,q){
 rig.group.position.set(q.x,0,q.z);rig.payload.rotation.y=q.yaw;rig.group.updateMatrixWorld(true);
 camera.position.fromArray(q.camera);camera.lookAt(...q.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
}
function audit(T,rig,camera){
 const B=o=>new T.Box3().setFromObject(o),plate=B(rig.plate),payload=B(rig.payload),feet=rig.feet.map(B);
 let gap=0;for(const f of feet)gap=Math.max(gap,Math.abs(f.min.y),Math.abs(f.max.y-plate.min.y));gap=Math.max(gap,Math.abs(payload.min.y-plate.max.y));
 const clear=Math.min(payload.min.x-plate.min.x,plate.max.x-payload.max.x,payload.min.z-plate.min.z,plate.max.z-payload.max.z);
 const all=B(rig.group),points=[];for(const x of [all.min.x,all.max.x])for(const y of [all.min.y,all.max.y])for(const z of [all.min.z,all.max.z]){const p=new T.Vector3(x,y,z).project(camera);points.push([(p.x*.5+.5)*720,(-p.y*.5+.5)*1280]);}
 const bounds=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 const center=payload.getCenter(new T.Vector3()).project(camera),r=new T.Raycaster();r.setFromCamera(new T.Vector2(center.x,center.y),camera);const hit=r.intersectObjects(rig.parts,false)[0];
 return{gap,clear,bounds,center:[Math.round((center.x*.5+.5)*720),Math.round((-center.y*.5+.5)*1280)],front:!!hit&&hit.object===rig.payload,contacts:5};
}
module.exports={construct,pose,audit};
