const {lerp,clamp,seg,hash,rng,TAU}=RS;let T,renderer,scene,camera,cabin,wheels=[],hanger,bar,curve,M={},city=[];
const B=['#4b3a6b','#6b4a7d','#9b5d7f','#c9777a','#e3a07f'],HZ='#f6a878';
// NATIVE_CITY_HELPERS
function segment(a,b,r,mat){const x=new T.Vector3(...a),y=new T.Vector3(...b),v=y.clone().sub(x);const m=R3.cyl(r,r,v.length(),12,mat,...x.clone().add(y).multiplyScalar(.5).toArray());m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
function updateSegment(m,a,b){const x=new T.Vector3(...a),y=new T.Vector3(...b),v=y.clone().sub(x);m.position.copy(x.clone().add(y).multiplyScalar(.5));m.scale.y=v.length();m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
const stationBoxes=[];
const departureExtension=8;
let arrivalTop,arrivalDeck;
// Segment from lens to window, clipped to each axis-aligned station mesh.
function stationBlocks(eye,point,box){
 let enter=0,exit=1;
 for(const axis of ['x','y','z']){
  const origin=eye[axis], delta=point[axis]-origin;
  const lo=box.min[axis]-origin,hi=box.max[axis]-origin;
  if(Math.abs(delta)<1e-12){
   if(lo>0||hi<0)return false;
   continue;
  }
  enter=Math.max(enter,Math.min(lo/delta,hi/delta));
  exit=Math.min(exit,Math.max(lo/delta,hi/delta));
  if(enter>exit)return false;
 }
 return true;
}
function windowSamples(q){
 const c=Math.cos(q.sway),s=Math.sin(q.sway);
 return [[0,-.60],[-.56,-.35],[.56,-.35],[-.56,-.85],[.56,-.85]]
  .map(([x,y])=>({x:x*c-y*s,y:q.roofY+x*s+y*c,z:q.z+1.093}));
}
function station(u,endpoint){
 const a=NZCity.cable(u),e=NZCity.cable(endpoint),top=a.y-.46-(1.48+.15/2)-.08;
 // Keep the departure crossbeam behind the initial camera (z=19.9).
 if(endpoint===0)e.z+=departureExtension;
 for(const sign of [-1,1]){
  const x=sign*1.91;
  scene.add(R3.box(1.48,top-.24,4.70,f('#6b4a7d'),x,(top-.24)/2,a.z));
  const deck=R3.box(1.52,.24,4.90,f('#b98a96'),x,top-.12,a.z);
  scene.add(deck);
  if(endpoint===1)arrivalDeck=deck;
  scene.add(R3.box(.11,.13,4.72,f('#ffcf8e'),sign*2.64,top+.065,a.z));
  for(const d of [-1,1])scene.add(R3.box(.17,.70,.17,f('#e3a07f'),sign*2.59,top+.35,a.z+d*2.18));
  const base=endpoint===0?0:top;
  scene.add(R3.box(.21,e.y+.75-base,.24,f('#463565'),sign*2.53,base+(e.y+.75-base)/2,e.z));
 }
 scene.add(R3.box(5.30,.22,.33,f('#5b4477'),0,e.y+.84,e.z),R3.box(.15,.76,.15,f('#b98a96'),0,e.y+.38,e.z));
}
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);
 scene=new T.Scene();scene.fog=new T.Fog(HZ,23,82);camera=new T.PerspectiveCamera(40,720/1280,.1,140);
 const key=new T.DirectionalLight('#ffd09a',3.1);key.position.set(-16,12,12);scene.add(key,new T.HemisphereLight('#a7a2ff','#7d4a78',1.5));
 const road=R3.mesh(new T.PlaneGeometry(150,150),f('#5b4477'));road.rotation.x=-Math.PI/2;scene.add(road);
 const avenue=R3.mesh(new T.PlaneGeometry(6.2,95),f('#463565'),0,.02,-7);avenue.rotation.x=-Math.PI/2;scene.add(avenue);
 scene.add(R3.instances(new T.BoxGeometry(.18,.025,1.35),f('#ffd9a0'),Array.from({length:28},(_,i)=>[0,.046,35-i*3.2])));
 city=plan().filter(([x,z])=>Math.abs(x)<34&&z>=-55&&z<=35);
 const box=new T.BoxGeometry(1,1,1);box.translate(0,.5,0);
 scene.add(R3.instances(box,f('#fff'),city.map(([x,z,a,h,d])=>[x,0,z,a,h,d]),city.map(v=>v[5])));
 const roofs=city.filter((_,i)=>i%2===0),cone=new T.ConeGeometry(.71,1,4);cone.rotateY(Math.PI/4);cone.translate(0,.5,0);scene.add(R3.instances(cone,f('#fff'),roofs.map(([x,z,a,h,d])=>[x,h,z,a,.85,d]),roofs.map(v=>B[(B.indexOf(v[5])+1)%5])));
 const win=[];for(const [x,z,a,h,d] of city){const side=x>0?-1:1;for(let y=.85;y<h-.5;y+=1.0){for(let j=-1;j<=1;j++){if(hash(x*3+z+y*7+j)>.47)win.push([x+side*(a/2+.02),y,z+j*d*.26,.05,.45,.52]);if(hash(x+z*5+y*3+j)>.56)win.push([x+j*a*.26,y,z+d/2+.02,.52,.45,.05]);}}}
 scene.add(R3.instances(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:'#ffcf7a'}),win));
 const trees=[];for(let i=0;i<18;i++)for(const side of [-1,1])trees.push([side*3.15,0,26-i*4.4,.65+hash(i)*.2]);
 const tc=new T.ConeGeometry(.64,1.75,5);tc.translate(0,1.15,0);scene.add(R3.instances(tc,f('#467f7a'),trees.map(([x,y,z,k])=>[x,y,z,k,k,k])));
 const tr=new T.CylinderGeometry(.08,.12,.55,5);tr.translate(0,.275,0);scene.add(R3.instances(tr,f('#3b2f5c'),trees.map(([x,y,z,k])=>[x,y,z,k,k,k])));
 const anchor=NZCity.cable(0);
 scene.add(segment([0,anchor.y,anchor.z],[0,anchor.y,anchor.z+departureExtension],.035,f('#ffe4b1')));
 const firstStation=scene.children.length;
 station(.08,0);
 station(.92,1);
 stationBoxes.length=0;
 for(const obj of scene.children.slice(firstStation))stationBoxes.push(new T.Box3().setFromObject(obj));
 arrivalTop=new T.Box3().setFromObject(arrivalDeck).max.y;
 curve=new T.CatmullRomCurve3(Array.from({length:151},(_,i)=>{const p=NZCity.cable(i/150);return new T.Vector3(p.x,p.y,p.z);}));
 scene.add(R3.mesh(new T.TubeGeometry(curve,220,.035,8,false),f('#ffe4b1')));
 cabin=new T.Group();scene.add(cabin);
 cabin.add(R3.box(1.82,1.42,2.06,f('#f2594b'),0,-.78,0),R3.box(1.96,.18,2.18,f('#fff1dc'),0,-.09,0),R3.box(1.88,.15,2.12,f('#3b2f5c'),0,-1.48,0));
 for(const side of [-1,1]){
  for(const z of [-.51,.51]){
   cabin.add(R3.box(.042,.79,.87,f('#3b2f5c'),side*.924,-.63,z),R3.box(.045,.67,.76,f('#58c4d6'),side*.952,-.61,z),R3.box(.05,.055,.70,f('#fff1dc'),side*.98,-.36,z));
  }
  cabin.add(R3.box(.048,.11,1.98,f('#fff1dc'),side*.94,-1.18,0),R3.box(1.48,.78,.038,f('#3b2f5c'),0,-.64,side*1.043),R3.box(1.33,.65,.043,f('#58c4d6'),0,-.60,side*1.071),R3.box(.065,.68,.048,f('#fff1dc'),0,-.60,side*1.102));
 }
 for(let i=0;i<2;i++){const g=new T.Group(),rim=R3.cyl(.17,.17,.13,16,f('#3b2f5c')),hub=R3.cyl(.07,.07,.16,12,f('#f6a878'));rim.rotation.z=Math.PI/2;hub.rotation.z=Math.PI/2;g.add(rim,hub);wheels.push(g);scene.add(g);}
 bar=R3.cyl(.055,.055,1,10,f('#fff1dc'));hanger=R3.cyl(.045,.045,1,10,f('#fff1dc'));scene.add(bar,hanger);
}
function pose(t){const q=NZCity.state(t);cabin.position.set(0,q.roofY,q.z);cabin.rotation.z=q.sway;
 for(let j=0;j<2;j++){const p=q.wheels[j];wheels[j].position.set(p.x,p.y,p.z);wheels[j].rotation.x=-(q.u-.08)*30/.17;}
 const aa=q.wheels[0],bb=q.wheels[1];updateSegment(bar,[aa.x,aa.y,aa.z],[bb.x,bb.y,bb.z]);updateSegment(hanger,[0,(aa.y+bb.y)/2,q.z],[0,q.roofY,q.z]);
 camera.position.set(q.cameraX,q.cameraY,q.cameraZ);camera.lookAt(0,q.targetY,q.targetZ);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return q;}
