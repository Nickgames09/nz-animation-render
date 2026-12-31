// NZ · Simulação de rotina em casa: a muda esquecida (9s).
// Scene only; all rig, house, painted materials, shadow and camera helpers are native STYLE KIT.
sun.shadow.mapSize.set(2048,2048);
lawn();
floor(-2.45,2.05,-1.6,1.82,'#997a54','planks',[.55,.43]);
floor(-4.05,-2.45,-1.6,1.82,'#576c67','tile',[.4,.5]);
const NZ_back=wall([-2.45,-1.6],[2.05,-1.6],{paper:SPEC.wallpaper,holes:[[1.52,1.52,1.06,.8]]});
windowFrame(NZ_back,1.52,1.52,1.06,.8);
wall([-4.05,-1.6],[-2.45,-1.6],{paper:'cream'});
wall([2.05,-1.6],[2.05,1.82],{paper:SPEC.wallpaper,cut:[[0,2.35],[.60,2.35],[1.10,.18],[3.42,.18]]});
wall([-4.05,1.82],[-4.05,-1.6],{paper:'cream',cut:[[0,.16],[1.05,.16],[1.48,2.35],[3.42,2.35]]});
wall([2.05,1.82],[-4.05,1.82],{paper:'cream',cut:[[0,.14],[6.10,.14]],base:false});
roomLight(-.55,.15,3.8,4.5); roomLight(-3.1,-.1,2.8,3);
path(1.9,2.42,1.4,.8); hedge(-1.6,2.45,2.85); hedge(2.52,-.45,3.0,Math.PI/2);
plant(null,-1.91,0,-1.13,1.6); sofa(null,-3.35,-.46,Math.PI/2,'#a77c55');
rug(-.22,.52,1.62,1.17,'#7b6445','#e2b875','#3d6b67');
const NZ_shelf=group(null,1.46,0,-1.09);
const NZ_wood=matte({map:woodTex('#af7948')});
for(const y of [.26,.80,1.36]) box(NZ_shelf,.76,.065,.35,NZ_wood,0,y,0);
for(const x of [-.34,.34]) box(NZ_shelf,.06,1.4,.34,NZ_wood,x,.72,0);
for(let j=0;j<4;j++) rbox(NZ_shelf,.095,.27,.20,.009,matte({color:[0x7c3449,0x426b7e,0xb49a48,0x475843][j]}),-.22+j*.11,.98,0);
plant(NZ_shelf,0,1.4,0,.9);
picture(NZ_back,3.45,1.74,.62,.48,(g,w,h)=>{g.fillStyle='#e6c594';g.fillRect(0,0,w,h);g.fillStyle='#496d51';g.beginPath();g.ellipse(w*.5,h*.48,w*.23,h*.37,-.65,0,7);g.fill();g.strokeStyle='#ae7a48';g.lineWidth=5;g.beginPath();g.moveTo(w*.32,h*.82);g.lineTo(w*.68,h*.15);g.stroke();});
table(null,-.52,.06,'#b07645');

