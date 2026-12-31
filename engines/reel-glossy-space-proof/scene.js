/* NZ original fictional civil satellite model — decorative panels, candy planet and orbit. No real equipment data. */
(() => {
 const {lerp,clamp,seg,hash,TAU}=RS,T=THREE,F='"Segoe UI Black", "Arial Rounded MT Bold", "Arial Black", sans-serif',PK='#ff6fae',VI='#7a5cff',CY='#38d6f5',YE='#ffc93c',PEARL='#fff3f8',M={};
 let renderer,scene,camera,env,satellite,planet,planetHalo,wing=[],orbit,st,beacon,sun;
   const gl = (c, o = {}) => (M[c + JSON.stringify(o)] ||= new T.MeshPhysicalMaterial({ color: c, roughness: 0.14, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.03, envMap: env, envMapIntensity: 1.0, ...o })), pearl = (c) => gl(c, { iridescence: 1, iridescenceIOR: 1.6, iridescenceThicknessRange: [180, 420], roughness: 0.2 }), glass = (c, a = 0.26) => gl(c, { transparent: true, opacity: a, roughness: 0.02, envMapIntensity: 2.2, depthWrite: false });

   const orb = (g, c, x, y, z, r, o) => { const m = R3.mesh(new T.SphereGeometry(r, 48, 32), typeof c === 'string' ? gl(c, o) : c, x, y, z); g.add(m); return m; }, ring = (g, r, t, m, x, y, z, a = 1.2, b = 0.3) => { const q = R3.mesh(new T.TorusGeometry(r, t, 20, 96), m, x, y, z); q.rotation.set(a, b, 0); q.castShadow = false; g.add(q); return q; };
  const candy = (g, s, x, y, size) => { g.save(); g.font = `900 ${size}px ${F}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.shadowColor = 'rgba(40,10,90,.45)'; g.shadowOffsetY = 8; g.shadowBlur = 14; g.lineWidth = size * 0.14; g.strokeStyle = '#fff'; g.strokeText(s, x, y); g.shadowColor = 'transparent'; const l = g.createLinearGradient(0, y - size * 0.75, 0, y + size * 0.05); l.addColorStop(0, '#ff9fd0'); l.addColorStop(0.48, PK); l.addColorStop(0.52, '#e8388c'); l.addColorStop(1, '#ff7ab8'); g.fillStyle = l; g.fillText(s, x, y); g.restore(); };

 const P=NZ_GLOSSY_PLAN;
 function box(p,w,h,d,c,x,y,z,r=.05,o={}){const m=R3.rbox(w,h,d,r,typeof c==='string'?gl(c,o):c,x,y,z);p.add(m);return m;}
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.88;
  scene=new T.Scene();camera=new T.PerspectiveCamera(43,720/1280,.08,100);
  // Native candy-coated environment lights; all gradients procedural.
  env=R3.env(renderer,(g,a,b)=>{g.fillStyle=RS.vgrad(g,[[0,'#ffd9ef'],[.4,'#b08cff'],[.65,'#5a3fd0'],[1,'#2a1a78']],0,b);g.fillRect(0,0,a,b);g.fillStyle='#fff';g.beginPath();g.ellipse(a*.2,b*.22,a*.07,b*.13,0,0,7);g.fill();g.fillRect(a*.5,b*.12,a*.09,b*.22);g.fillStyle='#7ff0ff';g.fillRect(a*.76,b*.2,a*.05,b*.4);});
  sun=R3.sun(scene,{color:'#fff0e0',power:2.3,pos:[-9,16,14],size:12,soft:6});scene.add(new T.HemisphereLight('#e6d2ff','#5a3ac0',.9));
  // Fictional planet's bands painted with Canvas; no maps or actual planet claims.
  const planetTex=R3.tex(1024,512,(g,W,H)=>{
   const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#ecc0f1');gr.addColorStop(.30,'#9c7fda');gr.addColorStop(.55,'#e9a6ce');gr.addColorStop(.78,'#7966ca');gr.addColorStop(1,'#d4b5f6');g.fillStyle=gr;g.fillRect(0,0,W,H);
   for(let j=0;j<12;j++){const y=H*(j/11),w=10+hash(j+21)*32;g.strokeStyle=['rgba(255,196,225,.45)','rgba(160,207,246,.34)','rgba(106,68,178,.30)'][j%3];g.lineWidth=w;g.beginPath();for(let x=0;x<=W;x+=8){const a=x/W*TAU;g.lineTo(x,y+16*Math.sin(a*2+j*1.7)+8*Math.sin(a*4+j*.55));}g.stroke();}
  },{repeat:[1,1]});
  planet=orb(scene,new T.MeshPhysicalMaterial({color:'#ffffff',map:planetTex,roughness:.18,clearcoat:1,clearcoatRoughness:.06,envMap:env,envMapIntensity:.8}),...P.center,P.planetR);
  planetHalo=orb(scene,glass('#c2dfff',.105),...P.center,P.planetR+.085);planetHalo.renderOrder=2;
  // Single decorative distant moon and floating glossy color accent, not a simulation.
  orb(scene,gl('#8ac8e8'),-5.9,4.7,-8.6,.56);orb(scene,gl('#ffc0de'),5.7,-1.0,-8.6,.48);
  const gm=new T.LineBasicMaterial({color:0xc9ebff,transparent:true,opacity:0,depthWrite:false});orbit=new T.Line(new T.BufferGeometry(),gm);scene.add(orbit);
  satellite=new T.Group();scene.add(satellite);
  box(satellite,1.05,1.20,.90,pearl(PEARL),0,0,0,.19);
  box(satellite,.86,.18,.91,gl(VI),0,-.43,0,.07);
  box(satellite,.76,.15,.91,gl(PK),0,.45,0,.065);
  // A tiny fictional civic emblem and glowing porthole, no functional internal construction.
  orb(satellite,gl('#afefff'),0,.06,.45,.27,{roughness:.12});ring(satellite,.27,.040,gl(YE,{metalness:.5,roughness:.15}),0,.06,.51,0,0);
  box(satellite,.37,.16,.042,gl('#f7d674'),0,-.26,.46,.045);
  beacon=orb(satellite,gl(CY,{emissive:CY,emissiveIntensity:.5}),0,.70,0,.10);
  for(const side of [-1,1]){
   const pivot=new T.Group();pivot.position.x=side*.66;satellite.add(pivot);wing.push(pivot);
   // Hinge joints represented by rounded decorative beads, not a real mechanism.
   orb(satellite,gl(YE),side*.575,0,0,.13);
   box(pivot,1.17,.68,.10,gl('#364bad'),side*.635,0,0,.065);
   box(pivot,1.10,.61,.033,gl('#5b8cdb'),side*.635,0,.066,.05);
   for(let j=0;j<3;j++)box(pivot,.145,.54,.016,gl(j%2?'#66bde7':'#9cdff5'),side*(.25+j*.37),0,.088,.02);
   box(pivot,1.10,.035,.022,gl(PEARL),side*.635,.28,.091,.018);box(pivot,1.10,.035,.022,gl(PEARL),side*.635,-.28,.091,.018);
  }
 }
 function backdrop(g,t){
  const d=clamp(t/9);g.fillStyle=RS.vgrad(g,[[0,'#24116e'],[.55,'#6436bb'],[1,'#d276c6']]);g.fillRect(0,0,720,1280);
  for(let i=0;i<70;i++){const a=.3+.7*Math.abs(Math.sin(t*1.3+i*2));g.fillStyle='rgba(255,255,255,'+(.70*a)+')';g.beginPath();g.arc(hash(i)*720,hash(i+70)*1280,1+hash(i+3)*2.4,0,7);g.fill();}
 }
 function draw(g,k){
  const q=P.at(k.t);st=q;satellite.position.set(...q.pos);satellite.rotation.set(q.pitch,q.yaw,q.roll);wing.forEach((w,i)=>w.rotation.y=q.wing[i]);
  planet.rotation.set(.12,q.planetSpin,.16);planetHalo.rotation.copy(planet.rotation);beacon.material.emissiveIntensity=.46+.22*Math.sin(k.t*4.9);
  const pts=[];for(let i=0;i<=100;i++){const a=q.a+.54+(TAU-1.08)*i/100;pts.push(new T.Vector3(...P.orbital(a)));}orbit.geometry.dispose();orbit.geometry=new T.BufferGeometry().setFromPoints(pts);orbit.material.opacity=.38*q.reveal;orbit.visible=q.reveal>.001;
  camera.fov=q.cam.fov;camera.updateProjectionMatrix();camera.position.set(...q.cam.position);camera.lookAt(...q.cam.target);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();backdrop(g,q.t);g.drawImage(renderer.domElement,0,0,720,1280);
  // Native glossy highlights kept deliberately small and away from the model's face.
  for(const [x,y,s] of [[126,355,.55],[615,490,.48],[105,900,.48]]){const a=Math.max(0,Math.sin(q.t*2.4+x));g.save();g.translate(x,y);g.scale(s*a,s*a);g.fillStyle='#fff';g.fill(new Path2D('M0 -22Q2 -2 22 0Q2 2 0 22Q-2 2 -22 0Q-2 -2 0 -22Z'));g.restore();}
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,after:g=>RS.bloom(g,.18,16,{bright:.8,contrast:1.8}),caption(g,k){
  if(k.t<2.45){candy(g,'LÚMINA',360,152,61);RS.text(g,'SATÉLITE DE FANTASIA',360,202,{font:F,size:24,weight:800,color:'#fff7fc',align:'center',shadow:'rgba(40,10,90,.6)',blur:8,dy:2});}
  else if(k.t<5.25){RS.text(g,'OS PAINÉIS SE ABREM',360,178,{font:F,size:33,weight:900,color:'#fff7fc',align:'center',stroke:'#51278a',sw:7});}
  else{RS.text(g,'ÓRBITA ILUSTRATIVA',360,157,{font:F,size:34,weight:900,color:'#fff7fc',align:'center',stroke:'#43237a',sw:7});}
  RS.text(g,'Fantasia • sem escala ou dados reais',360,1175,{font:F,size:23,weight:600,color:'#fff7fc',align:'center',shadow:'#211140',blur:7,dy:2});
 }});
 window.nzState=()=>st;
})();