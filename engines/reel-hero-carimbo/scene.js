// NZ original desk press. Museum-object style primitives from the pinned native pack.
let renderer,scene,camera,plinth,pressFrame,head,shaft,tray,seal,env,T,M={};
const diagnostic={finish:false,double:false,noGrain:false};
const {lerp}=RS;
const INK='#2a2723',RED='#b5382a',F='"Helvetica Neue","Segoe UI",Arial,sans-serif',SER='Georgia,"Times New Roman",serif';
// NATIVE_MATERIAL_CALL
function init(){
 T=THREE;
 renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 scene=new T.Scene();camera=new T.PerspectiveCamera(37,720/1280,.1,100);
 env=R3.env(renderer,(g,a,b)=>{g.fillStyle=RS.vgrad(g,[[0,'#fff'],[.5,'#e6e0d5'],[1,'#b9b0a1']],0,b);g.fillRect(0,0,a,b);g.fillStyle='#fff';g.fillRect(a*.08,b*.1,a*.16,b*.45);g.fillStyle='#6d665c';g.fillRect(a*.36,b*.15,a*.05,b*.6);});
 R3.sun(scene,{color:'#fff4e2',power:2.5,pos:[-11,17,13],size:7,map:512,soft:5});
 scene.add(new T.HemisphereLight('#fff','#d9cdb9',1.25));
 const fl=R3.mesh(new T.PlaneGeometry(50,50),new T.ShadowMaterial({opacity:.20}));fl.rotation.x=-Math.PI/2;fl.castShadow=false;scene.add(fl);
 plinth=new T.Group();plinth.add(R3.cyl(2.76,2.80,.30,64,std('#f7f4ee'),0,.15,0),R3.cyl(2.80,2.80,.045,64,brass(),0,.063,0));scene.add(plinth);
 pressFrame=new T.Group();
 for(const x of [-1.16,1.16]){
  pressFrame.add(R3.cyl(.12,.14,3.08,24,brass(),x,1.84,-.77),R3.cyl(.28,.31,.13,32,std('#f3efe7'),x,.365,-.77));
 }
 pressFrame.add(R3.rbox(2.86,.38,1.49,.12,std('#f3efe7'),0,3.46,-.40),R3.rbox(2.64,.08,1.30,.035,brass(),0,3.63,-.40));
 scene.add(pressFrame);
 head=new T.Group();
 // Ink pad lower face starts at local Y=0. All geometry is generic display model.
 head.add(R3.cyl(.76,.76,.13,48,std('#7f3029',{roughness:.65,clearcoat:0}),0,.065,0),
          R3.cyl(.80,.77,.08,48,brass(),0,.17,0),
          R3.cyl(.66,.78,.20,48,std(RED),0,.31,0),
          R3.cyl(.49,.66,.69,48,std('#f3efe7'),0,.75,0),
          R3.cyl(.28,.47,.12,40,brass(),0,1.125,0));
 scene.add(head);
 shaft=R3.cyl(.14,.14,1,24,brass());scene.add(shaft);
 tray=new T.Group();tray.add(R3.rbox(2.30,.05,1.95,.022,std('#d6ccbc',{roughness:.80,clearcoat:0}),0,.325,0),R3.box(2.14,.035,1.76,std('#fffdf5',{roughness:.82,clearcoat:0}),0,.3675,0));
 const tex=R3.tex(256,256,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle=RED;g.fillStyle=RED;g.lineWidth=12;g.beginPath();g.arc(128,128,104,0,Math.PI*2);g.stroke();g.lineWidth=7;g.beginPath();g.moveTo(92,181);g.quadraticCurveTo(120,116,165,70);g.stroke();g.beginPath();g.moveTo(131,128);g.bezierCurveTo(89,58,168,41,179,55);g.bezierCurveTo(183,103,173,128,131,128);g.fill();g.beginPath();g.moveTo(114,149);g.bezierCurveTo(60,132,66,82,85,76);g.bezierCurveTo(118,92,136,105,114,149);g.fill();});
 seal=R3.mesh(new T.PlaneGeometry(1.22,1.22),new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false}),0,.386,0);seal.rotation.x=-Math.PI/2;seal.castShadow=false;seal.receiveShadow=false;tray.add(seal);scene.add(tray);
}
function pose(t){
 const s=NZStamp.state(t);
 head.position.y=s.height;const top=s.height+1.185,len=3.27-top;
 if(len<0)throw Error('shaft inverted');
 shaft.scale.y=len;shaft.position.set(0,top+len/2,0);
 tray.position.z=s.slide;seal.visible=s.mark;
 camera.position.set(Math.sin(s.angle)*s.radius,s.camY,Math.cos(s.angle)*s.radius);camera.lookAt(0,s.targetY,.12);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return s;
}
function project(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function bounds(o){
 const b=new T.Box3().setFromObject(o),p=[];
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])p.push(project(x,y,z));
 return [Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];
}
function groundBounds(){const p=[];for(const y of [0,.30])for(let i=0;i<64;i++){const a=i*Math.PI*2/64;p.push(project(Math.sin(a)*2.8,y,Math.cos(a)*2.8));}return [Math.min(...p.map(q=>q[0])),Math.min(...p.map(q=>q[1])),Math.max(...p.map(q=>q[0])),Math.max(...p.map(q=>q[1]))];}
function QA(t){const s=pose(t),b=[groundBounds(),...([pressFrame,head,tray].map(bounds))];return {...s,bounds:b,gap:s.height-.385,shaftLength:shaft.scale.y,markVisible:seal.visible};}
function draw(g,k){
 const t=Math.min(8-1e-5,Math.max(0,k.t)),s=pose(t);renderer.render(scene,camera);
 if(diagnostic.double)renderer.render(scene,camera);
 if(diagnostic.finish)renderer.getContext().finish();
 const l=g.createRadialGradient(330,470,60,360,620,900);l.addColorStop(0,'#fbf9f4');l.addColorStop(.6,'#ece6da');l.addColorStop(1,'#d6cdbd');g.fillStyle=l;g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
 RS.text(g,'OBJETO EM FOCO',360,155,{font:F,size:23,weight:600,color:INK,ls:4,align:'center'});
 if(t<2.32)call(g,project(0,s.height+1.08,0),500,278,'CABO','cerâmica',RS.seg(t,.20,.84));
 else if(t<5.55)call(g,project(.75,s.height+.08,0),512,710,'PRESSÃO','contato',RS.seg(t,2.35,3.05));
 else call(g,project(.25,.386,s.slide),488,850,'MARCA','tinta no papel',RS.seg(t,5.72,6.35));
}
globalThis.NZ_HERO_STAMP={state:NZStamp.state,qa:QA,diagnostic,probe:()=>({canvas:renderer.domElement,matrices:[camera,head,shaft,tray].map(o=>o.matrixWorld.elements.slice()),sealVisible:seal.visible})};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,
 after:(g,k)=>{if(!diagnostic.noGrain)RS.grain(g,.06,k.t)},caption:{font:SER,size:46,weight:400,y:1090,color:INK,hi:RED,shadow:null,stroke:'rgba(240,235,226,.92)',sw:14,maxw:600}});
