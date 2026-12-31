/* Original generic product: Tempo Áureo decorative desk clock. MIT native strip-light/brushed-metal style primitives adapted from pinned product-spin. */
(()=>{
 const {lerp,clamp,seg,hash,TAU}=RS,T=THREE,F='"Segoe UI Light","Segoe UI","Helvetica Neue",Arial,sans-serif',CY='#8fd0ff',M={};
 let renderer,scene,camera,env,edge,hour,minute,second,st;
 // Native product-spin material, brushed texture and typography.
 const std = (c, o = {}) => (M[c + JSON.stringify(o)] ||= new T.MeshPhysicalMaterial({ color: c, metalness: 1, roughness: 0.16, envMap: env, envMapIntensity: 1.6, ...o }));
 const brushed = () => (M.br ||= R3.tex(512, 512, (g) => { g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 512; y++) { const v = 110 + hash(y) * 60; g.fillStyle = `rgba(${v},${v},${v},.8)`; g.fillRect(0, y, 512, 1); } }, { repeat: [1, 3], data: true }));
 const thin = (g,s,x,y,size,o={}) => RS.text(g,s,x,y,{font:F,size,weight:300,color:'#f4f7fb',align:'center',...o});
 function disk(r,h,mat,z,y=1.82){const m=R3.cyl(r,r,h,96,mat,0,y,z);m.rotation.x=Math.PI/2;scene.add(m);return m;}
 function ring(r,t,mat,z){const m=R3.mesh(new T.TorusGeometry(r,t,24,96),mat,0,1.82,z);scene.add(m);}
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
  scene=new T.Scene();camera=new T.PerspectiveCamera(40,720/1280,.08,100);
  // Native strip-light studio, painted environment (no image assets).
  env = R3.env(renderer,(g,a,b)=>{g.fillStyle='#151a24';g.fillRect(0,0,a,b);const strip=(x,y,c,d,f)=>{const l=g.createLinearGradient(a*x,0,a*(x+c),0);l.addColorStop(0,'rgba(0,0,0,0)');l.addColorStop(.25,f);l.addColorStop(.75,f);l.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=l;g.fillRect(a*x,b*y,a*c,b*d);};strip(.08,.06,.12,.8,'#ffffff');strip(.35,.1,.06,.75,'#a9d4ff');strip(.57,.06,.09,.8,'#ffffff');strip(.84,.12,.035,.7,'#ffc58a');g.fillStyle='#e9f2ff';g.fillRect(0,0,a,b*.05);},1024,512);
  const k=new T.DirectionalLight('#fff6df',2.05);k.position.set(-6,7,9);edge=new T.DirectionalLight(CY,2.2);scene.add(k,edge,new T.HemisphereLight('#8cacc7','#493926',1.3));
  const gold=std('#c99754',{roughnessMap:brushed(),roughness:.33}),brass=std('#e7bb6d',{roughness:.22}),ink=std('#132237',{metalness:.15,roughness:.34}),cream=new T.MeshStandardMaterial({color:'#e9e0c9',roughness:.72});
  const pad=R3.rbox(2.92,.22,.73,.08,ink,0,.18,0);scene.add(pad);
  const base=R3.rbox(2.72,.15,.67,.06,brass,0,.34,0);scene.add(base);
  for(const x of [-.84,.84]){const foot=R3.rbox(.40,.43,.42,.08,gold,x,.57,0);scene.add(foot);}
  disk(1.40,.66,gold,-.025);ring(1.335,.050,brass,.315);disk(1.295,.04,cream,.325);ring(1.278,.025,ink,.355);ring(1.190,.012,brass,.355);
  // Original minimal dial art, engraved numerals. Pendulum/clock internals not represented.
  const face=R3.tex(1024,1024,(g,W,H)=>{g.clearRect(0,0,W,H);g.textAlign='center';g.textBaseline='middle';g.font='600 66px Georgia, serif';g.fillStyle='#1e2937';for(let i=1;i<=12;i++){const a=i/12*TAU;g.fillText(String(i),W/2+Math.sin(a)*W*.365,H/2-Math.cos(a)*H*.365);}g.font='500 31px Georgia, serif';g.fillStyle='#895f32';g.fillText('ÁUREO',512,310);g.font='500 17px Arial';g.fillText('ESTUDO 01',512,703);},{});
  const fm=new T.MeshBasicMaterial({map:face,transparent:true,depthWrite:false});const dial=R3.mesh(new T.PlaneGeometry(2.49,2.49),fm,0,1.82,.362);scene.add(dial);
  for(let i=0;i<60;i++){const a=TAU*i/60,r=i%5===0?1.165:1.20,w=i%5===0?.029:.011,h=i%5===0?.13:.055;const m=R3.box(w,h,.015,i%5===0?brass:ink,r*Math.sin(a),1.82+r*Math.cos(a),.370);m.rotation.z=-a;scene.add(m);}
  function hand(len,w,z,mat){const group=new T.Group();group.position.set(0,1.82,z);const arm=R3.rbox(w,len,.030,Math.min(.014,w*.25),mat,0,len/2-.08,0);group.add(arm);scene.add(group);return group;}
  hour=hand(.71,.085,.395,ink);minute=hand(1.00,.054,.43,ink);second=hand(1.13,.025,.46,brass);disk(.084,.042,brass,.472);
  // Soft procedural contact shadow grounded below the standing object.
  const shade=R3.tex(256,256,(g,w,h)=>{const a=g.createRadialGradient(w*.5,h*.5,5,w*.5,h*.5,w*.5);a.addColorStop(0,'rgba(0,0,0,.75)');a.addColorStop(.6,'rgba(0,0,0,.35)');a.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=a;g.fillRect(0,0,w,h);});
  const floor=R3.mesh(new T.PlaneGeometry(4.5,2.2),new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false}),0,.055,0);floor.rotation.x=-Math.PI/2;scene.add(floor);
 }
 function backdrop(g,t){g.fillStyle='#141e2a';g.fillRect(0,0,720,1280);const x=360+215*Math.sin(t*.37),gr=g.createRadialGradient(x,570,30,360,665,670);gr.addColorStop(0,'#657d8c');gr.addColorStop(.5,'#324554');gr.addColorStop(1,'rgba(7,10,16,.72)');g.fillStyle=gr;g.fillRect(0,0,720,1280);const f=g.createLinearGradient(0,850,0,1280);f.addColorStop(0,'rgba(0,0,0,0)');f.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=f;g.fillRect(0,850,720,430);}
 function draw(g,k){const q=NZ_PRODUCT_PLAN.at(k.t);st=q;camera.position.set(...q.cam.position);camera.lookAt(...q.cam.target);camera.updateProjectionMatrix();camera.updateMatrixWorld();hour.rotation.z=-q.hour;minute.rotation.z=-q.min;second.rotation.z=-q.sec;edge.position.set(Math.cos(q.light)*10,6,-4+Math.sin(q.light)*5);renderer.render(scene,camera);renderer.getContext().finish();backdrop(g,q.t);g.drawImage(renderer.domElement,0,0,720,1280);}
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,after:(g,k)=>{RS.bloom(g,.16,12,{bright:.8,contrast:1.8});RS.grain(g,.025,k.t);},caption(g,k){const q=NZ_PRODUCT_PLAN.at(k.t),labels=['FORMA E EQUILÍBRIO','METAL ESCOVADO','DETALHES DO MOSTRADOR'],i=Math.min(2,Math.floor(q.t/3));thin(g,'T E M P O   Á U R E O',360,154,39,{weight:500});thin(g,labels[i],360,206,23,{color:'#c6dcec',weight:500});g.fillStyle='rgba(233,194,122,.85)';g.fillRect(270,229,180,2);thin(g,'ESTUDO DE DESIGN  /  01',360,1145,20,{color:'#b4cbd8',weight:500});g.fillStyle='rgba(255,255,255,.17)';g.fillRect(212,1172,296,3);g.fillStyle='#e5bb7c';g.fillRect(212,1172,296*q.t/9,3);}});
 window.nzState=()=>st;
})();