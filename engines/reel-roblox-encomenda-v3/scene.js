const {lerp,clamp,seg,hash,rng,TAU}=RS;let T,renderer,scene,camera,env=null,M={},A,B,box,shadows=[],glow;
const INK='#15121c',S=NZRob.S;
// NATIVE_ROB_HELPERS
const ease=u=>{u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);};
function v(x,y,z){return new T.Vector3(x,y,z)}
function rigid(geo,mat){const m=new T.Mesh(geo,mat);m.castShadow=false;m.receiveShadow=false;scene.add(m);return m;}
function limb(width,l1,l2,mat1,mat2,special){
 const a=rb(width,l1,width,.06,mat1),b=rb(width*.92,l2,width*.92,.06,mat2);const joint=R3.mesh(new T.SphereGeometry(width*.47,12,8),mat1);scene.add(a,b,joint);return {a,b,joint,end:special,l1,l2};}
function placeSegment(m,a,b){m.position.copy(a).add(b).multiplyScalar(.5);m.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());}
function solve(l,a,b,dir){
 const d=b.clone().sub(a),dist=d.length(),axis=d.clone().normalize();if(dist>l.l1+l.l2-.005||dist<Math.abs(l.l1-l.l2)+.005)throw Error('IK reach '+dist);
 const along=(l.l1*l.l1-l.l2*l.l2+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,l.l1*l.l1-along*along)),bend=dir.clone().addScaledVector(axis,-dir.dot(axis)).normalize(),mid=a.clone().addScaledVector(axis,along).addScaledVector(bend,h);
 placeSegment(l.a,a,mid);placeSegment(l.b,mid,b);l.joint.position.copy(mid);l.end.position.copy(b);const angle=Math.acos((l.l1*l.l1+l.l2*l.l2-dist*dist)/(2*l.l1*l.l2))*180/Math.PI;return {dist,mid,angle};
}
function model(options){
 const m=avatar(options);m.legL.remove(...m.legL.children);m.legR.remove(...m.legR.children);m.armL.remove(...m.armL.children);m.armR.remove(...m.armR.children);
 m.g.scale.setScalar(S);scene.add(m.g);
 const l=[],arms=[];for(let i=0;i<2;i++){
  const shoe=rb(.38,.24,.49,.055,pl('#25354d'));scene.add(shoe);l.push(limb(.37,.49,.49,pl(options.pants),pl(options.pants),shoe));
  const palm=rb(.18,.20,.19,.06,pl(options.skin));scene.add(palm);arms.push(limb(.30,.54,.52,pl(options.shirt),pl(options.skin),palm));
 }
 const st=R3.tex(64,64,g=>{const grad=g.createRadialGradient(32,32,4,32,32,31);grad.addColorStop(0,'rgba(24,40,56,0.45)');grad.addColorStop(.55,'rgba(24,40,56,0.20)');grad.addColorStop(1,'rgba(24,40,56,0)');g.fillStyle=grad;g.fillRect(0,0,64,64);});
 const shade=R3.mesh(new T.PlaneGeometry(1.8,1.26),new T.MeshBasicMaterial({map:st,transparent:true,opacity:.75,depthWrite:false}),0,.012,0);shade.rotation.x=-Math.PI/2;scene.add(shade);
 const footShadows=[];for(let j=0;j<2;j++){const sh=R3.mesh(new T.PlaneGeometry(.60,.76),new T.MeshBasicMaterial({map:st,transparent:true,opacity:.9,depthWrite:false}),0,.014,0);sh.rotation.x=-Math.PI/2;scene.add(sh);footShadows.push(sh);}
 return {m,l,arms,shade,footShadows};
}
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);camera=new T.PerspectiveCamera(42,720/1280,.1,90);scene=new T.Scene();scene.fog=new T.Fog('#91b9cd',28,55);
 const key=new T.DirectionalLight('#ffdfb8',3.25);key.position.set(-7,10,9);scene.add(key,new T.HemisphereLight('#a8daff','#65556e',1.5));
 const floor=R3.mesh(new T.PlaneGeometry(100,100),pl('#a5b6c3',.8));floor.rotation.x=-Math.PI/2;scene.add(floor);
 for(let i=-7;i<=7;i++)for(let j=-5;j<=3;j++){const c=(i+j)%2?'#aab9c6':'#b6c4cc';scene.add(R3.box(1.94,.016,1.94,pl(c,.8),i*2,-.007,j*2));}
 for(let i=-10;i<=10;i++)scene.add(R3.box(.024,.004,12,pl('#8da2b3',.9),i*1.2,.003,-.2));
 for(let j=-5;j<=4;j++)scene.add(R3.box(26,.004,.024,pl('#8da2b3',.9),0,.003,j*1.2));
 scene.add(R3.box(24,.04,.20,pl('#d4d9d9',.85),0,.016,3.65),R3.box(24,.015,2.6,pl('#788b99',.85),0,.008,5.0));
 // Original parcel shop facade + sidewalk; no logos/game HUD.
 scene.add(rb(16,7,.5,.08,pl('#d4e2df'),0,3.5,-4.8),rb(16,.38,.95,.08,pl('#efad67'),0,5.7,-4.6),rb(16,.22,.9,.08,pl('#205968'),0,4.95,-4.5));
 for(const x of [-4.6,4.6]){scene.add(rb(3.5,3.15,.13,.1,pl('#263d53'),x,2.7,-4.45),rb(3.2,2.86,.14,.08,pl('#6eb6cf'),x,2.7,-4.34),rb(.1,2.85,.16,.025,pl('#d4e2df'),x,2.7,-4.25),rb(3.20,.1,.16,.025,pl('#d4e2df'),x,2.7,-4.25));}
 scene.add(rb(3.2,4.3,.14,.12,pl('#446a7c'),0,2.24,-4.46),rb(2.9,3.93,.15,.12,pl('#86c5cf'),0,2.22,-4.34),rb(.15,.5,.18,.05,pl('#e0e8de'),.98,1.8,-4.22));
 for(const x of [-6,6]){scene.add(rb(1.05,.72,1.05,.12,pl('#d27a61'),x,.36,-2.7),R3.cyl(.09,.14,1,12,pl('#937057'),x,1.12,-2.7),R3.mesh(new T.IcosahedronGeometry(.79,1),pl('#4c9584'),x,1.85,-2.7));}
 A=model({skin:'#c28460',shirt:'#d75444',pants:'#304a65',hair:'#533b32',trim:'#ffca73',cap:true});
 B=model({skin:'#e8c298',shirt:'#387f86',pants:'#41516c',hair:'#a45d39',trim:'#74e0cf',cap:false});
 box=new T.Group();box.add(rb(.66,.54,.60,.055,pl('#c99a61',.72)),rb(.12,.552,.61,.018,pl('#f7e1b3',.65)),rb(.34,.012,.28,.018,pl('#f8f9ef',.85),.13,.279,.14));scene.add(box);
}
function world(a,x,y,z){const c=Math.cos(a.yaw),s=Math.sin(a.yaw);return v(a.x+x*c+z*s,a.y+y,a.z-x*s+z*c)}
function poseOne(o,a,q,isA){
 const {m,l,arms}=o;m.g.position.set(a.x,a.y,a.z);m.g.rotation.y=a.yaw;m.root.position.y=0;m.torso.rotation.z=.01*Math.sin(q.t*4.1)*(isA&&q.t<3.2?1:0);m.head.rotation.y=(isA?-.55:.42)+Math.sin(q.t*2)*.065;
 const nod=ease((q.t-7.15)/.25)*(1-ease((q.t-8.85)/.16));m.head.rotation.x=(isA?.16:.11)*nod*Math.sin((q.t-7.15)*8.0);
 const faceName=q.t>6.2?'joy':(q.t>3.3&&q.t<5.4?'look':((Math.floor(q.t*60)%143>137)?'blink':'smile'));m.set(faceName);
 const facts={feet:[],armDistances:[],hand:null,arms:[],legs:[],knees:[]},gripIdx=isA?1:0;
 for(let j=0;j<2;j++){
  const side=j===0?-1:1,hip=world(a,side*.52*S,2.05*S,0),f=a.feet[j],ankle=v(f.x,f.y+.10,f.z),forward=v(Math.sin(a.yaw),0,Math.cos(a.yaw));
  const leg=solve(l[j],hip,ankle,forward);l[j].end.position.y=f.y;l[j].end.rotation.y=a.yaw;
  o.footShadows[j].position.set(f.x,.014,f.z);o.footShadows[j].material.opacity=(1-(f.y-.12)/.20)*.9;
  facts.feet.push([l[j].end.position.x,l[j].end.position.y,l[j].end.position.z]);facts.legs.push(leg.dist);facts.knees.push(leg.angle);
  const p=NZRob.armPlan(q,isA,j),sh=v(...p.shoulder),end=v(...p.end),arm=solve(arms[j],sh,end,v(...p.bend));arms[j].end.rotation.y=q.box.rot*p.blend;facts.armDistances.push(arm.dist);
  facts.arms.push({start:sh.toArray(),mid:arm.mid.toArray(),end:arms[j].end.position.toArray(),target:p.target,contact:p.contact});
  if(j===gripIdx)facts.hand=end.toArray();
 }
 o.shade.position.x=a.x;o.shade.position.z=a.z;o.shade.scale.set(1,1,1);return facts;
}
function pose(t){const q=NZRob.state(t);box.position.set(q.box.x,q.box.y,q.box.z);box.rotation.y=q.box.rot;const a=poseOne(A,q.a,q,true),b=poseOne(B,q.b,q,false);
 camera.position.set(q.camX,q.camY,q.camZ);camera.lookAt(q.targetX,q.targetY,0);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return {q,a,b};}
