const {seg,lerp,clamp,hash,E,text}=RS,INK='#15151b',F='"Segoe Print","Comic Sans MS",cursive';let T,ren,cam,scene,actor,pot,shadow,B=0,PEN=INK;
const {state,POINTS,events}=NZStick;
// NATIVE_STICK_HELPERS
function shape(g,pts,fill,line=INK,w=.033){const p=RS.poly(pts,true);g.fillStyle=fill;g.fill(p);g.strokeStyle=line;g.lineWidth=w;g.lineJoin='round';g.stroke(p);}
function disk(g,x,y,r,c,outline=INK,w=.034){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();if(w){g.strokeStyle=outline;g.lineWidth=w;g.stroke();}}
function ellipse(g,x,y,a,b,c,outline=null,w=.02){g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fillStyle=c;g.fill();if(outline){g.strokeStyle=outline;g.lineWidth=w;g.stroke();}}
function drawPot(q){pot.redraw(g=>{
 const p=POINTS,loadWeight=.80*Math.max(0,Math.min(1,(q.t-4.70)/1.42))*(1-Math.max(0,Math.min(1,(q.t-6.65)/.55))),ripple=q.impacts.reduce((v,e)=>v+.025*Math.sin(e.age*38)*Math.exp(-e.age*14),0),age=loadWeight+ripple;
 shape(g,[[-.26,-.36],[.26,-.36],[.18,-.04],[-.18,-.04]],'#d77b53');ellipse(g,0,-.36,.26,.07,'#8a654c',INK,.026);
 stroke(g,[[0,-.38],[.00,-.67],[.10*age,-.89]],.046,8,'#397253');
 for(const [x,y,rot] of [[-.17,-.63,-.75],[.19,-.72,.73],[-.13,-.83,-.53]]){g.save();g.translate(x+age*.060,y+age*.06);g.rotate(rot+age*.30);ellipse(g,0,0,.17,.074,'#70bc6e',INK,.022);g.restore();}
 disk(g,.10*age,-.94,.075,'#ffdc7b',INK,.025);
});}
function drawActor(q){
 B=Math.floor(q.t*12);actor.redraw(g=>{
  const pt=p=>[p.x-q.x,-p.y],limb=(l,w,seed,color=INK)=>stroke(g,[pt(l.start),pt(l.mid),pt(l.end)],w,seed,color);
  // Native ink stroke retains its exact endpoint; shoe center is the same stance coordinate.
  limb(q.legs[0],.056,1,'#4c5960');limb(q.legs[1],.061,2);for(const f of q.feet)ellipse(g,f.x-q.x,-f.y,.094,.035,'#242830');
  stroke(g,[pt(q.hip),pt(q.shoulder)],.070,3);
  limb(q.armL,.059,4,'#4c5960');
  // Carrying arm and handle are the same solved physical point.
  limb(q.armR,.064,5);const h=pt(q.can.handle);
  g.save();g.translate(h[0],h[1]);g.rotate(-q.can.tilt);
  ellipse(g,.015,.166,.20,.136,'#60aeca',INK,.034);
  shape(g,[[.14,.13],[.36,.125],[.43,.17],[.36,.22],[.14,.235]],'#60aeca',INK,.025);
  ellipse(g,.43,.17,.035,.063,'#bde8ec',INK,.025);
  g.beginPath();g.arc(0,.055,.12,Math.PI,Math.PI*2);g.strokeStyle=INK;g.lineWidth=.036;g.stroke();
  ellipse(g,-.175,.125,.047,.061,'#a9dce3',INK,.022);
  g.restore();disk(g,h[0],h[1],.041,'#fff',INK,.028);if(q.dualGrip){const h2=pt(q.can.second);disk(g,h2[0],h2[1],.042,'#fff',INK,.029);}
  const head=pt(q.head);
  disk(g,head[0],head[1],.29,'#fff',INK,.056);
  stroke(g,RS.circlePts(head[0],head[1],.289,20).concat([[head[0]+.29,head[1]]]),.045,9);
  const blink=Math.floor(q.t*60)%173>166,lx=.068*q.dir;
  for(const sign of [-1,1]){const ex=head[0]+lx+sign*.105,ey=head[1]-.046;ellipse(g,ex,ey,.027,blink?.008:.038,INK);stroke(g,[[ex-.045,ey-.095],[ex+.045,ey-.100-(q.lift>.7?.023:0)]],.020,20+sign);}
  const mx=head[0]+lx,my=head[1]+.125;
  if(q.lift>.8){stroke(g,[[mx-.060,my],[mx+.061,my]],.026,28);}else{g.beginPath();g.arc(mx,my-.035,.079,.10*Math.PI,.90*Math.PI);g.strokeStyle=INK;g.lineWidth=.028;g.stroke();}
  // Only actual water events move in the pouring interval; no camera or arbitrary decorative motion.
  const ordered=[...q.drops].reverse();if(ordered.length){let p=pt(q.can.spout);g.strokeStyle='#4caed5';g.lineWidth=.027;g.lineCap='round';g.beginPath();g.moveTo(...p);for(const d of ordered){const v=pt(d);if(Math.hypot(v[0]-p[0],v[1]-p[1])<.18)g.lineTo(...v);else g.moveTo(...v);p=v;}g.stroke();}for(const d of q.drops){const p=pt(d);ellipse(g,p[0],p[1],.023,.039,'#4caed5','#3785b4',.010);}
  for(const p of q.impacts){const v=pt({x:p.x,y:POINTS.soilY});g.strokeStyle='rgba(55,133,180,'+(1-p.age/.20)+')';g.lineWidth=.018;g.beginPath();g.ellipse(v[0],v[1]-.007,.014+.11*p.age/.20,.012,0,0,Math.PI*2);g.stroke();}
 });}
