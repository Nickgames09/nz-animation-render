// Extensão da cena NZ do Roundfolk. Mantém renderer, person, act, faceAll, sombras, pós.
const troupe=Object.fromEntries(Object.entries(CAST).map(([name,ficha])=>{
  const actor=person(ficha); scene.add(actor);return [name,actor]
}));
const post=makePost(renderer,W,H);
scene.background=new THREE.Color('#281533');
function block(w,h,d,x,y,z,col){
  mesh(new THREE.BoxGeometry(w,h,d),toon(col),{parent:scene,pos:[x,y,z],outlineW:.009});
}
for(let i=-10;i<=10;i++)block(.235,.09,5,i*.24,-.046,0,i%2?'#994452':'#c26144');
for(let i=-12;i<=12;i++){
  const x=i*.18;
  mesh(new THREE.CylinderGeometry(.14,.14,4,12),toon(i%2?'#6a174d':'#972353'),
      {parent:scene,pos:[x,1.85,-1.42],outlineW:.008});
}
for(let i=0;i<19;i++){
  const x=-1.89+i*.21;
  const lamp=toon('#ffe98e',{emissive:'#ff9c39',emissiveIntensity:1.4});
  mesh(new THREE.SphereGeometry(.051,10,8),lamp,{parent:scene,pos:[x,1.8+.64*x*x,-1.18]});
}
for(const x of [-1.06,1.06]){
  block(.19,3.5,.2,x,1.74,-.94,'#f5b451');
  block(.33,.22,.32,x,.11,-.94,'#15375c');
}
const cue=t=>{
  let i=SHOTS.length-1;
  while(i>0 && t<SHOTS[i])i--;
  return {p:PLAN.planos[i],u:t-SHOTS[i],i}
};
function play(t){
  const {p,u}=cue(t);
  for(const actor of Object.values(troupe))actor.visible=false;
  for(const a of p.atores){
    const f=troupe[a.id], v=Math.max(0,u-(a.atraso||0));
    f.visible=p.camera.plano!=='solo'||Math.abs(a.x-p.camera.x)<.2;
    f.position.set(a.x,0,a.z||0);
    f.rotation.y=a.turn||0;
    const step=sstep(0,.19,v),jump=clamp((v-.14)/.52);
    act(f,{pose:v>0?a.pose:'stand',poseK:step,poseL:a.poseL,expr:v>0?a.expr:'neutral',
      look:a.look,tilt:(a.tilt||0)*step,lean:(a.lean||0)*step,
      nod:Math.sin(v*8)*.083,hop:(a.salto||0)*4*jump*(1-jump)},t);
  }
}
function shotCam(t){
  const {p,u}=cue(t),cam=p.camera;
  const k=sstep(0,p.frames/30,u),solo=cam.plano==='solo';
  const travel=cam.travel??.21;
  const z=cam.z+(cam.move==='out'?1:cam.move==='in'?-1:0)*k*travel;
  const x=cam.x+(cam.move==='left'?(cam.pan??.32)*(.5-k):0);
  return {pos:[x,cam.y??(solo?.96:.86),z],tgt:[cam.x,cam.target_y??(solo?.83:.72),cam.target_z??0],fov:40,focus:[cam.x,1,cam.target_z??0]}
}
function caption(t){
  const {p}=cue(t);
  const words=p.texto.toUpperCase().split(' '),c=octx;
  c.save();c.font='bold 72px sans-serif';c.textBaseline='middle';c.lineJoin='round';
  const width=c.measureText(words.join(' ')).width,scale=Math.min(1,820/width);
  if(scale*72<56)throw Error('Legenda longa');
  c.translate(W*.48,H*.77);c.scale(scale,scale);let x=-width/2;
  words.forEach((word,j)=>{
    c.strokeStyle='#25122f';c.lineWidth=11;c.strokeText(word,x,0);
    c.fillStyle=j===p.destaque?'#ffd642':'white';c.fillText(word,x,0);x+=c.measureText(word+' ').width;
  });c.restore()
}

// Optional candidate-only preflight after act, camera placement and faceAll.
// Bounds include the complete rig, not just its root or head.
function roundfolkBlocking(t){
  const {p,u}=cue(t),q=p.blocking;
  const rects=Object.fromEntries(Object.entries(troupe).filter(([,actor])=>actor.visible)
      .map(([name,actor])=>[name,projectedBounds(actor,camera)]));
  const result=checkFrame({t:u,rects,...q});
  return {t,shot:p.id,rects,...result};
}
