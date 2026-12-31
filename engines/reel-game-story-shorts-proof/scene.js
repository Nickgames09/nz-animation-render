/* Original fictional voxel garden quest; native game-story-shorts procedural pixel textures, instanced blocks and bitmap HUD adapted. */
(()=>{
 const {lerp,clamp,seg,hash,rng,fbm,TAU}=RS,T=THREE,P=NZ_GAME_PLAN;
 let renderer,scene,camera,avatar,body,legs=[],arms=[],gems=[],gateL,gateR,st,shadow,M={},particles=[];
 const pix=(fn)=>R3.tex(16,16,g=>{for(let y=0;y<16;y++)for(let x=0;x<16;x++){const [c,v]=fn(x,y);if(!c)continue;const q=RS.rgb(c),j=1+v;g.fillStyle=`rgb(${q.map(a=>clamp(a*j,0,255)|0)})`;g.fillRect(x,y,1,1);}}, {pixel:true});
 const nz=(x,y,s,a=.07)=>(hash(x*3.7+y*17.3+s)-.5)*2*a,bl=(x,y,s)=>fbm(x*.35,y*.35,s,2)-.5;
 const mats=(c)=>new T.MeshLambertMaterial({color:c});
 let cubeGeo,up;
 function add(p,w,h,d,m,x,y,z){const q=R3.box(w,h,d,m,x,y,z);p.add(q);return q;}
 function build(){
  cubeGeo=new T.BoxGeometry(1,1,1);up=new T.Vector3(0,1,0);
  renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true,alpha:true});renderer.setSize(360,640,false);renderer.setPixelRatio(1);renderer.setClearColor(0,0);scene=new T.Scene();scene.fog=new T.Fog('#bfe9e7',19,38);camera=new T.PerspectiveCamera(47,720/1280,.08,80);
  const light=new T.DirectionalLight('#fff1cc',2.25);light.position.set(-7,12,8);scene.add(light,new T.HemisphereLight('#dcefff','#918f74',1.55));
  const tx=(fn)=>new T.MeshLambertMaterial({map:pix(fn)}),grass=tx((x,y)=>['#6cba55',nz(x,y,11,.12)+bl(x,y,2)*.21]),dirt=tx((x,y)=>['#a98863',nz(x,y,2,.1)]),path=tx((x,y)=>['#d9bf88',nz(x,y,5,.10)+(x===0||y===0?-.12:0)]),wood=tx((x,y)=>['#967348',nz(x,y,4,.08)+(y%5===0?-.25:0)]),leaf=tx((x,y)=>['#4eaa68',nz(x,y,2,.19)]),plank=tx((x,y)=>['#d8ad6c',nz(x,y,7,.07)+(x%5===0?-.18:0)]);
  // Native block instancing, original garden field and path. Tiles share faces and top surface at y=0.
  const gs=[],ps=[],ds=[],leaves=[],logs=[];
  for(let x=-10;x<=10;x++)for(let z=-19;z<=8;z++){const a=[x,-.5,z,1,1,1,0];(Math.abs(x)<=1?ps:gs).push(a);if(Math.abs(x)>8||z===-19||z===8)ds.push([x,-1.5,z,1,1,1,0]);}
  scene.add(R3.instances(cubeGeo,grass,gs),R3.instances(cubeGeo,path,ps),R3.instances(cubeGeo,dirt,ds));
  for(const [x,z] of [[-5,5],[5,3],[-4,0],[5,-3],[-5,-7],[5,-10],[-6,-14],[6,-16]]){for(let y=0;y<3;y++)logs.push([x,y+.5,z,.52,1,.52,0]);for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){leaves.push([x+a,3.1,z+b,1,1,1,0]);if(Math.abs(a)+Math.abs(b)<2)leaves.push([x+a,4.1,z+b,1,1,1,0]);}}
  scene.add(R3.instances(cubeGeo,wood,logs),R3.instances(cubeGeo,leaf,leaves));
  for(let z=-17;z<=6;z++){for(const x of [-2.4,2.4]){const s=hash(z*91+x);if(s>.45){add(scene,.11,.32,.11,leaf,x,.16,z+.16);add(scene,.26,.22,.26,mats(s>.72?'#e8bb3f':'#f58fa8'),x,.42,z+.16);}}}
  // Original decorative gate, two doors hinge outward into clear garden area.
  for(const x of [-1.72,1.72]){add(scene,.48,2.85,.53,wood,x,1.425,-6.75);add(scene,.78,.16,.79,plank,x,2.91,-6.75);}
  add(scene,3.92,.44,.65,plank,0,2.91,-6.75);add(scene,.56,.46,.48,mats('#ffd36a'),0,3.24,-6.75);
  gateL=new T.Group();gateR=new T.Group();gateL.position.set(-1.47,0,-6.75);gateR.position.set(1.47,0,-6.75);scene.add(gateL,gateR);
  for(const [g,s] of [[gateL,1],[gateR,-1]]){for(let j=0;j<3;j++)add(g,.45,1.92,.13,plank,s*(.24+j*.47),.98,0);add(g,1.43,.19,.22,wood,s*.72,.36,0);add(g,1.43,.19,.22,wood,s*.72,1.64,0);add(g,.15,.15,.23,mats('#f5cc62'),s*1.10,1.0,.08);}
  // Original player identity: amber hood, indigo trousers, jade backpack, dark auburn hair.
  avatar=new T.Group();scene.add(avatar);body=new T.Group();avatar.add(body);
  const skin='#d5a088',hair='#69392f',hood='#d78b36',denim='#3b567e',boot='#4b5264',bag='#2d8f87';
  const face=tx((x,y)=>[y<3||((x<2||x>13)&&y<8)?hair:(y===7||y===8)&&(x===4||x===11)?'#253e55':y===12&&x>=6&&x<=9?'#8d5146':skin,nz(x,y,3,.025)]),sideHead=tx((x,y)=>[y<7?hair:skin,nz(x,y,2,.045)]),shirt=tx((x,y)=>[y>12?'#a96429':x>5&&x<10?'#f6bb56':hood,nz(x,y,5,.06)]);
  add(body,.72,.75,.42,shirt,0,.405,0);add(body,.69,.64,.69,[sideHead,sideHead,mats(hair),mats(skin),sideHead,face],0,1.085,0);add(body,.62,.52,.22,mats(bag),0,.43,.29);add(body,.32,.12,.10,mats('#e5ce62'),0,.41,.435);
  for(const s of [-1,1]){
   const arm=new T.Group();arm.position.set(s*.48,.70,0);body.add(arm);add(arm,.24,.43,.28,shirt,0,-.22,0);const elbow=new T.Group();elbow.position.y=-.43;arm.add(elbow);add(elbow,.23,.29,.24,mats(skin),0,-.145,0);arms.push({arm,elbow,s});
   const upper=add(avatar,.29,.44,.31,mats(denim),0,0,0),lower=add(avatar,.26,.44,.27,mats(denim),0,0,0),foot=add(avatar,.28,.22,.40,mats(boot),0,0,0);legs.push({upper,lower,foot});
  }
  const shTex=R3.tex(128,128,(g,w,h)=>{const a=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);a.addColorStop(0,'rgba(16,23,20,.55)');a.addColorStop(1,'rgba(16,23,20,0)');g.fillStyle=a;g.fillRect(0,0,w,h);});
  shadow=R3.mesh(new T.PlaneGeometry(1.65,1.25),new T.MeshBasicMaterial({map:shTex,transparent:true,depthWrite:false}),0,.012,0);shadow.rotation.x=-Math.PI/2;avatar.add(shadow);
  for(let i=0;i<3;i++){const g=new T.Group();const jewel=R3.mesh(new T.OctahedronGeometry(.36,0),new T.MeshLambertMaterial({color:'#ffd45a',emissive:'#a56616',emissiveIntensity:.55}));g.add(jewel);scene.add(g);gems.push(g);const a=[];for(let j=0;j<7;j++){const p=add(scene,.08,.08,.08,new T.MeshBasicMaterial({color:j%2?'#fff7ab':'#ffd44e'}),0,0,0);a.push(p);}particles.push(a);}
 }
 function limb(m,a,b){const A=new T.Vector3(...a),B=new T.Vector3(...b),d=B.clone().sub(A);m.position.copy(A).add(B).multiplyScalar(.5);m.scale.y=d.length()/.44;m.quaternion.setFromUnitVectors(up,d.normalize());}
 function pose(q){
  avatar.position.z=q.z;body.position.y=q.hipY;body.rotation.z=.025*Math.sin(q.t*Math.PI*2/.86);
  legs.forEach((l,i)=>{const f=q.feet[i],a=[f.x,q.hipY,0],b=[f.x,f.y,f.z-q.z],dy=b[1]-a[1],dz=b[2]-a[2],d=Math.hypot(dy,dz),h=Math.sqrt(Math.max(0,.44*.44-d*d/4)),k=[f.x,(a[1]+b[1])/2-dz/d*h,(a[2]+b[2])/2+dy/d*h];limb(l.upper,a,k);limb(l.lower,k,b);l.foot.position.set(f.x,.11+(f.y-.12),b[2]-.06);});
  arms.forEach(({arm,elbow,s})=>{const ph=Math.sin(q.t*TAU/.86+s*Math.PI*.5);arm.rotation.x=.43*ph;elbow.rotation.x=.12+.17*Math.max(0,ph);});
 }
 function draw(g,k){const q=P.at(k.t);st=q;pose(q);gateL.rotation.y=1.62*q.gate;gateR.rotation.y=-1.62*q.gate;
  gems.forEach((gem,i)=>{const j=q.gems[i],age=j.age;gem.visible=!j.picked||age<.33;gem.position.set(0,.82+.07*Math.sin(q.t*5+i)+(j.picked?age*2.3:0),j.z);gem.rotation.set(0,q.t*2.9,.12);gem.scale.setScalar(j.picked?Math.max(.001,1-age/.33):1);particles[i].forEach((p,h)=>{p.visible=j.picked&&age<.48;const a=h/7*TAU;p.position.set(Math.cos(a)*age*.50,.92+age*(1.7+hash(h)),j.z+Math.sin(a)*age*.5);p.scale.setScalar(Math.max(.001,1-age/.48));});});
  camera.position.set(...q.cam.pos);camera.fov=q.cam.fov;camera.lookAt(...q.cam.target);camera.updateProjectionMatrix();camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();
  g.fillStyle=RS.vgrad(g,[[0,'#80c5ed'],[1,'#d2f5e1']],0,900);g.fillRect(0,0,720,1280);g.fillStyle='#fff5c7';g.fillRect(505,238,80,80);g.imageSmoothingEnabled=false;g.drawImage(renderer.domElement,0,0,720,1280);g.imageSmoothingEnabled=true;
 }
 const Q=4,R=(g,x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(Math.round(x/Q)*Q,Math.round(y/Q)*Q,Math.round(a/Q)*Q,Math.round(b/Q)*Q);},tx=(g,s,x,y,c='#fff',px=4,o={})=>PX.draw(g,s,x,y,px,c,{shadow:'#202c2b',...o});
 RS.cues=()=>[];
 RS.define({res:[360,640],scenes:Array(3).fill(draw),transition:'cut',init:build,caption(g,k){const q=P.at(k.t);
  R(g,24,48,672,116,'#253c39');R(g,28,52,664,108,'#39584e');tx(g,'A TRILHA DOURADA',360,67,'#fff4c6',5,{align:'center'});tx(g,q.count===3?'PORTAL LIBERADO':'COLETE 3 CRISTAIS',360,113,'#ffdb8a',4,{align:'center'});
  R(g,90,1060,540,144,'#263b37');R(g,94,1064,532,136,'#49635a');tx(g,'CRISTAIS',125,1082,'#e9f5d6',4);for(let i=0;i<3;i++){const x=314+i*94;R(g,x,1090,68,72,i<q.count?'#8f6e32':'#283e3b');R(g,x+4,1094,60,64,i<q.count?'#e0ab48':'#66817a');if(i<q.count){const path=new Path2D();path.moveTo(x+34,1100);path.lineTo(x+53,1125);path.lineTo(x+34,1151);path.lineTo(x+15,1125);path.closePath();g.fillStyle='#fff0a3';g.fill(path);}}
  tx(g,q.count+'/3',145,1132,'#ffd969',6);
 }});
 window.nzState=()=>st;
})();