import * as THREE from 'three';
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {stateAt,compile,FPS,FRAME_COUNT} from './timeline.mjs';
import cfg from './config.mjs';
// STAGE_GENERIC_INSERT
// CANDIDATE_INSERT
const selected=compile(cfg),c=document.getElementById('c'),stage=new Stage(c,{w:432,look:{ghost:.12,glow:.25,sat:1.08,exposure:1.32}}),g=NZ_STAGE_CAL.build(selected,stage);
let last=null,lag=[],next=0;
// Technical readback of current A (before ghost/interlace/post; no effect on saved canvas).
const readback=new THREE.WebGLRenderTarget(432,768,{type:THREE.UnsignedByteType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,depthBuffer:false});
const copy=new THREE.ShaderMaterial({uniforms:{t:{value:stage.A.texture}},depthTest:false,depthWrite:false,vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;varying vec2 vU;void main(){gl_FragColor=vec4(clamp(texture2D(t,vU).rgb,0.,1.),1.);}'});
function pose(t){last=NZ_STAGE_CAL.apply(selected,g,stateAt(t,selected.profile));}
window.seek=t=>{stage.render(t,pose);stage.r.getContext().finish();return {state:last,frame:NZ_STAGE_CAL.frame(g)}};
window.expectedState=t=>stateAt(t,selected.profile);
window.nzCheck=()=>{if(THREE.REVISION!=='169'||stage.A.width!==432||stage.A.height!==768||c.width!==1080||c.height!==1920||Math.abs(c.getBoundingClientRect().width-720)>.01||Math.abs(c.getBoundingClientRect().height-1280)>.01)throw Error('exact native Stage grid');
 const cases=['blocos','prismas'].map(profile=>{const q=compile({version:1,profile,fps:30,duration:12});return NZ_STAGE_CAL.check(q,NZ_STAGE_CAL.build(q),i=>stateAt(i/FPS,profile))});cases.push(NZ_STAGE_CAL.check(selected,g,i=>stateAt(i/FPS,selected.profile)));return{revision:THREE.REVISION,nativeRaster:[432,768],canvas:[1080,1920],output:[720,1280],cases};};
window.nzRead=(f,inspect)=>{stage.pass(copy,readback);const width=392,height=620,rgba=new Uint8Array(width*height*4);stage.r.readRenderTargetPixels(readback,20,74,width,height,rgba);stage.r.setRenderTarget(null);
 const l=new Uint8Array(width*height);let n=0,opaqueMismatch=0,sum=0,min=255,max=0,bright=0;
 for(let i=0;i<rgba.length;i+=4){const q=.299*rgba[i]+.587*rgba[i+1]+.114*rgba[i+2];l[n++]=Math.round(q);if(rgba[i+3]!==255)opaqueMismatch++;sum+=q;min=Math.min(min,q);max=Math.max(max,q);if(q>40)bright++;}
 if(opaqueMismatch)throw Error('current native Stage A readback not opaque');let sameParity=null;if(!inspect){if(f===0){lag=[];next=0}if(next!==f)throw Error('native source ROI order');if(lag.length===2){let d=0;for(let i=0;i<n;i++)d+=Math.abs(l[i]-lag[0][i]);sameParity=d/n;}lag.push(l);if(lag.length>2)lag.shift();next++;}
 return {f,sampleCount:n,opaqueMismatch,sameParity,luma:inspect?{mean:sum/n,min,max,bright:bright/n}:null,source:'pre-post Stage A'};};
window.seek(0);
