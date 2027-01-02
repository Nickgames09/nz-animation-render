import {THREE,W,H,renderer,canvas,texture,halftone,sheet,flat,lamp,desk,scene,camera,aim,develop,shot} from './native-core.mjs';
import {compile,state,geometry,world,projection,check,cam,ROI,FPS,N,T,THICK,HX,Y,L,FOLD,folds} from './motion.mjs';
const need=(v,m)=>{if(!v)throw Error(m)},cfg=compile({profile:'paper-hinges-v1',fps:60,duration:8});
need(THREE.REVISION==='169'&&W===720&&H===1280,'exact original native r169/720 adapter');
const gl=renderer.getContext();need(gl&&!gl.isContextLost(),'actual WebGL context');
const ext=gl.getExtension('WEBGL_debug_renderer_info'),gpu={version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),vendor:gl.getParameter(ext?ext.UNMASKED_VENDOR_WEBGL:gl.VENDOR)};
need(Object.values(gpu).every(v=>typeof v==='string'&&v&&!/disabled/i.test(v)),'actual GPU');
const floor=desk('#b9ad98',50);scene.add(floor);lamp(scene,{dir:[-3,5,3],intensity:3.2,size:.25,span:5,map:2048});scene.add(new THREE.HemisphereLight(0xffffff,0x68615d,.8));
const baseMesh=sheet([[-HX,-Y],[HX,-Y],[HX,Y],[-HX,Y]],{color:'#d1c7ac',back:'#c5b89c',thick:THICK}),base=flat(baseMesh);base.position.y=T;scene.add(base);
function graphic(side){
 const c=canvas(720,1200,(g,w,h)=>{g.fillStyle='#e9e9e9';g.fillRect(0,0,w,h);g.fillStyle='#353535';
  for(let j=0;j<5;j++){let x=side<0?35:390,y=80+j*210;g.fillRect(x,y,295,112);g.fillStyle='#888888';g.fillRect(side<0?390:35,y+22,265,68);g.fillStyle='#353535';}
  g.strokeStyle='#505050';g.lineWidth=9;g.strokeRect(20,20,w-40,h-40);
  g.beginPath();g.moveTo(100,1120);g.lineTo(w-100,80);g.stroke();
 });
 return texture(halftone(c,{pitch:12,angle:35,keep:.36,gamma:1,ink:side<0?'#24363b':'#503b34',paper:side<0?'#f1eee4':'#f3e9d6'}));
}
const wings=[];
for(const side of [-1,1]){
 const x0=side===-1?-L:0,x1=side===-1?0:L,mesh=sheet([[x0,-Y],[x1,-Y],[x1,Y],[x0,Y]],{tex:graphic(side),back:'#d7cbb5',thick:THICK,folds:side===-1?[-1.1,-.6]:[.6,1.1],fold:side*FOLD,rough:.45,glow:0});
 const inner=flat(mesh);inner.position.y=T;const hinge=new THREE.Group();hinge.position.set(side*HX,THICK,0);hinge.add(inner);scene.add(hinge);wings.push({side,mesh,hinge});
}
aim(cam);const focus=new THREE.Vector3(0,.55,0);
const out=document.createElement('canvas');out.width=W;out.height=H;const oc=out.getContext('2d',{willReadFrequently:true});
const roi=document.createElement('canvas');roi.width=ROI[2]/2;roi.height=ROI[3]/2;const rc=roi.getContext('2d',{willReadFrequently:true});
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
const V=(a)=>new THREE.Vector3(...a),dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function foldZ(x){let i=0;while(i<folds.length-2&&x>folds[i+1][0])i++;const [a,z]=folds[i],[b,v]=folds[i+1];return z+(v-z)*Math.max(0,Math.min(1,(x-a)/(b-a)))}
function measure(s){
 scene.updateMatrixWorld(true);const m=[],rays=[],bbox=[Infinity,Infinity,-Infinity,-Infinity];
 const baseBox=new THREE.Box3().setFromObject(base,true);need(Math.abs(baseBox.min.y)<1e-6&&Math.abs(baseBox.max.y-THICK)<1e-6,'actual desk/base contact');
 const ray=new THREE.Raycaster(),deskRays=[];
 for(const x of [-HX/2,HX/2])for(const z of [-Y*.6,Y*.6]){ray.set(new THREE.Vector3(x,1,z),new THREE.Vector3(0,-1,0));const hits=ray.intersectObject(floor,false);need(hits.length>0&&Math.abs(hits[0].point.y)<1e-8,'actual desk ray');deskRays.push({x,z,y:hits[0].point.y})}
 for(const o of wings){
  const a=o.side===-1?s.left:s.right,attr=o.mesh.geometry.attributes.position,seam=[],creases=[],tips=[];let minY=Infinity,minX=Infinity,maxX=-Infinity,maxError=0,maxLocalFoldError=0;
  for(let i=0;i<attr.count;i++){
   const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),xx=Math.abs(x),p=o.mesh.localToWorld(new THREE.Vector3(x,y,z)),q=p.toArray();
   const expect=world(o.side,a,xx,y,z+T),err=dist(q,expect),zAt=foldZ(xx);maxError=Math.max(maxError,err);maxLocalFoldError=Math.max(maxLocalFoldError,Math.abs(Math.abs(z-zAt)-T));
   minY=Math.min(minY,q[1]);minX=Math.min(minX,q[0]);maxX=Math.max(maxX,q[0]);
   const pp=p.clone().project(camera),xy=[(pp.x+1)*W/2,(1-pp.y)*H/2],calc=projection(q);
   need(dist(xy,calc)<1e-5,'actual projection independent');bbox[0]=Math.min(bbox[0],xy[0]);bbox[1]=Math.min(bbox[1],xy[1]);bbox[2]=Math.max(bbox[2],xy[0]);bbox[3]=Math.max(bbox[3],xy[1]);
   if(xx<1e-6&&z<0)seam.push({local:[x,y,z],world:q,error:dist(q,[o.side*HX,THICK,-y])});
   if(Math.abs(xx-.6)<1e-6||Math.abs(xx-1.1)<1e-6)creases.push([xx,z]);
   if(Math.abs(xx-L)<1e-6&&z<0)tips.push(q);
  }
  need(maxError<1e-6&&maxLocalFoldError<1e-6&&minY>=THICK-1e-6&&seam.length>=2&&creases.length>=4&&tips.length>=2,'actual folded geometry thickness/contact');
  need(seam.every(v=>v.error<1e-6)&&seam.some(v=>v.local[1] < -Y+.0001)&&seam.some(v=>v.local[1]>Y-.0001),'actual continuous hinge endpoints');
  // Four independent actual base-surface rays, just inside top seam, plus desk contact above.
  for(const z of [-Y*.85,Y*.85]){ray.set(new THREE.Vector3(o.side*(HX-.003),1,z),new THREE.Vector3(0,-1,0));const hit=ray.intersectObject(baseMesh,false);need(hit.length>0&&Math.abs(hit[0].point.y-THICK)<1e-6,'actual base top ray');rays.push({side:o.side,z,y:hit[0].point.y})}
  const face=V(world(o.side,a,L,0,0)).project(camera),tip=[(face.x+1)*W/2,(1-face.y)*H/2];
  // Actual edge midpoint from native mesh vertices, not only analytic point.
  const lo=tips.reduce((a,b)=>a[2]<b[2]?a:b),hi=tips.reduce((a,b)=>a[2]>b[2]?a:b),mid=lo.map((x,i)=>(x+hi[i])/2),actualTip=projection(mid);need(dist(tip,actualTip)<.001,'actual free panel tip');
  m.push({side:o.side,angle:o.hinge.rotation.z*o.side,minY,minX,maxX,maxError,maxLocalFoldError,seam:seam.map(x=>x.error),creases,vertices:attr.count,tip:actualTip});
 }
 const g=geometry(s);need(bbox.every((v,i)=>Math.abs(v-g.bbox[i])<.001)&&bbox[0]>ROI[0]&&bbox[1]>ROI[1]&&bbox[2]<ROI[0]+ROI[2]&&bbox[3]<ROI[1]+ROI[3],'actual native panel framing and fixed physical ROI');
 const sideGap=m[1].minX-m[0].maxX;need(sideGap>.65,'actual separated folded wings');
 return {f:s.f,bbox,m,rays,deskRays,sideGap,deskGap:baseBox.min.y};
}
function half(h){const s=(h&0x8000)?-1:1,e=(h>>10)&31,m=h&1023;return e===0?s*m*2**-24:e===31?NaN:s*(1+m/1024)*2**(e-15)}
function pregrain(){
 const [x,y,w,h]=ROI,raw=new Uint16Array(w*h*4);
 renderer.readRenderTargetPixels(shot,x,H-y-h,w,h,raw);need(gl.getError()===gl.NO_ERROR,'actual native pre-print half-float readback');
 const gray=new Uint8Array(w*h/4);
 const tone=x=>x<=.0031308?12.92*x:1.055*Math.max(x,0)**(1/2.4)-.055;
 for(let j=0;j<h/2;j++)for(let i=0;i<w/2;i++){let sum=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){let k=((h-1-j*2-dy)*w+i*2+dx)*4;const a=[half(raw[k]),half(raw[k+1]),half(raw[k+2])];need(a.every(Number.isFinite),'actual native preprint finite');sum+=.2126*tone(a[0])+.7152*tone(a[1])+.0722*tone(a[2])}gray[j*w/2+i]=Math.round(Math.max(0,Math.min(1,sum/4))*255)}
 return gray;
}
function nativeRoi(){rc.drawImage(out,...ROI,0,0,roi.width,roi.height);const a=rc.getImageData(0,0,roi.width,roi.height).data,g=new Uint8Array(roi.width*roi.height);for(let i=0;i<g.length;i++)g[i]=Math.round(.2126*a[i*4]+.7152*a[i*4+1]+.0722*a[i*4+2]);return g}
window.nzReady={revision:THREE.REVISION,gpu,canvas:[W,H],fps:FPS,frames:N,roi:ROI,grain:0,analytic:check(cfg)};
window.nzCapture=async(f,exact=false)=>{
 const s=state(cfg,f);wings[0].hinge.rotation.z=-s.left;wings[1].hinge.rotation.z=s.right;
 const g=measure(s);develop(s.t,focus,.25);gl.finish();need(gl.getError()===gl.NO_ERROR,'actual native shader');
 oc.drawImage(renderer.domElement,0,0);const gray=nativeRoi(),pre=pregrain(),png=out.toDataURL('image/png');let exactHash=null;
 if(exact){const p=new Uint8Array(W*H*4);gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,p);need(gl.getError()===gl.NO_ERROR,'actual GL readback');exactHash={gl:await sha(p),output:await sha(oc.getImageData(0,0,W,H).data),roi:await sha(gray),pregrain:await sha(pre)}}
 return {f,geometry:g,png,roi:b64(gray),pre:b64(pre),exact:exactHash};
};
