/* NZ original dollhouse assembly — native Reel miniature diorama / tilt-shift, no demo props. */
(() => {
 const {lerp,clamp,seg,hash,rng,noise,TAU}=RS,T=THREE,M={};const P=NZ_ROOM_PLAN;let renderer,scene,camera,sun,hemi,glow,shadeMat,pieces={},st;
 const stMat=(c,o={})=>(M[c+JSON.stringify(o)] ||=new T.MeshStandardMaterial({color:c,roughness:.62,side:T.DoubleSide,...o}));
 const add=(g,...m)=>{g.add(...m);return m[0];};
 const cyl=(a,b,h,c,x,y,z,n=24)=>R3.cyl(a,b,h,n,stMat(c),x,y,z);
 const box=(a,b,d,c,x,y,z,r=0)=>(r?R3.rbox(a,b,d,r,stMat(c),x,y,z):R3.box(a,b,d,stMat(c),x,y,z));
   const wood = () => R3.tex(1024, 1024, (g) => { g.fillStyle = '#b98f68'; g.fillRect(0, 0, 1024, 1024); for (let i = 0; i < 340; i++) { const y = hash(i) * 1024; g.strokeStyle = hash(i + 5) > 0.5 ? `rgba(90,45,15,${hash(i + 2) * 0.3})` : `rgba(255,205,150,${hash(i + 2) * 0.22})`; g.lineWidth = 1 + hash(i + 3) * 5; g.beginPath(); for (let x = 0; x <= 1024; x += 32) g.lineTo(x, y + noise(x * 0.006, i) * 22); g.stroke(); } g.fillStyle = 'rgba(50,22,6,.5)'; for (const y of [0, 340, 690]) g.fillRect(0, y, 1024, 4); });

 const WOOD='#b98859',CREAM='#f4ead6',TEAL='#669c93',RED='#ce7766',BLUE='#9bbad4',DARK='#586766',WHITE='#f9f2e3';
 const B=(p,w,h,d,c,x,y,z,r=0)=>add(p,box(w,h,d,c,x,y,z,r)),C=(p,a,b,h,c,x,y,z,n=24)=>add(p,cyl(a,b,h,c,x,y,z,n));
 function plane(p,w,d,mat,x,y,z){const m=R3.mesh(new T.PlaneGeometry(w,d),mat,x,y,z);m.rotation.x=-Math.PI/2;add(p,m);return m;}
 function group(id){const p=new T.Group();scene.add(p);pieces[id]=p;return p;}
 function buildBed(){
  const g=group('bed');for(const x of [-.72,.72])for(const z of [-1.15,1.15])B(g,.15,.22,.15,DARK,x,.11,z,.035);
  B(g,1.82,.24,2.78,WOOD,0,.28,0,.07);B(g,1.76,.28,2.68,CREAM,0,.54,0,.12);
  B(g,1.82,.91,.16,WOOD,0,.64,-1.32,.08);B(g,1.56,.38,.075,TEAL,0,.83,-1.225,.07);
  B(g,1.70,.15,1.98,TEAL,0,.72,.30,.065);
  for(let i=0;i<7;i++)B(g,1.58,.025,.024,'#8eb6ab',0,.804,-.55+i*.25,.009);
  for(const x of [-.43,.43])B(g,.77,.25,.60,'#fff8ed',x,.82,-.99,.105);
  B(g,1.76,.09,.30,'#e1b6a6',0,.82,1.19,.04);
 }
 function buildDesk(){
  const g=group('desk');for(const x of [-.89,.89])for(const z of [-.34,.34])B(g,.14,1.10,.14,WOOD,x,.55,z,.03);
  B(g,2.06,.15,.96,WOOD,0,1.18,0,.065);B(g,.70,.42,.87,CREAM,.60,.94,0,.04);
  for(let j=0;j<2;j++){B(g,.62,.17,.035,'#e4d5bd',.60,.87+j*.20,.46,.025);B(g,.19,.035,.052,DARK,.60,.87+j*.20,.49,.01);}
  B(g,.62,.045,.42,RED,-.40,1.282,.05,.03);B(g,.57,.027,.38,WHITE,-.4,1.318,.05,.012);
  B(g,.055,.055,.44,'#d3a859',-.13,1.35,.025,.012);
  C(g,.19,.23,.06,DARK,.65,1.28,-.22);
  C(g,.035,.035,.67,DARK,.65,1.64,-.22,12);
  const shade=R3.mesh(new T.CylinderGeometry(.13,.25,.32,24),stMat('#f4e2b6',{emissive:'#f2ae54',emissiveIntensity:0}),.65,2.01,-.22);add(g,shade);shadeMat=shade.material;
  glow=new T.PointLight('#ffe0a0',0,3.6,1.8);glow.position.set(.65,1.88,-.22);g.add(glow);
 }
 function buildShelf(){
  const g=group('shelf');B(g,1.10,.11,.74,WOOD,0,.055,0,.025);
  for(const x of [-.50,.50])B(g,.10,2.55,.73,WOOD,x,1.31,0,.016);
  B(g,1.02,2.48,.055,'#dac0a1',0,1.31,-.335,.01);
  for(let j=0;j<5;j++)B(g,1.10,.10,.74,WOOD,0,.15+j*.60,0,.018);
  const colors=[TEAL,RED,'#d6b470',BLUE,'#ebe4cf'];
  for(let j=0;j<4;j++)for(let i=0;i<5;i++){
   const x=-.39+i*.19,h=.31+hash(i+j*7)*.15,c=colors[(i+j)%colors.length];
   B(g,.145,h,.43,c,x,.20+j*.60+h/2,-.013,.014);B(g,.152,.025,.44,'#f8eed8',x,.20+j*.60+h-.036,-.013,.006);
  }
 }
 function buildRug(){
  const g=group('rug');B(g,1.31,.024,1.19,'#d1a594',0,.012,0,.01);
  for(const x of [-.56,.56])B(g,.045,.008,1.10,'#f2d6bf',x,.029,0,.004);
  for(const z of [-.51,.51])B(g,1.14,.008,.04,'#f2d6bf',0,.029,z,.004);
  for(let j=0;j<6;j++){B(g,.92,.007,.023,'#bb8e7e',0,.031,-.38+j*.15,.005);}
 }
 function buildChair(){
  const g=group('chair');for(const x of [-.39,.39])for(const z of [-.38,.38])B(g,.12,.73,.12,WOOD,x,.365,z,.025);
  B(g,.98,.14,.98,WOOD,0,.80,0,.055);B(g,.91,.13,.86,TEAL,0,.91,.025,.06);
  for(const x of [-.41,.41])B(g,.105,1.0,.12,WOOD,x,1.37,-.42,.02);
  B(g,.94,.58,.14,TEAL,0,1.52,-.41,.06);
 }
 function buildPlant(){
  const g=group('plant');C(g,.24,.29,.08,'#af7561',0,.04,0);
  C(g,.33,.23,.38,RED,0,.27,0);C(g,.35,.35,.065,'#d08a73',0,.48,0);C(g,.29,.29,.035,'#695244',0,.515,0);
  for(let i=0;i<7;i++){const a=i/7*TAU,h=.64+hash(i+6)*.49,end=new T.Vector3(Math.sin(a)*(.15+hash(i)*.17),h+.15,Math.cos(a)*(.15+hash(i)*.17)),start=new T.Vector3(0,.50,0),d=end.clone().sub(start);
   const stem=R3.cyl(.023,.021,d.length(),10,stMat('#507e58'));stem.position.copy(start.clone().addScaledVector(d,.5));stem.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());g.add(stem);
   const leaf=R3.mesh(new T.SphereGeometry(1,20,14),stMat(i%2?'#669b5f':'#88ab65'),end.x,end.y,end.z);leaf.scale.set(.15,.32,.065);leaf.rotation.set(.44,a,.3*Math.sin(a));g.add(leaf);}
 }
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  scene=new T.Scene();scene.background=new T.Color('#ae8e70');camera=new T.PerspectiveCamera(40,720/1280,.08,100);
  sun=R3.sun(scene,{color:'#ffe6c4',power:3.6,pos:[-12,15,8],size:10,map:1024,soft:5});hemi=new T.HemisphereLight('#cfe4ff','#c9a88a',1);scene.add(hemi);
  const deskTex=wood();deskTex.wrapS=deskTex.wrapT=T.RepeatWrapping;deskTex.repeat.set(5,5);deskTex.anisotropy=8;plane(scene,70,70,new T.MeshStandardMaterial({map:deskTex,roughness:.5}),0,0,0);
  // One open-front dollhouse shell, warm wall and plank floor, assembled on a beveled display plinth.
  B(scene,7.04,.24,6.98,'#f0e5d4',0,.12,.65,.10);
  const plank=wood();plank.wrapS=plank.wrapT=T.RepeatWrapping;plank.repeat.set(1.8,1.8);
  plane(scene,6.85,6.78,new T.MeshStandardMaterial({map:plank,color:'#f6e3ca',roughness:.72}),0,P.FLOOR+.001,.65);
  const zback=-2.80,xleft=-3.44;
  B(scene,6.90,3.13,.12,'#e3eee4',0,1.805,zback,.018);
  // Left wall has an actual window opening framed by columns and sill.
  B(scene,.13,3.13,1.72,'#f1e9db',xleft,1.805,-1.92,.018);
  B(scene,.13,3.13,1.73,'#f1e9db',xleft,1.805,2.01,.018);
  B(scene,.13,.94,2.20,'#f1e9db',xleft,.71,.045,.018);
  B(scene,.13,.48,2.20,'#f1e9db',xleft,3.13,.045,.018);
  B(scene,.25,.10,2.29,'#f9f3e8',xleft+.02,1.21,.045,.028);
  for(const z of [-1.06,1.15])B(scene,.17,1.95,.085,'#f9f3e8',xleft+.02,2.15,z,.01);
  B(scene,.16,.065,2.22,'#f9f3e8',xleft+.02,2.14,.045,.012);B(scene,.16,1.95,.062,'#f9f3e8',xleft+.02,2.15,.045,.012);
  B(scene,6.84,.12,.10,'#f9f3e8',0,.30,-2.69,.01);B(scene,.10,.12,5.56,'#f9f3e8',-3.35,.30,-.0,.01);
  // A real-scale pencil and notebook on the tabletop anchor the macro miniature look.
  const pencil=new T.Group();C(pencil,.11,.11,4.6,'#b5a34e',0,0,0,12);C(pencil,.11,.027,.36,'#d8b895',0,-2.48,0,12);C(pencil,.027,.004,.14,'#333b37',0,-2.72,0,10);C(pencil,.113,.113,.28,'#c9b9a1',0,2.42,0,16);C(pencil,.106,.106,.30,'#c97971',0,2.66,0,16);pencil.rotation.z=Math.PI/2;pencil.rotation.y=.24;pencil.position.set(5.9,.115,4.20);scene.add(pencil);
  const notebook=new T.Group();B(notebook,2.6,.16,3.12,'#92aaa9',0,.08,0,.08);B(notebook,2.45,.10,2.95,WHITE,0,.18,0,.04);B(notebook,2.60,.07,3.12,'#92aaa9',0,.265,0,.045);notebook.position.set(-5.40,0,3.2);notebook.rotation.y=-.20;scene.add(notebook);
  buildBed();buildDesk();buildShelf();buildRug();buildChair();buildPlant();
 }
 function draw(g,k){
  const q=P.at(k.t);st=q;
  for(const p of q.states){const obj=pieces[p.id];obj.visible=p.visible;obj.position.set(p.x,p.y,p.z);}
  sun.color.setRGB(1,lerp(.91,.80,q.warm),lerp(.79,.61,q.warm));sun.intensity=lerp(3.6,2.65,q.warm);hemi.intensity=lerp(1,.78,q.warm);glow.intensity=3.8*q.warm;shadeMat.emissiveIntensity=.45*q.warm;
  camera.fov=q.cam.fov;camera.updateProjectionMatrix();camera.position.set(...q.cam.position);camera.lookAt(...q.cam.target);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();g.drawImage(renderer.domElement,0,0,720,1280);
 }
 // Native tilt-shift band: hold the miniature sharp, gently defocus the desk around it.
 const after=(g,k)=>{const c=g.canvas,y=635,hh=325;for(const [b,d] of [[5,0],[12,130]]){const L=RS.layer('ts');L.filter='blur('+b+'px)';L.drawImage(c,0,0,720,1280);L.filter='none';L.globalCompositeOperation='destination-in';const m=L.createLinearGradient(0,0,0,1280),s=v=>clamp(v/1280);m.addColorStop(0,'#000');m.addColorStop(s(y-hh-d-90),'#000');m.addColorStop(s(y-hh-d+40),'rgba(0,0,0,0)');m.addColorStop(s(y+hh+d-10),'rgba(0,0,0,0)');m.addColorStop(s(y+hh+d+110),'#000');m.addColorStop(1,'#000');L.fillStyle=m;L.fillRect(0,0,720,1280);L.globalCompositeOperation='source-over';g.drawImage(L.canvas,0,0,720,1280);}
 const S=RS.layer('sat');S.filter='saturate(1.35) contrast(1.05)';S.drawImage(c,0,0,720,1280);g.drawImage(S.canvas,0,0,720,1280);
 };
 RS.cues=()=>[];RS.define({scenes:Array(8).fill(draw),transition:'cut',init:build,after,caption:()=>{}});window.nzState=()=>st;
})();