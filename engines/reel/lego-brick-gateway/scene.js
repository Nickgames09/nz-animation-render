let T,ren,sc,cam,env,M={},G={},parts=[],base;
// PINNED_GENERIC_BRICK_HELPERS
const {state,setup}=NZBrick;
const key=RS.story.brick.montagem;
function init(){
 T=THREE;ren=new T.WebGLRenderer({antialias:true,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
 ren.setPixelRatio(1);ren.setSize(720,1280,false);ren.setClearColor('#d8eef4',1);
 ren.toneMapping=T.ACESFilmicToneMapping;ren.toneMappingExposure=.95;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;
 sc=new T.Scene();cam=new T.PerspectiveCamera(35,720/1280,.1,100);
 env=R3.env(ren,(g,a,b)=>{g.fillStyle=RS.vgrad(g,[[0,'#ffffff'],[.45,'#b9d4ea'],[.55,'#7d8fa0'],[1,'#4c5560']],0,b);g.fillRect(0,0,a,b);g.fillStyle='#fff';g.fillRect(a*.15,b*.1,a*.16,b*.28);g.fillRect(a*.62,b*.14,a*.1,b*.3);});
 R3.sun(sc,{color:'#fff3dd',power:2.6,pos:[9,18,15],size:12,soft:4});sc.add(new T.HemisphereLight('#dcecff','#8a8f70',.9));
 base=R3.box(10,.3,9,pl('#2f9a44'),0,-.15,0);sc.add(base);
 const grid=[];for(let x=0;x<20;x++)for(let z=0;z<18;z++)grid.push([x*.5-4.75,.05,z*.5-4.25]);
 sc.add(R3.instances(stud(),pl('#2f9a44'),grid));
 for(const p of setup(key)){const m=add(sc,brick(p.a,p.b,p.h),p.color,p.x,p.y,p.z);m.visible=false;parts.push(m);}
}
function pose(t){const q=state(key,t);
 q.parts.forEach((p,i)=>{const m=parts[i];m.visible=p.visible;m.position.set(p.x,p.cy,p.z);});
 cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);sc.updateMatrixWorld(true);return q;
}
function qa(t){const q=pose(t),v=new T.Vector3();let delta=0,bounds=[];
 for(let i=0;i<parts.length;i++){const m=parts[i],p=q.parts[i];delta=Math.max(delta,Math.abs(m.position.y-p.cy),Math.abs(m.position.x-p.x),Math.abs(m.position.z-p.z));if(m.visible){m.geometry.computeBoundingBox();const b=m.geometry.boundingBox;
 let xx=[],yy=[],inViewX=0;for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){v.set(x,y,z).applyMatrix4(m.matrixWorld).project(cam);xx.push(v.x);yy.push(v.y);if(v.y<=1)inViewX=Math.max(inViewX,Math.abs(v.x));}
 bounds.push({i,minX:Math.min(...xx),maxX:Math.max(...xx),minY:Math.min(...yy),maxY:Math.max(...yy),inViewX});
 }}
 return {state:q,delta,bounds,source:[ren.domElement.width,ren.domElement.height]};
}
function draw(g,k){pose(k.t);ren.render(sc,cam);g.drawImage(ren.domElement,0,0,720,1280);}
globalThis.NZ_BRICK={qa};RS.define({three:true,step:60,init,scenes:Array(3).fill(draw),transition:'cut',transDur:0,caption:()=>{}});
