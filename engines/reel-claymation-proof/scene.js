/* Original NZ claymation: native Reel clay material, thumbprint, lumpy blobs and ten-pose cadence. */
(() => {
 const {lerp,clamp,seg,hash,rng,noise,TAU}=RS,T=THREE,M={};
 const clay=(c,o={})=>(M[c+JSON.stringify(o)] ||= new T.MeshStandardMaterial({color:c,roughness:1,metalness:0,bumpMap:M.print,bumpScale:2.2,side:T.DoubleSide,...o}));
   /** thumb prints: arcs of ridges pressed at random, over a fine grain */
  const print = () => R3.tex(512, 512, (g, W, H) => { g.fillStyle = '#808080'; g.fillRect(0, 0, W, H); const r = rng(4); for (let i = 0; i < 2600; i++) { const v = 90 + r() * 90; g.fillStyle = `rgba(${v},${v},${v},.35)`; g.beginPath(); g.ellipse(r() * W, r() * H, 2 + r() * 12, 1 + r() * 6, r() * 3, 0, 7); g.fill(); } for (let i = 0; i < 26; i++) { const x = r() * W, y = r() * H, a = r() * 6; g.save(); g.translate(x, y); g.rotate(a); g.scale(1, 1.4); for (let j = 1; j < 9; j++) { g.strokeStyle = j % 2 ? 'rgba(60,60,60,.5)' : 'rgba(200,200,200,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 8, j * 4, Math.PI * 1.02, Math.PI * 1.98); g.stroke(); } g.restore(); } }, { repeat: [2, 2], data: true });
  const ballGeo = (n = 20, amt = 0.16, seed = 2) => { const m = R3.mesh(new T.SphereGeometry(1, n, Math.round(n * 0.7))); R3.lump(m, amt, 1.3, seed); return m.geometry; };
  const blob = (g, c, x, y, z, a, b = a, d = a, s = 1) => { const m = R3.mesh(ballGeo(22, 0.14, s), clay(c), x, y, z); m.scale.set(a, b, d); g.add(m); return m; };

 let renderer,scene,camera,chef,head,eyes=[],pupils=[],brows=[],mouth,hat,body,apron,arms=[],plate,bun3,st;
 const SKIN='#d99961',CREAM='#f3e2cc',TEAL='#388b80',DARK='#463438',GOLD='#d59141',PASTRY='#edb56c',WARM='#f3d38a';
 const V=(a)=>new T.Vector3(...a),add=(p,...o)=>p.add(...o);
 function rbox(p,w,h,d,r,c,x,y,z){const m=R3.rbox(w,h,d,r,clay(c),x,y,z);p.add(m);return m;}
 function b(p,c,x,y,z,sx,sy=sx,sz=sx,n=2){return blob(p,c,x,y,z,sx,sy,sz,n);}
 function pastry(p,x,y,z,seed){
  const group=new T.Group();group.position.set(x,y,z);p.add(group);
  b(group,PASTRY,0,0,0,.36,.275,.36,seed);
  b(group,'#c78640',0,-.10,0,.33,.13,.33,seed+6);
  for(let j=0;j<4;j++){const a=j/4*TAU+.18;const m=b(group,'#f4d08b',Math.cos(a)*.17,.224,Math.sin(a)*.17,.053,.022,.032,seed+j+10);m.rotation.y=a;}
  return group;
 }
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.92;
  scene=new T.Scene();scene.background=new T.Color('#8ecbe0');camera=new T.PerspectiveCamera(47,720/1280,.08,80);
  R3.sun(scene,{color:'#ffe2b8',power:3.5,pos:[-6,9,7],size:8,map:1024,soft:5});scene.add(new T.HemisphereLight('#cfe0ff','#b98a5c',1.5));const fill=new T.DirectionalLight('#9fc0ff',.7);fill.position.set(8,5,6);scene.add(fill);
  M.print=print();
  const wall=R3.mesh(new T.PlaneGeometry(40,30),clay('#8ecbe0',{bumpScale:.8}),0,6,-4);const floor=R3.mesh(new T.PlaneGeometry(40,30),clay('#e6bf84',{bumpScale:1.2}),0,0,8);floor.rotation.x=-Math.PI/2;wall.castShadow=floor.castShadow=false;scene.add(wall,floor);
  // Clay kitchen backsplash, shelf, teacups and counter; original miniature props.
  for(let i=-5;i<=5;i++)for(let j=0;j<3;j++)rbox(scene,.94,.63,.08,.08,i%2===0?'#e9ebce':'#e7e8c5',i*.99,.7+j*.68,-3.94);
  rbox(scene,5.8,.22,1.02,.1,'#e2ae74',-.15,3.85,-3.31);
  for(const [x,c] of [[-2.0,'#f3c051'],[-1.26,'#d97158'],[1.50,'#6da69a'],[2.25,'#f0d4ac']]){
   b(scene,c,x,4.18,-3.25,.24,.3,.23,Math.round((x+3)*10));b(scene,'#f4e2c8',x,4.47,-3.25,.23,.055,.23,3);
  }
  rbox(scene,5.5,.19,2.20,.11,'#a96e43',0,1.2,.57);
  rbox(scene,5.25,1.09,1.96,.17,'#e7c998',0,.55,.57);
  for(let i=-2;i<=2;i++){rbox(scene,.98,.76,.06,.08,i%2===0?'#d9b187':'#e7bd93',i*.99,.55,1.59);b(scene,'#7c5a45',i*.99,.82,1.65,.15,.065,.06,4+i);}
  // Face and body are independently articulated sculpted blobs; no impersonal model asset.
  chef=new T.Group();scene.add(chef);
  body=b(chef,TEAL,-.72,1.95,-.45,.69,.92,.48,8);
  apron=b(chef,CREAM,-.72,1.94,-.027,.48,.72,.14,11);
  b(chef,'#c65e4d',-.72,2.56,-.06,.19,.10,.12,3);
  head=new T.Group();head.position.set(-.72,2.92,-.31);chef.add(head);
  b(head,SKIN,0,0,0,.57,.57,.46,41);
  for(const x of [-.57,.57])b(head,SKIN,x,-.02,-.02,.13,.18,.14,6);
  b(head,SKIN,0,-.075,.46,.15,.13,.145,7);
  for(const [i,x] of [-.22,.22].entries()){
    eyes.push(b(head,'#ffffff',x,.08,.408,.145,.18,.083,i+20));
    pupils.push(b(head,'#241f24',x,.08,.486,.052,.077,.033,i+30));
    const brow=b(head,DARK,x,.275,.388,.165,.043,.047,i+40);brows.push(brow);
    b(head,'#cc785f',x*1.6,-.17,.36,.10,.07,.06,i+10);
  }
  mouth=b(head,'#7c352f',0,-.25,.398,.15,.058,.055,6);
  hat=new T.Group();head.add(hat);
  rbox(hat,.99,.20,.82,.07,CREAM,0,.48,0);
  for(let k=0;k<3;k++)b(hat,CREAM,(k-1)*.29,.67,.04,.31,.32,.31,k+70);
  for(const side of [-1,1]){
    const shoulder=b(scene,TEAL,-.72+side*.65,2.37,-.36,.25,.28,.25,7+side);
    const upper=b(scene,TEAL,0,0,0,.14,.4,.14,9+side),fore=b(scene,SKIN,0,0,0,.12,.35,.12,11+side),hand=b(scene,SKIN,0,0,0,.175,.16,.16,13+side);
    arms.push({shoulder,upper,fore,hand});
  }
  pastry(scene,0,1.575,.68,90);pastry(scene,0,2.10,.68,92);bun3=pastry(scene,0,0,0,94);
  plate=new T.Group();const dish=b(plate,'#e7f0df',0,-.015,0,.75,.095,.64,25);const ring=R3.mesh(new T.TorusGeometry(.63,.055,10,40),clay('#8bb6a1'),0,.065,0);ring.rotation.x=Math.PI/2;plate.add(ring);scene.add(plate);
  // Color detail on side table without blocking hero/prop.
  b(scene,'#be6b50',-2.24,1.41,.32,.29,.10,.24,4);
 }
 function segment(m,a,b,r){const d=V(b).sub(V(a));m.position.copy(V(a).addScaledVector(d,.5));m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize());m.scale.set(r,d.length()*.5+r*.63,r);}
 function arm(a,h,side){
  const s=a.shoulder.position.toArray(),start=V(s),end=V(h),dir=end.clone().sub(start),d=dir.length();dir.normalize();
  // Two-link elbow, fixed upper/forearm lengths; bend toward the side/down, not a stretchy midpoint.
  const L1=1.04,L2=.94,l=Math.min(d,L1+L2-.001),along=(L1*L1-L2*L2+l*l)/(2*l),offset=Math.sqrt(Math.max(0,L1*L1-along*along));
  const pole=new T.Vector3(side*.55,-1,-.15);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  const elbow=start.clone().addScaledVector(dir,along).addScaledVector(pole,offset);
  segment(a.upper,s,elbow.toArray(),.16);segment(a.fore,elbow.toArray(),h,.12);a.hand.position.set(...h);
 }
 function draw(g,k){
  const q=NZ_CLAY_PLAN.at(k.t);st=q;const frame10=q.t*10,fi=Math.floor(frame10),j=(lerp(hash(fi*1.7+3),hash((fi+1)*1.7+3),frame10-fi)-.5)*.018;
  M.print.offset.set(hash(fi%3),hash((fi%3)+9));
  chef.position.x=q.shift;head.position.x=-.72+q.headLean;arms[0].shoulder.position.x=-1.37+q.shift;arms[1].shoulder.position.x=-.07+q.shift;
  head.rotation.z=(q.mood==='worry'?-.08:.035)+j;head.rotation.y=q.phase==='held'?-.11:q.phase==='caught'?.12:.19;
  body.scale.y=.92*(1+j);apron.scale.y=.72*(1+j);
  eyes.forEach(e=>e.scale.y=Math.max(.025,.18*q.blink));pupils.forEach((e,i)=>{const sign=i?1:-1;e.position.x=sign*.22+(q.phase==='held'?-.04:.045);e.position.y=.08+(q.phase==='held'?.025:-.016);e.scale.y=Math.max(.014,.077*q.blink);});
  brows.forEach((b,i)=>b.rotation.z=(i?1:-1)*(q.mood==='worry'?.24:.07));
  mouth.scale.set(q.mood==='worry'?.09:.15,q.mood==='worry'?.11:.052,.055);
  arm(arms[0],q.left,-1);arm(arms[1],q.right,1);
  plate.position.set(...q.plate);bun3.position.set(...q.bun);bun3.rotation.z=q.rot;bun3.scale.set(1/Math.sqrt(q.squash),q.squash,1/Math.sqrt(q.squash));
  camera.fov=q.cam.fov;camera.updateProjectionMatrix();camera.position.set(...q.cam.pos);camera.lookAt(...q.cam.target);renderer.render(scene,camera);renderer.getContext().finish();g.drawImage(renderer.domElement,0,0,720,1280);
 }
 const after=(g,k)=>{RS.grain(g,.12,k.t,{fps:10});RS.vignette(g,.3,'60,30,10');g.fillStyle='rgba(255,236,200,'+(.05*hash(Math.floor(k.t*10)))+')';g.fillRect(0,0,720,1280);};
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,after,caption(g,k){
   if(!NZ_CLAY_PLAN.at(k.t).title)return;
   g.fillStyle='#593d2e';g.beginPath();g.roundRect(93,120,534,76,20);g.fill();g.font='700 39px Arial,sans-serif';g.textAlign='center';g.fillStyle='#fff6e4';g.fillText('O BOLINHO FUGITIVO',360,170);
 }});
 window.nzState=()=>st;
})();