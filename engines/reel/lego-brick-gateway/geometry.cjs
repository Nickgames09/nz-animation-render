const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const path=require('node:path'),THREE=require(path.resolve(process.argv[2])),runtime=fs.readFileSync(process.argv[3],'utf8'),helpers=fs.readFileSync(process.argv[4],'utf8');
const {state,setup}=require(path.resolve(process.argv[5]));
const c={THREE,RS:{W:720,H:1280,TAU:Math.PI*2},window:{}};vm.createContext(c);vm.runInContext(runtime,c);c.R3=c.window.R3;
vm.runInContext('let T=THREE,M={},G={},env=null;\n'+helpers+'\nglobalThis.brickGeometry=brick;',c);
const seen=new Map();let projections=0,maxScreen=0,entry_checks=0,min_entry_y=Infinity;
for(const key of ['ponte-estreita','ponte-larga']){
 const ps=setup(key),geos=ps.map(p=>{const g=c.brickGeometry(p.a,p.b,p.h);g.computeBoundingBox();const b=g.boundingBox,s=b.getSize(new THREE.Vector3());
 assert(Math.abs(s.x-(p.a*.5-.02))<.001&&Math.abs(s.z-(p.b*.5-.02))<.001);assert(Math.abs(b.min.y-(-p.h/2+.01))<.001&&Math.abs(b.max.y-(p.h/2+.1))<.001);
 seen.set([p.a,p.b,p.h].join(','),[s.x,s.y,s.z]);return g;});
 const cam=new THREE.PerspectiveCamera(35,720/1280,.1,100),v=new THREE.Vector3();
 // Every newly released piece must enter from above the viewport, never pop into view.
 for(const p of ps){const q=state(key,p.start),b=geos[p.i].boundingBox,m=q.parts[p.i];cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);let low=Infinity;
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){v.set(x+m.x,y+m.cy,z+m.z).project(cam);low=Math.min(low,v.y);}
 assert(low>1.01,'piece spawns inside visible frame '+key+' '+p.i);min_entry_y=Math.min(min_entry_y,low);entry_checks++;
 }

 for(let i=0;i<540;i++){const q=state(key,i/60);cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);
 for(const p of q.parts.filter(p=>p.visible)){const b=geos[p.i].boundingBox;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){v.set(x+p.x,y+p.cy,z+p.z).project(cam);if(p.settled){maxScreen=Math.max(maxScreen,Math.abs(v.x),Math.abs(v.y));assert(Math.abs(v.x)<.96&&Math.abs(v.y)<.96,'settled projected bounds '+key+' '+i+' '+p.i+' '+v.toArray());}else{assert(v.y>-.96&&Math.abs(v.z)<1&&(v.y>1||Math.abs(v.x)<.96),'entry/landing projected depth and horizontal clearance');}projections++;}}
 }
}
assert.equal(seen.size,4);console.log(JSON.stringify({brick_types:seen.size,projections,maxScreen,entry_checks,min_entry_y,bounds:[...seen.entries()]}));