const NZ_potX=-.60,NZ_potZ=.05,NZ_soilY=.954,NZ_tableY=.765;
const NZ_pot=group(null,NZ_potX,NZ_tableY,NZ_potZ);
const NZ_terra=matte({color:0xa35c38});
cyl(NZ_pot,.165,.122,.18,NZ_terra,0,.09,0,{n:28});
cyl(NZ_pot,.179,.179,.04,matte({color:0xc47e4d}),0,.18,0,{n:28});
cyl(NZ_pot,.152,.152,.008,matte({color:0x503522}),0,.189,0,{n:24});
const NZ_plant=group(NZ_pot,0,.188,0);
const NZ_leafMat=matte({color:0x788841});
const NZ_stem=cyl(NZ_plant,.019,.027,.50,matte({color:0x52723b}),0,.25,0);
const NZ_leafs=[];
for(let i=0;i<5;i++){
 const side=i%2?1:-1,hinge=group(NZ_plant,0,0,0);
 const leaf=add(hinge,new THREE.SphereGeometry(1,16,9),NZ_leafMat,side*.10,.07,0);
 leaf.scale.set(.14,.05,.083); leaf.rotation.z=side*.48;
 NZ_leafs.push({hinge,side,k:.27+i*.145});
}
const NZ_can=group(null,-.09,1.095,.27);
const NZ_canMat=matte({color:0x2c7581}),NZ_canRim=gloss({color:0x91d3ca},35);
cyl(NZ_can,.13,.145,.24,NZ_canMat,0,-.21,0,{n:24});
cyl(NZ_can,.147,.147,.025,NZ_canRim,0,-.10,0,{n:24});
cyl(NZ_can,.075,.075,.022,matte({color:0x173d43}),0,-.08,0,{n:20});
const NZ_handle=new THREE.CatmullRomCurve3([[.11,-.15,0],[.11,-.045,0],[0,0,0],[-.115,-.025,0],[-.13,-.13,0]].map(a=>new THREE.Vector3(...a)));
add(NZ_can,new THREE.TubeGeometry(NZ_handle,24,.016,9,false),NZ_canRim);
const NZ_spoutPath=new THREE.CatmullRomCurve3([[-.10,-.24,0],[-.24,-.18,0],[-.38,-.105,0],[-.44,-.12,0]].map(a=>new THREE.Vector3(...a)));
add(NZ_can,new THREE.TubeGeometry(NZ_spoutPath,20,.024,9,false),NZ_canMat);
const NZ_spoutTip=group(NZ_can,-.44,-.12,0);
add(NZ_spoutTip,new THREE.SphereGeometry(.044,12,8),NZ_canRim);
const NZ_waterMat=new THREE.MeshStandardMaterial({color:0x80dcea,roughness:.28,metalness:.1,transparent:true,opacity:.88});
const NZ_drops=Array.from({length:11},()=>add(scene,new THREE.SphereGeometry(.017,10,7),NZ_waterMat,0,0,0,{cast:false,recv:false}));

