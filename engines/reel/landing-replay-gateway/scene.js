let T,renderer,scene,camera,drum,body,ground,ghosts=[],markers=[];const CY='#35e0ff',RED='#ff4a4a';
// PINNED_REPLAY_HELPERS
const {state,path,R,WIDTH,INTERVAL}=NZReplay,key=RS.story.replay.perfil;
const mat=(color,opts={})=>new T.MeshStandardMaterial({color,roughness:.7,flatShading:true,...opts});
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);
 scene=new T.Scene();scene.fog=new T.Fog('#102439',22,44);camera=new T.PerspectiveCamera(40,720/1280,.08,70);
 const light=new T.DirectionalLight('#e7f5ff',3);light.position.set(-8,12,10);scene.add(light,new T.HemisphereLight('#b4e4ff','#10243b',1.45));
 ground=R3.mesh(new T.PlaneGeometry(40,13),mat('#244659'));ground.rotation.x=-Math.PI/2;scene.add(ground);
 const grid=new T.GridHelper(40,40,'#5b8aa8','#31546a');grid.position.y=.008;scene.add(grid);
 // Neutral measuring strip and fixed path markers; no historical scenery.
 for(const z of [-.93,.93]){const rail=R3.mesh(new T.PlaneGeometry(26,.035),new T.MeshBasicMaterial({color:'#a3c4d3'}));rail.rotation.x=-Math.PI/2;rail.position.set(0,.012,z);scene.add(rail);}
 for(let i=0;i<52;i++){const x=-13+i*.5,m=R3.cyl(.045,.045,.012,12,new T.MeshBasicMaterial({color:CY}),x,.018,0);markers.push(m);scene.add(m);}
 const finish=R3.mesh(new T.TorusGeometry(.72,.035,12,64),new T.MeshBasicMaterial({color:RED}));finish.rotation.x=-Math.PI/2;finish.position.set(path(key,9),.025,0);scene.add(finish);
 drum=new T.Group();const geometry=new T.CylinderGeometry(R,R,WIDTH,64);geometry.rotateX(Math.PI/2);
 body=R3.mesh(geometry,mat('#dfe7ee'));drum.add(body);
 const orange=mat('#ffa53c'),dark=mat('#3a4a5a');
 for(const side of [-1,1]){
  const rim=R3.mesh(new T.TorusGeometry(R-.018,.012,6,64),orange,0,0,side*(WIDTH/2+.009));drum.add(rim);
  for(let k=0;k<3;k++){const a=k*2*Math.PI/3,spoke=R3.box(.10,.29,.014,orange,Math.sin(a)*.155,Math.cos(a)*.155,side*(WIDTH/2+.018));spoke.rotation.z=-a;drum.add(spoke);}
  const hub=R3.cyl(.075,.075,.018,24,dark,0,0,side*(WIDTH/2+.026));hub.rotation.x=Math.PI/2;drum.add(hub);
 }
 scene.add(drum);
 for(let i=0;i<6;i++){const g=wire([[geometry,0]],CY);ghosts.push(g);scene.add(g);}
}
function pose(t){const q=state(key,t);drum.position.set(q.x,q.y,0);drum.rotation.z=q.roll;
 for(let j=0;j<ghosts.length;j++){const g=ghosts[j],p=q.ghosts[j];if(p){g.position.set(p.x,R,0);g.rotation.z=-(p.x-path(key,0))/R;fade(g,.52);}else fade(g,0);}
 markers.forEach(m=>{m.visible=m.position.x<q.x-.18&&m.position.x>q.x-5.8;});
 camera.position.fromArray(q.camera);camera.lookAt(...q.target);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return q;}
function project(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function QA(t){const q=pose(t),p=[];
 for(const x of [-R,R])for(const y of [-R,R])for(const z of [-WIDTH/2-.04,WIDTH/2+.04])p.push(project(q.x+x,q.y+y,z));
 const b=[Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];
 const xyz=body.geometry.attributes.position,v=new T.Vector3();let minY=Infinity;for(let j=0;j<xyz.count;j++){v.fromBufferAttribute(xyz,j).applyMatrix4(body.matrixWorld);minY=Math.min(minY,v.y);}
 const center=project(q.x,q.y,0),probe=project(q.x+.15,q.y+.13,WIDTH/2),px=Math.round(probe[0]),py=Math.round(probe[1]),rc=new T.Raycaster();rc.setFromCamera({x:(px+.5)/720*2-1,y:1-(py+.5)/1280*2},camera);
 const hits=rc.intersectObjects([body,ground],false),front=hits[0]?.object===body;
 return {state:q,box:b,contact:minY,front,center:center.map(Math.round),control:[px,py],minGhostGap:q.ghosts.length?Math.min(...q.ghosts.map(g=>q.x-g.x-2*R)):9,source:[renderer.domElement.width,renderer.domElement.height]};
}
function draw(g,k){const q=pose(k.t);renderer.render(scene,camera);g.fillStyle=RS.vgrad(g,[[0,'#0e1a24'],[.6,'#1a3141'],[1,'#0e1a24']]);g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);
 // Static technical reconstruction header and functional playhead; excluded from motion ROI.
 g.fillStyle='#0a1728';g.fillRect(24,36,672,170);g.fillStyle=CY;g.font='700 27px Consolas, monospace';g.textAlign='left';g.fillText('CALIBRAÇÃO DE ROLAMENTO',44,82);g.fillStyle='#dfe7ee';g.font='600 22px Consolas, monospace';g.fillText('SIMULAÇÃO • AMOSTRAS TEMPORAIS',44,120);g.fillText(q.x.toFixed(2)+'   |   '+k.t.toFixed(2)+' s',44,160);
 g.fillStyle='#31586b';g.fillRect(44,181,632,5);g.fillStyle=CY;g.fillRect(44,181,632*Math.min(1,k.t/9),5);
}
globalThis.NZ_REPLAY={qa:QA,setVisible(v){if(typeof v!=='boolean')throw Error('closed control');drum.visible=v;}};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,caption:()=>{}});
