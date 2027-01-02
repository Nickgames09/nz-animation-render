import * as THREE from 'three';
import {OBSTACLES,TRACK_HALF,TRACK_Y,MARKER_RADIUS,capFaceSample} from './timeline.mjs';
export function makeWorld(scene,native){
 const base=native.routeRibbon(TRACK_HALF,TRACK_Y,0xaabec0,2),line=native.routeRibbon(.44,TRACK_Y+.012,0x168e92,3);
 const caps=[native.RP[0],native.RP[native.N-1]].map(p=>{const c=new THREE.Mesh(new THREE.CircleGeometry(TRACK_HALF,48),new THREE.MeshBasicMaterial({color:0xaabec0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-8}));c.rotation.x=-Math.PI/2;c.position.set(p.x,TRACK_Y,p.y);scene.add(c);return c});
 const obstacles=OBSTACLES.map(([x,z,w,d,h],i)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:i%2?0x647c88:0x91a2ad,roughness:.85}));m.position.set(x,h/2,z);m.castShadow=m.receiveShadow=true;scene.add(m);return m});
 const marker=new THREE.Mesh(new THREE.CylinderGeometry(MARKER_RADIUS,MARKER_RADIUS,.28,48),new THREE.MeshStandardMaterial({color:0xe49a38,roughness:.6}));marker.castShadow=true;marker.receiveShadow=true;scene.add(marker);
 scene.updateMatrixWorld(true);const surfaces=[base,...caps].map(m=>{const pos=m.geometry.attributes.position,idx=Array.from(m.geometry.index.array),pts=Array.from({length:pos.count},(_,i)=>{const v=new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(m.matrixWorld);return[v.x,v.z]});return{idx,pts};});return{base,line,caps,surfaces,obstacles,marker};
}
export function apply(q,native,world,camera){world.line.geometry.setDrawRange(0,q.segment*6);world.marker.position.set(q.x,TRACK_Y+.14,q.z);world.marker.updateMatrixWorld(true);camera.position.fromArray(q.camera);camera.lookAt(...q.target);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function inside(p,a,b,c){if(Math.abs(cross(a,b,c))<1e-10)return false;const x=cross(a,b,p),y=cross(b,c,p),z=cross(c,a,p);return(x>=-1e-8&&y>=-1e-8&&z>=-1e-8)||(x<=1e-8&&y<=1e-8&&z<=1e-8);}
export function audit(q,native,world,camera){
 const bb=new THREE.Box3().setFromObject(world.marker),gap=Math.abs(bb.min.y-TRACK_Y),actualCenter=bb.getCenter(new THREE.Vector3());
 const centerError=Math.hypot(actualCenter.x-q.x,actualCenter.z-q.z);
 const boxes=world.obstacles.map(m=>new THREE.Box3().setFromObject(m));const distance=(x,z,b)=>Math.hypot(Math.max(0,b.min.x-x,x-b.max.x),Math.max(0,b.min.z-z,z-b.max.z));
 const clear=Math.min(...boxes.map(b=>distance(q.x,q.z,b)-MARKER_RADIUS));
 let trackClear=Infinity;for(const {pts} of world.surfaces)for(const v of pts)for(const b of boxes)trackClear=Math.min(trackClear,distance(v[0],v[1],b));
 const points=[[q.x,q.z]];for(let i=0;i<8;i++){let a=i*Math.PI/4;points.push([q.x+.36*Math.cos(a),q.z+.36*Math.sin(a)]);}
 let contacts=0;for(const p of points){let found=false;for(const {idx,pts} of world.surfaces){for(let i=0;i<idx.length;i+=3){if(inside(p,pts[idx[i]],pts[idx[i+1]],pts[idx[i+2]])){found=true;break;}}if(found)break;}if(found)contacts++}
 const top=new THREE.Vector3(q.x,bb.max.y,q.z),screen=native.project(top.x,top.y,top.z),sample=new THREE.Vector3(...capFaceSample(q,bb.max.y)),ndc=sample.clone().project(camera),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2(ndc.x,ndc.y),camera);const hit=ray.intersectObjects([world.marker,...world.obstacles],false)[0];const hitError=hit?hit.point.distanceTo(sample):null;const front=!!hit&&hit.object===world.marker&&hitError<1e-6;
 return{contacts,gap,centerError,clear,trackClear,screen:[Math.round(screen[0]),Math.round(screen[1])],depth:screen[2],front,raySample:sample.toArray(),firstHit:hit?(hit.object===world.marker?"marker":"obstacle"):"none",hitError,segments:world.line.geometry.drawRange.count/6};
}
