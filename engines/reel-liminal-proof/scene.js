/* NZ original adaptation of native Reel liminal-horror: no original demo plot or media. */
(() => {
 const {lerp,clamp,hash}=RS,T=THREE,F='"Arial Narrow", Arial, sans-serif',CW=6.4,CH=5.2;
   const wallpaper = () => R3.tex(256, 512, (g, W, H) => { g.fillStyle = '#cdb857'; g.fillRect(0, 0, W, H); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? 'rgba(120,95,20,.14)' : 'rgba(255,240,160,.13)'; g.fillRect(i * 32, 0, 32, H); } g.strokeStyle = 'rgba(110,85,20,.32)'; g.lineWidth = 2; for (let y = 0; y < H; y += 32) for (let x = 16; x < W; x += 32) { g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x + 7, y + 16); g.lineTo(x, y + 26); g.lineTo(x - 7, y + 16); g.closePath(); g.stroke(); } for (let i = 0; i < 26; i++) { g.fillStyle = `rgba(90,66,16,${hash(i) * 0.1})`; g.beginPath(); g.ellipse(hash(i + 2) * W, hash(i + 5) * H, 8 + hash(i + 7) * 30, 14 + hash(i + 9) * 60, 0, 0, 7); g.fill(); } g.fillStyle = '#b7a24a'; g.fillRect(0, H - 34, W, 34); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, H - 36, W, 3); });
  const carpet = () => R3.tex(256, 256, (g, W, H) => { g.fillStyle = '#7d6233'; g.fillRect(0, 0, W, H); for (let i = 0; i < 9000; i++) { const v = hash(i); g.fillStyle = v > 0.5 ? `rgba(170,140,80,${hash(i + 3) * 0.3})` : `rgba(40,28,8,${hash(i + 3) * 0.35})`; g.fillRect(hash(i + 5) * W, hash(i + 9) * H, 2, 3); } for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(40,26,6,${0.06 + hash(i + 70) * 0.1})`; g.beginPath(); g.ellipse(hash(i + 71) * W, hash(i + 72) * H, 22 + hash(i) * 30, 14 + hash(i + 1) * 20, i, 0, 7); g.fill(); } });
  const ceil = () => R3.tex(256, 256, (g, W, H) => { g.fillStyle = '#cfc9ab'; g.fillRect(0, 0, W, H); for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(90,84,60,${hash(i) * 0.4})`; g.fillRect(hash(i + 1) * W, hash(i + 2) * H, 2, 2); } g.strokeStyle = '#97906f'; g.lineWidth = 6; g.strokeRect(0, 0, W, H); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke(); });
  const rep = (t, a, b) => { const c = t.clone(); c.wrapS = c.wrapT = T.RepeatWrapping; c.repeat.set(a, b); c.needsUpdate = true; return new T.MeshLambertMaterial({ map: c, side: T.DoubleSide }); };

 let renderer,scene,camera,amb,lamps=[],door,newDoor,blank,washer,signMesh,signC,signTex,readback,st;
 const mats={};
 const std=(c,o={})=>new T.MeshLambertMaterial({color:c,side:T.DoubleSide,...o});
 const basic=(c,o={})=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide,...o});
 const add=(p,...o)=>p.add(...o);
 function box(p,w,h,d,m,x,y,z){const b=R3.box(w,h,d,m,x,y,z);p.add(b);return b;}
 function plane(p,w,h,m,x,y,z,rx=0,ry=0){const a=R3.mesh(new T.PlaneGeometry(w,h),m,x,y,z);a.rotation.set(rx,ry,0);p.add(a);return a;}
 function cylinder(p,r,h,m,x,y,z,rot=Math.PI/2){const a=R3.cyl(r,r,h,40,m,x,y,z);a.rotation.x=rot;p.add(a);return a;}
 function textTex(text,w=512,h=160){const c=RS.mk(w,h);drawText(c,text);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return[c,t];}
 function drawText(c,s){const g=c.getContext('2d'),W=c.width,H=c.height;g.fillStyle='#0f4a2a';g.fillRect(0,0,W,H);g.strokeStyle='#e9fff0';g.lineWidth=6;g.strokeRect(8,8,W-16,H-16);g.fillStyle='#e9fff0';g.textAlign='center';g.textBaseline='middle';let z=Math.min(H*.61,112);g.font='700 '+z+'px '+F;z=Math.min(z,(W-48)/g.measureText(s).width*z);g.font='700 '+z+'px '+F;g.fillText(s,W/2,H/2+3);}
 function signage(p,txt,w,h,x,y,z,ry=0){const [c,t]=textTex(txt);const m=basic('#ffffff',{map:t,fog:true});const a=plane(p,w,h,m,x,y,z,0,ry);return{a,c,t};}
 function machine(x,z,rot,number){
  const gr=new T.Group();gr.position.set(x,0,z);gr.rotation.y=rot;scene.add(gr);
  const casing=std('#d2d2bf'),edge=std('#73786a'),black=std('#242823'),inner=std('#4c574f'),glass=std('#78918b',{transparent:true,opacity:.28,depthWrite:false});
  box(gr,1.63,1.85,1.2,casing,0,.925,0);box(gr,1.48,.32,.045,edge,0,1.64,.614);
  box(gr,1.45,.14,.04,black,0,.10,.616);
  const a=cylinder(gr,.64,.1,edge,0,.96,.65),dark=cylinder(gr,.55,.04,black,0,.96,.716);
  const drum=new T.Group();drum.position.set(0,.96,.747);gr.add(drum);
  cylinder(drum,.47,.04,inner,0,0,0);for(let j=0;j<9;j++){const a=j/9*Math.PI*2;const m=box(drum,.16,.10,.06,edge,Math.cos(a)*.36,Math.sin(a)*.36,.04);m.rotation.z=a;}
  cylinder(gr,.50,.016,glass,0,.96,.819);box(gr,.13,.28,.09,edge,.56,.99,.808);
  const sn=signage(gr,number,.71,.25,-.30,1.64,.65);box(gr,.24,.15,.06,black,.49,1.64,.659);
  return {gr,drum,sign:sn};
 }
 function build(){
  renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setSize(720,1280,false);renderer.setPixelRatio(1);
  scene=new T.Scene();scene.background=new T.Color('#b9a860');scene.fog=new T.Fog('#b9a860',11,44);
  camera=new T.PerspectiveCamera(52,720/1280,.08,80);
  amb=new T.HemisphereLight('#fff8d4','#a98f4c',2.15);scene.add(amb);
  const X={wall:wallpaper(),carpet:carpet(),ceil:ceil()},L=34,mid=-4;
  plane(scene,CW,L,rep(X.carpet,3,16),0,0,mid,-Math.PI/2);
  plane(scene,CW,L,rep(X.ceil,4,L/1.6),0,CH,mid,Math.PI/2);
  for(const s of [-1,1]){plane(scene,L,CH,rep(X.wall,L/3,1),s*CW/2,CH/2,mid,0,Math.PI/2);
  box(scene,.11,.32,L,std('#796943'),s*(CW/2-.06),.16,mid);}
  plane(scene,CW,CH,rep(X.wall,3,1),0,CH/2,-21,0,0);
  plane(scene,CW,CH,rep(X.wall,3,1),0,CH/2,13.02,0,Math.PI);
  for(let j=0;j<8;j++){const z=10-j*4.2;const m=plane(scene,2.5,1.15,basic('#fffbe2',{fog:true}),0,CH-.025,z,Math.PI/2);lamps.push(m);}
  for(let i=0;i<5;i++){
    const z=5.0-i*3.85;const a=machine(-2.44,z,Math.PI/2,String(i+2).padStart(2,'0'));
    if(i===1)washer=a;
    if(i>=1)machine(2.44,z,-Math.PI/2,String(i+7).padStart(2,'0'));
  }
  signage(scene,'LAVANDERIA',2.8,.64,0,3.95,-6.6);
  signage(scene,'SAÍDA',1.65,.42,0,3.9,12.89,Math.PI);
  // The end wall deliberately changes only after the cut. An opening is impossible in the story.
  newDoor=new T.Group();newDoor.position.set(0,0,12.86);newDoor.rotation.y=Math.PI;scene.add(newDoor);
  box(newDoor,2.12,3.3,.16,std('#6a6242'),0,1.65,0);
  box(newDoor,1.78,2.91,.17,basic('#111e1b'),0,1.5,.12);
  box(newDoor,.06,2.75,.1,basic('#85bb8b'),-.84,1.50,.22);
  box(newDoor,1.65,.06,.08,basic('#85bb8b'),0,2.86,.22);
  signage(newDoor,'00',1.0,.48,0,2.41,.24);
  signage(newDoor,'ENTRADA',1.52,.42,0,3.57,.16);
  newDoor.visible=false;
 }
 function draw(g,k){
  const q=NZ_LIMINAL_PLAN.at(k.t);st=q;camera.fov=q.i===1?58:52;camera.updateProjectionMatrix();camera.position.set(...q.position);camera.lookAt(...q.target);camera.updateMatrixWorld();
  amb.intensity=2.15*q.light;amb.color.set(q.i===2?'#f2f8cd':'#fff8d4');
  lamps.forEach((m,i)=>m.material.color.set(i===2&&q.light<.8?'#867f5e':'#fffbe2'));
  washer.drum.rotation.z=q.drum;
  drawText(washer.sign.c,q.number);washer.sign.t.needsUpdate=true;
  newDoor.visible=q.door;
  renderer.render(scene,camera);renderer.getContext().finish();g.drawImage(renderer.domElement,0,0,720,1280);
 }
 const after=(g,k)=>{const c=g.canvas,L=RS.layer('lim');L.filter='saturate(.86) contrast(1.06)';L.drawImage(c,0,0,720,1280);g.drawImage(L.canvas,0,0);g.fillStyle='rgba(120,110,30,.08)';g.fillRect(0,0,720,1280);RS.bloom(g,.25,18,{bright:.8,contrast:1.6});RS.grain(g,.24,k.t,{fps:15,scale:1.4});RS.vignette(g,.4,'30,24,4');};
 RS.cues=()=>[]; // explicit muted proof: no cue/music synthesis
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init:build,after,caption(g,k){
  if(!NZ_LIMINAL_PLAN.at(k.t).title)return;g.fillStyle='rgba(18,28,21,.76)';g.fillRect(112,1035,496,72);g.font='700 37px '+F;g.fillStyle='#fbf6dc';g.textAlign='center';g.fillText('A MÁQUINA ZERO',360,1083);
 }});
 window.nzState=()=>st;
})();