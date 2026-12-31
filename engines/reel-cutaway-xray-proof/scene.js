/* NZ original hourglass cutaway, native Reel lathe opening and annotation technique. */
(() => {
 const {lerp,clamp,seg,hash,TAU}=RS,T=THREE,F='"Segoe UI", "Helvetica Neue", Arial, sans-serif',MONO='Consolas, "Courier New", monospace',BLUE='#39b8ff',AMB='#ffb455',HOT='#ffe9a8',OPEN=.31*Math.PI;
 let renderer,scene,camera,env,flow,front,glassBack,edgeGroup,upperSand,lowerSand,st,lastTop,lastBottom,M={};
 const std=(c,o={})=>(M[c+JSON.stringify(o)] ||=new T.MeshStandardMaterial({color:c,roughness:.32,metalness:.85,envMap:env,envMapIntensity:1,side:T.DoubleSide,...o}));
 const em=(c,i=1.4,o={})=>std(c,{emissive:c,emissiveIntensity:i,metalness:0,roughness:.5,...o});
   const panel = (g, x, y, a, b) => { RS.rr(g, x, y, a, b, 10); g.fillStyle = 'rgba(8,11,17,.78)'; g.fill(); g.strokeStyle = 'rgba(150,180,215,.28)'; g.lineWidth = 1.5; g.stroke(); }, say = (g, s, x, y, size, c, o = {}) => RS.text(g, s, x, y, { font: F, size, color: c, weight: 600, ...o });
  const lead = (g, a, b, c, q) => { if (q <= 0) return; g.strokeStyle = c; g.lineWidth = 2; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(lerp(a[0], b[0], q), lerp(a[1], b[1], q)); g.stroke(); RS.disc(g, a[0], a[1], 5, c); };

 const P=NZ_XRAY_PLAN;
 function lathe(pts,mat,phi=0,len=TAU,n=56){return R3.mesh(new T.LatheGeometry(pts.map(([x,y])=>new T.Vector2(x,y)),n,phi,len),mat);}
 function radiusPts(){return P.profile.map(([y,r])=>[r+.025,y]);}
 function cutEdge(phi){
  const a=P.profile.map(([y,r])=>new T.Vector3(Math.sin(phi)*(r+.025),y,Math.cos(phi)*(r+.025)));
  // Native lathe opening boundary; no additional process or mechanism.
  const curve=new T.CatmullRomCurve3(a);return R3.mesh(new T.TubeGeometry(curve,64,.016,8,false),em('#9ddcff',.55,{transparent:true,opacity:.9}));
 }
 function ring(r,y,mat){const m=R3.mesh(new T.TorusGeometry(r,.065,16,72),mat,0,y,0);m.rotation.x=Math.PI/2;scene.add(m);return m;}
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.setClearColor(0x000000,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
  scene=new T.Scene();camera=new T.PerspectiveCamera(39,720/1280,.08,80);
  // Native studio environment, same color panels as the cutaway template.
  env=R3.env(renderer,(g,a,b)=>{g.fillStyle='#0b0e14';g.fillRect(0,0,a,b);for(const [x,y,c,d,f] of [[.06,.12,.1,.6,'#dbe9ff'],[.4,.08,.22,.1,'#ffffff'],[.62,.15,.05,.6,'#8fb6ff'],[.86,.2,.06,.5,'#ffb27a']]){g.fillStyle=f;g.fillRect(a*x,b*y,a*c,b*d);}});
  R3.sun(scene,{color:'#dfeaff',power:2.9,pos:[-9,14,16],size:8});scene.add(new T.HemisphereLight('#7f9ccc','#2a2a34',1.1));
  const key=std('#a3adbb'),dark=std('#48586d',{metalness:.6}),glass=new T.MeshPhysicalMaterial({color:'#b0e5ff',transparent:true,opacity:.19,roughness:.075,metalness:.12,envMap:env,envMapIntensity:1.6,depthWrite:false,side:T.DoubleSide});
  glassBack=lathe(radiusPts(),glass,OPEN,TAU-2*OPEN);glassBack.renderOrder=2;scene.add(glassBack);
  front=lathe(radiusPts(),glass.clone(),-OPEN,2*OPEN,32);front.material.opacity=.27;front.renderOrder=3;scene.add(front);
  edgeGroup=new T.Group();edgeGroup.add(cutEdge(OPEN),cutEdge(-OPEN));scene.add(edgeGroup);
  for(const s of [-1,1]){
   const y=s*2.71;scene.add(R3.cyl(1.63,1.63,.22,64,key,0,y,0));scene.add(R3.cyl(1.54,1.58,.12,64,dark,0,y+s*.17,0));
   ring(1.47,s*2.53,em('#a9d9ff',.32,{transparent:true,opacity:.8}));
  }
  for(const x of [-1.53,1.53]){scene.add(R3.cyl(.055,.055,5.35,16,dark,x,0,-.52));for(const y of [-2.45,2.45])scene.add(R3.cyl(.11,.11,.17,20,key,x,y,-.52));}
  // Grain texture is painted procedurally on the amber reservoir: entirely original.
  const grainTex=R3.tex(256,256,(g,W,H)=>{g.fillStyle='#e6a353';g.fillRect(0,0,W,H);for(let i=0;i<5100;i++){let v=hash(i+2);g.fillStyle=v>.5?'rgba(255,219,139,.42)':'rgba(124,70,27,.28)';g.fillRect(hash(i+14)*W,hash(i+29)*H,1+hash(i+44)*3,1+hash(i+9)*2);}}, {repeat:[2,2]});
  const amber=new T.MeshStandardMaterial({color:'#ffdb8b',map:grainTex,roughness:.96,metalness:0,emissive:'#a75110',emissiveIntensity:.14,side:T.DoubleSide});
  upperSand=lathe(P.upper(2.36),amber);lowerSand=lathe(P.lower(-2.35),amber);scene.add(upperSand,lowerSand);
  flow=R3.instances(new T.SphereGeometry(1,8,6),em('#fff0b4',.72,{roughness:1}),Array(48).fill([0,0,0,.04]),Array.from({length:48},(_,i)=>i%3===0?'#fff0b4':i%3===1?'#ffd27b':'#e9a04c'));flow.castShadow=false;scene.add(flow);
 }
 function backdrop(g){const l=g.createRadialGradient(360,520,40,360,560,820);l.addColorStop(0,'#26303f');l.addColorStop(.55,'#10141c');l.addColorStop(1,'#07090d');g.fillStyle=l;g.fillRect(0,0,720,1280);g.strokeStyle='rgba(120,160,210,.07)';g.lineWidth=1;g.beginPath();for(let x=0;x<720;x+=45){g.moveTo(x,0);g.lineTo(x,1280);}for(let y=10;y<1280;y+=45){g.moveTo(0,y);g.lineTo(720,y);}g.stroke();}
 function project(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x+1)*360,(1-v.y)*640];}
 function draw(g,k){
  const q=P.at(k.t);st={...q,upperVolume:P.volume(q.upperProfile),lowerVolume:P.volume(q.lowerProfile)};
  front.position.set(q.trans*.36,0,q.trans*.25);front.rotation.y=q.trans*.30;front.material.opacity=.27*(1-q.trans);front.visible=q.trans<.995;edgeGroup.visible=q.trans>.22;
  if(lastTop!==q.upperHeight){upperSand.geometry.dispose();upperSand.geometry=new T.LatheGeometry(q.upperProfile.map(([r,y])=>new T.Vector2(r,y)),56);lastTop=q.upperHeight;}
  if(lastBottom!==q.lowerHeight){lowerSand.geometry.dispose();lowerSand.geometry=new T.LatheGeometry(q.lowerProfile.map(([r,y])=>new T.Vector2(r,y)),56);lastBottom=q.lowerHeight;}
  const o=new T.Object3D();
  for(let i=0;i<48;i++){const a=P.grain(q,i);o.position.set(a.x,a.y,a.z);o.scale.setScalar(a.visible?a.r:0);o.updateMatrix();flow.setMatrixAt(i,o.matrix);}flow.instanceMatrix.needsUpdate=true;
  camera.fov=q.cam.fov;camera.updateProjectionMatrix();camera.position.set(...q.cam.pos);camera.lookAt(...q.cam.target);camera.updateMatrixWorld();
  renderer.render(scene,camera);renderer.getContext().finish();backdrop(g);g.drawImage(renderer.domElement,0,0,720,1280);
  const a=q.i===0?clamp((q.t-.40)/.6):1;g.globalAlpha=a;
  if(q.i===0){const A=project(.92,1.5,.8);lead(g,A,[483,402],BLUE,a);panel(g,483,368,210,76);say(g,'VIDRO',500,395,25,'#eef4fb');say(g,'corte ilustrativo',500,421,19,'#9fb2c8');}
  else if(q.i===1){const A=project(.1,0,.12);lead(g,A,[482,626],HOT,clamp((q.t-2.8)/.35));panel(g,482,586,212,85);say(g,'ABERTURA',496,619,24,'#eef4fb');say(g,'grãos passam ↓',496,646,21,HOT);}
  else {const A=project(.55,q.lowerHeight,.62);lead(g,A,[480,810],AMB,clamp((q.t-5.8)/.35));panel(g,480,771,214,85);say(g,'ACÚMULO',496,803,24,'#eef4fb');say(g,'na parte de baixo',496,831,19,HOT);}
  g.globalAlpha=1;
 }
 const after=(g,k)=>{RS.bloom(g,.32,18,{bright:.9,contrast:1.8});RS.grain(g,.08,k.t);};
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,after,caption(g,k){
  say(g,'POR DENTRO DE UMA',360,111,31,'#d8e8f4',{align:'center'});say(g,'AMPULHETA',360,166,51,'#ffb455',{align:'center',weight:800});
  panel(g,55,1065,610,103);say(g,['A areia ocupa a parte superior.','A gravidade faz os grãos descerem.','A areia vai se acumulando embaixo.'][k.i],360,1105,30,'#f1f6fc',{align:'center'});say(g,'Esquema ilustrativo • sem escala ou tempo real',360,1145,21,'#a9c2d9',{align:'center'});
 }});
 window.nzState=()=>st;
})();