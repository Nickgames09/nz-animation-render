/* Original fictional clue-board story, native case-file photo/put/pin/string with original procedural 3D snapshots. MIT adaptations. */
(()=>{
 const {lerp,clamp,seg,hash,rng,noise,TAU}=RS,MONO='"Courier New", Courier, monospace',HAND='"Segoe Print","Ink Free","Comic Sans MS",cursive',RED='#c8281e',BW=1460,BH=1920,T=THREE;
 let board,st,S=[],renderer;
 const photo = (src, w, h, { tone = 1, crop = [0, 0, 720, 1280] } = {}) => { const c = RS.mk(w, h), g = c.getContext('2d'); g.fillStyle = '#e7e0d0'; g.fillRect(0, 0, w, h); g.filter = `grayscale(1) contrast(${1.25 * tone}) brightness(1.08)`; g.drawImage(src, ...crop, 18, 18, w - 36, h - 36); g.filter = 'none'; g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(214,196,160,.35)'; g.fillRect(18, 18, w - 36, h - 36); g.globalCompositeOperation = 'source-over'; const r = rng(w + h); for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.12})`; g.fillRect(18 + r() * (w - 36), 18 + r() * (h - 36), 1.5, 1.5); } g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(0.5, 0.5, w - 1, h - 1); return c; };
  const paper = (w, h, fn, col = '#ddd3bb') => { const c = RS.mk(w, h), g = c.getContext('2d'); g.fillStyle = col; g.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,60,20,${hash(i) * 0.05})`; g.beginPath(); g.arc(hash(i + 3) * w, hash(i + 9) * h, hash(i + 4) * 26, 0, 7); g.fill(); } fn(g, w, h); return c; };
  const type = (g, s, x, y, size, c = '#1c1a17', o = {}) => RS.text(g, s, x, y, { font: MONO, size, weight: 700, color: c, ...o }), hand = (g, s, x, y, size, c = RED, o = {}) => RS.text(g, s, x, y, { font: HAND, size, weight: 700, color: c, ...o });
  const pin = (g, x, y, c = RED) => { g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowOffsetX = 9; g.shadowOffsetY = 12; g.shadowBlur = 7; RS.disc(g, x, y, 13, c); g.restore(); RS.disc(g, x - 4, y - 4, 4.5, 'rgba(255,255,255,.65)'); };
  /** pinned sheet: falls the last centimetres, bounces once, throws a long shadow */
  const put = (g, k, c, x, y, rot, at = -1, o = {}) => { const q = at < 0 ? 1 : clamp((k.u - at) / 0.16), b = at < 0 ? 0 : Math.max(0, Math.sin(clamp((k.u - at - 0.16) / 0.2) * Math.PI)) * 0.03; if (q <= 0) return; RS.put(g, c, x, y, { rot: rot + (1 - q) * 0.12, scale: lerp(1.35, 1, RS.E.in2(q)) + b, alpha: Math.min(1, q * 2), shadow: ['rgba(0,0,0,.7)', 12 + (1 - q) * 60, 20 + (1 - q) * 80, 16] }); if (o.pin !== false && q >= 1) pin(g, x + Math.sin(-rot) * -c.height * 0.46, y - c.height * 0.46, o.col); };
  const string = (g, pts, q, sag = 26) => { if (q <= 0) return; let L = 0; const s = []; for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]]; for (let j = i > 1 ? 1 : 0; j <= 24; j++) { const u = j / 24; s.push([lerp(a[0], b[0], u), lerp(a[1], b[1], u) + Math.sin(u * Math.PI) * sag]); } } for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]); let d = L * clamp(q); for (const [dx, dy, c, w] of [[9, 14, 'rgba(0,0,0,.5)', 6], [0, 0, RED, 5], [-1, -1.5, '#f0645a', 1.6]]) { let r = d; g.strokeStyle = c; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(s[0][0] + dx, s[0][1] + dy); for (let i = 1; i < s.length && r > 0; i++) { const l = Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]), u = Math.min(1, r / l); g.lineTo(lerp(s[i - 1][0], s[i][0], u) + dx, lerp(s[i - 1][1], s[i][1], u) + dy); r -= l; } g.stroke(); } };
  const marker = (g, k, at, fn) => { const q = seg(k.u, at, at + 0.4); if (q > 0) { g.save(); g.strokeStyle = '#e8402f'; g.fillStyle = RED; g.lineWidth = 10; g.lineCap = 'round'; g.globalAlpha = 0.92; fn(g, q); g.restore(); } }, circle = (x, y, a, b) => (g, q) => { g.beginPath(); for (let i = 0; i <= 50 * q; i++) { const v = -1.9 + (i / 50) * 6.9, r = 1 + i * 0.002; g.lineTo(x + Math.cos(v) * a * r, y + Math.sin(v) * b * r); } g.stroke(); }, arrow = (x0, y0, x1, y1) => (g, q) => { const a = Math.atan2(y1 - y0, x1 - x0), x = lerp(x0, x1, q), y = lerp(y0, y1, q); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); if (q > 0.8) for (const s of [-1, 1]) { g.moveTo(x, y); g.lineTo(x - Math.cos(a + s * 0.5) * 46, y - Math.sin(a + s * 0.5) * 46); } g.stroke(); };
 function starGeo(r=.56){const shape=new T.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,rr=i%2===0?r:r*.45;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?shape.lineTo(x,y):shape.moveTo(x,y);}shape.closePath();return new T.ExtrudeGeometry(shape,{depth:.07,bevelEnabled:true,bevelThickness:.025,bevelSize:.025,bevelSegments:2,steps:1});}
 function snapshot(i){
  const scene=new T.Scene();scene.background=new T.Color('#34322b');const camera=new T.PerspectiveCamera(38,640/480,.1,50);camera.position.set(2.75,5.8,5.7);camera.lookAt(0,.25,0);
  const mat=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.62,...o}),wood=mat('#634331'),dark=mat('#293e35'),ivory=mat('#dfce9e'),gold=mat('#b98a32',{metalness:.65,roughness:.27});
  const floorTex=R3.tex(640,640,(g,w,h)=>{g.fillStyle='#504139';g.fillRect(0,0,w,h);for(let k=0;k<150;k++){g.strokeStyle='rgba(220,165,110,'+(hash(k)*.08)+')';g.lineWidth=1+hash(k+7)*7;g.beginPath();for(let x=0;x<=w;x+=12)g.lineTo(x,hash(k+8)*h+5*Math.sin(x*.02+k));g.stroke();}});
  const floor=R3.box(15,.1,15,new T.MeshStandardMaterial({map:floorTex,roughness:.9}),0,-.08,0);scene.add(floor);
  const key=new T.DirectionalLight('#ffe2af',3.3);key.position.set(-4,9,6);scene.add(key,new T.HemisphereLight('#e4ddcd','#423629',1.35));const rim=new T.DirectionalLight('#a7d4e1',1.1);rim.position.set(3,4,-5);scene.add(rim);
  function addBox(p,w,h,d,m,x,y,z){const a=R3.rbox(w,h,d,.035,m,x,y,z);p.add(a);return a;}
  function star(p,x,y,z,r=.5){const s=R3.mesh(starGeo(r),gold,x,y,z);s.rotation.x=-Math.PI/2;p.add(s);return s;}
  const group=new T.Group();group.rotation.y=-.25;scene.add(group);
  if(i===0){
   addBox(group,2.75,.11,2.1,dark,0,.12,0);addBox(group,2.60,.43,1.98,ivory,.02,.375,0);addBox(group,2.75,.105,2.1,dark,0,.64,0);addBox(group,.18,.63,2.11,dark,-1.31,.35,0);star(group,.20,.70,-.18,.64);
   for(let j=0;j<10;j++)addBox(group,2.48,.008,.025,mat('#8d7958'),.04,.18+j*.038,1.001);
   // A brass bookmark ribbon outside the volume.
   addBox(group,.18,.035,.60,gold,.77,.34,1.17);
  }else if(i===1){
   const note=R3.tex(800,600,(g,w,h)=>{g.fillStyle='#e3d4ae';g.fillRect(0,0,w,h);g.strokeStyle='#8a734f';g.lineWidth=7;g.strokeRect(26,24,w-52,h-48);g.fillStyle='#5b4930';g.font='bold 45px Georgia';g.textAlign='center';g.fillText('A ESTRELA',400,104);g.font='36px Georgia';g.fillText('GUARDA O SEGREDO',400,157);g.lineWidth=12;g.strokeStyle='#9d7542';g.beginPath();g.moveTo(130,390);g.quadraticCurveTo(330,210,620,350);g.stroke();g.fillStyle='#895a39';g.beginPath();g.moveTo(620,350);g.lineTo(550,300);g.lineTo(555,394);g.closePath();g.fill();g.fillStyle='#70543d';g.font='bold 86px Georgia';g.fillText('✦',166,380);g.strokeStyle='#6c5033';g.lineWidth=7;g.strokeRect(600,310,105,80);for(let j=0;j<30;j++){g.fillStyle='rgba(75,50,25,.04)';g.beginPath();g.arc(hash(j)*w,hash(j+33)*h,3+hash(j+7)*18,0,7);g.fill();}});
   const m=R3.mesh(new T.PlaneGeometry(3.1,2.3),new T.MeshStandardMaterial({map:note,roughness:.95,side:T.DoubleSide}),0,.06,0);m.rotation.x=-Math.PI/2;group.add(m);
   addBox(group,.10,.10,2.3,wood,1.68,.08,0);
  }else{
   addBox(group,2.75,.16,2.02,wood,0,.12,0);addBox(group,2.75,.48,.16,wood,0,.37,-.95);addBox(group,2.75,.48,.16,wood,0,.37,.95);addBox(group,.16,.48,2,wood,-1.28,.37,0);addBox(group,.16,.48,2,wood,1.28,.37,0);addBox(group,2.34,.08,1.66,mat('#26362f'),0,.22,0);const lid=addBox(group,2.76,.15,2.04,wood,0,1.36,-1.02);lid.rotation.x=-Math.PI*.46;star(group,0,.30,.04,.72);
   addBox(group,.30,.20,.08,gold,0,.39,1.06);
  }
  renderer.render(scene,camera);renderer.getContext().finish();const c=RS.mk(640,480);c.getContext('2d').drawImage(renderer.domElement,0,0);return c;
 }
 function init(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(640,480,false);renderer.setPixelRatio(1);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.0;
  const captions=[['01  A MARCA','Estrela na capa'],['02  O BILHETE','Leva até a caixa'],['03  O ACHADO','A estrela estava aqui']];
  for(let i=0;i<3;i++){const src=snapshot(i),p=photo(src,434,326,{tone:.96,crop:[0,0,640,480]});S.push(paper(470,460,(g,w,h)=>{g.drawImage(p,18,20);type(g,captions[i][0],24,385,30,'#242019');hand(g,captions[i][1],25,428,27,'#613c27');},'#ded3b7'));}
  board=RS.mk(BW,BH);const g=board.getContext('2d');g.fillStyle='#735940';g.fillRect(0,0,BW,BH);const r=rng(34);for(let i=0;i<28000;i++){const v=r();g.fillStyle=v<.5?'rgba(35,22,12,'+(r()*.27)+')':'rgba(210,160,100,'+(r()*.25)+')';g.fillRect(r()*BW,r()*BH,2+r()*5,2+r()*4);}
  const notes=[[1040,255,180,102,.09,'#d4c68c','CASO 07'],[235,920,150,130,-.07,'#c9bc98','PISTA'],[1085,1575,180,130,.07,'#e4d4a9','ARQUIVO']];
  for(const [x,y,w,h,a,c,label] of notes){const n=paper(w,h,gg=>{type(gg,label,14,40,23,'#56402d');gg.fillStyle='rgba(74,43,20,.4)';for(let j=0;j<3;j++)gg.fillRect(16,55+j*14,w-32,4);},c);put(g,{u:9},n,x,y,a);}
 }
 const P=NZ_CASE_PLAN,rot=[-.045,.04,-.025],pins=P.nodes.map(([x,y],i)=>[x+Math.sin(-rot[i])*-460*.46,y-460*.46]);
 function draw(g,k){const q=P.at(k.t);st=q;g.fillStyle='#100e0a';g.fillRect(0,0,720,1280);g.save();g.translate(360,570);g.scale(q.z,q.z);g.translate(-q.cx,-q.cy);g.drawImage(board,0,0);
  string(g,[pins[0],[720,530],pins[1]],Math.min(1,q.thread*2),28);string(g,[pins[1],[745,1070],pins[2]],Math.max(0,q.thread*2-1),24);
  for(let i=0;i<3;i++)put(g,{u:q.t},S[i],P.nodes[i][0],P.nodes[i][1],rot[i],P.atTimes[i]);
  if(q.t>6.25){const c=P.nodes[2];marker(g,{u:q.t},6.25,circle(c[0],c[1]-60,162,113));}
  g.restore();
 }
 function grade(g,k){const x=360+Math.sin(k.t*.9)*23,y=570+Math.sin(k.t*.7)*10,l=g.createRadialGradient(x,y,160,x,y,720);l.addColorStop(0,'#fff4db');l.addColorStop(.55,'#d9cbb2');l.addColorStop(1,'#45565e');g.save();g.globalCompositeOperation='multiply';g.fillStyle=l;g.fillRect(0,0,720,1280);g.globalCompositeOperation='screen';g.fillStyle='rgba(16,40,46,.22)';g.fillRect(0,0,720,1280);for(let i=0;i<36;i++){const X=(hash(i)*720+k.t*8*(hash(i+2)-.3)+720)%720,Y=(hash(i+9)*900+k.t*9)%900;g.fillStyle='rgba(255,236,200,'+(.21*hash(i+4))+')';g.beginPath();g.arc(X,Y,1+hash(i+6)*2,0,7);g.fill();}g.restore();RS.grain(g,.10,k.t,{fps:24});RS.vignette(g,.36,'2,6,8');}
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init,after:grade,caption(g,k){const q=P.at(k.t),i=Math.min(2,Math.floor(q.t/3));g.fillStyle='rgba(18,15,11,.87)';g.fillRect(32,66,656,119);type(g,'O SEGREDO DA ESTRELA',360,119,33,'#f2ead6',{align:'center'});type(g,['PISTA 01 — O LIVRO','PISTA 02 — O BILHETE','PISTA 03 — O ACHADO'][i],360,158,25,'#ffad94',{align:'center'});g.fillStyle='rgba(17,13,9,.89)';g.fillRect(50,1132,620,75);type(g,q.reveal>.88?'CASO RESOLVIDO':'ARQUIVO DE FICÇÃO  /  07',360,1173,24,q.reveal>.88?'#ffc1a8':'#eedfc8',{align:'center'});g.fillStyle='rgba(230,210,180,.24)';g.fillRect(130,1191,460,3);g.fillStyle='#df6e58';g.fillRect(130,1191,460*q.t/9,3);}});
 window.nzState=()=>st;
})();