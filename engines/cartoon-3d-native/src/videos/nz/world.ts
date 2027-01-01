// Original NZ fixture on the native Animated Shorts World.update contract.
// Generic lighting block is adapted from upstream world.ts. No stock bridge/story/assets.
import * as THREE from 'three';
import {Pool,Actor} from './cast';
import {Pen,blobPts,headBlob,thickAngle} from './toon';
import {twoTone,TONE,CHAR,untone} from './shade';
import {LIGHTS,LOOK} from './lights';
import {NOINK} from './ink';
import {ctex,cobbleHD,grassHD,planksHD,rep} from './paint';
import {state,cameraAt,point,anchor,SU,TOTAL} from './story';
import type {Kit} from './build';
export const loadKit=async():Promise<Kit>=>({}); // original procedural props only
const V=(x:number,y:number,z:number)=>new THREE.Vector3(x,y,z);
const L=LIGHTS.day;
const m=(color:string,map?:THREE.Texture)=>twoTone(new THREE.MeshLambertMaterial({color,map:map??null}));
function draw(p:Pen,s:ReturnType<typeof state>){
 const x=s.center,y=s.bob,skin='#d4a378',coat='#269792',dark='#1b6868',ink='#241726';
 p.ol=7;
 for(const [h,k,f] of [[s.hipL,s.kneeL,s.footL],[s.hipR,s.kneeR,s.footR]]){
   p.line([h,k,f], '#42536b', 26);p.ell(f[0]+8,966,26,9,'#714432',4);
 }
 const left:[number,number]=[x-65,485+y];
 p.line([left,[x-110,560+y],[x-68,643+y]],dark,32);p.ell(x-68,643+y,17,17,skin,4);
 const torso:[[number,number],[number,number],[number,number],[number,number],[number,number],[number,number]]=[[x-66,463+y],[x+64,463+y],[x+87,624+y],[x+57,681+y],[x-61,681+y],[x-86,620+y]];
 p.gradFill(torso,coat,dark,-1.8);p.inkRing(torso,8,1.1,.2);
 p.poly([[x-54,483+y],[x-14,535+y],[x,496+y],[x+14,535+y],[x+54,483+y]],'#e4bd68',5);
 p.line([s.shoulder,s.elbow,s.hand],coat,32);p.ell(s.hand[0],s.hand[1],17,17,skin,5);
 const head=blobPts(x,358+y,headBlob(912,110,1));
 p.shadedFill(head,skin,'#bc8466',-1.8,110);p.inkRing(head,9,thickAngle(-1.8));
 p.poly([[x-102,307+y],[x-79,255+y],[x-15,241+y],[x+54,252+y],[x+96,302+y],[x+48,294+y],[x+19,276+y],[x-46,292+y]],'#48332a',8);
 p.ell(x-38,342+y,12,6,'#a06e51',0);p.ell(x+36,342+y,12,6,'#a06e51',0);
 const blink=Math.abs(s.t-2.7)<.09||Math.abs(s.t-7.15)<.09;
 if(blink){p.stroke([[x-49,357+y],[x-30,357+y]],6);p.stroke([[x+29,357+y],[x+48,357+y]],6);}
 else{p.ell(x-39,357+y,8,15,ink,0);p.ell(x+39,357+y,8,15,ink,0);}
 p.arc(x+5,391+y,31,s.t>6.5?18:9,6,174,6,ink);
}
export class World{
 root=new THREE.Group(); pool=new Pool(); actor:Actor; sun=new THREE.DirectionalLight(L.sunCol,L.sunI); hemi=new THREE.HemisphereLight(L.sky,L.ground,L.hemiI);
 wheel=new THREE.Group(); knob:THREE.Mesh; crank=new THREE.Group(); shadow:THREE.Mesh;
 constructor(_kit:Kit){
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material)=>{let o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;this.root.add(o);return o;};
 const ground=box(20,.16,22,0,-.08,-5,m('#bab19b',rep(cobbleHD(),8,8)));
 const grass=m('#73985a',rep(grassHD(),3,4));
 box(3.5,.12,11,-3.3,.02,-3,grass);box(3.5,.12,11,3.3,.02,-3,grass);
 const wood=m('#ae784a',planksHD()),roof=m('#bb5747'),wall=m('#ebc68f'),leaf=m('#4f855b'),trunk=m('#846044');
 for(let i=0;i<6;i++){
 const x=-7+i*2.7,z=-9+(i%2)*.4;
 box(2.3,3,2.1,x,1.5,z,wall);
 let r=new THREE.Mesh(new THREE.ConeGeometry(1.9,1.2,4),roof);r.rotation.y=Math.PI/4;r.position.set(x,3.55,z);r.castShadow=true;this.root.add(r);
 box(.55,1.3,.05,x,.65,z+1.08,wood);box(.4,.5,.05,x+.7,1.9,z+1.08,m('#5999ad'));
 }
 for(let i=0;i<7;i++){const x=i%2?-2.6:2.6,z=-1.6-i*1.15;box(.15,1.3,.15,x,.65,z,trunk);const tr=new THREE.Mesh(new THREE.IcosahedronGeometry(.65,2),leaf);tr.position.set(x,1.68,z);tr.castShadow=true;this.root.add(tr);}
 for(let i=0;i<22;i++){const side=i%2?-1:1,x=side*(1.7+(i%3)*.14),z=-.6-Math.floor(i/2)*.55;
 let blossom=new THREE.Mesh(new THREE.SphereGeometry(.08,10,8),m(['#e4826b','#e7bb53','#a287bb'][i%3]));blossom.position.set(x,.23,z);this.root.add(blossom);
 box(.028,.25,.028,x,.125,z,leaf);}
 const pivot=point([520,575]), metal=m('#6a836d'),base=m('#744b39');
 box(.30,.13,.34,pivot[0],.065,-.24,base);box(.10,pivot[1],.12,pivot[0],pivot[1]/2,-.24,wood);
 this.wheel.position.set(pivot[0],pivot[1],-.10);this.root.add(this.wheel);
 const rim=new THREE.Mesh(new THREE.TorusGeometry(.20,.017,8,48),metal);this.wheel.add(rim);rim.castShadow=true;
 for(let i=0;i<4;i++){const paddle=new THREE.Mesh(new THREE.BoxGeometry(.085,.16,.028),m(['#f0b34f','#c86e65','#57a3a0','#849acd'][i]));const a=i*Math.PI/2;paddle.position.set(.10*Math.cos(a),.10*Math.sin(a),0);paddle.rotation.z=a-Math.PI/2;this.wheel.add(paddle);}
 const shaft=new THREE.Mesh(new THREE.CylinderGeometry(.035,.035,.19,16),metal);shaft.rotation.x=Math.PI/2;shaft.position.set(pivot[0],pivot[1],-.12);this.root.add(shaft);
 this.crank.position.set(pivot[0],pivot[1],-.018);this.root.add(this.crank);
 const radial=new THREE.Mesh(new THREE.BoxGeometry(40*SU,.025,.025),metal);radial.position.x=20*SU;this.crank.add(radial);
 const pin=new THREE.Mesh(new THREE.CylinderGeometry(.014,.014,.13,12),metal);pin.rotation.x=Math.PI/2;pin.position.set(40*SU,0,-.045);this.crank.add(pin);
 this.knob=new THREE.Mesh(new THREE.SphereGeometry(.028,16,12),m('#dca663'));this.root.add(this.knob);
 this.actor=new Actor(this.root);this.actor.mesh.position.set(...anchor);this.actor.mesh.castShadow=true;this.actor.mesh.visible=true;
 // Native painted texture contact blob (alpha-free multiply; white background)
 const tex=ctex('nz-fixture-contact',128,128,g=>{const grad=g.createRadialGradient(64,64,5,64,64,60);grad.addColorStop(0,'#838383');grad.addColorStop(1,'#ffffff');g.fillStyle=grad;g.fillRect(0,0,128,128)});
 this.shadow=new THREE.Mesh(new THREE.PlaneGeometry(.75,.46),new THREE.MeshBasicMaterial({map:tex,blending:THREE.MultiplyBlending,transparent:true,depthWrite:false,toneMapped:false}));this.shadow.rotation.x=-Math.PI/2;this.shadow.position.set(anchor[0],.002,0);this.shadow.layers.set(NOINK);this.root.add(this.shadow);
 this.sun.position.set(3,6,5);this.sun.target.position.set(0,1,0);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);const sc=this.sun.shadow.camera;sc.left=-5;sc.right=5;sc.bottom=-5;sc.top=5;sc.near=.1;sc.far=20;sc.updateProjectionMatrix();this.sun.shadow.bias=L.bias;this.sun.shadow.normalBias=L.normalBias;
 this.root.add(this.sun,this.sun.target,this.hemi);
 }
 update(id:number,f:number,cam:THREE.PerspectiveCamera,scene:THREE.Scene){
 if(id!==1||f<0||f>=TOTAL)throw Error('frame outside original composition');
 const s=state(f),c=cameraAt(f);cam.position.set(...c.position);cam.up.set(0,1,0);cam.lookAt(...c.look);cam.fov=c.fov;cam.near=.2;cam.far=80;cam.updateProjectionMatrix();cam.updateMatrixWorld();cam.layers.enable(NOINK);
 TONE.uLitCol.value.set(...L.lit);TONE.uShadeCol.value.set(...L.shade);TONE.uShadeLift.value.set(...L.lift);
 TONE.uLambert.value=L.lambert;TONE.uSideK.value=L.sideK;TONE.uTerm.value=L.term;TONE.uBounce.value.set(...LOOK.day.bounce);TONE.uSat.value=LOOK.day.sat;
 CHAR.uCharTint.value.set(...L.charTint);CHAR.uCharShade.value=L.charShade;CHAR.uGrad.value=L.charGrad;CHAR.uBodyGrad.value=L.bodyGrad;CHAR.uSideTint.value.set(...L.sideTint);
 scene.background=untone('#8db7e3');scene.fog=new THREE.Fog(untone(L.hor),8,30);
 this.wheel.rotation.z=s.angle;this.crank.rotation.z=s.angle;
 this.knob.position.set(...point(s.knob));// knob center and palm center share the same z=0; radius .028 fits painted palm .0367m.
 // Hand-crank stem from wheel to knob, same parametric angular position (no decoupled animation).
 this.actor.r=this.pool.req('nz-original-frame-'+f,600,1000,1,p=>draw(p,s));this.pool.flush();this.actor.bind();
 return V(...c.look);
 }
}
