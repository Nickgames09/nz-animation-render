/* Fictional decorative 3D geometry, native 16-colour pixel-science display. MIT technique. */
(()=>{
 const {lerp,clamp,seg,hash,TAU}=RS,T=THREE,PAL=['#0b0d1e','#1a1c3a','#2b3166','#3d5a9e','#4f8fd6','#8fd0f2','#f2f5e6','#c9c6b4','#8d8a94','#55566e','#7a2a3a','#d0453c','#f08a3a','#ffd35a','#3f8f5a','#9fd46a'],W2=PAL[6],YE=PAL[13],BL=PAL[5],G2=PAL[8];
 const tx=(g,s,x,y,c=W2,o={})=>PX.draw(g,s,x,y,o.px||4,c,{shadow:PAL[0],...o}),box=(g,x,y,a,b,c=PAL[1],e=PAL[3])=>{g.fillStyle=e;g.fillRect(x,y,a,b);g.fillStyle=c;g.fillRect(x+4,y+4,a-8,b-8);};
 let scene,renderer,camera,table,main,side=[],extra=[],st,light;const m=(c,o={})=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide,flatShading:true,...o});
 function crystal(p,r,body,tip,c,top,x,z,angle=0){
  const group=new T.Group();group.position.set(x,.42,z);group.rotation.y=angle;p.add(group);
  const b=R3.cyl(r*.78,r,body,6,m(c),0,body/2,0);group.add(b);const t=R3.cyl(0,r*.78,tip,6,m(top),0,body+tip/2,0);group.add(t);
  // Flashes of depth via contrasting facets, original mesh geometry, no textures/media.
  return group;
 }
 function build(){
  renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:true});renderer.setSize(180,320,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);renderer.toneMapping=T.NoToneMapping;
  scene=new T.Scene();camera=new T.PerspectiveCamera(41,720/1280,.08,100);
  light=new T.DirectionalLight('#b4d8ff',2.3);light.position.set(-8,14,11);scene.add(light,new T.HemisphereLight('#e9f2ff','#37354a',1.15));const rim=new T.DirectionalLight('#ffd35a',.7);rim.position.set(8,5,-8);scene.add(rim);
  table=new T.Group();scene.add(table);
  table.add(R3.cyl(1.76,1.86,.25,32,m('#55566e'),0,.125,0),R3.cyl(1.68,1.76,.16,32,m('#8d8a94'),0,.33,0));
  for(let j=0;j<16;j++){const a=j/16*TAU,p=R3.box(.11,.13,.24,m(j%2?'#ffd35a':'#2b3166'),Math.cos(a)*1.79,.15,Math.sin(a)*1.79);p.rotation.y=-a;table.add(p);}
  main=crystal(table,.56,2.46,.76,'#4f8fd6','#8fd0f2',0,0,.18);
  for(let j=0;j<3;j++){const a=j/3*TAU+.35;side.push(crystal(table,.34,1.33+j*.19,.47,'#3f8f5a','#9fd46a',.99*Math.cos(a),.99*Math.sin(a),a));}
  for(let j=0;j<3;j++){const a=j/3*TAU+1.40;extra.push(crystal(table,.24,.75+j*.12,.35,'#f08a3a','#ffd35a',1.35*Math.cos(a),1.35*Math.sin(a),a));}
 }
 function draw(g,k){
  const q=NZ_PSC_PLAN.at(k.t);st=q;g.fillStyle=PAL[1];g.fillRect(0,0,720,1280);
  g.fillStyle=PAL[2];g.fillRect(20,208,680,770);g.fillStyle=PAL[3];g.fillRect(20,208,680,4);g.fillRect(20,974,680,4);
  for(let y=236;y<970;y+=36)for(let x=40;x<700;x+=36){g.fillStyle=PAL[3];g.fillRect(x,y,4,4);}
  // Native 180x320 nearest neighbor downsample; logical draw dimensions from RS.
  table.rotation.y=q.turn;main.scale.set(.72+.28*q.main,q.main,.72+.28*q.main);
  side.forEach((p,i)=>{p.visible=q.side>.001;p.scale.set(.58+.42*q.side,q.side,.58+.42*q.side);});
  extra.forEach((p,i)=>{p.visible=q.extra>.001;p.scale.set(.58+.42*q.extra,q.extra,.58+.42*q.extra);});
  camera.position.set(...q.cam.position);camera.lookAt(...q.cam.target);camera.updateMatrixWorld();light.position.set(-8*Math.cos(q.t*.26),14,11+Math.sin(q.t*.5)*2);
  renderer.render(scene,camera);renderer.getContext().finish();g.imageSmoothingEnabled=false;g.drawImage(renderer.domElement,0,0,720,1280);g.imageSmoothingEnabled=true;
 }
 RS.cues=()=>[];
 RS.define({res:[180,320],scenes:Array(3).fill(draw),transition:'cut',init:build,small:c=>RS.palettize(c,PAL,30),caption(g,k){
  const q=NZ_PSC_PLAN.at(k.t),i=Math.min(2,Math.floor(q.t/3));box(g,24,36,672,156,PAL[0],PAL[3]);tx(g,'CRISTAL DE FANTASIA',360,60,W2,{align:'center',px:5});tx(g,['01  NUCLEO','02  FORMAS','03  REVELACAO'][i],360,114,YE,{align:'center',px:4});tx(g,'ESTUDO VISUAL 3D',360,152,G2,{align:'center',px:3});
  box(g,24,1000,672,210,PAL[0],PAL[3]);tx(g,'FORMACAO DECORATIVA',48,1024,BL,{px:4});const n=Math.round(q.progress*24);for(let j=0;j<24;j++){g.fillStyle=j<n?YE:PAL[2];g.fillRect(48+j*25,1070,20,28);}tx(g,Math.floor(q.progress*100)+'%',660,1120,W2,{align:'right',px:6});
  tx(g,'ILUSTRACAO FICTICIA',48,1170,G2,{px:3});
 }});
 window.nzState=()=>st;
})();