const NZ_sim=makeSim({shirt:SPEC.shirt,trim:'#e3c68a',jeans:'#405b68',skin:'#d29b76',hair:'#3c2928',shoes:'#e4e4d4'});
const NZ_bind=Object.values(NZ_sim.B).map(b=>({b,p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}));
const NZ_footShadow=blob(scene,.73,.58,0,0,.58,.016);
const NZ_rest=[-.09,1.095,.27],NZ_yaw=-1.35;
const NZ_from=[.72,0,.10],NZ_to=[.30,0,.10];
const NZ_wpos=(p,l)=>[p[0]+Math.cos(NZ_yaw)*l[0]+Math.sin(NZ_yaw)*l[2],l[1],p[2]-Math.sin(NZ_yaw)*l[0]+Math.cos(NZ_yaw)*l[2]];
const NZ_worldFoot=(side,t)=>{
 const local=[side*.1,0,.025],a=NZ_wpos(NZ_from,local),b=NZ_wpos(NZ_to,local);
 const k=side>0?smooth(.04,.57,t):smooth(.56,1.12,t);
 return [lerp(a[0],b[0],k),.10*Math.sin(Math.PI*k),lerp(a[2],b[2],k)];
};
const NZ_desiredGrip=t=>track(t,[[0,NZ_rest],[2.25,NZ_rest],[2.88,[-.055,1.31,.25]],[3.55,[-.13,1.42,.17]],[4.70,[-.12,1.44,.165]],[5.2,[-.06,1.31,.23]],[5.90,NZ_rest],[9,NZ_rest]]);
const NZ_tilt=t=>track(t,[[0,0],[3.25,0],[3.73,.55],[4.65,.58],[5.20,0],[9,0]]);
const NZ_task=el('glass nz-task','<div class="nz-label">NZ · ROTINA</div><strong class="nz-title"></strong><div class="nz-progress"><i></i></div><b class="nz-count"></b>');
const NZ_panel=needPanel(SPEC.needs);
const NZ_xp=el('nz-xp','+25 XP');
// Canvas2D composite: native WebGL canvas stays unchanged; HUD values come from the
// same native needPanel state. Avoid subpixel compositor rasterization of CSS borders.
const NZ_output=document.createElement('canvas');NZ_output.width=W;NZ_output.height=H;
const NZ_hud=NZ_output.getContext('2d',{alpha:false,willReadFrequently:true});
function NZ_round(x,y,w,h,r,fill,stroke=null,lw=1){
 const g=NZ_hud;g.beginPath();g.roundRect(x,y,w,h,r);g.fillStyle=fill;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=lw;g.stroke();}
}
function NZ_grad(y,h,stops){const g=NZ_hud.createLinearGradient(0,y,0,y+h);stops.forEach(([p,c])=>g.addColorStop(p,c));return g;}
function NZ_text(t,x,y,size,weight,color,align='left'){
 const g=NZ_hud;g.font=weight+' '+size+'px Arial, sans-serif';g.textAlign=align;g.textBaseline='alphabetic';g.fillStyle=color;g.fillText(t,x,y);
}
function NZ_glass(x,y,w,h,r){
 NZ_round(x+3,y+7,w,h,r,'#17313b99');
 NZ_round(x,y,w,h,r,NZ_grad(y,h,[[0,'#34616b'],[.48,'#1d414e'],[.51,'#183339'],[1,'#275765']]),'#b9d3c7',4);
}
function NZ_compose(t,title,progress,needs,hp){
 const g=NZ_hud;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.clearRect(0,0,W,H);g.drawImage(renderer.domElement,0,0,W,H);
 NZ_glass(75,268,930,166,26);
 NZ_text('NZ · ROTINA',107,307,26,700,'#eccb86');
 NZ_text(title,107,365,54,700,'#f8f5e8');
 const barX=107,barY=396,barW=658,barH=19;
 NZ_round(barX,barY,barW,barH,10,'#122e38','#adc5b6',2);
 if(progress>0)NZ_round(barX+2,barY+2,Math.max(1,(barW-4)*progress),barH-4,7,NZ_grad(barY,barH,[[0,'#e4e886'],[1,'#5ab56f']]));
 NZ_text(Math.round(progress*100)+'%'+(t>=6.3?' · +25 XP':''),974,412,29,700,'#ffe49a','right');
 NZ_glass(75,1381,930,143,26);
 for(let i=0;i<4;i++){
   const x=104+(i%2)*447,y=1407+Math.floor(i/2)*52,v=needs[i],bx=x+140,by=y+6,bw=279,bh=26;
   NZ_text(SPEC.needs[i],x,y+29,31,700,'#ffffff');
   NZ_round(bx,by,bw,bh,13,NZ_grad(by,bh,[[0,'#0b2450'],[1,'#17438a']]),'#cfe7ff',2);
   const hue=clamp(v*150-12,2,118),on=v<.2?.72+.28*Math.sin(t*16+i):1;
   const fw=clamp(v,.07,1)*(bw-4);
   NZ_round(bx+2,by+2,fw,bh-4,11,NZ_grad(by,bh,[[0,'hsl('+hue+',92%,'+(58*on)+'%)'],[1,'hsl('+hue+',90%,'+(38*on)+'%)']]));
   if(fw>10)NZ_round(bx+5,by+4,fw-6,5,3,'#ffffff88');
 }
 if(t>6.25&&t<8.90){
   const x=clamp(hp[0]-85,110,860),y=clamp(hp[1]-102-22*smooth(6.25,8.9,t),425,1030),scale=.88+.12*pop(t-6.25,.35);
   g.save();g.translate(x,y);g.scale(scale,scale);NZ_round(0,5,188,68,25,'#214438');NZ_round(0,0,188,68,25,'#2a604c','#d9eab3',3);NZ_text('+25 XP',94,50,46,900,'#fff6af','center');g.restore();
 }
}
function NZ_pixelHash(pixels){let h=2166136261;for(let i=0;i<pixels.length;i++)h=Math.imul(h^pixels[i],16777619);return(h>>>0).toString(16);}
window.nzOutput=(quality=.93)=>NZ_output.toDataURL('image/jpeg',quality);

