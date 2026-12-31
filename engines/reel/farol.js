// NZ: direção inédita para o pack de brinquedo blocado, sem marca/objeto do demo.
// pl/stud/brick/add são as rotinas MIT do story.js pinado, injetadas por preparar.py.
const B={white:'#f7f2dc',coral:'#df6546',teal:'#237e88',yellow:'#f6bd40',
  amber:'#ffca59',sea:'#247ba3',deep:'#1c5c8a',sand:'#d5b68a',rock:'#627988',
  navy:'#223b53',wood:'#af8260',glass:'#91d8dd',lime:'#7ab2a0'};
const clamp01=n=>Math.max(0,Math.min(1,n)),smoothBrick=n=>{n=clamp01(n);return n*n*(3-2*n)};
const mixBrick=(a,b,q)=>a+(b-a)*q;
const idsExpected=['fundacao_farol','base_farol','torre_farol','lanterna_farol','feixe_farol','cais_farol'];
if(RS.story.beats.map(b=>b.id).join('|')!==idsExpected.join('|'))throw Error('Planos do farol divergentes');
var parts=[];
function part(id,w,d,h,x,y,z,c,at,dur=.34,ry=0,rise=2.4){
  parts.push({id,w,d,h,x,y,z,c,at,dur,ry,rise});
}
part('fundacao',6,4,.28,0,.76,0,B.teal,.10,.58,0,2.3);
part('pedestal',5,4,.44,0,1.12,0,B.sand,.78,.58,0,2.6);
for(let i=0;i<7;i++){
  const y=1.59+.5*i,t=i<3?1.88+.46*i:3.64+.39*(i-3),col=i===0||i===3||i===6?B.teal:B.white;
  for(let j=0;j<2;j++){
    const d=(j-.5)*1,side=i%2===0;
    part('fiada-'+i+'-'+j,side?2:4,side?4:2,.50,side?d:0,y,side?0:d,col,t+j*.06,.29,0,2.0+(i%2)*.35);
  }
}
part('piso-lanterna',5,5,.25,0,4.965,0,B.coral,5.42,.34,0,2.3);
for(const [i,[x,z]] of [[-.75,-.75],[.75,-.75],[.75,.75],[-.75,.75]].entries()){
  part('coluna-'+i,1,1,.68,x,5.43,z,B.navy,5.81+i*.035,.33,0,1.5);
}
for(const [i,[x,z,ry]] of [[0,-.75,0],[.75,0,Math.PI/2],[0,.75,0],[-.75,0,Math.PI/2]].entries()){
  part('janela-'+i,2,1,.60,x,5.41,z,B.glass,5.88+i*.035,.35,ry,1.7);
}
part('luz',1,1,.62,0,5.40,0,B.yellow,6.23,.30,0,1.35);
part('telhado',5,5,.24,0,5.89,0,B.coral,6.55,.30,0,1.9);
part('coroa',3,3,.26,0,6.14,0,B.teal,6.87,.27,0,1.6);
function partPose(p,t){
  if(t<p.at)return {visible:false,x:p.x,y:p.y+p.rise,z:p.z,ry:p.ry};
  const v=clamp01((t-p.at)/p.dur),s=smoothBrick(v),jump=Math.sin(Math.PI*clamp01((v-.77)/.23))*.105;
  const sign=(p.id.length%2?1:-1);
  return {visible:true,x:p.x+sign*(1-s)*.58,y:p.y+(1-s)*p.rise+Math.max(0,jump),z:p.z+(1-s)*.24,ry:p.ry+sign*(1-s)*.26};
}
const cameraKeys=[
  [0,-.72,1.12,.08,12.6,.60,.26,36],
  [1.8,-.72,1.40,.02,12.6,.52,.27,36],
  [3.6,-.72,2.10,.01,14.8,.35,.22,35],
  [5.4,-.72,2.80,0,16.3,.59,.19,35],
  [7.2,-.72,2.90,0,17.4,.30,.12,35],
  [9,-.25,2.75,.12,18.4,.52,.22,36],
  [11.2,.45,2.65,.40,20.6,.48,.30,37]
];
function cameraPose(t){
  let j=1;while(j<cameraKeys.length-1&&t>cameraKeys[j][0])j++;
  const a=cameraKeys[j-1],b=cameraKeys[j],q=smoothBrick((t-a[0])/(b[0]-a[0]));
  const v=a.map((x,i)=>mixBrick(x,b[i],q));
  return {tx:v[1],ty:v[2],tz:v[3],dist:v[4],az:v[5],el:v[6],fov:v[7]};
}
function beaconLevel(t){return smoothBrick((t-7.24)/.58)}
function boatPose(t){
  const q=smoothBrick((t-7.7)/3.23),damp=1-smoothBrick((t-10.3)/.7);
  return {visible:t>=7.45,x:6.5-3.76*q,y:.15+.024*Math.sin(t*5.4)*damp,z:1.22-1.12*q,
    ry:.24*(1-q)+.024*Math.sin(t*3.6)*damp,rz:.044*Math.sin(t*4.8)*damp};
}
let renderer,scene,camera,lighthouse,boat,beacon,beam,bulb,sunKey,fillKey,pointKey,meshes=[];
function makeBrick(parent,w,d,h,c,x,y,z,ry=0){
  return add(parent,brick(w,d,h),c,x,y,z,ry);
}
function createSea(){
  const sea=R3.box(18,.30,18,pl(B.sea),0,-.15,0);sea.castShadow=false;scene.add(sea);
  const L=[];for(let i=0;i<36;i++)for(let j=0;j<36;j++)L.push([i*.5-8.75,.05,j*.5-8.75]);
  const studs=R3.instances(stud(),pl(B.sea),L);studs.castShadow=false;scene.add(studs);
  // A ilha e o cais são montagens originais e continuam no mesmo lugar.
  makeBrick(scene,7,6,.30,B.rock,-.72,.23,0);
  makeBrick(scene,6,5,.24,B.sand,-.72,.50,0);
  makeBrick(scene,2,2,.24,B.rock,-2.97,.22,-.28);
  makeBrick(scene,2,3,.16,B.rock,-1.84,.15,-2.25);
  for(let i=0;i<3;i++)makeBrick(scene,2,2,.22,B.wood,1.53+i,.18,1.23);
  for(const x of [1.53,3.53])makeBrick(scene,1,1,.37,B.navy,x,.475,1.36);
  // Pequenos marcadores cíveis, sem texto/logo, material e studs iguais.
  makeBrick(scene,1,1,.20,B.yellow,-3.0,.18,2.65);
  makeBrick(scene,1,1,.26,B.white,-3.0,.40,2.65);
  makeBrick(scene,1,1,.20,B.coral,4.25,.18,-2.3);
}
function createModel(){
  lighthouse=new T.Group();lighthouse.position.set(-.72,0,0);scene.add(lighthouse);
  for(const p of parts){
    let m;
    if(p.id.startsWith('janela-'))m=makeBrick(lighthouse,p.w,p.d,p.h,glass(p.c,.03),p.x,p.y,p.z,p.ry);
    else if(p.id==='luz'){
      bulb=pl(B.amber,{emissive:B.amber,emissiveIntensity:0,roughness:.2});
      m=makeBrick(lighthouse,p.w,p.d,p.h,bulb,p.x,p.y,p.z,p.ry)
    }else m=makeBrick(lighthouse,p.w,p.d,p.h,p.c,p.x,p.y,p.z,p.ry);
    meshes.push(m);
  }
  beacon=new T.Group();beacon.position.set(0,5.43,0);lighthouse.add(beacon);
  beam=new T.Mesh(new T.CylinderGeometry(.10,.98,6.0,18,1,true),new T.MeshBasicMaterial({color:'#ffdb76',transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide}));
  beam.position.x=3;beam.rotation.z=Math.PI/2;beam.castShadow=beam.receiveShadow=false;beacon.add(beam);beacon.visible=false;
  pointKey=new T.PointLight('#ffd06b',0,8,2);pointKey.position.set(0,0,0);beacon.add(pointKey);
}
function createBoat(){
  boat=new T.Group();scene.add(boat);
  makeBrick(boat,4,2,.32,B.coral,0,.16,0);
  makeBrick(boat,4,2,.23,B.white,0,.435,0);
  makeBrick(boat,2,2,.50,B.teal,.27,.80,0);
  makeBrick(boat,1,2,.37,glass(B.glass,.02),-.47,.735,0);
  makeBrick(boat,2,2,.18,B.yellow,.06,1.14,0);
  makeBrick(boat,1,1,.22,B.navy,.72,1.34,0);
  // Proa civil e proteção lateral feitas de blocos, sem canhão/arma.
  makeBrick(boat,1,1,.19,B.white,-.75,.645,0);
}
function initFarol(){
  T=THREE;
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(1);renderer.setSize(900,1600,false);renderer.setClearColor(0,0);
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
  scene=new T.Scene();camera=new T.PerspectiveCamera(36,720/1280,.1,100);
  env=R3.env(renderer,(g,w,h)=>{g.fillStyle=RS.vgrad(g,[[0,'#fff8df'],[.45,'#bed9df'],[.60,'#627a84'],[1,'#384b58']],0,h);g.fillRect(0,0,w,h);g.fillStyle='#fff';g.fillRect(w*.12,h*.10,w*.18,h*.23);g.fillRect(w*.67,h*.14,w*.11,h*.22)},256,128);
  sunKey=R3.sun(scene,{color:'#fff1d6',power:2.5,pos:[-9,16,11],size:13,map:1024,soft:3});
  fillKey=new T.HemisphereLight('#e0efff','#829b9a',1.05);scene.add(fillKey);
  createSea();createModel();createBoat();
}
function mixBrickColor(a,b,q){
  return '#'+[1,3,5].map(i=>Math.round(mixBrick(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16),q)).toString(16).padStart(2,'0')).join('');
}
function drawFarol(g,k){
  const t=k.t,c=cameraPose(t),q=beaconLevel(t),d=c.dist,ce=Math.cos(c.el);
  camera.position.set(c.tx+Math.sin(c.az)*d*ce,c.ty+Math.sin(c.el)*d,c.tz+Math.cos(c.az)*d*ce);
  camera.lookAt(c.tx,c.ty,c.tz);camera.fov=c.fov;camera.updateProjectionMatrix();
  for(let i=0;i<parts.length;i++){const p=partPose(parts[i],t),m=meshes[i];m.visible=p.visible;m.position.set(p.x,p.y,p.z);m.rotation.y=p.ry}
  const twilight=smoothBrick((t-7.08)/1.55);sunKey.intensity=mixBrick(2.5,1.15,twilight);fillKey.intensity=mixBrick(1.05,.72,twilight);
  if(bulb)bulb.emissiveIntensity=q*1.8;
  beacon.visible=q>.001;beacon.rotation.y=-.60+(t-7.2)*.78;beam.material.opacity=.16*q;pointKey.intensity=q*2.5;
  const p=boatPose(t);boat.visible=p.visible;boat.position.set(p.x,p.y,p.z);boat.rotation.set(0,p.ry,p.rz);
  renderer.render(scene,camera);
  g.fillStyle=RS.vgrad(g,[[0,mixBrickColor('#94cee6','#384f75',twilight)],[1,mixBrickColor('#f3e9bf','#d2a978',twilight)]],0,1280);g.fillRect(0,0,720,1280);
  g.drawImage(renderer.domElement,0,0,720,1280);
}
RS.define({
  three:true,step:30,scenes:Array(6).fill(drawFarol),transition:'cut',init:initFarol,
  caption:{font:'"Arial Black", Arial, sans-serif',size:44,weight:900,y:1042,color:'#fffdf4',hi:'#ffcf55',stroke:'#142939',sw:11,shadow:'rgba(0,0,0,.25)',maxw:620,space:12,pop:true}
});