function project(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function bounds(o){const b=new T.Box3().setFromObject(o),p=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push(project(x,y,z));return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
function QA(t){const q=pose(t),wheelErrors=q.wheels.map(p=>{const a=curve.getPoint(p.u);return Math.hypot(p.x-a.x,p.y-.205-a.y,p.z-a.z);}),bb=new T.Box3().setFromObject(cabin),half=Math.max(Math.abs(bb.min.x),Math.abs(bb.max.x)),edge=Math.min(...city.map(([x,z,w])=>Math.abs(x)-w/2)),stationInner=1.91-.76;
 const blocked=windowSamples(q).filter(p=>stationBoxes.some(box=>stationBlocks(camera.position,p,box))).length;
 return {...q,blocked,cabinBox:bounds(cabin),wheelBoxes:wheels.map(bounds),wheelErrors,cityClearance:edge-half,stationClearance:stationInner-half,cameraCorridor:edge-Math.abs(q.cameraX),cabinBottom:bb.min.y,arrivalStep:q.arrived?bb.min.y-arrivalTop:null};
}
function draw(g,k){pose(Math.min(9-1e-6,Math.max(0,k.t)));renderer.render(scene,camera);g.fillStyle=RS.vgrad(g,[[0,'#3a2f6b'],[.53,'#a4558a'],[1,HZ]],0,880);g.fillRect(0,0,720,1280);RS.disc(g,540,235,70,'#ffd9a0');g.drawImage(renderer.domElement,0,0,720,1280);
 const q=NZCity.state(Math.min(9-1e-6,k.t)),label=q.arrived?'MIRANTE':q.u<.36?'PRAÇA':'SUBINDO';text(g,label,360,147,28,'#fff1dc');g.fillStyle='rgba(35,34,65,.7)';g.fillRect(238,172,244,7);g.fillStyle='#ffd9a0';g.fillRect(238,172,244*(q.u-.08)/.84,7);
}
globalThis.NZ_CITY={state:NZCity.state,qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,after:(g,k)=>RS.grain(g,.045,k.t,{fps:12}),caption:{font:'"Trebuchet MS","Segoe UI",sans-serif',size:49,weight:800,y:1060,color:'#fff1dc',hi:'#ffd166',stroke:'#3b2f5c',sw:12,maxw:630}});
