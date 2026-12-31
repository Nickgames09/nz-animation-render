// Original NZ suspense screenplay on the exact native PS2 Style Kit above.
// V2: faster hook, layered roadside foliage and readable checkpoint in the same suspense story.
import {stateAt,CUT1,CUT2,STOP,LIGHT_OFF,SHADOW_ON,FPS,FRAME_COUNT,DURATION} from './timeline.mjs';
const stage=new Stage($('c'),{w:432,look:{ghost:.12,glow:.25,sat:1.08,exposure:1.32}}),scene=stage.scene,LAMPS=[];
mood({sky:[.40,.49,.64],ground:[.22,.26,.29],key:[.39,.47,.58],fog:[.075,.13,.16],fogRange:[20,58],fill:[.50,.49,.48],keyDir:[-.32,.70,-.45]});
const skyGroup=nightSky(scene,{top:[.032,.065,.145],mid:[.09,.15,.225],low:[.20,.25,.29],moon:[-.48,.54,-.57]});
// The native sky is retained, but no lit city horizon in this isolated valley.
if(skyGroup.children[1])skyGroup.children[1].visible=false;
streetLamp(scene,LAMPS,-4.8,-21,0,{h:5.4,power:.85,range:12});
streetLamp(scene,LAMPS,4.9,-10,Math.PI,{h:5.5,power:.62,c:[.67,.9,1.2],range:10});
streetLamp(scene,LAMPS,4.7,13,Math.PI,{h:5.8,power:.26,c:[.54,.89,1.24],range:10});
const asphalt=tex(256,256,g=>{rect(g,0,0,256,256,'#4a5059');speckle(g,0,0,256,256,3300,.18,.10,2);grime(g,0,0,256,256,69,.31);for(let i=0;i<18;i++)blot(g,rnd()*256,rnd()*256,4+rnd()*21,0x202c3a,.27);},{aniso:8});
const vergeT=tex(256,256,g=>{rect(g,0,0,256,256,'#3e514c');speckle(g,0,0,256,256,3000,.24,.15,2);for(let i=0;i<37;i++)blot(g,rnd()*256,rnd()*256,4+rnd()*14,0x27352d,.4);},{aniso:8});
function floor(x0,z0,x1,z1,y,m,uv=[0,0,1,1]){
 const b=new Build().quad([x0,y,z1],[x1,y,z1],[x1,y,z0],[x0,y,z0],Math.ceil((x1-x0)/1.5),Math.ceil((z1-z0)/1.5),uv);
 const mesh=b.mesh(m,scene,{lamps:LAMPS,amb:.92});stage.dry.push(mesh);return mesh;
}
floor(-3.71,-42,3.71,42,0,wetMat(stage,asphalt,{metres:6,wet:.86}));
floor(-20,-42,-3.71,42,.02,mat({map:vergeT,baked:true}),[0,0,4,18]);
floor(3.71,-42,20,42,.02,mat({map:vergeT,baked:true}),[0,0,4,18]);
const marks=new Build().ink('#aaa08b');
for(let z=-35;z<24;z+=4.6)marks.box(.10,.013,1.47,0,.011,z);
for(let s of [-1,1])marks.ink('#a2a29d').box(.085,.012,76,s*3.44,.012,0);
marks.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const fence=new Build().ink('#665e5a');
for(let s of [-1,1]){for(let z=-34;z<=-6;z+=3.2)fence.box(.14,.9,.14,s*5.22,.47,z);
 for(let z=-32.4;z<=-7.6;z+=3.2)fence.ink('#70665c').box(.095,.14,3.19,s*5.22,.61,z);
}
fence.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
// Original low-poly shaded Build geometry, cedar shapes and abstract painted forest ground.
const forest=new Build();
for(let side of [-1,1])for(let i=0;i<39;i++){
 const z=-39+i*1.83+(rnd()-.5)*2.1,x=side*(7.1+rnd()*11),h=4.7+rnd()*4.7,w=1.4+rnd()*1.45;
 forest.at(x,.02,z).ink(pick(['#473e39','#4a4138','#504447'])).tube(.14,.10,h*.67,6);
 for(let k=0;k<3;k++)forest.at(x,.02,z,0,rnd()*.6).ink(pick(['#2c4845','#354e4b','#314342','#364d47'])).tube(w*(1-k*.22),.09,h*.45,7,h*.23+k*h*.20);
}
forest.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const hills=new Build();
for(let s of [-1,1])for(let i=0;i<7;i++){
 const x=s*(17+rnd()*7),z=-36+i*11,h=2.7+rnd()*6.1;
 hills.at(x,.02,z).ink(pick(['#33474a','#3b4b49','#38494c'])).tube(7,1.3,h,6);
}
hills.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
// Small lonely checkpoint, always the same open arch, no collision with the car.
// New layered roadside: rock cut, ditch, grassy clumps, reflectors, two recognizable utility poles.
const rocks=new Build(),brush=new Build(),edge=new Build();
for(let side of [-1,1]){
 for(let i=0;i<17;i++){
  const z=-34+i*3.2,x=side*(8.6+1.8*rnd()),h=1.2+2.3*rnd();
  rocks.at(x,.25,z,0,rnd()).ink(pick(['#64726d','#54665d','#586c70','#68746b'])).ball(2.0+rnd()*2.0,h,1.9+rnd()*1.2,6,4);
  for(let n=0;n<3;n++){const xx=side*(4.25+rnd()*3.4),zz=z+rnd()*2.2;
   brush.at(xx,.17,zz).ink(pick(['#526a48','#365544','#72905c','#496751'])).ball(.35+rnd()*.45,.25+rnd()*.39,.42+rnd()*.44,6,4);
   for(let k=0;k<3;k++)brush.ink('#7b8c5a').beam([xx,.02,zz],[xx+(rnd()-.5)*.28,.18+rnd()*.38,zz+(rnd()-.5)*.2],.045,.035);
  }
  edge.ink('#868779').box(.18,.22,2.8,side*3.83,.11,z);
  if(i%2===0){edge.ink('#b8b7a7').box(.11,.58,.11,side*4.20,.30,z);edge.ink('#af6948').box(.14,.13,.12,side*4.20,.48,z-.02);}
 }
}
rocks.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});brush.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});edge.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const utility=new Build();
for(let z of [-18,9,33]){
 utility.ink('#65564b').box(.26,6.4,.26,-6.4,3.2,z).ink('#82786a').box(2.10,.15,.18,-6.40,5.77,z);
 for(let x of [-7.21,-6.4,-5.59])utility.ink('#aeb1a0').box(.16,.19,.16,x,5.93,z);
}
for(let x of [-7.21,-6.4,-5.59])for(let z of [-18,9]){
 const stop=z===-18?9:33;let last=[x,5.94,z];
 for(let k=1;k<=8;k++){let q=k/8,next=[x,5.94-.95*Math.sin(q*Math.PI),z+(stop-z)*q];utility.ink('#393c3b').beam(last,next,.033,.033);last=next;}
}
utility.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const P=new Build();
for(let s of [-1,1]){
 P.ink('#585e66').box(.63,4.10,.73,s*3.95,2.05,.22).ink('#88857a').box(.80,.25,.90,s*3.95,3.88,.22);
 P.ink('#424851').box(.83,.33,1.03,s*3.95,.17,.22);
}
P.ink('#4d5563').box(8.60,.45,.84,0,4.23,.22).ink('#7d807b').box(7.95,.10,.90,0,4.50,.22);
P.ink('#5c6068').box(2.82,2.95,3.28,5.63,1.48,2.4);
P.ink('#444d5b').box(3.07,.26,3.52,5.63,3.04,2.4);
P.ink('#454e54').box(2.78,.12,3.29,5.63,.22,2.4);
P.ink('#373d47').box(.14,1.66,1.45,4.13,1.65,2.4);
P.ink('#312b2b').box(.15,1.66,1.08,4.14,1.64,2.4);
// Checkpoint canopy, gutters, brickwork relief, closed side service door and lit frontage.
P.ink('#6f645b').box(3.74,.28,3.97,5.58,3.28,2.4).ink('#404b53').box(3.92,.12,4.05,5.58,3.49,2.4);
P.ink('#b6a488').box(3.01,.15,.09,5.63,2.67,.70).ink('#4c5859').box(2.88,.18,.12,5.63,.30,.70);
P.ink('#3c4246').box(1.14,1.89,.10,6.30,1.10,.73).ink('#827b66').box(.13,.13,.06,5.94,1.06,.66);
P.ink('#594f47').box(.98,1.15,.10,4.77,1.78,.72).ink('#9c8d74').box(1.16,.11,.25,4.77,1.18,.65);
for(let i=0;i<3;i++)P.ink('#746b62').box(1.2,.13,.30,6.22,.06+i*.10,.55-i*.22);
for(let k=0;k<5;k++)P.ink('#64655b').box(2.70,.06,.10,5.63,.42+k*.42,.68);
for(let s of [-1,1]){P.ink('#b6a484').box(.66,.10,.80,s*3.95,1.31,.22);P.ink('#5d6760').box(.67,.10,.81,s*3.95,1.55,.22);}
P.mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
// Light is genuinely driven by the scene timeline, not baked into the wet road.
const lampM=mat({glow:1.8});
new Build().ink('#fbca8f').box(.72,.12,.30,-2.9,3.92,-.32).mesh(lampM,scene);
const windowM=mat({glow:1.0});
new Build().ink('#e3b06a').box(.10,1.0,.9,4.04,2.05,2.4).box(.88,.92,.14,4.77,1.79,.63).mesh(windowM,scene);
new Build().ink('#534940').box(.045,.97,.18,4.77,1.79,.59).box(.92,.045,.18,4.77,1.79,.59).mesh(BAKED_PLAIN,scene,{lamps:LAMPS});
const signs=[];
for(let pass=0;pass<3;pass++){
 let t=tex(512,128,g=>{
  rect(g,0,0,512,128,pass===0?'#273f42':'#34343d');
  g.strokeStyle=pass===0?'#c7c9a8':'#ba9c87';g.lineWidth=5;g.strokeRect(7,7,498,114);
  words(g,'KM 13',256,50,70,pass===0?'#ece5c0':'#d8c7ba',{max:460});
  words(g,pass===0?'POSTO FLORESTAL':'VOLTE',256,105,21,pass===0?'#c7c4a9':'#c67e76',{max:420});
  grime(g,0,0,512,128,19,.1);
 });
 signs.push(t);
}
const signM=mat({map:signs[0],unlit:true,glow:1.05});const signZ=-.26;
const signBoard=new Build().quad([2.08,3.94,signZ],[-2.08,3.94,signZ],[-2.08,4.58,signZ],[2.08,4.58,signZ]).quad([-2.08,3.94,.70],[2.08,3.94,.70],[2.08,4.58,.70],[-2.08,4.58,.70]);
signBoard.mesh(signM,scene);
const sedan=car({paint:SPEC.car,plate:SPEC.plate,trim:'#254f54',shine:.64,dirt:true,seats:'#4a5662',lights:.78,driverX:.30},scene);
const driver=person({skin:'#b98765',hair:'#302727',style:'cap',cap:'#223744',top:SPEC.cardigan,head:1.62,build:1.04,seated:true,lift:.38,moods:['focus','calm','shock']},sedan.seat.L);
driver.g.position.set(0,-.92,.28);driver.g.scale.setScalar(.95);
// A stationary distant, faceless, decorative silhouette. Nobody is harmed.
const shadowM=mat({unlit:true,alpha:'blend',glow:.95,opacity:0});
const silhouette=group(scene,-.88,0,6.7);
const body=new Build().ink('#182329');
body.loft([Build.ring(.31,.23,.72,7),Build.ring(.33,.22,1.42,7),Build.ring(.18,.18,1.73,7)]);
for(const s of [-1,1])body.box(.14,.73,.15,s*.125,.39,0).beam([s*.25,1.46,0],[s*.36,.85,.015],.115);
body.at(0,1.91,0).ball(.20,.24,.19,8,6);body.mesh(shadowM,silhouette,{crease:24});
const air=new Sprites(180,scene);
const caption=document.createElement('div');caption.style.cssText="position:absolute;left:90px;right:90px;top:160px;font:500 52px/1.1 'Newsreader',serif;color:#e1e4dc;text-align:center;text-shadow:0 4px 9px #121626;letter-spacing:2px;pointer-events:none;z-index:5";$('root').append(caption);$('hud').style.display='none';
const tmp=new V3(),box=new THREE.Box3(),corners=[];
function projectedBounds(C){
 sedan.g.updateMatrixWorld(true);box.setFromObject(sedan.g);const q=[];
 for(const x of [box.min.x,box.max.x])for(const y of [box.min.y,box.max.y])for(const z of [box.min.z,box.max.z])q.push(new V3(x,y,z).project(C));
 return q.map(v=>[v.x,v.y]);
}
function setCamera(s){
 const C=stage.cam,c=s.camera;C.position.set(c.x,c.y,c.z);C.up.set(0,1,0);C.lookAt(c.lookX,c.lookY,c.lookZ);C.fov=c.fov;C.updateProjectionMatrix();C.updateMatrixWorld();
 // Recenter via camera framing, never crop/scale the rendered picture. Full body and wheels included.
 let p=projectedBounds(C);for(let i=0;i<9&&p.some(v=>Math.abs(v[0])>.88||Math.abs(v[1])>.83);i++){
  C.fov=Math.min(82,C.fov+2.8);C.updateProjectionMatrix();p=projectedBounds(C);
 }
}
function pose(t){
 const s=stateAt(t),z=s.z;
 sedan.g.position.set(0,0,z);sedan.g.rotation.y=0;sedan.spin(s.distance/sedan.WR);sedan.steer(0);
 sedan.lean(-s.acc*.008,.003*Math.sin(s.local*7)*Math.min(1,s.speed),.006*Math.sin(s.local*20)*Math.min(s.speed,1));
 sedan.glassM.uniforms.uUvO.value.set(.018*s.distance,0);sedan.paintM.uniforms.uEnvO.value=.031*s.distance;
 driver.setMood(s.shadow>.12?'shock':s.pass===0?'calm':'focus');
 driver.torso.rotation.set(.13-s.acc*.012,0,.018*Math.sin(t*1.4));
 driver.head.rotation.set(.05*Math.sin(t*1.8)-.095*s.shadow,.26*Math.sin(t*2.05)*(s.pass+1)/3+.29*s.shadow,0);
 driver.g.updateMatrixWorld(true);sedan.wheel.updateWorldMatrix(true,false);
 for(const [k,a,pole] of [['L',.48,[1,-1,-.3]],['R',Math.PI-.48,[-1,-1,-.3]]]){
  tmp.set(Math.cos(a)*.18,Math.sin(a)*.18,0).applyMatrix4(sedan.wheel.matrixWorld);driver.torso.worldToLocal(tmp);driver.reach(k,tmp.x,tmp.y,tmp.z,pole);
 }
 signM.uniforms.map.value=signs[s.sign];signM.uniforms.uGlow.value=.27+.9*s.lamp;
 lampM.uniforms.uGlow.value=2.2*s.lamp;windowM.uniforms.uGlow.value=1.5*s.lamp;
 silhouette.visible=s.shadow>.015;shadowM.uniforms.uOp.value=s.shadow*.84;
 lampsNear(LAMPS,0,z);
 flashLight(0,0,.31,z+4.2,7.2,.89,.80,.63);flashLight(1,0,.52,z-2.8,4.8,.18+.52*Math.min(1,s.brake),.06,.055);
 flashLight(2,-2.9,3.65,-.32,9.5,1.25*s.lamp,.82*s.lamp,.30*s.lamp);
 flashLight(3,.6,2.9,9.2,8.5,.24+.20*s.shadow,.34+.23*s.shadow,.42+.28*s.shadow);
 air.begin();lampGlow(LAMPS,air);carGlow(sedan,air,{brake:Math.min(1,s.brake),facing:.38});
 if(s.lamp>.001){air.put(1,-2.9,3.90,-.38,1.18,1,.73,.39,.53*s.lamp,{add:1});air.put(1,4.0,2.03,2.4,.48,1,.73,.42,.40*s.lamp,{add:1});}
 // Drifting low mist is rendered anew at each time. No stock footage.
 for(let i=0;i<28;i++){
  const u=mod(t*.095+i*.173,1),v=mod(t*.12+i*.286,1);
  air.put(0,(i%2?1:-1)*(3.4-1.6*u),.13+.35*v,-29+i*1.93+.8*u,.40+.68*u,.55,.67,.76,.17*Math.sin(Math.PI*u),{rot:i+.18*t});
 }
 if(s.shadow>.03)air.put(0,-.88,1.12,7.4,1.05,.43,.57,.77,s.shadow*.23,{rot:.12*t});
 // Rain flecks are subtle, world-space and deterministic (no full-frame flash).
 for(let i=0;i<28;i++){const a=mod(.61*t+i*.137,1),x=-3.2+6.4*hash(i,4),zz=z-5+13*hash(i,8);air.put(2,x,2.8*(1-a),zz,.034,.60,.7,.84,.10*Math.sin(Math.PI*a),{sy:.16});}
 air.end();setCamera(s);
}
function renderAt(t){
 const s=stateAt(t);stage.render(t,pose,{ghost:s.cut?0:.09,back:1/60});
 caption.textContent=s.caption;
 caption.style.opacity=s.caption?1:0;
}
await document.fonts.ready;
function metrics(t){
 const s=stateAt(t),C=stage.cam,p=projectedBounds(C),sign=new V3(0,4.27,-.26).project(C),shadow=new V3(-.88,1.4,6.7).project(C);
 return {t,pass:s.pass,z:s.z,distance:s.distance,carHeight:box.max.y,frame:p,sign:[sign.x,sign.y,sign.z],shadowProjection:[shadow.x,shadow.y,shadow.z],lamp:s.lamp,shadow:s.shadow,caption:s.caption,fov:C.fov};
}
window.seek=t=>{renderAt(t);return metrics(t)};window.addEventListener('hf-seek',e=>window.seek(e.detail.time));window.seek(0);

