// Direção original da NZ, brinquedo blocado sem marca; helpers MIT do pack pinado.
const C={cream:'#f4e5c7',teal:'#267e82',deep:'#184f58',coral:'#dc7048',red:'#a74239',
  blue:'#4388b9',grass:'#6b9e63',grass2:'#8fb575',sand:'#d6bd91',wood:'#97694c',
  dark:'#263e46',rail:'#8b9fab',yellow:'#f6c45e',leaf:'#438a65',leaf2:'#82b477',glass:'#a3dce2',white:'#f7f2df'};
const clampE=t=>Math.max(0,Math.min(1,t)),easeE=t=>{t=clampE(t);return t*t*(3-2*t)},mixE=(a,b,q)=>a+(b-a)*q;
const ids=['plataforma','paredes','cobertura','trilhos','entrada','parada'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('Planos da estação divergentes');
var TRACK_Z=1.95,RAIL_TOP=.23,WHEEL_R=.22,PLATFORM_EDGE=1.30,CAR_HALF_DEPTH=.50,CAR_GAP=.15;
var parts=[];
function part(id,w,d,h,x,y,z,c,at,dur=.37,rx=0,ry=0,rise=1.8){
  parts.push({id,w,d,h,x,y,z,c,at,dur,rx,ry,rise});
}
for(let i=0;i<4;i++)part('laje-'+i,5,3,.26,i%2?1.25:-1.25,.20,i<2?-2.45:-.95,C.sand,.08+i*.27,.47,0,0,2.1);
for(let i=0;i<2;i++)part('plataforma-'+i,5,3,.26,i?1.25:-1.25,.20,.55,C.cream,1.12+i*.30,.46,0,0,1.8);
for(let layer=0;layer<2;layer++){
 const t=2.12+layer*.96,y=.73+layer*.80;
 for(let i=0;i<2;i++){
  part('parede-fundo-'+layer+'-'+i,5,1,.80,i?1.25:-1.25,y,-2.90,layer?C.cream:C.sand,t+i*.07,.38);
  part('parede-lado-'+layer+'-'+i,1,4,.80,i?2.25:-2.25,y,-1.65,layer?C.cream:C.sand,t+.14+i*.07,.38);
 }
 for(let i=0;i<4;i++)part('coluna-'+layer+'-'+i,1,1,.80,-2.25+i*1.50,y,-.40,layer?C.teal:C.deep,t+.27+i*.055,.37,0,0,1.5);
}
for(const [i,x] of [-1.5,1.5].entries()){
 part('peitoril-'+i,2,1,.40,x,.53,-.40,C.coral,3.40+i*.08,.35);
 part('janela-'+i,2,1,1.15,x,1.305,-.40,C.glass,3.84+i*.06,.35);
}
part('entrada',2,1,1.55,0,1.105,-.40,C.glass,3.82,.37);
for(let i=0;i<4;i++)part('viga-'+i,5,1,.28,i%2?1.25:-1.25,2.07,i<2?-.40:-2.90,C.deep,4.42+i*.07,.35);
for(let i=0;i<2;i++)part('viga-lado-'+i,1,4,.28,i?2.25:-2.25,2.07,-1.65,C.deep,4.55+i*.08,.34);
for(let i=0;i<2;i++){
 part('oitão-base-'+i,1,3,.34,i?2.25:-2.25,2.38,-1.70,C.cream,4.72+i*.09,.34);
 part('oitão-alto-'+i,1,1,.31,i?2.25:-2.25,2.705,-1.70,C.coral,5.05+i*.07,.34);
}
for(let i=0;i<4;i++)part('telha-'+i,5,3,.23,i%2?1.25:-1.25,2.57,i<2?-2.43:-.93,C.coral,5.28+i*.10,.36,i<2?-.37:.37,0,1.9);
for(let i=0;i<2;i++)part('cumeeira-'+i,5,1,.16,i?1.25:-1.25,2.95,-1.68,C.red,5.75+i*.08,.32,0,0,1.4);
for(let i=0;i<2;i++)part('pilar-marquesina-'+i,1,1,1.50,i?2.0:-2.0,1.08,.57,C.teal,5.94+i*.06,.32,0,0,1.4);
for(let i=0;i<2;i++)part('marquesina-'+i,5,2,.20,i?1.25:-1.25,1.93,.35,C.yellow,6.18+i*.04,.26,0,0,1.2);
function partPose(p,t){
 if(t<p.at)return {visible:false,x:p.x,y:p.y+p.rise,z:p.z,rx:p.rx,ry:p.ry};
 const v=clampE((t-p.at)/p.dur),q=easeE(v),bounce=Math.max(0,Math.sin(Math.PI*clampE((v-.77)/.23)))*.075;
 const sign=p.id.length%2?1:-1;
 return {visible:true,x:p.x+sign*(1-q)*.42,y:p.y+(1-q)*p.rise+bounce,z:p.z+(1-q)*.22,
 rx:p.rx+sign*(1-q)*.14,ry:p.ry+sign*(1-q)*.16};
}
const camKeys=[
 [0,0,.72,-.84,18.6,.35,.36,38],
 [2.1,0,.92,-.85,18.1,.32,.31,37],
 [3.55,0,1.27,-.80,17.8,.23,.22,37],
 [4.04,0,1.32,-.65,14.0,.20,.20,36],
 [4.4,0,1.32,-.85,17.5,.33,.28,37],
 [5.54,0,2.06,-1.10,16.6,.20,.35,37],
 [6.5,.20,1.45,-.30,17.5,.40,.35,38],
 [8.6,-.45,1.20,.40,19.8,.39,.29,40],
 [11.1,.30,1.30,.24,21.2,.40,.28,40],
 [13.5,.12,1.43,-.12,22.3,.49,.33,40]
];
function cameraPose(t){
 let j=1;while(j<camKeys.length-1&&t>camKeys[j][0])j++;
 const a=camKeys[j-1],b=camKeys[j],q=easeE((t-a[0])/(b[0]-a[0])),v=a.map((n,i)=>mixE(n,b[i],q));
 return {tx:v[1],ty:v[2],tz:v[3],dist:v[4],az:v[5],el:v[6],fov:v[7]};
}
function trainPose(t){
 const u=easeE((t-8.45)/3.30),start=-9.15,stop=2.15,x=mixE(start,stop,u);
 return {visible:t>=8.45,x,z:TRACK_Z,wheelY:RAIL_TOP+WHEEL_R,roll:-(x-start)/WHEEL_R};
}
function signalLevel(t){return easeE((t-8.05)/.35)}
let renderer,scene,camera,model,train,wheels=[],meshes=[],detailMeshes=[],green,redLamp,clockHands;
const detailSpecs=[
 {id:'trilho-esq',at:6.55,dur:.47,x:-9,y:0,z:TRACK_Z,rise:.96,rx:0,ry:0},
 {id:'trilho-meio',at:6.78,dur:.48,x:0,y:0,z:TRACK_Z,rise:.96,rx:0,ry:0},
 {id:'trilho-dir',at:7.02,dur:.47,x:9,y:0,z:TRACK_Z,rise:.96,rx:0,ry:0},
 {id:'placa',at:6.72,dur:.37,x:0,y:2.03,z:-.10,rise:.72,rx:0,ry:0},
 {id:'banco',at:7.18,dur:.34,x:-.35,y:.33,z:.62,rise:.88,rx:0,ry:0},
 {id:'relogio',at:7.21,dur:.38,x:-1.50,y:.33,z:.80,rise:.95,rx:0,ry:0},
 {id:'mala',at:7.43,dur:.32,x:.85,y:.33,z:.78,rise:.63,rx:0,ry:0},
 {id:'lanterna',at:7.50,dur:.36,x:2.75,y:.10,z:.70,rise:.95,rx:0,ry:0},
 {id:'sinal',at:7.62,dur:.35,x:3.25,y:.11,z:1.03,rise:1.0,rx:0,ry:0}
];
function b(parent,w,d,h,c,x,y,z,ry=0){return add(parent,brick(w,d,h),c,x,y,z,ry)}
function boxE(parent,w,h,d,c,x,y,z){const m=R3.box(w,h,d,typeof c==='string'?pl(c):c,x,y,z);parent.add(m);return m}
function cylE(g,r,h,c,x,y,z,rx=0){const m=R3.mesh(new T.CylinderGeometry(r,r,h,20),typeof c==='string'?pl(c):c,x,y,z);m.rotation.x=rx;g.add(m);return m}
function tree(x,z,scale=1){
 const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);scene.add(g);
 b(g,1,1,.60,C.wood,0,.35,0);b(g,1,1,.55,C.wood,0,.925,0);
 b(g,3,3,.42,C.leaf,0,1.41,0);b(g,2,3,.42,C.leaf2,-.12,1.83,.06);b(g,2,2,.42,C.leaf,.11,2.25,0);b(g,1,1,.32,C.leaf2,0,2.62,0);
 g.traverse(m=>{if(m.isMesh)m.castShadow=false});
}
function buildGround(){
 const plate=boxE(scene,28,.25,14,C.grass,0,-.125,-.6);plate.castShadow=false;
 const L=[];for(let i=0;i<56;i++)for(let j=0;j<28;j++)L.push([i*.5-13.75,.05,j*.5-7.35]);
 const studs=R3.instances(stud(),pl(C.grass),L);studs.castShadow=false;scene.add(studs);
 const gravel=boxE(scene,27,.07,1.55,'#9b9380',0,.015,TRACK_Z);gravel.castShadow=false;
 // Cenário miniatura: árvore blocada, cerca, pedras e caminho.
 for(const [x,z,s] of [[-5.25,-3.8,1.05],[-4.2,-4.94,.78],[4.35,-4.3,.95],[5.85,-3.65,1.15],[-6.8,-2.8,.75]])tree(x,z,s);
 for(let i=0;i<7;i++){
  const x=-4.7+i*1.42;
  b(scene,1,1,.46,C.cream,x,.34,-4.0);
  if(i<6)boxE(scene,1.42,.12,.16,C.wood,x+.71,.46,-4.0);
 }
 for(const [x,z] of [[-3.7,.35],[3.6,-.8],[-4.0,3.5],[4.4,3.8]]){b(scene,2,1,.14,C.sand,x,.15,z);b(scene,1,1,.19,C.leaf2,x-.15,.31,z)}
 for(let i=0;i<5;i++)b(scene,2,1,.15,C.sand,-3.0-i*.46,.13,-.25);
}
function buildModel(){
 model=new T.Group();scene.add(model);
 for(const p of parts){
  const m=b(model,p.w,p.d,p.h,p.c===C.glass?glass(C.glass,.02):p.c,p.x,p.y,p.z,p.ry);m.rotation.x=p.rx;meshes.push(m);
 }
}
function makeDetail(spec){
 const g=new T.Group();scene.add(g);
 if(spec.id.startsWith('trilho')){
  const L=[];for(let i=0;i<18;i++)L.push([-4.25+i*.50,.07,0]);
  const sleepers=R3.instances(brick(1,3,.14),pl(C.wood),L);sleepers.castShadow=false;g.add(sleepers);
  for(const z of [-.34,.34])boxE(g,9,.08,.10,C.rail,0,.19,z);
 }else if(spec.id==='placa'){
  const tile=R3.rbox(1.35,.27,.12,.025,pl(C.deep),0,0,0,1);g.add(tile);
  const tx=R3.tex(256,64,(c,w,h)=>{c.fillStyle=C.deep;c.fillRect(0,0,w,h);c.strokeStyle=C.yellow;c.lineWidth=4;c.strokeRect(4,4,w-8,h-8);c.fillStyle=C.white;c.font='900 27px Arial';c.textAlign='center';c.textBaseline='middle';c.fillText('VALE',w/2,h/2)});
  const face=new T.Mesh(new T.PlaneGeometry(1.23,.24),new T.MeshBasicMaterial({map:tx}));face.position.z=.068;g.add(face);
 }else if(spec.id==='banco'){
  for(const x of [-.38,.38])b(g,1,1,.25,C.deep,x,.125,0);
  b(g,3,1,.16,C.wood,0,.33,0);b(g,3,1,.27,C.teal,0,.56,-.17)
 }else if(spec.id==='relogio'){
  b(g,1,1,.20,C.deep,0,.10,0);b(g,1,1,1.14,C.teal,0,.77,0);
  cylE(g,.29,.13,C.deep,0,1.46,0,Math.PI/2);cylE(g,.245,.14,C.white,0,1.46,.035,Math.PI/2);
  for(let i=0;i<4;i++){const a=i*Math.PI/2,m=boxE(g,.027,.075,.018,C.dark,.19*Math.sin(a),1.46+.19*Math.cos(a),.113);m.rotation.z=-a}
  clockHands=new T.Group();clockHands.position.set(0,1.46,.13);g.add(clockHands);
  const hand1=boxE(clockHands,.035,.17,.022,C.dark,0,.062,0);hand1.rotation.z=.72;
  const hand2=boxE(clockHands,.029,.22,.022,C.red,0,.084,.012);hand2.rotation.z=-1.65;
 }else if(spec.id==='mala'){
  b(g,1,1,.34,C.coral,0,.17,0);b(g,1,1,.22,C.yellow,.49,.11,0);boxE(g,.28,.08,.09,C.dark,0,.39,0);
 }else if(spec.id==='lanterna'){
  b(g,1,1,.20,C.deep,0,.10,0);b(g,1,1,1.17,C.teal,0,.785,0);b(g,2,1,.28,C.yellow,-.12,1.51,0);b(g,2,1,.18,C.deep,-.12,1.74,0);
 }else if(spec.id==='sinal'){
  b(g,1,1,.22,C.dark,0,.11,0);b(g,1,1,1.0,C.deep,0,.72,0);b(g,1,1,.68,C.dark,0,1.55,0);
  redLamp=pl('#c3473b',{emissive:'#ca4637',emissiveIntensity:1.1});
  green=pl('#71cb83',{emissive:'#55d86d',emissiveIntensity:0});
  cylE(g,.15,.13,redLamp,0,1.70,.29,Math.PI/2);cylE(g,.15,.13,green,0,1.39,.29,Math.PI/2)
 }
 g.visible=false;detailMeshes.push(g);
}
function wheelSet(car,x){
 for(const z of [-.34,.34]){
  const g=new T.Group();g.position.set(x,RAIL_TOP+WHEEL_R,z);car.add(g);
  cylE(g,WHEEL_R,.15,C.dark,0,0,0,Math.PI/2);cylE(g,.12,.16,C.rail,0,0,0,Math.PI/2);
  const zz=z>0?.088:-.088;boxE(g,.29,.028,.018,C.cream,0,0,zz);boxE(g,.028,.29,.018,C.cream,0,0,zz);wheels.push(g)
 }
}
function createTrain(){
 train=new T.Group();scene.add(train);
 const loco=new T.Group();train.add(loco);
 b(loco,3,2,.22,C.dark,0,.63,0);
 b(loco,2,2,.52,C.teal,.25,1.00,0);b(loco,1,2,.62,C.yellow,-.50,1.05,0);
 b(loco,1,2,.30,glass(C.glass,.03),-.50,1.51,0);b(loco,2,2,.16,C.deep,-.52,1.74,0);
 for(const z of [-.24,.24]){const head=cylE(loco,.10,.10,C.white,.76,.97,z);head.rotation.z=Math.PI/2}
 for(const x of [-.48,.48])wheelSet(loco,x);
 for(let i=0;i<2;i++){
  const car=new T.Group();car.position.x=i===0?-1.90:-4.05;train.add(car);
  b(car,4,2,.22,C.dark,0,.63,0);b(car,4,2,.50,i?C.blue:C.coral,0,.99,0);
  b(car,3,2,.36,glass(C.glass,.03),0,1.42,0);b(car,4,2,.18,C.cream,0,1.69,0);
  for(const x of [-.64,.64])wheelSet(car,x);
  boxE(train,.15,.10,.14,C.dark,i===0?-.825:-2.975,.60,0)
 }
 train.visible=false;
}
function initEstacao(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.96;
 scene=new T.Scene();camera=new T.PerspectiveCamera(38,720/1280,.1,120);
 env=R3.env(renderer,(g,w,h)=>{g.fillStyle=RS.vgrad(g,[[0,'#fff5d8'],[.43,'#bfd7de'],[.60,'#81958a'],[1,'#48554c']],0,h);g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w*.14,h*.10,w*.18,h*.24);g.fillRect(w*.65,h*.16,w*.12,h*.20)},256,128);
 R3.sun(scene,{color:'#fff0d3',power:2.35,pos:[-9,16,12],size:15,map:768,soft:3});scene.add(new T.HemisphereLight('#e2f1ff','#829a77',1.12));
 buildGround();buildModel();for(const spec of detailSpecs)makeDetail(spec);createTrain();
}
function drawEstacao(g,k){
 const t=k.t,c=cameraPose(t),d=c.dist,ce=Math.cos(c.el);
 camera.position.set(c.tx+Math.sin(c.az)*d*ce,c.ty+Math.sin(c.el)*d,c.tz+Math.cos(c.az)*d*ce);
 camera.lookAt(c.tx,c.ty,c.tz);camera.fov=c.fov;camera.updateProjectionMatrix();
 for(let i=0;i<parts.length;i++){const p=partPose(parts[i],t),m=meshes[i];m.visible=p.visible;m.position.set(p.x,p.y,p.z);m.rotation.set(p.rx,p.ry,0)}
 for(let i=0;i<detailSpecs.length;i++){const s=detailSpecs[i],p=partPose(s,t),m=detailMeshes[i];m.visible=p.visible;m.position.set(p.x,p.y,p.z);m.rotation.set(p.rx,p.ry,0)}
 const q=signalLevel(t);if(green){green.emissiveIntensity=q*1.9;redLamp.emissiveIntensity=(1-q)*1.1}
 const tr=trainPose(t);train.visible=tr.visible;train.position.set(tr.x,0,tr.z);for(const w of wheels)w.rotation.z=tr.roll;
 if(clockHands&&t>11.75)clockHands.rotation.z=-.075*easeE((t-11.75)/1.3);
 renderer.render(scene,camera);
 g.fillStyle=RS.vgrad(g,[[0,'#a9d9e5'],[1,'#f2e4bc']],0,1280);g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
}
RS.define({three:true,step:30,scenes:Array(6).fill(drawEstacao),transition:'cut',init:initEstacao,
caption:{font:'"Arial Black", Arial, sans-serif',size:43,weight:900,y:1060,color:'#fffdf4',hi:'#ffe06c',stroke:'#203239',sw:10,maxw:625,space:10,pop:true}});
