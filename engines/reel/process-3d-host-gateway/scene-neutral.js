// Original technical calibration; no inherited characters, artwork, story or props.
const F='"Segoe UI","Helvetica Neue",Arial,sans-serif',CY=4.45,GR=3.05,M={};let T,renderer,scene,camera,A={},rotor,blocks=[],hub,cap,host,head,upper,lower,elbow,hand;
 // NATIVE_ST
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();camera=new T.PerspectiveCamera(35,720/1280,.1,90);const s=scene;
 R3.sun(s,{color:'#91d4cb',power:4.2,pos:[-11,13,13],size:10,map:512,soft:4});
 const b=new T.DirectionalLight('#fff0b7',5);b.position.set(12,5,-9);s.add(b,new T.HemisphereLight('#48717d','#111b24',1.1));
 const f=new T.DirectionalLight('#e6faff',1.1);f.position.set(3,4,16);s.add(f);
 scene.environment=R3.env(renderer,g=>{g.fillStyle='#081522';g.fillRect(0,0,512,256);g.fillStyle='#9fe4e0';g.fillRect(65,25,74,119);g.fillStyle='#fff0b7';g.fillRect(364,61,25,127);g.fillStyle='#e1f7fa';g.fillRect(190,18,126,18);});
 // NATIVE_GLASS
 s.add(R3.cyl(2.8,2.9,.64,64,st('#33434d',{metalness:.35}),0,.50,0),R3.cyl(.66,.78,2.25,48,st('#607984'),0,1.95,0));
 rotor=new T.Group();rotor.position.set(0,CY,0);s.add(rotor);
 hub=R3.box(1,1,.26,st('#b8c6cd',{metalness:.3}),0,0,0);rotor.add(hub);
 const colors=['#a4dacb','#e4dab4','#a3c7dd','#dbb7c3'];
 for(let i=0;i<4;i++){const guide=new T.Group();guide.rotation.z=i*Math.PI/2;rotor.add(guide);const block=R3.box(.64,.62,.26,st(colors[i],{roughness:.48}),.82,0,0);guide.add(block);blocks.push(block);}
 cap=R3.box(.98,.98,.13,st('#e3e9e5',{metalness:.35}),0,0,1.38);rotor.add(cap);cap.add(R3.box(.46,.06,.02,st('#476879'),0,0,.075));
 // Abstract articulated indicator host. No old robot/visor/body design.
 host=new T.Group();host.position.set(-2.52,.21,1.65);host.scale.setScalar(1.12);s.add(host);
 host.add(R3.cyl(.48,.55,.15,40,st('#546975'),0,.03,0),R3.box(.32,.76,.29,st('#789aa4'),0,.45,0));
 head=new T.Group();head.position.y=1.05;host.add(head);head.add(R3.rbox(.64,.50,.33,.035,st('#b8d7cd'),0,.02,0));
 upper=R3.cyl(.055,.055,.42,18,st('#9abdc3'));lower=R3.cyl(.047,.047,.41,18,st('#c7d9d5'));elbow=R3.mesh(new T.SphereGeometry(.064,20,16),st('#899fa7'));hand=R3.mesh(new T.SphereGeometry(.075,20,16),st('#e3e9e5'));host.add(upper,lower,elbow,hand);
}
 // NATIVE_SPATIAL
