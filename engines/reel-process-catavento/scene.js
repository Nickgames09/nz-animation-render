const {lerp,clamp,seg,hash,noise,TAU}=RS,F='"Segoe UI","Helvetica Neue",Arial,sans-serif';
let T,renderer,scene,camera,A={},rotor,blades=[],cap,host,head,upper,lower,elbow,hand;
const CY=4.45,GR=3.05,M={};
 // NATIVE_ST
function tube(a,b,r,mat){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),m=R3.cyl(r,r,v.length(),20,mat,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return m;}
function cylZ(r,h,mat,x=0,y=0,z=0){const m=R3.cyl(r,r,h,48,mat,x,y,z);m.rotation.x=Math.PI/2;return m;}
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();camera=new T.PerspectiveCamera(35,720/1280,.1,90);const s=scene;
 R3.sun(s,{color:'#6f9bff',power:4.2,pos:[-11,13,13],size:10,map:512,soft:4});
 const b=new T.DirectionalLight('#ff9a55',5);b.position.set(12,5,-9);s.add(b,new T.HemisphereLight('#3a4f9a','#0c0f20',1.1));
 const f=new T.DirectionalLight('#dfe6ff',1.1);f.position.set(3,4,16);s.add(f);
 scene.environment=R3.env(renderer,g=>{g.fillStyle='#05070f';g.fillRect(0,0,512,256);g.fillStyle='#9fbcff';g.fillRect(70,30,70,110);g.fillStyle='#ffb27a';g.fillRect(360,60,26,130);g.fillStyle='#dfe8ff';g.fillRect(190,16,130,18);});
 // Native glass shell and fresnel, with NZ dimensions. No stock exhibit.
 // NATIVE_GLASS
 const base=R3.cyl(2.72,2.89,.78,64,st('#222943',{metalness:.65}),0,.52,0),top=R3.cyl(2.79,2.72,.15,64,st('#44547a',{metalness:.45}),0,.98,0);
 s.add(base,top,R3.cyl(1.32,1.75,.55,48,st('#2a3560',{metalness:.55}),0,1.30,0));
 const ring=R3.mesh(new T.TorusGeometry(1.18,.075,12,72),st('#8fb4ff',{emissive:'#2b4a8e',emissiveIntensity:.8}));ring.rotation.x=Math.PI/2;ring.position.y=1.64;s.add(ring);
 const inner=R3.cyl(1.03,1.2,.16,48,st('#353d58'),0,1.82,0);s.add(inner,tube([0,1.82,-.17],[0,CY,-.17],.09,st('#b7c9e9',{metalness:.4})));
 const light=new T.PointLight('#bddeff',2.5,8);light.position.set(0,3,-.9);s.add(light);
 rotor=new T.Group();rotor.position.set(0,CY,0);s.add(rotor);
 rotor.add(cylZ(.36,.26,st('#bacbea',{metalness:.55}),0,0,0));
 for(let j=0;j<4;j++){
  const a=new T.Group();a.rotation.z=j*Math.PI/2;
  const shape=new T.Shape();const pts=[[.35,-.15],[1.42,-.68],[1.74,.12],[.85,.55],[.35,.15]];pts.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
  const geo=new T.ExtrudeGeometry(shape,{depth:.08,bevelEnabled:true,bevelThickness:.026,bevelSize:.018,bevelSegments:2,steps:1});geo.translate(0,0,-.04);
  const colors=['#ff7a4d','#8fb4ff','#eef2fb','#ffc06a'],blade=R3.mesh(geo,st(colors[j],{roughness:.48,metalness:.03}));a.add(blade);rotor.add(a);blades.push(blade);
 }
 cap=cylZ(.42,.13,st('#ffba69',{metalness:.35,roughness:.33}),0,0,1.55);rotor.add(cap);
 const dot=R3.mesh(new T.SphereGeometry(.082,20,12),st('#f5f7ff',{emissive:'#ffe2b1',emissiveIntensity:.5}),.19,.10,.07);cap.add(dot);
 host=new T.Group();host.position.set(-2.76,.21,1.65);host.scale.setScalar(.78);s.add(host);
 host.add(R3.cyl(.66,.72,.28,40,st('#253352',{metalness:.4}),0,-.10,0),R3.rbox(.78,.73,.56,.12,st('#3a57c8'),0,.44,0));
 head=new T.Group();head.position.y=1.15;host.add(head,R3.cyl(.12,.12,.15,20,st('#a9b9d8'),0,.88,0));
 head.add(R3.mesh(new T.SphereGeometry(.43,32,22),st('#dce9fa'),0,0,0));
 const visor=R3.rbox(.59,.30,.12,.055,st('#192846',{roughness:.2}),0,.02,.35);head.add(visor);
 for(const x of [-.14,.14])head.add(R3.mesh(new T.SphereGeometry(.05,16,12),st('#8fe6ff',{emissive:'#5cbdff',emissiveIntensity:1}),x,.05,.43));
 head.add(R3.mesh(new T.SphereGeometry(.045,16,12),st('#ffc06a',{emissive:'#e97c2c'}),0,.41,0));
 const blue=st('#3a57c8');upper=R3.cyl(.088,.088,.42,18,blue);lower=R3.cyl(.071,.071,.41,18,st('#a7bde6'));elbow=R3.mesh(new T.SphereGeometry(.095,20,16),st('#8fb4ff'));hand=R3.mesh(new T.SphereGeometry(.11,20,16),st('#eef2fb'));host.add(upper,lower,elbow,hand);
}
function bone(m,a,b,z=.04){const va=new T.Vector3(a[0],a[1],z),vb=new T.Vector3(b[0],b[1],z),v=vb.clone().sub(va);m.position.copy(va.add(vb).multiplyScalar(.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());}
function pose(t){const q=NZProcess.state(t);rotor.rotation.z=q.angle;blades.forEach((v,i)=>v.position.x=q.offsets[i]);cap.position.z=q.capZ;head.rotation.z=q.headTilt;bone(upper,q.arm.a,q.arm.e);bone(lower,q.arm.e,q.arm.b);elbow.position.set(...q.arm.e,.04);hand.position.set(...q.arm.b,.04);camera.position.set(q.cameraX,5.85,q.cameraZ);camera.lookAt(0,3.75,0);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return q;}
function proj(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function box(points){const p=points.map(v=>proj(...v));return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
function meshBox(o){const b=new T.Box3().setFromObject(o),p=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push([x,y,z]);return box(p);}
function QA(t){const q=pose(t),p=[];for(let i=0;i<=16;i++)for(let j=0;j<48;j++){const a=Math.PI*i/16,b=2*Math.PI*j/48;p.push([GR*Math.sin(a)*Math.cos(b),CY+GR*Math.cos(a),GR*Math.sin(a)*Math.sin(b)]);}
 const modelRadius=Math.max(...q.offsets.map(v=>Math.hypot(v+1.76,.07)),Math.hypot(q.capZ+.065,.44));
 const model=meshBox(rotor),present=meshBox(host);
 return {...q,glassBox:box(p),modelBox:model,hostBox:present,modelRadius,capGap:q.capZ-.195,hubGap:Math.min(...q.offsets),hostOverlap:model[0]<present[2]&&model[2]>present[0]&&model[1]<present[3]&&model[3]>present[1]};
}
function draw(g,k){const q=pose(Math.min(9-1e-6,Math.max(0,k.t)));renderer.render(scene,camera);g.fillStyle='#05070f';g.fillRect(0,0,720,1280);const l=g.createRadialGradient(360,500,40,360,500,620);l.addColorStop(0,'#22357e');l.addColorStop(.45,'#101a42');l.addColorStop(1,'rgba(5,7,15,0)');g.fillStyle=l;g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
 RS.text(g,'ETAPA '+q.step+' DE 3',360,166,{font:F,size:22,weight:700,color:'#8f9bbd',ls:3,align:'center'});
 const title=['Encaixe das pás','Fecho do cubo','Giro do catavento'][q.step-1];RS.text(g,title,360,213,{font:F,size:36,weight:600,color:'#eef2fb',align:'center'});
 for(let j=0;j<3;j++){g.fillStyle=j<q.step?'#8fb4ff':'#434d75';g.fillRect(304+j*40,238,33,5);}
}
globalThis.NZ_PROCESS={state:NZProcess.state,qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,after:(g,k)=>RS.grain(g,.055,k.t),caption:{font:F,size:49,weight:700,y:1090,color:'#eef2fb',hi:'#ffc06a',stroke:'#05070f',sw:10,maxw:644}});
