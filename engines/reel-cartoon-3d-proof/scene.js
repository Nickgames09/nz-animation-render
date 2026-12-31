/* NZ original courier and puppy. Native Reel toon ramp, expressions, primitive geometry, outlines and comic lettering. */
(() => {
 const {lerp,clamp,seg,hash,TAU}=RS,T=THREE,INK='#28344c',F='"Arial Rounded MT Bold", "Segoe UI Black", sans-serif',M={};let ramp;
 const toon=(c,o={})=>(M[c+JSON.stringify(o)] ||=new T.MeshToonMaterial({color:c,gradientMap:ramp,side:T.DoubleSide,...o}));
   const sph = (g, r, c, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = R3.mesh(new T.SphereGeometry(r, 32, 22), typeof c === 'string' ? toon(c) : c, x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; }, capsule = (g, r, h, c, x, y, z) => { const m = R3.mesh(new T.CapsuleGeometry(r, h, 8, 20), toon(c), x, y, z); g.add(m); return m; };
  const eyeTex = {}, eyes = (e) => (eyeTex[e] ||= R3.tex(256, 192, (g) => { g.fillStyle = g.strokeStyle = INK; g.lineWidth = 12; g.lineCap = 'round'; const X = [70, 186]; for (const x of X) { if (e === 'joy') { g.beginPath(); g.arc(x, 78, 30, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else if (e === 'blink') { g.beginPath(); g.moveTo(x - 26, 66); g.lineTo(x + 26, 66); g.stroke(); } else { const big = e === 'wow'; g.beginPath(); g.ellipse(x, 64, big ? 34 : 25, big ? 44 : 38, 0, 0, 7); g.fillStyle = INK; g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x - 9, e === 'up' ? 40 : 48, 10, 13, 0, 0, 7); g.fill(); g.beginPath(); g.arc(x + 9, 80, 5, 0, 7); g.fill(); } } g.fillStyle = '#8c2744'; g.strokeStyle = INK; g.lineWidth = 9; g.beginPath(); if (e === 'joy') { g.arc(128, 122, 30, 0, Math.PI); g.closePath(); g.fill(); g.stroke(); } else if (e === 'wow') { g.ellipse(128, 148, 17, 23, 0, 0, 7); g.fill(); g.stroke(); } else { g.arc(128, 112, 24, 0.2 * Math.PI, 0.8 * Math.PI); g.stroke(); } g.fillStyle = 'rgba(255,110,120,.45)'; for (const x of [26, 230]) { g.beginPath(); g.ellipse(x, 116, 20, 12, 0, 0, 7); g.fill(); } }));

   const pop = (g, s, x, y, size, c, rot = 0) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = `900 ${size}px ${F}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = size * 0.3; g.strokeStyle = INK; g.strokeText(s, 0, 0); g.lineWidth = size * 0.14; g.strokeStyle = '#fff'; g.strokeText(s, 0, 0); g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); };

 const P=NZ_TOON_PLAN,TEAL='#27998f',DARK='#344861',SKIN='#e5a46f',CREAM='#fff0d3',RED='#ec746c',GOLD='#f0c35f';
 let scene,renderer,camera,torso,head,face,limbs=[],boxGroup,button,door,dog,dogHead,dogTail,dogLegs=[],dogEars=[],st;
 const V=a=>new T.Vector3(...a),add=(g,...o)=>{g.add(...o);return o[0];};
 function box(p,w,h,d,c,x,y,z,r=0){return add(p,r?R3.rbox(w,h,d,r,toon(c),x,y,z):R3.box(w,h,d,toon(c),x,y,z));}
 function cyl(p,r1,r2,h,c,x,y,z,n=24){return add(p,R3.cyl(r1,r2,h,n,toon(c),x,y,z));}
 // Segmented analytic arms and legs retain fixed model lengths; caps overlap at joints.
 function segMesh(p,m,a,b,r){const d=V(b).sub(V(a));m.position.copy(V(a).addScaledVector(d,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());m.scale.set(r,(d.length()+r*.65)/2,r);}
 function ik(a,b,L1,L2,pole){const A=V(a),B=V(b),d=B.clone().sub(A),len=d.length(),l=Math.max(.001,Math.min(len,L1+L2-.0001));d.normalize();const along=(L1*L1-L2*L2+l*l)/(2*l),offset=Math.sqrt(Math.max(0,L1*L1-along*along)),v=V(pole);v.addScaledVector(d,-v.dot(d)).normalize();return A.addScaledVector(d,along).addScaledVector(v,offset).toArray();}
 function link(c,r,h){const m=sph(scene,1,c,0,0,0,r,h,r);return m;}
 function buildCourier(){
  torso=new T.Group();scene.add(torso);
  capsule(torso,.38,.39,TEAL,0,1.09,0);sph(torso,.42,DARK,0,.79,0,1,.47,.85);
  box(torso,.54,.39,.22,'#e6c96c',0,1.12,-.34,.08);box(torso,.10,.52,.08,GOLD,-.27,1.18,.35,.025);
  sph(torso,.095,CREAM,.18,1.31,.36,1,1,.32);
  head=new T.Group();head.position.set(0,1.96,0);torso.add(head);
  sph(head,.65,SKIN,0,.12,0,1.04,.94,1);
  for(const x of [-.64,.64])sph(head,.12,SKIN,x,.07,0,1,.98,.75);
  sph(head,.10,SKIN,0,-.05,.61,1,.80,.90);
  sph(head,.65,DARK,0,.45,-.04,1.02,.55,.95);sph(head,.47,DARK,0,.40,.32,1,.16,.67);
  box(head,.36,.14,.035,GOLD,0,.48,.54,.04);
  face=new T.Mesh(new T.PlaneGeometry(.93,.70),new T.MeshBasicMaterial({map:eyes('smile'),transparent:true,depthWrite:false}));face.position.set(0,.055,.644);face.renderOrder=5;head.add(face);
  for(let j=0;j<2;j++){
   const sleeve=link(TEAL,.135,.23),fore=link(SKIN,.10,.21),hand=sph(scene,.143,CREAM,0,0,0,1,.92,.88);
   const upper=link(DARK,.145,.24),shin=link(DARK,.123,.23),shoe=sph(scene,1,DARK,0,.15,0,.24,.15,.31);
   limbs.push({sleeve,fore,hand,upper,shin,shoe});
   for(const m of [sleeve,fore,hand,upper,shin,shoe])R3.outline(m,.019,INK);
  }
  R3.outline(torso,.026,INK);
 }
 function buildBox(){
  boxGroup=new T.Group();scene.add(boxGroup);
  box(boxGroup,.79,.67,.66,'#d5a16b',0,0,0,.031);
  box(boxGroup,.16,.682,.665,'#f1d5a0',0,0,0,.016);
  box(boxGroup,.31,.21,.018,CREAM,.14,.105,.34,.016);
  for(let i=0;i<3;i++)box(boxGroup,.17,.014,.02,'#8b765b',.14,.155-i*.052,.352,.004);
  R3.outline(boxGroup,.016,INK);
 }
 function buildDog(){
  dog=new T.Group();scene.add(dog);
  sph(dog,1,'#f7d29b',0,.03,0,.34,.31,.52);sph(dog,1,'#a86e55',0,.22,-.10,.28,.23,.29);
  dogHead=new T.Group();dogHead.position.set(0,.27,.36);dog.add(dogHead);
  sph(dogHead,.38,'#f7d29b',0,0,0,1,.93,.95);
  sph(dogHead,.26,CREAM,0,-.13,.24,1.02,.68,.72);
  sph(dogHead,.085,INK,0,-.08,.415,1.2,.82,.8);
  for(const side of [-1,1]){
    const e=sph(dogHead,.23,'#a86e55',side*.32,.005,-.04,.46,1.36,.67);e.rotation.z=side*.27;dogEars.push(e);
    sph(dogHead,.066,INK,side*.138,.05,.319,.77,1.15,.58);sph(dogHead,.024,'#ffffff',side*.138-.016,.070,.354,1,.9,.65);
  }
  sph(dogHead,.065,'#dd7069',0,-.233,.36,.85,.47,.78);
  const collar=R3.mesh(new T.TorusGeometry(.23,.036,10,24),toon(TEAL));collar.rotation.x=Math.PI/2;collar.position.set(0,.04,.24);dog.add(collar);
  dogTail=new T.Group();dogTail.position.set(0,.15,-.43);dog.add(dogTail);const tail=capsule(dogTail,.083,.36,'#a86e55',0,.16,-.16);tail.rotation.x=-.72;
  for(let i=0;i<4;i++){const leg=link('#f7d29b',.092,.18),paw=sph(scene,1,CREAM,0,.095,0,.115,.095,.17);dogLegs.push({leg,paw});R3.outline(leg,.016,INK);R3.outline(paw,.014,INK);}
  R3.outline(dog,.022,INK);
 }
 function build(){
  ramp=new T.DataTexture(new Uint8Array([105,165,225,255]),4,1,T.RedFormat);ramp.minFilter=ramp.magFilter=T.NearestFilter;ramp.needsUpdate=true;
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  scene=new T.Scene();scene.background=new T.Color('#b6e8ff');camera=new T.PerspectiveCamera(47,720/1280,.08,100);scene.fog=new T.Fog('#b6e8ff',17,60);
  R3.sun(scene,{color:'#fff4dc',power:2.6,pos:[-9,15,14],size:9,map:1024,soft:1});scene.add(new T.HemisphereLight('#cfd4ff','#a78bd0',1.2));const rim=new T.DirectionalLight('#7fd0ff',1.3);rim.position.set(10,5,-12);scene.add(rim);
  cyl(scene,30,30,.24,'#83ce74',0,-.12,-5,64);
  box(scene,10,.035,2.05,'#e8d0a9',-.3,-.018,.63,.10);
  for(let i=-6;i<=6;i++)box(scene,.026,.009,1.99,'#cbb28f',i*.7,.004,.63,.004);
  // Original cottage with a truly open doorway; model door hinges safely outward.
  const wall='#f5d6a2';box(scene,1.56,3.27,.36,wall,.30,1.635,-1.80,.06);box(scene,2.61,3.27,.36,wall,3.72,1.635,-1.80,.06);
  box(scene,1.39,.54,.36,wall,1.74,3.00,-1.80,.04);
  box(scene,5.96,3.30,.22,'#b7926e',2.35,1.65,-3.48,.02);box(scene,2.9,.04,2.24,'#c8b28c',1.74,-.02,-2.32,.025);
  for(const x of [1.05,2.43])box(scene,.12,2.83,.20,'#f5eee1',x,1.42,-1.59,.035);box(scene,1.51,.14,.20,'#f5eee1',1.74,2.78,-1.59,.03);
  door=new T.Group();door.position.set(2.36,0,-1.56);scene.add(door);
  box(door,1.24,2.65,.13,TEAL,-.62,1.325,0,.045);for(const y of [.72,1.90]){box(door,.93,.86,.036,'#429b91',-.62,y,.075,.045);}
  sph(door,.07,GOLD,-1.11,1.27,.115,1,.95,.85);
  const roofA=box(scene,3.48,.27,2.38,RED,.77,3.71,-2.36,.07);roofA.rotation.z=.34;
  const roofB=box(scene,3.48,.27,2.38,RED,3.92,3.71,-2.36,.07);roofB.rotation.z=-.34;
  box(scene,1.03,1.02,.13,CREAM,3.56,1.77,-1.54,.045);box(scene,.87,.87,.045,'#8ccde9',3.56,1.77,-1.455,.025);box(scene,.046,.87,.065,CREAM,3.56,1.77,-1.43,.008);box(scene,.87,.043,.065,CREAM,3.56,1.77,-1.43,.008);
  // Garden bell at path border, with pressable button at exactly the rig target.
  box(scene,.22,1.5,.20,'#9f785c',1.06,.75,.10,.035);box(scene,.32,.40,.20,DARK,1.06,1.61,.13,.065);
  button=sph(scene,.085,GOLD,1.06,1.65,.31,1,1,.65);R3.outline(button,.012,INK);
  for(const [x,z,s] of [[-5,-5,1.3],[-3.7,-4.5,.92],[5.9,-3.6,1.2]]){cyl(scene,.19*s,.24*s,1.45*s,'#a9754a',x,.725*s,z);sph(scene,1.04*s,'#57ad70',x,1.94*s,z,1,.96,1);sph(scene,.70*s,'#6fb783',x+.50*s,1.6*s,z,.95,1,1);}
  for(let i=0;i<12;i++){const x=-5.6+i*.58,z=-.85+hash(i+7)*.23;sph(scene,.25,'#61b06b',x,.19,z,1.4,.8,1);if(i%2===0)sph(scene,.10,i%4===0?'#f3d172':'#ef8a85',x,.34,z+.05,1,.72,1);}
  for(const [x,y,z,s] of [[-5,5.7,-8,1.1],[.7,6.9,-9,.8],[5.1,6.0,-8,.9]])for(const [a,b,r] of [[0,0,1],[.9,-.1,.8],[-.9,-.1,.75],[.35,.55,.7]])sph(scene,r*s,'#ffffff',x+a*s,y+b*s,z,1,.7,.8);
  buildCourier();buildBox();buildDog();
 }
 function project(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x+1)*360,(1-v.y)*640];}
 function draw(g,k){
  const q=P.at(k.t);st=q;torso.position.set(...q.root);torso.rotation.y=q.yaw;head.rotation.y=q.headYaw;head.rotation.z=-.045*Math.sin(q.t*3);face.material.map=eyes(q.eyes);
  for(let i=0;i<2;i++){const a=limbs[i],s=q.shoulders[i],h=i?q.R:q.L,el=ik(s,h,.44,.42,[i?1:-1,-.6,-.32]);segMesh(scene,a.sleeve,s,el,.135);segMesh(scene,a.fore,el,h,.10);a.hand.position.set(...h);
   const hip=q.hips[i],foot=q.foot[i],ank=[foot[0],foot[1]+.07,foot[2]],knee=ik(hip,ank,.45,.42,[.05,-.12,1]);segMesh(scene,a.upper,hip,knee,.145);segMesh(scene,a.shin,knee,ank,.123);a.shoe.position.set(...foot);a.shoe.rotation.y=.24+q.yaw*.65;}
  boxGroup.position.set(...q.parcel);boxGroup.rotation.y=q.yaw;button.scale.z=.65*(1-.30*q.press);door.rotation.y=q.door*1.40;
  dog.position.set(...q.dogRoot);dogHead.rotation.set(.22*q.sniff,-.55*q.sniff,.11*Math.sin(q.t*3.2));dogTail.rotation.y=q.tail;dogEars.forEach((e,i)=>e.rotation.z=(i?1:-1)*(.27+.10*Math.sin(q.t*6)));
  for(let i=0;i<4;i++){const paw=q.dogPaws[i],hip=[q.dogRoot[0]+(i%2?.23:-.23),q.dogRoot[1]+.02,q.dogRoot[2]+(i<2?.33:-.33)];segMesh(scene,dogLegs[i].leg,hip,paw,.086);dogLegs[i].paw.position.set(...paw);}
  camera.fov=q.cam.fov;camera.updateProjectionMatrix();camera.position.set(...q.cam.position);camera.lookAt(...q.cam.target);camera.updateMatrixWorld();renderer.render(scene,camera);renderer.getContext().finish();g.drawImage(renderer.domElement,0,0,720,1280);
  if(q.t>3.68&&q.t<4.48){const a=project(1.06,2.15,.37),s=seg(q.t,3.68,3.93,'back')*(1-seg(q.t,4.20,4.48));if(s>.01)pop(g,'DING!',clamp(a[0],160,570),a[1]-35,65*s+1,'#ffc83d',-.08);}
  if(q.t>4.85&&q.t<5.55){const a=project(q.root[0]-.02,2.86,q.root[2]),s=seg(q.t,4.85,5.05,'back')*(1-seg(q.t,5.30,5.55));if(s>.01)pop(g,'?',clamp(a[0],100,630),a[1]-10,78*s+1,'#ffc83d',.12);}
 }
 RS.cues=()=>[];RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,caption:()=>{}});window.nzState=()=>st;
})();