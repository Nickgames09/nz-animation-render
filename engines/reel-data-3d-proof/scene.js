/* Original fictional chart: garden construction stages, illustrative values only. Based on native Reel Data 3D anchored bars, palette and projected tags. */
(()=>{
 const {seg,lerp,clamp,text,E}=RS,T=THREE,F='Bahnschrift, Arial, sans-serif',C={floor:'#e9e4f5',ink:'#2b2250',a:'#ff7a59',b:'#5b6cff',c:'#22c3a6',pale:'#c9c0e6'},P=NZ_DATA_PLAN,COLS=[C.a,C.b,'#58af75',C.c],mats={};let scene,camera,renderer,st,groups=[];
 const std=(c,o={})=>(mats[c+JSON.stringify(o)]||=new T.MeshStandardMaterial({color:c,roughness:.75,...o}));
 function box(parent,w,h,d,mat,x,y,z,r=.035){const m=R3.rbox(w,h,d,r,mat,x,y,z);parent.add(m);return m;}
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();camera=new T.PerspectiveCamera(39,720/1280,.08,100);scene.add(new T.HemisphereLight('#ffffff','#b9a9e8',2.1));const d=new T.DirectionalLight('#fff4e0',2.4);d.position.set(-9,18,12);d.castShadow=true;d.shadow.mapSize.set(1024,1024);Object.assign(d.shadow.camera,{left:-9,right:9,top:11,bottom:-9});d.shadow.radius=5;d.shadow.bias=-.0005;scene.add(d);
  const ground=R3.box(14,.20,14,std(C.floor),0,-.13,0);ground.castShadow=false;scene.add(ground);
  const platform=box(scene,5.70,.18,2.30,std('#d1c8e6'),0,.06,0,.06);
  for(let i=0;i<4;i++){const x=P.xs[i];box(scene,1.20,.10,1.24,std(COLS[i]),x,.13,0,.025);const arr=[];
   for(let j=0;j<P.values[i];j++){const g=new T.Group();g.position.x=x;scene.add(g);
    // Segment height exactly h; masked grooves convey count while stacked top-to-bottom.
    box(g,.95,P.h,.95,std(COLS[i]),0,0,0,.028);
    box(g,.80,.060,.96,std('#f2e7c9'),0,-P.h*.32,0,.018);
    // Small original relief emblem: a pair of leaves on each planter block front.
    const leaf1=box(g,.11,.095,.028,std('#f8fbef'),-.04,.027,.492,.018);leaf1.rotation.z=.47;
    const leaf2=box(g,.11,.095,.028,std('#f8fbef'),.06,.027,.492,.018);leaf2.rotation.z=-.47;
    arr.push(g);
   }
   groups.push(arr);
  }
  // Floor projection grid: references stages, not units or measured real values.
  const grey=std('#c0b4db');
  for(let j=-4;j<=4;j++)scene.add(R3.box(5.8,.010,.013,grey,0,.006,j*.40+1.35));
  for(let j=-4;j<=4;j++)scene.add(R3.box(.013,.010,3.2,grey,j*.69,.007,1.35));
 }
 function projected(x,y,z){const p=new T.Vector3(x,y,z).project(camera);return [(p.x+1)*360,(1-p.y)*640,p.z>=-1&&p.z<=1];}
 const tag=(g,s,p,o={})=>p[2]&&text(g,s,p[0],p[1]-14,{font:F,size:26,weight:700,align:'center',color:C.ink,...o});
 function draw(g,k){const q=P.at(k.t);st=q;groups.forEach((arr,i)=>arr.forEach((o,j)=>{const b=q.blocks[i][j];o.visible=b.visible;o.position.y=b.y;}));camera.position.set(...q.cam.pos);camera.lookAt(...q.cam.target);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();g.fillStyle=RS.vgrad(g,[[0,'#f7f4ff'],[1,'#d9d1f0']]);g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
  for(let i=0;i<4;i++){const n=q.counts[i],x=P.xs[i],top=Math.max(P.baseY,...q.blocks[i].filter(b=>b.visible).map(b=>b.y+P.h/2));tag(g,String(n),projected(x,top+.27,.1),{size:40,weight:900,color:C.ink,stroke:'#f7f4ff',sw:5});tag(g,'E'+(i+1),projected(x,.02,.97),{size:27,weight:900,color:C.ink,stroke:'#f7f4ff',sw:5});}
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,caption(g,k){const q=P.at(k.t);text(g,'HORTA EM 4 ETAPAS',360,125,{font:F,size:48,weight:800,color:C.ink,align:'center'});text(g,'Canteiros concluídos',360,181,{font:F,size:29,weight:600,color:'#655783',align:'center'});g.fillStyle='rgba(255,255,255,.84)';g.fillRect(42,968,636,204);
  text(g,'AMOSTRA FICTÍCIA',360,1009,{font:F,size:23,weight:700,color:'#655783',align:'center'});for(let i=0;i<4;i++){const x=126+i*156;g.fillStyle=COLS[i];g.fillRect(x-50,1040,100,4);text(g,'E'+(i+1),x,1077,{font:F,size:25,weight:700,color:C.ink,align:'center'});text(g,String(q.counts[i]),x,1130,{font:F,size:43,weight:900,color:C.ink,align:'center'});}text(g,'Valores ilustrativos • sem medição real',360,1202,{font:F,size:22,weight:600,color:'#655783',align:'center'});}});
 window.nzState=()=>st;
})();