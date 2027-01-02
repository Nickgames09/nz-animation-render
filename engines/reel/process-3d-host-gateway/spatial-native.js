function bone(m,a,b,z=.04){const va=new T.Vector3(a[0],a[1],z),vb=new T.Vector3(b[0],b[1],z),v=vb.clone().sub(va);m.position.copy(va.add(vb).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
function proj(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function box(points){const p=points.map(v=>proj(...v));return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
function meshBox(o){const b=new T.Box3().setFromObject(o),p=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push([x,y,z]);return box(p);}
