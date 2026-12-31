// Original NZ 2.5D park/chase, native alpha planes and R3 world.
const {lerp,clamp,seg,hash,rng,noise,TAU}=RS,F='"Trebuchet MS","Segoe UI",sans-serif';
const C={ink:'#23364a',cream:'#fff3dc',coral:'#f2684a',teal:'#1f8a86',leaf:'#3f9b6b',dark:'#1f6a5a',sand:'#f3c98b'};
let T,renderer,scene,camera,hero,hat,front=[],trees=[],sky;
// NATIVE_BOARD_HELPERS
function path(g,pts,col){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=col;g.fill();}
function disc(g,x,y,r,col){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=col;g.fill();}
function treeArt(g,W,H){g.fillStyle='#8a5d41';g.fillRect(W*.46,H*.55,W*.09,H*.45);for(let k=0;k<4;k++){const y=H*(.82-k*.16),w=W*(.45-k*.07);path(g,[[W/2-w,y],[W/2,y-H*.33],[W/2+w,y]],k%2?C.leaf:'#31895e');path(g,[[W/2,y],[W/2,y-H*.33],[W/2+w,y]],'#247b56');}}
function cloudArt(g,W,H){for(const [x,y,r] of [[.16,.64,.12],[.31,.50,.18],[.49,.43,.23],[.70,.55,.17],[.84,.68,.11]])disc(g,x*W,y*H,r*H*1.8,'#fff7e8');}
function hillArt(g,W,H){path(g,[[0,H],[0,H*.62],[W*.16,H*.28],[W*.29,H*.52],[W*.48,H*.12],[W*.7,H*.47],[W*.83,H*.25],[W,H*.55],[W,H]],'#78a99c');path(g,[[0,H],[0,H*.78],[W*.24,H*.61],[W*.41,H*.81],[W*.69,H*.52],[W,H*.7],[W,H]],'#86bea5');}
function bloomArt(g,W,H){for(let i=0;i<5;i++){const x=W*(.1+i*.18),y=H*(.30+.12*Math.sin(i*2));g.strokeStyle='#276b52';g.lineWidth=7;g.beginPath();g.moveTo(x,H);g.quadraticCurveTo(x-14,H*.7,x,y);g.stroke();for(let j=0;j<5;j++){const a=j*TAU/5;disc(g,x+Math.cos(a)*13,y+Math.sin(a)*13,12,i%2?'#f8dc6a':'#f28369');}disc(g,x,y,7,'#b46c3b');}}
function stampHat(g,W,H){g.clearRect(0,0,W,H);g.strokeStyle=C.ink;g.lineWidth=7;g.fillStyle='#ed7757';g.beginPath();g.roundRect(W*.28,H*.14,W*.44,H*.51,20);g.fill();g.stroke();g.fillStyle=C.cream;g.fillRect(W*.30,H*.48,W*.40,H*.14);g.beginPath();g.ellipse(W*.50,H*.66,W*.44,H*.16,0,0,TAU);g.fillStyle='#e95e47';g.fill();g.stroke();}
function strokeBone(g,l,inner,w){g.lineCap='round';g.lineJoin='round';g.beginPath();g.moveTo(...l.a);g.lineTo(...l.e);g.lineTo(...l.b);g.strokeStyle=C.ink;g.lineWidth=w+.045;g.stroke();g.strokeStyle=inner;g.lineWidth=w;g.stroke();}
function charArt(g,W,H,s){
 g.clearRect(0,0,W,H);g.save();const U=W/3.6;g.translate(W/2,H);g.scale(U,-U);
 for(let j=0;j<2;j++){strokeBone(g,s.legs[j],j===0?'#385277':'#486788',.205);const f=s.feet[j];g.beginPath();g.ellipse(f.x+.09,f.y+.01,.205,.075,0,0,TAU);g.fillStyle='#e9b65d';g.fill();g.strokeStyle=C.ink;g.lineWidth=.036;g.stroke();}
 strokeBone(g,s.arms[0],'#db9869',.145);disc(g,...s.hands[0],.105,'#edb487');
 g.fillStyle=C.teal;g.strokeStyle=C.ink;g.lineWidth=.052;g.beginPath();g.roundRect(-.40,1.31+s.bob,.80,.72,.18);g.fill();g.stroke();
 g.fillStyle='#75c1ac';g.beginPath();g.roundRect(-.30,1.43+s.bob,.59,.10,.04);g.fill();
 strokeBone(g,s.arms[1],'#e8aa7b',.15);disc(g,...s.hands[1],.108,'#edb487');
 const hy=2.43+s.bob;g.fillStyle='#ebb486';g.strokeStyle=C.ink;g.lineWidth=.05;g.beginPath();g.ellipse(.02,hy,.405,.43,0,0,TAU);g.fill();g.stroke();
 g.fillStyle='#4e3a32';g.beginPath();g.ellipse(-.05,hy+.20,.34,.24,.18,0,TAU);g.fill();
 disc(g,-.09,hy+.04,.037,C.ink);disc(g,.20,hy+.04,.043,C.ink);disc(g,.207,hy+.054,.012,C.cream);
 g.strokeStyle='#8d503a';g.lineWidth=.035;g.lineCap='round';g.beginPath();g.moveTo(.12,hy-.14);g.quadraticCurveTo(.21,hy-.18-.045*s.smile,.29,hy-.13);g.stroke();
 g.restore();
}
function init(){
 T=THREE;renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});renderer.setPixelRatio(1);renderer.setSize(720,1280,false);renderer.setClearColor(0,0);renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 scene=new T.Scene();scene.fog=new T.Fog('#d4dfbd',16,51);camera=new T.PerspectiveCamera(36,720/1280,.1,90);
 R3.sun(scene,{color:'#fff1bd',power:2.4,pos:[-7,13,-12],size:20,map:512,soft:4});scene.add(new T.HemisphereLight('#ffffff','#91a46b',1.4));
 const lawn=R3.mesh(new T.PlaneGeometry(80,60),new T.MeshLambertMaterial({color:'#a6c982'}),0,0,-10);lawn.rotation.x=-Math.PI/2;lawn.castShadow=false;scene.add(lawn);
 const walk=R3.mesh(new T.PlaneGeometry(45,2.7),new T.MeshLambertMaterial({color:'#eac995'}),0,.006,.05);walk.rotation.x=-Math.PI/2;walk.castShadow=false;scene.add(walk);
 const grid=new T.GridHelper(55,55,'#a4c48b','#bed69e');grid.position.set(0,.012,-8);grid.material.transparent=true;grid.material.opacity=.18;scene.add(grid);
 const hills=board(800,300,hillArt,32,0,0,-16,{cast:false});scene.add(hills);
 const cloud=board(460,180,cloudArt,6.2,0,9,-20,{cast:false,fog:false});for(let j=0;j<6;j++)scene.add(again(cloud,-19+j*8,7.0+(j%2)*1.6,-19,.8+(j%3)*.12));
 const p=board(240,400,treeArt,2.55,0,0,-6);
 for(let j=0;j<11;j++){const xx=-13+j*3.1;const z=j%2?-6.0:-10.0;const m=again(p,xx,0,z,.82+(j%3)*.15);trees.push(m);scene.add(m);}
 const fl=board(300,180,bloomArt,2.8,0,0,3.9,{cast:false});
 for(const xx of [-12,-7.7,-3.0,2.2,6.9,11.1]){const m=again(fl,xx,0,4.5,.55);front.push(m);scene.add(m);}
 hero=board(400,512,(g,W,H)=>charArt(g,W,H,NZBill.state(0)),3.6,0,0,0,{fog:false});scene.add(hero);
 hat=board(256,140,stampHat,1.07,0,0,.12,{mid:true,fog:false});scene.add(hat);
}
function pose(t){
 const s=NZBill.state(t);hero.position.x=s.x;
 const c=hero.material.map.image;charArt(c.getContext('2d'),c.width,c.height,s);hero.material.map.needsUpdate=true;
 hat.position.set(s.hat.x,s.hat.y,s.hat.z);hat.rotation.z=s.hat.angle;
 camera.position.set(s.cameraX,4.55,12.0);camera.lookAt(s.cameraX,1.95,0);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);return s;
}
function projected(x,y,z){const v=new T.Vector3(x,y,z).project(camera);return [(v.x*.5+.5)*720,(-v.y*.5+.5)*1280];}
function box(points){const p=points.map(v=>projected(...v));return [Math.min(...p.map(v=>v[0])),Math.min(...p.map(v=>v[1])),Math.max(...p.map(v=>v[0])),Math.max(...p.map(v=>v[1]))];}
function QA(t){const s=pose(t),b=box([[s.x-1.05,0,0],[s.x+1.05,0,0],[s.x-1.05,3+bobSafe(s),0],[s.x+1.05,3+bobSafe(s),0]]),h=box([[s.hat.x-.68,s.hat.y-.41,.12],[s.hat.x+.68,s.hat.y+.41,.12]]);const core=box([[s.x-.43,1.32,0],[s.x+.43,2.85,0]]);let overlap=0;
 for(const n of front){const c=n.position,g=n.geometry.parameters,ww=Math.abs(n.scale.x)*g.width/2,hh=n.scale.y*g.height/2,bb=box([[c.x-ww,c.y-hh,c.z],[c.x+ww,c.y+hh,c.z]]);if(bb[0]<core[2]&&bb[2]>core[0]&&bb[1]<core[3]&&bb[3]>core[1])overlap++;}
 return {...s,heroBox:b,hatBox:h,frontOverlap:overlap,parallax:[projected(1,.3,4.5)[0],projected(1,.3,-10)[0]],layers:[4.5,0,-6,-10,-16,-20]};
}
function bobSafe(s){return s.bob;}
function draw(g,k){const t=Math.min(8-1e-6,Math.max(0,k.t));pose(t);renderer.render(scene,camera);g.fillStyle=RS.vgrad(g,[[0,'#8fd3ea'],[1,'#f9dcb8']],0,800);g.fillRect(0,0,720,1280);g.drawImage(renderer.domElement,0,0,720,1280);}
globalThis.NZ_BILLBOARD={state:NZBill.state,qa:QA};
RS.define({three:true,step:60,scenes:Array(3).fill(draw),init,transition:'cut',transDur:0,after:(g,k)=>RS.grain(g,.06,k.t,{fps:12}),caption:{font:F,size:49,weight:900,y:1065,color:C.cream,hi:'#ffd166',stroke:C.ink,sw:12,maxw:645}});
