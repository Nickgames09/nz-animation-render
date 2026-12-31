// NZ original scene: Express delivery on illuminated freight islands.
// The native /roblox STYLE KIT above is retained. No copied game level or artwork.
import {STOPS as DATA,HEIGHT,CENTERS,WIDTH,DEPTH,referenceAt,SUPPORT} from './timeline.mjs';
const stage=makeStage({sky:'#b8dcf2',sunFrom:[-11,22,15],sun:1.65,hemi:1.4,ground:'#e5d6ba',shadow:[-25,25,38,-32],env:.35,glow:.44}), {scene,camera}=stage;
const STOPS=DATA.map(s=>({...s,y:()=>s.top}));
const hero=makeKid({skin:'#f3bb83',shirt:'#21a7cf',hoodie:true,pants:'#385073',shoes:'#23374b',sole:'#fff5d7',hair:['curly','#352638'],badge:['bolt','#f6cf50'],pack:'#ffc14d',string:'#ffffff'});
scene.add(hero.root);
const gold='#f6bd54',teal='#2eaeaf',blue='#7598bb',navy='#375778',white='#fff8e8';
const crate=(x,y,z,w,h,d,c)=>{
 const g=group(scene,x,y,z);
 add(g,block(w,h,d,{r:.18}),c);
 for(const s of [-1,1]){add(g,block(w*.82,.12,d+.04),white,0,s*h*.32,0); add(g,block(.13,h*.84,d+.05),white,s*w*.35,0,0);}
 return g;
};
// Spacious bright freight hall, soft colored storage bins and simple roof framing.
add(scene,block(28,.85,45,{r:.18}),'#98d4d9',0,-2.7,0);
add(scene,block(26,14,.64,{r:.12}),'#f4ecda',0,4.8,-20);
for(let k=0;k<7;k++){
 let z=-17+k*5.9;
 for(const side of [-1,1]){
  add(scene,block(.65,12,.65,{r:.12}),blue,side*10.7,3.4,z);
  add(scene,block(.38,.24,5.4),navy,side*10.7,7.65,z+2.7);
  add(scene,block(.25,3.2,4.7,{r:.18}),'#d5ecf4',side*10.9,5.2,z+2.7);
  crate(side*(8.2+.3*Math.sin(k)), -.75,z+.3,2.5,2.2,2.6,[gold,teal,'#f4a987',blue][(k+(side>0?1:0))%4]);
  if(k%2===0)crate(side*8.2,1.05,z+.3,2.0,1.4,1.9,side>0?white:gold);
 }
}
// beams and lights high above action, never crossing the face
for(const z of [-13,-3,7,17]){
 add(scene,block(20,.38,.42),navy,0,10.5,z);
 add(scene,block(9,.24,1.1,{r:.1}),glowing('#fff4d6',1.25),0,10.28,z);
}
for(const side of [-1,1]){add(scene,block(.15,.09,36,{r:.03}),white,side*6.3,-2.22,0);}
// Reusable soft-edged islands: pastel plastic platform and lit perimeter.
const stepColors=[blue,teal,'#7f83cc',gold];
for(let i=0;i<4;i++){
 const [x,z]=CENTERS[i],h=DATA[i].top;
 add(scene,block(WIDTH,1.0,DEPTH,{r:.22}),navy,x,h-.55,z);
 add(scene,block(WIDTH-.16,.16,DEPTH-.16,{r:.08}),stepColors[i],x,h-.08,z);
 add(scene,block(1.25,h+2.2,1.25,{r:.2}),blue,x,(h-2.2)/2-.5,z);
 for(const s of [-1,1]){
   add(scene,block(WIDTH-.5,.065,.12,{r:.025}),glowing(i===3?'#ffda62':'#d5ffff',1.2),x,h+.015,z+s*(DEPTH*.5-.25));
   add(scene,block(.12,.065,DEPTH-.5,{r:.025}),glowing(i===3?'#ffda62':'#d5ffff',1.2),x+s*(WIDTH*.5-.25),h+.015,z);
 }
 // Broad chevrons are hand-made in geometry, no logos or copied game textures.
 for(const k of [-.55,.55])add(scene,block(.22,.04,1.15,{r:.01}),white,x+k,h+.04,z-.1,0,k<0?-38:38,0);
}
const ringG=group(scene,.95,2.255,12.05);
const mat= new THREE.MeshBasicMaterial({color:'#ffd66b'});
const ring=add(ringG,new THREE.TorusGeometry(1.36,.085,10,60),mat,0,.06,0,90);
const beacon=group(scene,3.1,2.22,13.5);
add(beacon,block(.85,2.4,.85,{r:.17}),navy,0,1.18,0);
add(beacon,block(1.15,.42,1.05,{r:.17}),gold,0,2.45,0);
const lampMat=new THREE.MeshBasicMaterial({color:'#ffc55b'});
const lamp=add(beacon,ball(.45),lampMat,0,2.92,0);
const light=new THREE.PointLight('#70ffcf',0,6,2);light.position.set(3.1,5,13.5);scene.add(light);
const puffs=makePuffs(scene,DATA.slice(1).map(s=>[s.a[0],s.top+.12,s.a[1],s.t0,.65,7]));
const caps=[
 caption('VAI!',{t0:.25,t1:2.20,size:130,y:1410,hit:1.16}),
 caption('MAIS UM',{t0:2.55,t1:4.10,size:119,y:1410,hit:1.16}),
 caption('ÚLTIMO!',{t0:4.48,t1:6.10,size:120,y:1410,hit:1.16}),
 caption('ENTREGUE!',{t0:6.9,size:125,y:1410,hit:1.18})
];
const svgHUD=document.getElementById('words'),HUD=document.createElementNS('http://www.w3.org/2000/svg','text');
HUD.setAttribute('x','540');HUD.setAttribute('y','298');HUD.style.fontSize='54px';HUD.style.strokeWidth='10px';HUD.style.letterSpacing='1px';svgHUD.append(HUD);
const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])/D;
const footBox=new THREE.Box3();
function poseAt(t){
 const p=hopPath(t,STOPS,HEIGHT);
 const ref=referenceAt(t);
 if(Math.hypot(p.x-ref.x,p.y-ref.y,p.z-ref.z)>1e-5||p.air!==ref.air)throw Error('native timeline disagrees with verified route');
 const s=DATA[p.i],n=DATA[p.i+1];let q,yaw=angle(s.a,s.b);
 if(p.air){
  yaw=angle(s.b,n.a);
  q=p.i===2?POSES.leap(p.k):POSES.hop(p.k,p.i%2?1:-1);
  q=mix({...POSES.crouch(),air:true},q,smooth(0,.19,p.k));
  q=mix(q,{...POSES.land(),air:true},smooth(.78,1,p.k));
  q={...q,air:true,sq:1+.055*Math.sin(p.k*Math.PI),face:p.i===2&&p.k>.3?'happy':'go'};
 } else if(p.i<3){
  q=POSES.run(p.a*17.8+p.i*1.7);
  if(p.i>0){q=mix(POSES.land(),q,smooth(0,.22,p.a));yaw=lerp(angle(DATA[p.i-1].b,s.a),yaw,smooth(0,.24,p.a));}
  q=mix(q,POSES.crouch(),smooth(.27,0,p.left));
  yaw=lerp(yaw,angle(s.b,n.a),smooth(.46,0,p.left));
 }else{
  const walk=mix(POSES.land(),POSES.run(p.a*17.2),smooth(0,.23,p.a));
  q=mix(walk,POSES.stand(t),smooth(.5,.83,p.a));
  q=mix(q,{...POSES.cheer(t),face:'happy'},smooth(.86,1.21,p.a));
  yaw=lerp(angle(DATA[2].b,s.a),36,smooth(.15,1,p.a));
 }
 pose(hero,{...q,x:p.x,y:p.y,z:p.z,yaw});
 // Native pose already stabilizes lowest foot on y. Measure the actual rendered sole
 // after arm/leg and squash transforms and correct the tiny procedural offset.
 hero.root.updateMatrixWorld(true);
 const loL=footBox.setFromObject(hero.kneeL).min.y,loR=footBox.setFromObject(hero.kneeR).min.y;
 hero.root.position.y+=p.y-Math.min(loL,loR);
 hero.root.updateMatrixWorld(true);
 const foot=Math.min(footBox.setFromObject(hero.kneeL).min.y,footBox.setFromObject(hero.kneeR).min.y);
 if(Math.abs(foot-p.y)>.015)throw Error('sole contact drift');
 if(!p.air&&!SUPPORT(p.x,p.z,p.i))throw Error('unsupported contact');
 return {...p,foot,yaw};
}
function renderAt(t){
 t=clamp(t,0,DUR-1/30);
 const p=poseAt(t),done=smooth(6.85,7.25,t);puffs(t);
 ringG.scale.setScalar(1+.045*Math.sin(t*6)*done);
 mat.color.set('#ffd66b').lerp(new THREE.Color('#5fffbd'),done);
 lampMat.color.set('#ffc55b').lerp(new THREE.Color('#75ffd1').multiplyScalar(1.3),done);
 light.intensity=2.8*done;lamp.scale.setScalar(1+.08*done*Math.sin(t*5));
 // One continuous moving shot; eased camera trajectory and slight follow-through
 // on landing. Keep the hero large while showing the next landing island.
 const c=track(t,[[0,[6.1,4.85,8.9]],[1.7,[6.6,5.25,9.4]],[3.2,[4.4,5.35,10.3]],[4.8,[5.6,5.1,9.3]],[6.3,[6.25,4.7,8.5]],[7.5,[5.25,4.1,7.55]],[9,[5.15,4.1,7.55]]]);
 const sh=.055*(wobble(t-2.25,34,6)+wobble(t-4.12,34,6)+wobble(t-6.1,34,6));
 camera.position.set(p.x+c[0],p.y+c[1]+sh,p.z+c[2]);
 camera.lookAt(p.x+.25,p.y+2.7,p.z+.5);camera.updateMatrixWorld();
 stage.render();caps.forEach(f=>f(t));HUD.textContent=t>=6.85?'CHECKPOINT   +30 XP':'ROTA '+p.i+'/3';
 const head=new THREE.Vector3();hero.head.getWorldPosition(head);const clip=head.project(camera);
 return {t,air:p.air,platform:p.i,foot:p.foot,y:p.y,head:[clip.x,clip.y]};
}
window.seek=renderAt;
window.addEventListener('hf-seek',(e)=>renderAt(e.detail.time));
renderAt(window.__hfThreeTime||0);
