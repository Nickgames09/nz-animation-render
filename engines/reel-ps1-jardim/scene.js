const {seg,lerp,clamp,rng,fbm,K,E,TAU}=RS,RES=[360,640],P=2;
let T,uni,renderer,scene,camera,cart,wheelGroups=[],cargo=[],shadow,water;
const {state,R,HALFW,HA,BRIDGE,LOAD}=NZPS;
// NATIVE_PS_HELPERS
function box(w,h,d,m,x=0,y=0,z=0,g=scene){const q=R3.box(w,h,d,m,x,y,z);flat(q);g.add(q);return q;}
function cyl(top,bottom,h,steps,m,x=0,y=0,z=0,g=scene){const q=R3.cyl(top,bottom,h,steps,m,x,y,z);flat(q);g.add(q);return q;}
function mesh(geo,m,x,y,z,g=scene){const q=R3.mesh(geo,m,x,y,z);flat(q);g.add(q);return q;}
function init(){
 T=THREE;uni={sun:{value:new T.Vector3(.7,.65,.65)},sunCol:{value:new T.Vector3(.70,.62,.52)},amb:{value:new T.Vector3(.58,.63,.68)},rimCol:{value:new T.Vector3(.03,.08,.10)},snap:{value:new T.Vector2(130,230)},fogR:{value:new T.Vector2(23,65)},fogC:{value:new T.Vector3(.70,.81,.73)}};
 renderer=new T.WebGLRenderer({antialias:false,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(...RES,false);renderer.setClearColor(0,0);scene=new T.Scene();camera=new T.PerspectiveCamera(46,720/1280,.08,100);
 const grass=paint(64,64,'#7f9959',{seed:4,s:.17,spread:.19,repeat:[4,4]},(g,W,H)=>{stains(g,W,H,'#687b42',24,121)}),road=paint(64,64,'#baa18b',{seed:9,spread:.16,repeat:[2,2]},(g,W,H)=>{stains(g,W,H,'#a18c77',13,19)}),
 plank=paint(64,32,'#b98b55',{seed:13,s:.14,sx:.5,spread:.20},(g,W,H)=>{seams(g,W,H,1,4,'#7e5b3c');stains(g,W,H,'#946a41',7,31)}),
 soil=paint(32,32,'#765745',{seed:3,spread:.22}),leaf=paint(32,32,'#4f8c55',{seed:8,spread:.27}),pine=paint(32,64,'#547850',{seed:10,spread:.26}),
 wall=paint(64,64,'#b4bc9a',{seed:7,spread:.15},(g,W,H)=>seams(g,W,H,3,3,'#879077')),glass=paint(64,64,'#78a8ac',{seed:17,spread:.13},(g,W,H)=>{seams(g,W,H,3,3,'#476b78');rect(g,'#b4ccc4',9,8,4,42)}),
 waterT=paint(64,64,'#5b9cb2',{seed:50,s:.10,sx:.55,spread:.19,repeat:[4,2]},(g,W,H)=>{for(let i=0;i<7;i++)rect(g,'#8cb7b7',(i*17)%45,6+i*8,12,1)}),
 red=paint(64,64,'#cf8048',{seed:2,spread:.14},(g,W,H)=>{rect(g,'#7b5c40',0,0,W,2);rect(g,'#f0bd70',3,5,24,4);stains(g,W,H,'#98633f',4,77)}),
 cream=paint(32,32,'#e7d7a9',{seed:5,spread:.10}),dark=paint(32,32,'#363b40',{seed:6,spread:.23},(g,W,H)=>seams(g,W,H,6,3,'#282b32')),
 steel=paint(32,32,'#8f9c93',{seed:14,spread:.19}),skin=paint(32,32,'#c89162',{seed:8,spread:.09}),shirt=paint(32,32,'#4f7b69',{seed:2,spread:.13}),navy=paint(32,32,'#435461',{seed:18,spread:.20}),white=paint(32,32,'#e3e5c0',{seed:1,spread:.02}),black=paint(32,32,'#242c31',{seed:1,spread:.02});
 const m=Object.fromEntries(Object.entries({grass,road,plank,soil,leaf,pine,wall,glass,waterT,red,cream,dark,steel,skin,shirt,navy,white,black}).map(([k,t])=>[k,psx(t,{double:true})]));
 // Ground in small tiled pieces: vertex snapping and affine correction remain stable.
 for(const z of [-14.4,14.4]){const geom=new T.PlaneGeometry(43,23.2,22,14),g=mesh(geom,m.grass,0,-.035,z);g.rotation.x=-Math.PI/2;}
 for(const z of [-15.4,15.4]){const geom=new T.PlaneGeometry(3.28,25.2,4,22),g=mesh(geom,m.road,0,0,z);g.rotation.x=-Math.PI/2;}
 water=mesh(new T.PlaneGeometry(54,5.6,26,5),m.waterT,0,-.52,0);water.rotation.x=-Math.PI/2;
 for(let i=0;i<14;i++)box(3.30,.16,.40,m.plank,0,-.08,-2.6+i*.40);
 for(const sign of [-1,1]){
  for(let i=0;i<8;i++)box(.11,.43,.11,m.plank,sign*1.66,.215,-2.66+i*.76);
  box(.11,.10,5.58,m.plank,sign*1.66,.34,0);
  for(let z=-18;z<=18;z+=3.0){if(Math.abs(z)<4)continue;box(.18,.34,.18,m.plank,sign*1.95,.17,z);}
 }
 // Four-row garden, soil trenches, tiny painted seedlings, plants and trees.
 for(const sign of [-1,1])for(let row=0;row<2;row++){const x=sign*(3.1+row*1.28);for(const z of [-15.4,-8.1,8.0,15.0]){box(.89,.14,5.1,m.soil,x,.055,z);for(let i=0;i<6;i++){const zz=z-2.15+i*.78;cyl(.05,.05,.35,5,m.leaf,x,.30,zz);mesh(new T.ConeGeometry(.25,.32,5),m.leaf,x,.44,zz)}}}
 for(let i=0;i<15;i++){const sign=i%2?-1:1,x=sign*(sign>0?12.5+((i*7)%4)*1.2:6.3+((i*7)%4)*1.2),z=-23+i*3.1;if(Math.abs(z)<4.8)continue;cyl(.13,.21,1.45,6,m.plank,x,.72,z);mesh(new T.ConeGeometry(.94,2.05,6),m.pine,x,2.0,z);}
 // Greenhouse beyond the bridge: a bright faceted structure, no logos/assets.
 const gh=new T.Group();gh.position.set(0,0,-18.0);scene.add(gh);
 for(const side of [-1,1]){
  box(.09,2.85,5.0,m.glass,side*2.40,1.42,0,gh);
  for(const z of [-2.42,-1.2,0,1.2,2.42])box(.11,2.9,.11,m.wall,side*2.4,1.45,z,gh);
  const roof=box(2.82,.11,5.12,m.glass,side*1.25,3.46,0,gh);roof.rotation.z=side*-.42;
 }
 for(const z of [-2.46,2.46]){for(const sign of [-1,1])box(.82,2.85,.10,m.glass,sign*2.04,1.42,z,gh);box(4.9,.12,.16,m.wall,0,2.88,z,gh);}
 box(4.85,.13,5.3,m.wall,0,.065,0,gh);
 // Vehicle. Four wheels have the exact modeled radius; the support plane is road/deck at y=0.
 cart=new T.Group();scene.add(cart);
 box(1.51,.23,2.18,m.red,0,.61,0,cart);box(1.46,.10,1.99,m.cream,0,.74,0,cart);
 box(1.29,.55,.63,m.red,0,.92,-.76,cart);box(1.36,.12,.68,m.cream,0,1.24,-.76,cart);
 box(1.44,.17,.10,m.steel,0,.56,-1.13,cart);box(1.44,.17,.10,m.steel,0,.56,1.13,cart);
 for(const xx of [-.42,.42])box(.28,.18,.035,m.cream,xx,.99,-1.10,cart);
 for(let j=0;j<4;j++){
  const w=new T.Group();const wheel=cyl(R,R,.20,12,m.dark,0,0,0,w);wheel.rotation.z=Math.PI/2;
  const side=j<2?-1:1,hub=cyl(.14,.14,.225,8,m.steel,0,0,0,w);hub.rotation.z=Math.PI/2;
  for(let k=0;k<4;k++){const a=k*TAU/4,strip=box(.035,.17,.055,m.cream,side*.118,Math.cos(a)*.075,Math.sin(a)*.075,w);strip.rotation.x=a;}
  cart.add(w);wheelGroups.push(w);
 }
 // Driver seated with feet against the floor and hands on a small wheel.
 box(.53,.15,.52,m.dark,0,.86,-.10,cart);box(.55,.51,.12,m.dark,0,1.12,.18,cart);
 box(.46,.43,.34,m.shirt,0,1.19,-.10,cart);mesh(new T.IcosahedronGeometry(.235,1),m.skin,0,1.62,-.13,cart);
 box(.45,.12,.47,m.navy,0,1.79,-.13,cart);box(.40,.06,.18,m.navy,0,1.77,-.39,cart);
 for(const side of [-1,1]){
  box(.16,.29,.39,m.navy,side*.12,.94,-.34,cart);box(.15,.14,.25,m.dark,side*.12,.80,-.57,cart);
  const aa=v3(side*.24,1.34,-.12),bb=v3(side*.18,1.29,-.47);segment(aa,bb,.11,m.shirt,cart);mesh(new T.IcosahedronGeometry(.077,0),m.skin,...bb.toArray(),cart);
 }
 const steering=mesh(new T.TorusGeometry(.19,.026,4,12),m.dark,0,1.29,-.47,cart);steering.rotation.x=-.12;
 // Two boxes of seedlings, bottoms exactly on load deck.
 for(const x of [-.36,.36]){const c=box(.63,.38,.60,m.plank,x,LOAD.bottom+.19,.58,cart);cargo.push(c);box(.56,.04,.53,m.soil,x,LOAD.bottom+.40,.58,cart);for(const dx of [-.16,.16])for(const dz of [-.15,.15]){cyl(.018,.024,.24,5,m.leaf,x+dx,LOAD.bottom+.53,.58+dz,cart);mesh(new T.ConeGeometry(.12,.19,5),m.leaf,x+dx,LOAD.bottom+.67,.58+dz,cart);}}
 // Painted shadow texture (no real-time shadow maps). Alpha-cut halo approximates contact.
 const shadeT=R3.tex(64,64,g=>{g.clearRect(0,0,64,64);g.fillStyle='#736b58';g.beginPath();g.ellipse(32,32,28,22,0,0,TAU);g.fill();},{pixel:true,data:true});
 shadow=mesh(new T.PlaneGeometry(2.0,2.7),psx(shadeT,{lit:0,cut:true,double:true}),0,.006,0);shadow.rotation.x=-Math.PI/2;
}
function v3(x,y,z){return new T.Vector3(x,y,z)}
function segment(a,b,w,m,g){const d=b.clone().sub(a),q=box(w,d.length(),w,m,...a.clone().add(b).multiplyScalar(.5).toArray(),g);q.quaternion.setFromUnitVectors(v3(0,1,0),d.normalize());return q;}
function pose(t){const q=state(t);cart.position.set(0,0,q.z);for(let j=0;j<4;j++){const w=q.wheels[j];wheelGroups[j].position.set(w.x,w.y,w.z-q.z);wheelGroups[j].rotation.x=q.angle;}shadow.position.z=q.z;camera.position.set(q.camX,q.camY,q.camZ);camera.lookAt(0,q.targetY,q.targetZ);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return q;}
function project(x,y,z){const p=v3(x,y,z).project(camera);return [(p.x*.5+.5)*720,(-p.y*.5+.5)*1280];}
function QA(t){const q=pose(t),p=[];for(const x of [-.90,.90])for(const y of [0,1.9])for(const z of [q.z-1.20,q.z+1.20])p.push(project(x,y,z));const bounds=[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
 const wheelContact=wheelGroups.map((w,j)=>Math.abs(w.getWorldPosition(new T.Vector3()).y-R)),cargoGap=cargo.map(c=>Math.abs(c.getWorldPosition(new T.Vector3()).y-.19-LOAD.deck));
 return {...q,bounds,wheelContact,cargoGap,bridgeClearance:1.65-HALFW-.10,comSupport:Math.min(HALFW-Math.abs(q.com.x),HA-Math.abs(q.com.z))};}
function draw(g,k){pose(k.t);g.fillStyle=RS.vgrad(g,[[0,'#365f8d'],[.60,'#8bbcc7'],[1,'#ced4a8']],0,1280);g.fillRect(0,0,720,1280);brush(g,160,180,300,68,17,'#c9d6c6','#e5e4c9');brush(g,570,255,250,48,24,'#b3c9bc','#d5d9c0');renderer.render(scene,camera);g.save();g.imageSmoothingEnabled=false;g.drawImage(renderer.domElement,0,0,720,1280);g.restore();}
globalThis.NZ_PS={qa:QA};
RS.define({three:true,res:RES,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,small:c=>RS.levels(c,32,1.1),caption:(g,k)=>RS.pixelCaption(g,k,{px:6,y:930,keep:true,case:'lower',hi:'#ffd23f',outline:'#101018',maxw:640})});
