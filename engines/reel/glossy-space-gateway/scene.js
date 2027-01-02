let T,ren,sc,cam,env,M={},beads=[],torus;
// PINNED_GENERIC_GLOSSY_HELPERS
const {state,clearance}=NZGlossy,{findProbes}=NZRay,key=RS.story.glossy.deriva;
function init(){
 T=THREE;ren=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});ren.setPixelRatio(1);ren.setSize(720,1280,false);ren.setClearColor(0,0);ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.88;
 sc=new T.Scene();cam=new T.PerspectiveCamera(36,720/1280,.1,100);illuminate(sc,{renderer:ren});
 const q=state(key,0),mats=[pearl('#fff3f8'),gl('#38d6f5'),gl('#7a5cff')];
 beads=q.beads.map((p,i)=>orb(sc,mats[i],...p.c,p.r));torus=ring(sc,q.ring.r,q.ring.tube,glass('#bff2ff',.38),...q.ring.c);
}
function pose(t){const q=state(key,t);beads.forEach((m,i)=>m.position.fromArray(q.beads[i].c));torus.position.fromArray(q.ring.c);torus.rotation.set(...q.ring.rot);
 cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);sc.updateMatrixWorld(true);return q;}
function qa(t){const q=pose(t),v=new T.Vector3(),rc=new T.Raycaster(),bounds=[];
 for(const [i,m] of [...beads,torus].entries()){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox,xs=[],ys=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){v.set(x,y,z).applyMatrix4(m.matrixWorld).project(cam);xs.push(v.x);ys.push(v.y);}
 bounds.push({i,minX:Math.min(...xs),maxX:Math.max(...xs),minY:Math.min(...ys),maxY:Math.max(...ys)});
 }
 const probes=findProbes(T,q,cam).map(p=>{rc.setFromCamera({x:(p.x+.5)/720*2-1,y:1-(p.y+.5)/1280*2},cam);const ids=[...new Set(rc.intersectObjects(beads,false).map(h=>beads.indexOf(h.object)))];return {...p,meshFront:ids[0],meshBack:ids[1]};});
 let delta=0;for(const [i,m] of beads.entries())delta=Math.max(delta,m.position.distanceTo(v.fromArray(q.beads[i].c)));delta=Math.max(delta,torus.position.distanceTo(v.fromArray(q.ring.c)));
 return {state:q,bounds,probes,delta,clearance:Math.min(...clearance(q)),source:[ren.domElement.width,ren.domElement.height],materials:[beads[0].material.iridescence,beads[1].material.clearcoat,torus.material.transparent,torus.material.depthWrite]};}
function draw(g,k){pose(k.t);g.fillStyle=RS.vgrad(g,[[0,'#1c1749'],[.48,'#33246e'],[1,'#5b3584']]);g.fillRect(0,0,720,1280);
 // Static sparse points are optical backdrop references, never an artificial motion clock.
 g.fillStyle='rgba(225,233,255,.45)';for(let i=0;i<18;i++){const x=20+(i*193)%680,y=38+(i*277)%1200;g.beginPath();g.arc(x,y,1.5+(i%2)*.6,0,Math.PI*2);g.fill();}
 ren.render(sc,cam);g.drawImage(ren.domElement,0,0,720,1280);}
globalThis.NZ_GLOSSY={qa,setVisible(id,v){if(!Number.isInteger(id)||id<0||id>2||typeof v!=='boolean')throw Error('closed control');beads[id].visible=v;}};
RS.define({three:true,step:60,init,scenes:Array(3).fill(draw),transition:'cut',transDur:0,caption:()=>{}});
