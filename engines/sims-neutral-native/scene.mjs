import {THREE,renderer,scene,camera,gameCam,matte,add,box,blob,makeSim} from './rig-core.mjs';
import {compile,state,anchors,checkAnalytical,N,FPS} from './motion.mjs';
const need=(x,m)=>{if(!x)throw Error(m)},W=1080,H=1920;
const cfg=compile({profile:'anchored-gesture-v1',fps:30,duration:9});
need(THREE.REVISION==='169','historical Three pin');
const gl=renderer.getContext();need(gl&&!gl.isContextLost(),'WebGL context');
const gpuInfo=gl.getExtension('WEBGL_debug_renderer_info');
const gpu={version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(gpuInfo?gpuInfo.UNMASKED_RENDERER_WEBGL:gl.RENDERER),vendor:gl.getParameter(gpuInfo?gpuInfo.UNMASKED_VENDOR_WEBGL:gl.VENDOR)};
need(Object.values(gpu).every(s=>typeof s==='string'&&s.length&&!/disabled/i.test(s)),'real WebGL context required');
// Neutral room only: physical ground, fixed geometric space, no game UI or old props.
scene.background=new THREE.Color('#7d8f9d');scene.fog=new THREE.Fog('#7d8f9d',20,46);
const floor=add(scene,new THREE.PlaneGeometry(12,12),matte({color:'#82949a'}),0,0,0,{r:[-Math.PI/2,0,0],cast:false});
box(scene,7,2.9,.13,matte({color:'#8a9fa7'}),0,1.45,-2.6,{cast:false});
box(scene,.11,2.9,5.8,matte({color:'#71858d'}),-3.4,1.45,0,{cast:false});
for(const z of [-2,-1,1,2])box(scene,6.7,.001,.007,matte({color:'#64757b'}),0,.0005,z,{cast:false});
for(const x of [-3,-2,-1,1,2,3])box(scene,.007,.001,5.10,matte({color:'#64757b'}),x,.0005,0,{cast:false});
blob(scene,.80,.58,0,.01,.26,.012); // original procedural contact shadow
const sim=makeSim({shirt:'#46768f',trim:'#c5d4d8',jeans:'#53545f',skin:'#c29b80',hair:'#4a3029',shoes:'#bbc8cc'});
gameCam({target:[0,.94,0],az:12,pitch:10,zoom:620});
const output=document.createElement('canvas');output.width=W;output.height=H;const out=output.getContext('2d',{willReadFrequently:true});
const roi=document.createElement('canvas');roi.width=148;roi.height=192;const rc=roi.getContext('2d',{willReadFrequently:true});
const vector=a=>new THREE.Vector3(...a),wp=k=>sim.B[k].getWorldPosition(new THREE.Vector3()),v=(a,b)=>a.distanceTo(b);
const project=p=>{let q=p.clone().project(camera);need(q.z>-1&&q.z<1,'projection clipping');return[(q.x+1)*W/2,(1-q.y)*H/2]};
function measure(P){
 const A=anchors(P),feet=[],hands=[],handPixels=[],err=[],bones=[];let minHandGap=Infinity,footError=0;
 const ray=new THREE.Raycaster();scene.updateMatrixWorld(true);
 for(const side of ['L','R']){
  const shoulder=wp('arm'+side),elbow=wp('fore'+side),wrist=wp('hand'+side),hip=wp('leg'+side),knee=wp('shin'+side),ankle=wp('foot'+side);
  const target=vector(P['hand'+side]),targetFoot=vector(A['ankle'+side]);
  err.push(v(shoulder,vector(A['shoulder'+side])),v(hip,vector(A['hip'+side])),v(wrist,target),v(ankle,targetFoot));
  bones.push(Math.abs(v(shoulder,elbow)-.285),Math.abs(v(elbow,wrist)-.255),Math.abs(v(hip,knee)-.425),Math.abs(v(knee,ankle)-.42));
  const footBox=new THREE.Box3().setFromObject(sim.B['foot'+side],true),handBox=new THREE.Box3().setFromObject(sim.B['hand'+side],true);
  need(!footBox.isEmpty()&&!handBox.isEmpty(),'actual sole/hand mesh bounds');
  const fcenter=footBox.getCenter(new THREE.Vector3());ray.set(new THREE.Vector3(fcenter.x,footBox.max.y+.10,fcenter.z),new THREE.Vector3(0,-1,0));
  const hits=ray.intersectObject(floor,false);need(hits.length>=1&&hits.every(h=>Math.abs(h.point.y)<1e-8),'actual floor ray');
  const gap=footBox.min.y-hits[0].point.y;need(gap>=-.001&&gap<=.004,'actual sole contact gap');footError=Math.max(footError,Math.abs(gap));
  minHandGap=Math.min(minHandGap,side==='L'?handBox.min.x:-handBox.max.x);need((side==='L'?handBox.min.x:-handBox.max.x)>=.19,'hand/torso side clearance');
  feet.push({world:ankle.toArray(),contactGap:gap,rayY:hits[0].point.y});hands.push(wrist.toArray());handPixels.push(project(wrist));
 }
 const maxTarget=Math.max(...err),maxBone=Math.max(...bones);need(maxTarget<1e-6&&maxBone<1e-6,'actual independent IK endpoint/length');
 // Precise skinned mesh projection; no static bind-pose bounds or fake marker.
 const bounds=new THREE.Box3().setFromObject(sim.root,true),corners=[];need(!bounds.isEmpty(),'native skinned bounds');
 for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z])corners.push(project(new THREE.Vector3(x,y,z)));
 const bb=[Math.min(...corners.map(x=>x[0])),Math.min(...corners.map(x=>x[1])),Math.max(...corners.map(x=>x[0])),Math.max(...corners.map(x=>x[1]))];
 need(bb[0]>=24&&bb[1]>=24&&bb[2]<=W-24&&bb[3]<=H-24&&bb[3]-bb[1]>=850,'native full actor framing');
 return {maxTarget,maxBone,footError,feet,hands,handPixels,minHandGap,bb};
}
const sha=async b=>{need(globalThis.crypto?.subtle,'secure native readback hash unavailable');const v=new Uint8Array(await crypto.subtle.digest('SHA-256',b));return Array.from(v,x=>x.toString(16).padStart(2,'0')).join('')};
const bytes64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
function paint(f){
 const P=state(cfg,f);sim.face('calm');sim.pose(P);renderer.render(scene,camera);gl.finish();
 // Render and read in the same JS task: original renderer retains default drawing-buffer behavior.
 out.drawImage(renderer.domElement,0,0,W,H);
 const measurement=measure(P);
 rc.drawImage(output,96,384,888,1152,0,0,148,192);
 const rgba=rc.getImageData(0,0,148,192).data,gray=new Uint8Array(148*192);
 for(let i=0;i<gray.length;i++)gray[i]=Math.round(.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2]);
 return {P,measurement,gray,rgba};
}
window.nzReady={revision:THREE.REVISION,gpu,canvas:[W,H],fps:FPS,frames:N,analytic:checkAnalytical(cfg)};
window.nzCapture=async(f,exact=false)=>{
 const a=paint(f),jpg=output.toDataURL('image/jpeg',.94);
 let raw=null;if(exact){
  const pixels=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels);need(gl.getError()===gl.NO_ERROR,'actual GL readback');
  const rgba=out.getImageData(0,0,W,H).data;
  raw={gl:await sha(pixels),output:await sha(rgba),roi:await sha(a.rgba)};
 }
 return {frame:f,pose:a.P,actual:a.measurement,jpg,roi:bytes64(a.gray),native:raw};
};