function project(x,y,z){const p=v(x,y,z).project(camera);return [(p.x*.5+.5)*720,(-p.y*.5+.5)*1280];}
function bounds(xlo,xhi,ylo,yhi,zlo,zhi){const p=[];for(const x of [xlo,xhi])for(const y of [ylo,yhi])for(const z of [zlo,zhi])p.push(project(x,y,z));return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
function QA(t){const {q,a,b}=pose(t),o=q.box,c=Math.cos(o.rot),s=Math.sin(o.rot),pts=[];
 for(const x of [-.34,.34])for(const y of [-.28,.28])for(const z of [-.31,.31])pts.push(project(o.x+x*c+z*s,o.y+y,o.z-x*s+z*c));
 const boxBB=[Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),Math.max(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[1]))];
 const aBB=bounds(q.a.x-.9,q.a.x+.9,0,3.3+q.a.y,q.a.z-.86,q.a.z+.86),bBB=bounds(q.b.x-.9,q.b.x+.9,0,3.3+q.b.y,q.b.z-.86,q.b.z+.86),armBoxes=[];
 const arms=[...a.arms,...b.arms];for(const arm of arms)for(const p of [arm.start,arm.mid,arm.end])armBoxes.push(bounds(p[0]-.16,p[0]+.16,p[1]-.16,p[1]+.16,p[2]-.16,p[2]+.16));
 const gripGaps=arms.filter(p=>p.contact).map(p=>Math.hypot(...p.end.map((v,j)=>v-p.target[j]))),bodyClear=Math.min(NZRob.boxBodyClear(q.a,o),NZRob.boxBodyClear(q.b,o)),armClear=Math.min(...arms.map(p=>NZRob.forearmClearance(p.start,p.mid,p.end,o)));
 const ag=q.a.grip?gripGaps[0]:null,bg=q.b.grip?Math.hypot(...b.arms[0].end.map((v,j)=>v-b.arms[0].target[j])):null,cradleGap=q.b.cradle?Math.hypot(...b.arms[1].end.map((v,j)=>v-b.arms[1].target[j])):null;
 return {q,a,b,ag,bg,cradleGap,gripGaps,bodyClear,armClear,boxBB,aBB,bBB,armBoxes,camera:camera.matrixWorld.elements.slice(),landmarks:[project(...a.arms[0].end),project(o.x,o.y,o.z),project(...b.arms[1].end)]};}
function draw(g,k){pose(k.t);renderer.render(scene,camera);g.fillStyle=RS.vgrad(g,[[0,'#8db2ce'],[1,'#d9e6e4']],0,1280);g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
}
globalThis.NZ_ROB={qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,caption:{font:'"Segoe UI",sans-serif',size:48,y:1090,color:'#fff4dc',hi:'#ffe657',weight:800,stroke:'#17283c',sw:10,maxw:660}});
