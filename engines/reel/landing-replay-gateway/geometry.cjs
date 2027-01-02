const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const T=require(path.resolve(process.argv[2])),runtime=fs.readFileSync(process.argv[3],'utf8'),helpers=fs.readFileSync(process.argv[4],'utf8'),{state,R,WIDTH}=require(path.resolve(process.argv[5]));
const c={THREE:T,RS:{W:720,H:1280,TAU:Math.PI*2},window:{}};vm.createContext(c);vm.runInNewContext(runtime,c);c.R3=c.window.R3;vm.runInNewContext('let T=THREE;\n'+helpers+'\nglobalThis.wireNative=wire;globalThis.fadeNative=fade;',c);
const geo=new T.CylinderGeometry(R,R,WIDTH,64);geo.rotateX(Math.PI/2);const m=new T.Mesh(geo,new T.MeshStandardMaterial()),g=c.wireNative([[geo,0]],'#35e0ff');c.fadeNative(g,.52);assert.equal(g.visible,true);assert.equal(g.children[0].material.opacity,.52);assert.equal(g.children[0].geometry.type,'EdgesGeometry');c.fadeNative(g,0);assert.equal(g.visible,false);
const ground=new T.Mesh(new T.PlaneGeometry(40,13),new T.MeshStandardMaterial());ground.rotation.x=-Math.PI/2;ground.updateMatrixWorld(true);
const v=new T.Vector3(),rc=new T.Raycaster();let contacts=0,projections=0,ray_checks=0,maxGap=0,minWidth=Infinity,maxScreen=0;
for(const key of ['desacelerado','acelerado']){const cam=new T.PerspectiveCamera(40,720/1280,.08,70);
 for(let i=0;i<540;i++){const q=state(key,i/60);m.position.set(q.x,R,0);m.rotation.z=q.roll;m.updateMatrixWorld(true);cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);
  const xyz=geo.attributes.position;let min=Infinity;for(let j=0;j<xyz.count;j++){v.fromBufferAttribute(xyz,j).applyMatrix4(m.matrixWorld);min=Math.min(min,v.y);}
  assert(min>=-1e-6&&min<.001,'native wheel ground contact');maxGap=Math.max(maxGap,min);contacts++;
  let xx=[],yy=[];for(const x of [-R,R])for(const y of [-R,R])for(const z of [-WIDTH/2-.04,WIDTH/2+.04]){v.set(q.x+x,q.y+y,z).project(cam);xx.push((v.x*.5+.5)*720);yy.push((-v.y*.5+.5)*1280);projections++;}
  const b=[Math.min(...xx),Math.min(...yy),Math.max(...xx),Math.max(...yy)];assert(b[0]>=24&&b[2]<=696&&b[1]>=240&&b[3]<=960,'wheel actual framing '+key+' '+i+' '+b);minWidth=Math.min(minWidth,b[2]-b[0]);maxScreen=Math.max(maxScreen,...b);
  v.set(q.x+.15,R+.13,WIDTH/2).project(cam);const px=Math.round((v.x*.5+.5)*720),py=Math.round((-v.y*.5+.5)*1280);rc.setFromCamera({x:(px+.5)/720*2-1,y:1-(py+.5)/1280*2},cam);const hits=rc.intersectObjects([m,ground],false);assert(hits[0]?.object===m,'opaque wheel ray depth');ray_checks++;
 }
}
assert(contacts===1080&&projections===8640&&ray_checks===1080&&minWidth>=100);
console.log(JSON.stringify({contacts,projections,ray_checks,maxGap,minWidth,maxScreen,wire_native:true}));
