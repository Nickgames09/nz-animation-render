import {compile,state,check,FPS,N,RW,HZ_R,CX,CY} from './motion.mjs';
const need=(x,m)=>{if(!x)throw Error(m)};
const cfg=compile({profile:'wheel-arc-v1',fps:60,duration:7.8});
need(gl&&!gl.isContextLost()&&gl.getExtension('EXT_color_buffer_float')&&gl.getExtension('EXT_float_blend'),'actual WebGL2 float pipeline');
need(Math.abs(HZ.R-HZ_R)<1e-9&&SPEC.grain===0,'exact native horizon and no grain');
const ext=gl.getExtension('WEBGL_debug_renderer_info');
const gpu={version:gl.getParameter(gl.VERSION),renderer:gl.getParameter(ext?ext.UNMASKED_RENDERER_WEBGL:gl.RENDERER),vendor:gl.getParameter(ext?ext.UNMASKED_VENDOR_WEBGL:gl.VENDOR)};
need(Object.values(gpu).every(v=>typeof v==='string'&&v&&!/disabled/i.test(v)),'actual GPU context');
WORLDS.neutral={traveller:'wheel',look:`
vec3 sky(vec2 px){return mix(ink(202,211,216),ink(241,238,225),clamp(px.y/1037.,0.,1.));}
vec3 ground(vec2 px){vec2 c=along(px); float d=-c.y;
 vec3 base=mix(ink(110,124,129),ink(151,163,169),smoothstep(0.,380.,d));
 float stripe=1.-smoothstep(2.,4.,abs(d-9.)); float tie=1.-smoothstep(2.,4.,abs(mod(c.x+30.,60.)-30.));
 lit=1.; return mix(mix(base,ink(52,62,68),stripe*.75),ink(80,92,97),tie*.34*(1.-smoothstep(20.,75.,d))); }`,
 lens:0,edge:0,shadow:{dir:[1,.7],len:1.3,tint:[.44,.51,.58],dark:.60},
 key:{from:[-1,-1],wrap:22,hard:1,sun:[.8,.8,.8],amb:[.85,.85,.85]},grade:{exp:1,con:.12,sat:.82,vig:.08,grain:0,bloom:.02},air:[0,0,0,0]};
