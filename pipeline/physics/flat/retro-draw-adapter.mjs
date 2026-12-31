/* Trusted source-only instrumentation of the existing public Retro Collage proof.
 * Only three SHA256-pinned files are loaded. VM + mock canvas is a test harness, not a security sandbox or pixel renderer.
 * No external assets, network, story text, MP4, screenshots, or private data emitted.
 */
import fs from 'node:fs';import path from 'node:path';import vm from 'node:vm';import {createHash} from 'node:crypto';import {measureWheel,measureFixedCamera} from './wheel-contact.mjs';
const PINS={'plan.js':'4713dcded24f0d180c9dd7feb885b3c21d88832334654522951eefcfd27d6be3','story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','scene.js':'cdd408ad3482efdf54bae586186dfd99be71721443429817fdda76a8c9ed6676'};
const identity=()=>[1,0,0,1,0,0];
function product(m,n){const [a,b,c,d,e,f]=m,[A,B,C,D,E,F]=n;return [a*A+c*B,b*A+d*B,a*C+c*D,b*C+d*D,a*E+c*F+e,b*E+d*F+f]}
function point(m,x,y){return [m[0]*x+m[2]*y+m[4],m[1]*x+m[3]*y+m[5]]}
function undo(m,p){const [a,b,c,d,e,f]=m,det=a*d-b*c;if(Math.abs(det)<1e-10)throw Error('singular draw matrix');const x=p[0]-e,y=p[1]-f;return [(d*x-c*y)/det,(-b*x+a*y)/det]}
function canvas(){
 const c={width:1,height:1};let m=identity(),stack=[];
 const gradient={addColorStop(){}};
 const ctx=new Proxy({canvas:c,globalAlpha:1,_affine:()=>[...m],save(){stack.push([...m])},restore(){if(stack.length)m=stack.pop()},translate(x,y){m=product(m,[1,0,0,1,x,y])},rotate(a){m=product(m,[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0])},scale(x,y){m=product(m,[x,0,0,y,0,0])},transform(...v){m=product(m,v)},setTransform(...v){if(v.length!==6)throw Error('unsupported transform');m=v},resetTransform(){m=identity()},measureText(s){return {width:String(s).length*9}},createLinearGradient(){return gradient},createRadialGradient(){return gradient},createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},getImageData(x,y,w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}}},{get:(o,k)=>k in o?o[k]:(()=>{})});
 c.getContext=()=>ctx;return c;
}
export async function auditPinnedRetro(dir){
 const source={};
 for(const [name,expected] of Object.entries(PINS)){const b=fs.readFileSync(path.join(dir,name));if(createHash('sha256').update(b).digest('hex')!==expected)throw Error('public source pin mismatch '+name);source[name]=b.toString('utf8')}
 const Path2D=class{constructor(){return new Proxy({}, {get:()=>()=>{}})}};
 const out=canvas(),c={document:{readyState:'complete',createElement:()=>canvas(),getElementById:()=>out},addEventListener:()=>{},Path2D,console:{error(){}}};c.window=c;vm.createContext(c);
 for(const name of Object.keys(PINS))vm.runInContext(source[name],c,{filename:name,timeout:30000});
 await new Promise(r=>setImmediate(r));if(!c.__ready||c.__error||typeof c.renderAt!=='function'||typeof c.nzState!=='function')throw Error('native draw not initialized');
 const P=c.NZ_COLLAGE_PLAN;if(P.fps!==60||P.duration!==9)throw Error('fixture clock mismatch');
 const put=c.RS.put;let captured=[];
 c.RS.put=function(g,img,x,y,o){if((x===-124||x===124)&&y===40&&Number.isFinite(o?.rot))captured.push({x,y,rot:o.rot,m:g._affine()});return put.apply(this,arguments)};
 const wheels=[[],[]],cameras=[],trace=[];let maxLegError=0,maxPedalError=0,maxNominalContact=0,minMargin=Infinity;
 for(let n=0;n<540;n++){captured=[];c.renderAt(n/60);const q=c.nzState();if(Math.abs(q.t-n/60)>1e-5||captured.length!==2)throw Error('native draw/clock mismatch '+n);
   captured.sort((a,b)=>a.x-b.x);
   for(let i=0;i<2;i++){const w=captured[i],m=w.m,cam=[m[0],m[1],m[2],m[3],m[4]-m[0]*q.x-m[2]*q.y,m[5]-m[1]*q.x-m[3]*q.y],logical=undo(cam,point(m,w.x,w.y));
    cameras.push(cam);
    // Source explicitly uses positive Canvas clockwise; convert to y-up angle and road-relative world coordinate.
    const center=[logical[0]+q.scroll,P.roadY-logical[1]],angle=-w.rot;
    wheels[i].push({frame:n,center,angle,active:true});
    maxNominalContact=Math.max(maxNominalContact,Math.abs(center[1]-P.r));
   }
   for(let i=0;i<2;i++){const k=q.legs[i];maxLegError=Math.max(maxLegError,Math.abs(Math.hypot(k.knee[0]-P.hip[0],k.knee[1]-P.hip[1])-P.leg1),Math.abs(Math.hypot(k.foot[0]-k.knee[0],k.foot[1]-k.knee[1])-P.leg2));maxPedalError=Math.max(maxPedalError,Math.abs(Math.hypot(k.foot[0],k.foot[1]-30)-P.crank))}
   minMargin=Math.min(minMargin,q.x-P.halfWidth,720-(q.x+P.halfWidth));
   trace.push({frame:n,t:q.t,shot:String(Math.floor(q.t/3)),actors:{rigid:{root:[q.x+q.scroll,0]}}});
 }
 const metrics=wheels.map(s=>measureWheel(s,{fps:60,radius:P.r,groundY:0,maxSlipSpeed:.02,maxContactError:.01,minSamples:540})),cam=measureFixedCamera(cameras);
 return {status:metrics.some(x=>x.status==='failed')||cam.status==='failed'?'failed':'incomplete',native_frames:540,draw_calls:1080,frames_per_second:60,wheel_nominal_radius:P.r,road_contact_max:maxNominalContact,wheels:metrics,camera:cam,analytic_leg_length_error:maxLegError,analytic_pedal_radius_error:maxPedalError,nominal_hero_margin_px:minMargin,trace,approval:false,visualQA:'PENDING',publication:false,not_evaluated:['pixel-accurate silhouette/ground contact (paper outline nominal radius, tire pixels not measured)','whole mesh/shape physical collision or bike dynamics','weight transfer/COM, actual friction and terrain','ballistic/gravity (no free flight declared)','perceptual cadence of video (no new render)','artistic QA']};
}