let NZ_q={};
function renderAt(t) {
 const approach=smooth(0,1.15,t),walk=1-smooth(.95,1.18,t);
 const pos=[lerp(NZ_from[0],NZ_to[0],approach),0,lerp(NZ_from[2],NZ_to[2],approach)];
 const reach=smooth(1.35,2.20,t)*(1-smooth(5.88,6.62,t)),hold=smooth(2.20,2.44,t)*(1-smooth(5.67,5.94,t));
 const pour=smooth(3.50,3.80,t)*(1-smooth(4.66,5.04,t)),grow=smooth(4.30,6.30,t);
 const cheer=smooth(6.08,6.72,t)*(1-smooth(7.22,8.38,t));
 const bend=.11*reach+.07*pour, breath=.015*Math.sin(t*3.4);
 if(window.__NZ_RESET!==false){for(const {b,p,q,s} of NZ_bind){b.position.copy(p);b.quaternion.copy(q);b.scale.copy(s);}NZ_sim.root.updateMatrixWorld(true);}
 NZ_sim.place(pos,NZ_yaw);
 const desired=NZ_desiredGrip(t),wrist=NZ_sim.local([desired[0],desired[1]+.045,desired[2]]);
 const idle=[.25,.84+.028*Math.sin(t*4.6)*walk,.06];
 const handL=idle.map((v,i)=>lerp(v,wrist[i],reach));
 const handR=[-.25-.12*cheer,.84+.48*cheer+.055*Math.sin(t*5.4)*walk,.06+.22*cheer];
 const P={...STAND,pos,yaw:NZ_yaw,drop:.045*walk+.025*reach+.01*cheer,
   sway:[-.025*reach,.025*Math.sin(t*5.8)*walk],hips:[.025*reach,0,.025*Math.sin(t*5.8)*walk],
   spine:[bend+breath,-.035*pour,-.022*cheer],chest:[.05*reach,.04*cheer,.03*cheer],neck:[.025*reach,0,0],
   head:[.13*reach-.09*cheer,-.13*cheer,.07*Math.sin(t*2.6)],
   handL,handR,elbowL:[.72,-.35,-.72],elbowR:[-.76,-.12,-.35],curlL:.25+.68*reach,curlR:.48-.26*cheer,bendL:0,
   footL:NZ_sim.local(NZ_worldFoot(1,t)),footR:NZ_sim.local(NZ_worldFoot(-1,t))};
 NZ_sim.pose(P);NZ_sim.face(t>6.3?'calm':t>1.1?'curious':'calm');
 NZ_footShadow.position.set(pos[0],.016,pos[2]);
 const palm=NZ_sim.B.handL.localToWorld(new THREE.Vector3(0,-.042,0));
 NZ_can.position.set(...desired);NZ_can.position.lerp(palm,hold);NZ_can.rotation.set(0,0,NZ_tilt(t));NZ_can.updateMatrixWorld(true);
 const tip=NZ_spoutTip.getWorldPosition(new THREE.Vector3()),soil=new THREE.Vector3(NZ_potX,NZ_soilY,NZ_potZ);
 for(let i=0;i<NZ_drops.length;i++){
  const d=NZ_drops[i],q=((t-3.69)*4+i/NZ_drops.length)%1;
  d.visible=pour>.18&&q>=0&&t>=3.69&&t<=4.96&&tip.y>soil.y+.02;
  if(d.visible){d.position.copy(tip).lerp(soil,q);d.position.y=lerp(tip.y,soil.y,q*q);d.scale.set(.75,1.45,.75);}else if(window.__NZ_RESET!==false){d.position.set(0,0,0);d.scale.setScalar(1);}
 }
 const height=.17+.33*grow;
 NZ_stem.scale.y=height/.5;NZ_stem.position.y=height/2;
 NZ_leafMat.color.set(0x8d8c48).lerp(new THREE.Color(0x4a8e49),grow);
 for(let i=0;i<NZ_leafs.length;i++){const l=NZ_leafs[i];l.hinge.position.y=height*l.k;l.hinge.scale.setScalar(.36+.64*grow);l.hinge.rotation.z=lerp(-l.side*.64,l.side*.16,grow)+.08*Math.sin(t*3+i);}
 const progress=smooth(3.72,5.04,t);
 gameCam({target:track(t,[[0,[-.38,.91,.03]],[1.45,[-.26,.99,.10]],[3.65,[-.23,1.06,.10]],[5.10,[-.24,1.04,.10]],[6.60,[-.28,1.02,.10]],[9,[-.32,1.00,.10]]]),
   az:track(t,[[0,-15],[3.65,-25],[6.6,-19],[9,-14]]),pitch:track(t,[[0,43],[2.3,33],[5.2,30],[9,35]]),zoom:track(t,[[0,292],[1.45,365],[3.65,428],[5.5,430],[7.1,400],[9,388]])});
 if(window.__NZ_RESET!==false)renderer.clear(true,true,true);
 renderer.render(scene,camera);renderer.getContext().finish();
 const title=t<1.35?'Muda esquecida':t<2.6?'Pegar o regador':t<5.05?'Regar a muda':t<6.3?'Nova folha':'Horta concluída';
 NZ_task.querySelector('.nz-title').textContent=title;NZ_task.querySelector('.nz-progress i').style.width=Math.round(progress*100)+'%';
 NZ_task.querySelector('.nz-count').textContent=Math.round(progress*100)+'%'+(t>=6.3?' · +25 XP':'');
 const needs=[.68+.24*grow,.80-.13*progress,.15+.81*grow,.44+.48*grow];needs.forEach((v,i)=>NZ_panel.set(i,v,t));
 const hp=onScreen(NZ_sim.top(.10)),pp=onScreen(soil),cp=onScreen(NZ_can.position);
 show(NZ_xp,t>6.25&&t<8.90);NZ_xp.style.left=clamp(hp[0]-85,110,860)+'px';NZ_xp.style.top=clamp(hp[1]-102-22*smooth(6.25,8.9,t),425,1030)+'px';
 NZ_xp.style.transform='scale('+(.88+.12*pop(t-6.25,.35))+')';
 NZ_compose(t,title,progress,needs,hp);
 NZ_q={t,hold,handGap:palm.distanceTo(NZ_can.position),desiredGap:palm.distanceTo(new THREE.Vector3(...desired)),head:hp,pot:pp,can:cp,feet:[P.footL[1],P.footR[1]],progress,pour,tipY:tip.y,soilY:soil.y};
}
window.seek=renderAt;
window.nzState=()=>NZ_q;
// Diagnostic snapshot immediately after native render, before compositor presentation.
window.nzSnapshot=()=>{const round=v=>Math.round(v*1e7)/1e7,mat=m=>m.elements.map(round);const gl=renderer.getContext(),pixels=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);const outputHash=NZ_pixelHash(NZ_hud.getImageData(0,0,W,H).data);return {pixelHash:NZ_pixelHash(pixels),outputHash,state:{q:NZ_q,bones:Object.fromEntries(Object.entries(NZ_sim.B).map(([n,b])=>[n,mat(b.matrixWorld)])),can:mat(NZ_can.matrixWorld),camera:mat(camera.matrixWorld),drops:NZ_drops.filter(d=>d.visible).map(d=>d.position.toArray().map(round)),ui:[NZ_task.textContent,NZ_panel.p.textContent,NZ_xp.style.visibility,NZ_xp.style.transform]}};};
window.addEventListener('hf-seek',e=>renderAt(e.detail.time));
renderAt(0);
