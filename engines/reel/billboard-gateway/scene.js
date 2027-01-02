let T,ren,sc,cam,parts=[];const TAU=Math.PI*2;
// PINNED_GENERIC_BOARD_HELPERS
const {state,bounds,probes,LAYERS}=NZBoard,key=RS.story.billboard.trilho;
function paint(p){return (g,w,h)=>{g.clearRect(0,0,w,h);g.fillStyle=p.color;g.fillRect(.08*w,.08*h,.84*w,.84*h);g.fillRect(.46*w,.92*h,.08*w,.08*h);if(p.frame)g.clearRect(.24*w,.22*h,.52*w,.56*h);};}
function init(){
 T=THREE;ren=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});ren.setPixelRatio(1);ren.setSize(720,1280,false);ren.setClearColor(0,0);ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.toneMapping=T.NoToneMapping;
 sc=new T.Scene();cam=new T.PerspectiveCamera(35,720/1280,.1,100);
 R3.sun(sc,{color:'#fff0d0',power:2.6,pos:[-14,17,-22],size:24,soft:4});sc.add(new T.HemisphereLight('#ffffff','#ffe2c0',2.1));
 const tex=R3.tex(256,256,g=>{g.fillStyle='#a9d48a';g.fillRect(0,0,256,256);g.strokeStyle='#edf3ca';g.lineWidth=4;g.strokeRect(0,0,256,256);},{repeat:[16,20]});
 const ground=R3.mesh(new T.PlaneGeometry(32,40),new T.MeshLambertMaterial({map:tex}),0,0,-4);ground.rotation.x=-Math.PI/2;ground.castShadow=false;sc.add(ground);
 for(const p of LAYERS){const m=board(Math.round(p.w*200),Math.round(p.h*200),paint(p),p.w,p.x,0,p.z);m.material.toneMapped=false;const tx=m.material.map.image,rgba=tx.getContext('2d').getImageData(Math.floor(tx.width/2),tx.height-1,1,1).data;m.userData.baseOpaque=rgba[3]===255;sc.add(m);parts.push(m);}
}
function pose(t){const q=state(key,t);cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);sc.updateMatrixWorld(true);return q}
function qa(t){const q=pose(t),v=new T.Vector3(),checks=[];let delta=0;for(let i=0;i<parts.length;i++){
 const p=q.layers[i],m=parts[i],bb=m.geometry.parameters;delta=Math.max(delta,Math.abs(m.position.y-bb.height/2),Math.abs(m.position.x-p.x),Math.abs(m.position.z-p.z),Math.abs(bb.width-p.w),Math.abs(bb.height-p.h));
 const x=[],y=[];for(const a of [-p.w/2,p.w/2])for(const b of [-p.h/2,p.h/2]){v.set(a,b,0).applyMatrix4(m.matrixWorld).project(cam);x.push(v.x);y.push(v.y);}
 checks.push({i,minX:Math.min(...x),maxX:Math.max(...x),minY:Math.min(...y),maxY:Math.max(...y),alphaTest:m.material.alphaTest,baseOpaque:m.userData.baseOpaque,texture:[m.material.map.image.width,m.material.map.image.height]});}
 return {state:q,delta,checks,probes:probes(q),source:[ren.domElement.width,ren.domElement.height],direction:cam.getWorldDirection(v).toArray()};}
function draw(g,k){pose(k.t);g.fillStyle=RS.vgrad(g,[[0,'#8fd3ea'],[.68,'#f9dcb8'],[1,'#f3c98b']]);g.fillRect(0,0,720,1280);ren.render(sc,cam);g.drawImage(ren.domElement,0,0,720,1280);}
globalThis.NZ_BILLBOARD={qa};RS.define({three:true,step:60,init,scenes:Array(3).fill(draw),transition:'cut',transDur:0,caption:()=>{}});