function pose(t){const q=NZProcess.state(t);rotor.rotation.z=q.angle;blocks.forEach((v,i)=>v.position.x=.82+q.offsets[i]);cap.position.set(q.capX,q.capY,q.capZ);head.rotation.z=q.headTilt;bone(upper,q.arm.a,q.arm.e);bone(lower,q.arm.e,q.arm.b);elbow.position.set(...q.arm.e,.04);hand.position.set(...q.arm.b,.04);camera.position.set(q.cameraX,5.85,q.cameraZ);camera.lookAt(0,3.75,0);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return q;}
function QA(t){const q=pose(t),points=[];for(let i=0;i<=16;i++)for(let j=0;j<48;j++){const a=Math.PI*i/16,b=2*Math.PI*j/48;points.push([GR*Math.sin(a)*Math.cos(b),CY+GR*Math.cos(a),GR*Math.sin(a)*Math.sin(b)]);}
 const model=meshBox(rotor),present=meshBox(host),world=new T.Box3().setFromObject(rotor);let modelRadius=0;for(const x of [world.min.x,world.max.x])for(const y of [world.min.y,world.max.y])for(const z of [world.min.z,world.max.z])modelRadius=Math.max(modelRadius,Math.hypot(x,y-CY,z));
 // Measured mesh positions relative to rotating frame, not just timeline numbers.
 const gaps=blocks.map((m,i)=>{const v=rotor.worldToLocal(m.getWorldPosition(new T.Vector3())),a=i*Math.PI/2;const dims=m.geometry.parameters;if(dims.width!==.64||dims.height!==.62||dims.depth!==.26)throw Error('geometry changed');return{gap:v.x*Math.cos(a)+v.y*Math.sin(a)-.32-.5,normal:-v.x*Math.sin(a)+v.y*Math.cos(a),z:v.z};});
 // Actual rotor-local AABBs of all widened blocks; no interior intersections.
 const bb=blocks.map(m=>{const p=[];for(const x of [-.32,.32])for(const y of [-.31,.31])for(const z of [-.13,.13])p.push(rotor.worldToLocal(m.localToWorld(new T.Vector3(x,y,z))));return [Math.min(...p.map(v=>v.x)),Math.min(...p.map(v=>v.y)),Math.max(...p.map(v=>v.x)),Math.max(...p.map(v=>v.y))];});
 let minBlockPairGap=Infinity;
 for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){const a=bb[i],b=bb[j];minBlockPairGap=Math.min(minBlockPairGap,Math.max(a[0]-b[2],b[0]-a[2],a[1]-b[3],b[1]-a[3]));}
 const cp=cap.geometry.parameters,hp=hub.geometry.parameters;if(cp.width!==.98||cp.height!==.98||cp.depth!==.13||hp.width!==1||hp.height!==1||hp.depth!==.26)throw Error('seat geometry changed');
 const capLocal=rotor.worldToLocal(cap.getWorldPosition(new T.Vector3()));const capGap=capLocal.z-cap.geometry.parameters.depth/2-hub.geometry.parameters.depth/2;const capLateral=Math.hypot(capLocal.x,capLocal.y),capLateralError=Math.hypot(capLocal.x-q.capX,capLocal.y-q.capY);
 const endpoint=(m,len,sign)=>host.worldToLocal(m.localToWorld(new T.Vector3(0,len*.5*sign,0)));
 const a=endpoint(upper,.42,-1),e1=endpoint(upper,.42,1),e2=endpoint(lower,.41,-1),b=endpoint(lower,.41,1);
 const armError=Math.max(a.distanceTo(new T.Vector3(...q.arm.a,.04)),e1.distanceTo(new T.Vector3(...q.arm.e,.04)),e2.distanceTo(new T.Vector3(...q.arm.e,.04)),b.distanceTo(new T.Vector3(...q.arm.b,.04)));
 return {...q,glassBox:box(points),modelBox:model,hostBox:present,modelRadius,capGap,capLateral,capLateralError,minBlockPairGap,gaps,armError,hostOverlap:model[0]<present[2]&&model[2]>present[0]&&model[1]<present[3]&&model[3]>present[1]};
}
function draw(g,k){const q=pose(Math.min(9-1e-6,Math.max(0,k.t)));renderer.render(scene,camera);g.fillStyle='#081522';g.fillRect(0,0,720,1280);const l=g.createRadialGradient(360,500,40,360,500,620);l.addColorStop(0,'#244951');l.addColorStop(.45,'#142d38');l.addColorStop(1,'rgba(8,21,34,0)');g.fillStyle=l;g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);RS.text(g,String(q.step)+' / 3',360,205,{font:F,size:37,weight:700,color:'#e5eeec',align:'center'});for(let j=0;j<3;j++){g.fillStyle=j<q.step?'#a4dacb':'#52666d';g.fillRect(304+j*40,238,33,5);}}
globalThis.NZ_PROCESS={state:NZProcess.state,qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,after:(g,k)=>RS.grain(g,.055,k.t),caption:()=>{},sound:{}});