function init(){
 T=THREE;scene=new T.Scene();ren=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});ren.setPixelRatio(1);ren.setSize(720,1280,false);ren.setClearColor(0,0);cam=new T.PerspectiveCamera(41.25,720/1280,.1,60);cam.position.set(0,2.18,7.9);cam.lookAt(0,1.02,0);cam.updateMatrixWorld(true);
 const ground=R3.mesh(new T.PlaneGeometry(55,60),new T.MeshBasicMaterial({color:'#b5d48f'}));ground.rotation.x=-Math.PI/2;scene.add(ground);
 const path=R3.mesh(new T.PlaneGeometry(15,1.6),new T.MeshBasicMaterial({color:'#d9bc8b'}),0,.009,0);path.rotation.x=-Math.PI/2;scene.add(path);
 for(const z of [-.8,.8]){const edge=R3.mesh(new T.PlaneGeometry(15,.025),new T.MeshBasicMaterial({color:'#a29066'}),0,.013,z);edge.rotation.x=-Math.PI/2;scene.add(edge);}
 const h1=hill(42,6.2,'#a5c4b5',9,.10);h1.position.set(0,0,-17);h1.renderOrder=1;scene.add(h1);const h2=hill(24,3.4,'#86b78d',31,.10);h2.position.set(0,0,-9);h2.renderOrder=2;scene.add(h2);
 const fence=flat(12,1.2,80,g=>{g.fillStyle='#faf3d4';for(let i=-6;i<=6;i+=.5){g.fillRect(i-.045,-.78,.10,.78);g.strokeStyle=INK;g.lineWidth=.016;g.strokeRect(i-.045,-.78,.10,.78);}for(let y of [-.63,-.32]){g.fillRect(-6,y,12,.073);g.strokeStyle=INK;g.lineWidth=.018;g.strokeRect(-6,y,12,.073);}});fence.position.set(0,0,-2.0);fence.renderOrder=5;scene.add(fence);
 for(const [xx,zz,hh] of [[-2.6,-1.9,2.9],[2.7,-2.6,2.5],[-4,-5,3.2],[4.2,-5.5,3.6]]){const tree=flat(2.2,hh,72,g=>{shape(g,[[-.1,0],[.1,0],[.08,-hh*.68],[-.09,-hh*.66]],'#9a7957',INK,.035);for(const [x,y,r] of [[-.45,-hh*.64,.55],[.45,-hh*.66,.57],[0,-hh*.81,.66]])disk(g,x,y,r,'#74ae79',INK,.045);});tree.position.set(xx,0,zz);tree.renderOrder=6;scene.add(tree);}
 for(let i=0;i<12;i++){const x=-3.8+i*.69;if(Math.abs(x)<1.85)continue;const b=flat(.52,.28,80,g=>{stroke(g,[[0,0],[-.12,-.19]],.024,2,'#4c9b62');stroke(g,[[0,0],[.14,-.22]],.024,4,'#4c9b62');disk(g,.14,-.24,.055,'#ffe181',INK,.018);});b.position.set(x,0,.62);b.renderOrder=8;scene.add(b);}
 for(const [xx,zz,w] of [[-1.6,1.4,.62],[1.68,1.5,.64],[-2.15,1.0,.52],[2.15,1.08,.52]]){const bed=R3.mesh(new T.PlaneGeometry(w,.50),new T.MeshBasicMaterial({color:'#96734c'}),xx,.015,zz);bed.rotation.x=-Math.PI/2;scene.add(bed);const plant=flat(w,.45,90,g=>{for(const x of [-.15,0,.15]){stroke(g,[[x,0],[x-.08,-.16],[x,-.34]],.027,40,'#4c9b62');disk(g,x,-.35,.055,'#f8d07d',INK,.018);}});plant.position.set(xx,0,zz);plant.renderOrder=12;scene.add(plant);}
 actor=board(3.20,2.35,220);actor.position.set(0,0,0);actor.renderOrder=10;scene.add(actor);
 pot=board(.82,1.25,220);pot.position.set(POINTS.potX,0,.025);pot.renderOrder=9;scene.add(pot);
 shadow=R3.mesh(new T.CircleGeometry(.30,36),new T.MeshBasicMaterial({color:'#a38a64',transparent:true,opacity:.42,depthWrite:false}),0,.018,0);shadow.rotation.x=-Math.PI/2;shadow.scale.set(1,.65,1);scene.add(shadow);
}
function pose(t){const q=state(t);actor.position.x=q.x;shadow.position.x=q.x;drawActor(q);drawPot(q);scene.updateMatrixWorld(true);return q;}
function project(x,y,z){const p=new T.Vector3(x,y,z).project(cam);return [(p.x*.5+.5)*720,(-p.y*.5+.5)*1280];}
function QA(t){const q=state(t);actor.position.x=q.x;scene.updateMatrixWorld(true);
 const worldHand=new T.Vector3(q.armR.end.x-q.x,q.armR.end.y,0).applyMatrix4(actor.matrixWorld),handle=new T.Vector3(q.can.handle.x-q.x,q.can.handle.y,0).applyMatrix4(actor.matrixWorld);
 const secondHand=new T.Vector3(q.armL.end.x-q.x,q.armL.end.y,0).applyMatrix4(actor.matrixWorld),secondHandle=new T.Vector3(q.can.second.x-q.x,q.can.second.y,0).applyMatrix4(actor.matrixWorld);
 const worldFeet=q.feet.map(f=>new T.Vector3(f.x-q.x,f.y,0).applyMatrix4(actor.matrixWorld).toArray());
 const pts=[project(q.head.x-.32,q.head.y+.32,0),project(q.head.x+.32,q.head.y+.32,0),...q.feet.flatMap(f=>[project(f.x-.10,f.y-.035,0),project(f.x+.10,f.y-.035,0)]),project(q.can.spout.x+.05,q.can.spout.y,0),project(q.can.handle.x-.22,q.can.handle.y-.31,0),project(POINTS.potX-.28,0,.025),project(POINTS.potX+.28,0,.025),project(POINTS.potX,.99,.025)];
 for(const l of [...q.legs,q.armL,q.armR])for(const p of [l.start,l.mid,l.end]){pts.push(project(p.x-.055,p.y-.055,0),project(p.x+.055,p.y+.055,0));}
 const bounds=[Math.min(...pts.map(v=>v[0])),Math.min(...pts.map(v=>v[1])),Math.max(...pts.map(v=>v[0])),Math.max(...pts.map(v=>v[1]))];
 return {q,worldFeet,secondGap:q.dualGrip?secondHand.distanceTo(secondHandle):null,handGap:worldHand.distanceTo(handle),bounds,camPos:cam.position.toArray(),camWorld:cam.matrixWorld.elements.slice(),maxHitError:Math.max(...events.map(e=>Math.abs(e.hitX-POINTS.potX)))};
}
function draw(g,k){pose(k.t);g.fillStyle=RS.vgrad(g,[[0,'#9bcde2'],[1,'#e3ebe0']],0,1280);g.fillRect(0,0,720,1280);ren.render(scene,cam);g.drawImage(ren.domElement,0,0,720,1280);}
globalThis.NZ_STICK={qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,caption:{font:'"Segoe Print","Segoe UI",sans-serif',size:46,y:1000,color:'#fff8e6',hi:'#ffe27a',weight:800,stroke:'#242830',sw:9,maxw:650}});