let current=null,drawMatrix=null;
function disk(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();}
TRAVELLERS.wheel={lean:1,draw(g,t,x){
 need(current&&Math.abs(t-current.t)<1e-8&&Math.abs(x-current.x)<1e-8,'native state mismatch');
 g.save();g.translate(0,-RW);g.rotate(current.roll);drawMatrix=Array.from(['a','b','c','d','e','f'],k=>g.getTransform()[k]);
 disk(g,0,0,RW,'#202b31');disk(g,0,0,RW-20,'#d9d2ac');disk(g,0,0,RW-29,'#353e42');
 // Mechanical rotor: fixed radial spokes, distinct indexing mark, rotating with true arc.
 for(let j=0;j<8;j++){g.save();g.rotate(j*Math.PI/4);g.fillStyle=j===0?'#e3a952':'#e5e5da';g.beginPath();g.moveTo(-13,-28);g.lineTo(-22,-141);g.lineTo(22,-141);g.lineTo(13,-28);g.closePath();g.fill();g.restore();}
 for(let j=0;j<16;j++){g.save();g.rotate(j*Math.PI/8);g.fillStyle=j%2?'#38464e':'#aeb8b8';g.fillRect(-8,-175,16,13);g.restore()}
 disk(g,0,0,37,'#a7acac');disk(g,0,0,22,'#1d272e');disk(g,0,0,8,'#e2dfd2');g.restore();
}};
const out=document.createElement('canvas');out.width=720;out.height=1280;const oc=out.getContext('2d',{willReadFrequently:true});
const q=document.createElement('canvas');q.width=360;q.height=75;const qc=q.getContext('2d',{willReadFrequently:true});
const sha=async b=>{const a=new Uint8Array(await crypto.subtle.digest('SHA-256',b));return Array.from(a,x=>x.toString(16).padStart(2,'0')).join('')};
const base64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
function actual(s){
 const m=window.nzActualMixer.pos,err=Math.max(Math.abs(m[0]-s.x),Math.abs(m[1]-s.y),Math.abs(m[2]-s.theta),Math.abs(m[3]));need(err<.001,'actual native mixer anchor');
 const [a,b,c,d,e,f]=drawMatrix,cos=Math.cos(s.roll),sin=Math.sin(s.roll);
 const transformError=Math.max(Math.abs(a/TRS-cos),Math.abs(b/TRS-sin),Math.abs(c/TRS+sin),Math.abs(d/TRS-cos),Math.abs(e/TRS-TRX),Math.abs(f/TRS-(TRY-RW)));
 need(transformError<1e-7,'actual draw rotation and center');
 const pix=tg.getImageData(0,0,trCanvas.width,trCanvas.height).data,w=trCanvas.width,h=trCanvas.height;
 let loX=w,hiX=-1,loY=h,hiY=-1,opaque=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(pix[(y*w+x)*4+3]>=128){loX=Math.min(loX,x);hiX=Math.max(hiX,x);loY=Math.min(loY,y);hiY=Math.max(hiY,y);opaque++;}
 const bbox=[loX/TRS-TRX,loY/TRS-TRY,(hiX+1)/TRS-TRX,(hiY+1)/TRS-TRY];
 need(Math.max(...bbox.map((v,i)=>Math.abs(v-[-RW,-2*RW,RW,0][i])))<=1/TRS&&opaque>Math.PI*(RW*TRS)**2*.98,'actual painted wheel alpha geometry/contact');
 const center=[m[0]+RW*Math.sin(m[2]),m[1]-RW*Math.cos(m[2])],contact=[center[0]-RW*Math.sin(m[2]),center[1]+RW*Math.cos(m[2])];
 const gap=Math.max(Math.abs(Math.hypot(center[0]-CX,center[1]-CY)-(HZ_R+RW)),Math.hypot(contact[0]-s.x,contact[1]-s.y));
 need(gap<.001&&Math.min(center[0]-RW,1080-center[0]-RW)>12,'actual wheel/ground tangent and safe framing');
 return {f:s.f,pos:m,drawMatrix,bbox,opaque,gap,transformError,mixerError:err,center,roll:s.roll,arc:s.arc};
}
function roiGray(){
 qc.drawImage(out,0,390,720,150,0,0,360,75);const x=qc.getImageData(0,0,360,75).data,g=new Uint8Array(27000);
 for(let i=0;i<g.length;i++)g[i]=Math.round(.2126*x[i*4]+.7152*x[i*4+1]+.0722*x[i*4+2]);return g;
}
function pregrain(){
 // Actual linear framebuffer prior to native film: same physical fixed ROI, no grain or camera motion.
 const raw=new Float32Array(720*150*4);gl.bindFramebuffer(gl.FRAMEBUFFER,frameT.fb);gl.readPixels(0,1280-540,720,150,gl.RGBA,gl.FLOAT,raw);need(gl.getError()===gl.NO_ERROR,'native prefilm float readback');
 gl.bindFramebuffer(gl.FRAMEBUFFER,null);const gray=new Uint8Array(27000);
 const tone=v=>Math.pow(Math.max(0,Math.min(1,v*(2.51*v+.03)/(v*(2.43*v+.59)+.14))),1/2.2);
 for(let y=0;y<75;y++)for(let x=0;x<360;x++){let a=0;for(let dy=0;dy<2;dy++)for(let dx=0;dx<2;dx++){const i=((149-y*2-dy)*720+x*2+dx)*4;need(Number.isFinite(raw[i])&&Number.isFinite(raw[i+1])&&Number.isFinite(raw[i+2]),'actual prefilm finite');a+=.2126*tone(raw[i])+.7152*tone(raw[i+1])+.0722*tone(raw[i+2]);}gray[y*360+x]=Math.round(a*255/4);}
 return gray;
}
window.nzReady={gpu,canvas:[720,1280],fps:FPS,frames:N,grain:0,horizon:[HZ.R,HZ.cx,HZ.cy],analytic:check(cfg)};
window.nzCapture=async(f,exact=false)=>{
 current=state(cfg,f);shoot({world:'neutral',t:current.t,x:current.x,frame:f});gl.finish();need(gl.getError()===gl.NO_ERROR,'actual native shader error');
 oc.drawImage(canvas,0,0);const geom=actual(current),roi=roiGray(),pre=pregrain(),jpg=out.toDataURL('image/jpeg',.94);let exactHash=null;
 if(exact){const p=new Uint8Array(720*1280*4);gl.readPixels(0,0,720,1280,gl.RGBA,gl.UNSIGNED_BYTE,p);need(gl.getError()===gl.NO_ERROR,'actual GL readback');exactHash={gl:await sha(p),output:await sha(oc.getImageData(0,0,720,1280).data),roi:await sha(roi),prefilm:await sha(pre)};}
 return {f,geometry:geom,jpg,roi:base64(roi),pre:base64(pre),exact:exactHash};
};
