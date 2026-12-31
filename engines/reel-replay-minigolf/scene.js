const {lerp,clamp,seg,hash,TAU}=RS,MONO='"Cascadia Mono",Consolas,"Courier New",monospace',CY='#35e0ff',RED='#ff4a4a';
let T,renderer,scene,camera,ball,ghosts=[],markers=[],shadow,target;
const {state,R,H,CUP}=NZReplay;
// NATIVE_REPLAY_HELPERS
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.7,flatShading:true,...opts});
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);
 scene=new T.Scene();scene.fog=new T.Fog('#102439',22,44);camera=new T.PerspectiveCamera(40,720/1280,.08,70);
 const light=new T.DirectionalLight('#e7f5ff',3);light.position.set(-8,12,10);scene.add(light,new T.HemisphereLight('#b4e4ff','#10243b',1.45));
 const ground=R3.mesh(new T.PlaneGeometry(100,100),mat('#11273a'));ground.rotation.x=-Math.PI/2;ground.position.y=-.76;scene.add(ground);
 const grid=new T.GridHelper(100,90,'#31546a','#244659');grid.position.y=-.745;scene.add(grid);
 // A real hole cut from the turf plane, not a dark decal.
 const turf=new T.Shape();turf.moveTo(-2.25,-7.5);turf.lineTo(2.25,-7.5);turf.lineTo(2.25,7.5);turf.lineTo(-2.25,7.5);turf.closePath();
 const hole=new T.Path();hole.absarc(0,-CUP,.68,0,TAU,true);turf.holes.push(hole);
 const surface=R3.mesh(new T.ShapeGeometry(turf,48),mat('#326f64',{side:T.DoubleSide}));surface.rotation.x=-Math.PI/2;scene.add(surface);
 const well=R3.cyl(.68,.68,H,48,mat('#0a1728',{side:T.BackSide}),0,-H/2,CUP);well.geometry=new T.CylinderGeometry(.68,.68,H,48,1,true);scene.add(well);scene.add(R3.cyl(.68,.68,.04,48,mat('#19324a'),0,-H-.02,CUP));
 for(const side of [-1,1]){
  scene.add(R3.box(.32,.72,15.4,mat('#203e50'),side*2.41,-.40,0),R3.box(.32,.09,15.4,mat('#a3c4d3'),side*2.41,.005,0));
  for(let z=-6.5;z<=6.5;z+=1)scene.add(R3.box(.32,.012,.04,mat('#407877'),side*1.65,.008,z));
 }
 for(const z of [-7.65,7.65])scene.add(R3.box(5.14,.72,.32,mat('#203e50'),0,-.4,z));
 target=R3.mesh(new T.TorusGeometry(.75,.034,8,72),new T.MeshBasicMaterial({color:RED}),0,.018,CUP);target.rotation.x=-Math.PI/2;scene.add(target);
 const pathMat=new T.MeshBasicMaterial({color:CY,transparent:true,opacity:.6});for(let i=0;i<32;i++){const z=6-i*.34;const m=R3.cyl(.035,.035,.012,10,pathMat,0,.025,z);markers.push(m);scene.add(m);}
 ball=new T.Group();ball.add(R3.mesh(new T.SphereGeometry(R,32,24),mat('#f8fcfa')));
 for(const axis of [0,1]){const stripe=R3.mesh(new T.TorusGeometry(R-.008,.013,6,72),mat('#ffb650'));if(axis===1)stripe.rotation.y=Math.PI/2;ball.add(stripe);}
 const badge=R3.mesh(new T.SphereGeometry(.075,12,8),mat('#ffb650'),0,R-.021,0);ball.add(badge);scene.add(ball);
 const shadows=new T.CircleGeometry(R*.84,32);shadow=R3.mesh(shadows,new T.MeshBasicMaterial({color:'#142b35',transparent:true,opacity:.55,depthWrite:false}),0,.013,6);shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 const geometry=new T.SphereGeometry(R,10,8);
 for(let i=0;i<10;i++){const g=wire([[geometry,0]],CY);ghosts.push(g);scene.add(g);}
}
function pose(t){const q=state(t);ball.position.set(0,q.y,q.z);ball.rotation.x=-q.roll;shadow.position.z=q.z;shadow.visible=q.y>R-1e-8&&Math.abs(q.z-CUP)>.7;
 for(let j=0;j<ghosts.length;j++){const g=ghosts[j],p=q.ghosts[j];if(p){g.position.set(0,R,p.z);fade(g,.52);}else fade(g,0);}
 markers.forEach(m=>{m.visible=m.position.z>q.z+.15&&Math.abs(m.position.z-CUP)>.85;});
 camera.position.set(q.camX,q.camY,q.camZ);camera.lookAt(0,.05,q.targetZ);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return q;
}
function project(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function QA(t){const q=pose(t),p=[];for(const x of [-R,R])for(const y of [q.y-R,q.y+R])for(const z of [q.z-R,q.z+R])p.push(project(x,y,z));const b=[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];return {...q,box:b,cupFit:q.y<R-1e-8?.68-Math.abs(q.z-CUP)-R:null,minGhostGap:q.ghosts.length?Math.min(...q.ghosts.map(g=>Math.abs(g.z-q.z)-2*R)):9};}
function tx(g,s,x,y,size=20,c='#b2d0df',al='left',wt=600){g.font=wt+' '+size+'px '+MONO;g.textAlign=al;g.fillStyle=c;g.fillText(s,x,y);}
function draw(g,k){const q=pose(k.t);renderer.render(scene,camera);g.fillStyle=RS.vgrad(g,[[0,'#0a1d30'],[1,'#152f44']],0,1280);g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
 g.fillStyle='rgba(7,22,38,.93)';g.fillRect(24,36,672,190);g.strokeStyle='#31586b';g.strokeRect(24,36,672,190);tx(g,'RECONSTRUÇÃO • MINI-GOLFE',44,74,25,CY);tx(g,'REPLAY ILUSTRATIVO',44,114,23,'#d4e4e9');tx(g,'T+'+q.t.toFixed(2)+'s',44,168,34,'#ffffff');tx(g,q.done?'NO COPO':'EM MOVIMENTO',674,168,24,q.done?'#ff937e':CY,'right');g.fillStyle='#31586b';g.fillRect(44,193,632,6);g.fillStyle=CY;g.fillRect(44,193,632*q.t/9,6);
 g.fillStyle='rgba(7,22,38,.92)';g.fillRect(24,972,672,70);tx(g,'● BOLA    ◇ POSIÇÕES ANTERIORES',44,1015,21,'#cae9f2');
}
globalThis.NZ_REPLAY={state,qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,caption:{font:'"Segoe UI",sans-serif',size:46,y:1084,color:'#e1f4fc',hi:'#35e0ff',weight:800,stroke:'#0b2435',sw:9,maxw:660}});
