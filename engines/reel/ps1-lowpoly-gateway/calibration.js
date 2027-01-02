/* Neutral instrument calibration, no original story or characters. */
(()=>{
let T;
const N=540,R=.32,HALFW=.79,HA=.72,TAU=2*Math.PI;
const require=(v,s)=>{if(!v)throw Error(s)},v=(...a)=>new T.Vector3(...a),ease=u=>{u=Math.min(1,Math.max(0,u));return u*u*(3-2*u)};
function compile(q){require(q&&Object.keys(q).sort().join(',')==='duration,fps,profile,version'&&q.version===1&&q.duration===9&&q.fps===60&&['bloco','cilindro'].includes(q.profile),'closed schema');return Object.freeze({...q});}
function state(p,f){require(Number.isInteger(f)&&f>=0&&f<N,'frame');const t=f/60,u=Math.min(1,t/2.2),distance=1.7*t+.72*(t<=2.2?2.2*(u**3-.5*u**4):t-1.1),speed=1.7+.72*ease(u),z=9-distance,angle=-distance/R,a=1.30+.62*ease(t/9),radius=7.32+.25*ease(t/9);return {f,z,distance,speed,angle,cam:[radius*Math.sin(a),3.4+.45*ease(t/9),z+radius*Math.cos(a)],target:[0,.88,z]};}
function build(p,mat){T=globalThis.THREE;require(T?.REVISION==='160','Three revision');const scene=new T.Scene(),camera=new T.PerspectiveCamera(46,720/1280,.08,100),cart=new T.Group();scene.add(cart);const obstacles=[];
const box=(g,w,h,d,color,x,y,z)=>{const m=R3.box(w,h,d,mat(color),x,y,z);g.add(m);return m};
const cyl=(g,r,h,n,color,x,y,z)=>{const m=R3.cyl(r,r,h,n,mat(color),x,y,z);g.add(m);return m};
const ground=box(scene,18,.2,43,'#676b72',0,-.3,0),zone=box(scene,3.3,.2,6.8,'#728387',0,-.10,0),lane=[zone,box(scene,3.3,.2,18.1,'#8d928f',0,-.10,-12.45),box(scene,3.3,.2,18.1,'#8d928f',0,-.10,12.45)];
for(const xx of [-1,1])for(let zz=-18;zz<=18;zz+=1.5)box(scene,.12,.013,.64,'#dcc6a0',xx*1.48,.0065,zz);
for(const xx of [-1,1])for(let zz=-18;zz<=18;zz+=3){obstacles.push(box(scene,.75,.70+(Math.abs(zz)%4)*.16,1.5,xx>0?'#749895':'#a1a8a9',xx*3.0,.35+(Math.abs(zz)%4)*.08,zz));}
const body=box(cart,1.46,.24,2.06,'#37666c',0,.61,0),deck=box(cart,1.44,.12,1.94,'#c3b9a1',0,.79,0); // top .85
const cargo=p.profile==='bloco'?box(cart,1.26,.87,1.4,'#bd855b',0,1.285,0):cyl(cart,.62,.87,8,'#ac9d5e',0,1.285,0);
box(cart,1.08,.035,.11,'#e8dcc0',0,1.735,0);
const wheels=[];for(const x of [-HALFW,HALFW])for(const z of [-HA,HA]){const w=new T.Group();cart.add(w);w.position.set(x,R,z);const m=cyl(w,R,.20,48,'#353c46',0,0,0);m.rotation.z=Math.PI/2;
const hub=cyl(w,.13,.225,10,'#788991',0,0,0);hub.rotation.z=Math.PI/2;
box(w,.038,.34,.053,'#d7bfa5',Math.sign(x)*.12,0,0);wheels.push({w,m})}
return {scene,camera,cart,wheels,cargo,deck,lane,zone,ground,obstacles,body};}
function apply(p,g,f){const s=state(p,f);g.cart.position.z=s.z;for(const {w} of g.wheels)w.rotation.x=s.angle;g.camera.position.set(...s.cam);g.camera.lookAt(...s.target);g.camera.updateMatrixWorld(true);g.scene.updateMatrixWorld(true);return s;}
const b=m=>new T.Box3().setFromObject(m,true);
const corners=x=>[x.min.x,x.max.x].flatMap(a=>[x.min.y,x.max.y].flatMap(y=>[x.min.z,x.max.z].map(z=>v(a,y,z))));
function check(p,g){let maxContact=0,maxCargo=0,maxRoll=0,maxTread=0,minWidth=Infinity,minDepth=Infinity,minClear=Infinity,minCOM=Infinity,minSpeed=Infinity,minSweep=Infinity,minCrop=Infinity,bridge=0,occluded=0,prev=null,history=[],landmarks=[];const ray=new T.Raycaster();
function sig(s){return JSON.stringify([s,g.cart.matrixWorld.elements,g.camera.matrixWorld.elements,g.wheels.map(({w})=>w.matrixWorld.elements)]);}
function project(x){const d=-x.clone().applyMatrix4(g.camera.matrixWorldInverse).z;minDepth=Math.min(minDepth,d);const a=x.clone().project(g.camera);return [(a.x+1)*360,(1-a.y)*640,d];}
for(let f=0;f<N;f++){const s=apply(p,g,f),cb=b(g.cart);require(!prev||s.z<prev.z,'progress');minSpeed=Math.min(minSpeed,s.speed);if(prev)maxRoll=Math.max(maxRoll,Math.abs((s.angle-prev.angle)*R-(s.z-prev.z)));
let zoneContact=false;for(const {w,m} of g.wheels){const wp=w.getWorldPosition(v());ray.set(wp,v(0,-1,0));const hit=ray.intersectObjects(g.lane,false)[0];require(hit,'ground ray');if(hit.object===g.zone)zoneContact=true;maxContact=Math.max(maxContact,Math.abs(hit.distance-R),Math.abs(wp.y-R));maxTread=Math.max(maxTread,Math.abs(b(m).min.y));}
const cg=b(g.cargo),dg=b(g.deck);maxCargo=Math.max(maxCargo,Math.abs(cg.min.y-dg.max.y));const centers=g.wheels.map(({w})=>w.getWorldPosition(v())),cc=g.cargo.getWorldPosition(v()),bc=g.body.getWorldPosition(v()),com=cc.add(bc).multiplyScalar(.5);minCOM=Math.min(minCOM,com.x-Math.min(...centers.map(q=>q.x)),Math.max(...centers.map(q=>q.x))-com.x,com.z-Math.min(...centers.map(q=>q.z)),Math.max(...centers.map(q=>q.z))-com.z);minClear=Math.min(minClear,...g.lane.map(m=>Math.min(...centers.map(q=>Math.min(q.x-b(m).min.x,b(m).max.x-q.x)-.10))));if(zoneContact)bridge++;for(const m of g.lane)require(Math.abs(b(m).min.y-b(g.ground).max.y)<1e-7,'track on ground');
for(const o of g.obstacles){require(!b(o).intersectsBox(cb),'collision');}
const samples=[g.cargo.getWorldPosition(v()),...corners(b(g.body)),...g.wheels.map(({w})=>w.getWorldPosition(v()))];
for(const pt of samples){const d=pt.clone().sub(g.camera.position),len=d.length();ray.set(g.camera.position,d.normalize());if(ray.intersectObjects(g.obstacles,false).some(h=>h.distance<len-1e-6)){occluded++;require(false,'external occlusion '+f)}}
const xy=corners(cb).map(project),xs=xy.map(a=>a[0]),ys=xy.map(a=>a[1]);minWidth=Math.min(minWidth,Math.max(...xs)-Math.min(...xs));minCrop=Math.min(minCrop,...xs.map(x=>Math.min(x-25,695-x)),...ys.map(y=>Math.min(y-240,922-y)));require(minCrop>=0,'crop '+f+' '+minCrop);
const lm=g.obstacles.map(o=>project(o.getWorldPosition(v())));landmarks.push(lm);if(f>=30){const past=landmarks[f-30],visible=a=>a[0]>25&&a[0]<695&&a[1]>90&&a[1]<1190&&a[2]>0;const sweep=Math.max(...lm.map((a,i)=>visible(a)&&visible(past[i])?Math.hypot(a[0]-past[i][0],a[1]-past[i][1]):0));minSweep=Math.min(minSweep,sweep);}
history.push(sig(s));prev=s;}
for(let f=N-1;f>=0;f--)require(sig(apply(p,g,f))===history[f],'reverse');
require(maxContact<=1e-8&&maxCargo<=1e-8&&maxRoll<=1e-8&&maxTread<=.0007&&minClear>=.75&&minCOM>=.66&&minSpeed>=1.6&&prev.distance>=20&&bridge>=150&&minWidth>=450&&minSweep>=4,'physical gates '+JSON.stringify({maxContact,maxCargo,maxRoll,maxTread,minWidth,minSweep,bridge,minCrop}));
return {profile:p.profile,frames:N,reverse:N,occluded,maxContact,maxCargo,maxRoll,maxTread,minClear,minCOM,minSpeed,travel:prev.distance,bridge,minWidth,minSweep,minCrop};}
globalThis.NZ_PS_LIB={compile,state,build,apply,check};
})();
