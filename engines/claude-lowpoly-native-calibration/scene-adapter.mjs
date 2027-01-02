import * as THREE from 'three';
import {sceneAt,compile,FPS,FRAME_COUNT} from './timeline.mjs';
import cfg from './config.mjs';
globalThis.THREE=THREE;
// CANDIDATE_INSERT
const selected=compile(cfg),g=NZ_LP.build(selected),c=document.querySelector('#c');
const renderer=new THREE.WebGLRenderer({canvas:c,antialias:false,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(360,640,false);
let last=null,prev=null,next=0;
window.seek=t=>{last=NZ_LP.apply(selected,g,sceneAt(t,selected.profile));renderer.render(g.scene,g.camera);renderer.getContext().finish();};
window.nzState=()=>last;
window.expectedState=f=>sceneAt(f/FPS,selected.profile);
window.nzCheck=()=>{if(THREE.REVISION!=='169'||c.width!==360||c.height!==640||c.getBoundingClientRect().width!==1080||c.getBoundingClientRect().height!==1920||getComputedStyle(c).imageRendering!=='pixelated')throw Error('exact native grid');const cases=['bloco','prisma'].map(profile=>{const p=compile({version:1,profile,fps:30,duration:8});return NZ_LP.check(p,NZ_LP.build(p),f=>sceneAt(f/FPS,profile))});cases.push(NZ_LP.check(selected,g,f=>sceneAt(f/FPS,selected.profile)));return {revision:THREE.REVISION,nativeRaster:[360,640],output:[1080,1920],cases};};
window.nzRead=(f,inspect)=>{const gl=renderer.getContext(),rgba=new Uint8Array(360*640*4);gl.readPixels(0,0,360,640,gl.RGBA,gl.UNSIGNED_BYTE,rgba);
 // Raw actual GL framebuffer, central physical stage excluding only outer margins. Origin bottom-left.
 const l=new Uint8Array(336*512),ix=12,iy=64;let n=0,opaqueMismatch=0,sum=0,min=255,max=0,bright=0;
 for(let y=0;y<640;y++)for(let x=0;x<360;x++){const j=(y*360+x)*4;const v=.299*rgba[j]+.587*rgba[j+1]+.114*rgba[j+2];if(inspect){sum+=v;min=Math.min(min,v);max=Math.max(max,v);if(v>40)bright++;}if(x>=ix&&x<ix+336&&y>=iy&&y<iy+512){l[n++]=Math.round(v);if(rgba[j+3]!==255)opaqueMismatch++;}}
 if(opaqueMismatch)throw Error('native opaque raster');let adjacent=null;if(!inspect){if(f===0){prev=null;next=0}if(next!==f)throw Error('raw ROI source order');if(prev){let d=0;for(let i=0;i<n;i++)d+=Math.abs(l[i]-prev[i]);adjacent=d/n}prev=l;next++;}
 return {f,sampleCount:n,opaqueMismatch,adjacent,luma:inspect?{mean:sum/(360*640),min,max,bright:bright/(360*640)}:null};};
window.seek(0);
