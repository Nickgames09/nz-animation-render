/* Neutral liminal depth/light/mechanical occlusion calibration; original geometry.
 * Uses the existing Reel/Three runtime and native R3.mesh/box. No prior set or props.
 */
(()=>{
const T=THREE,W=720,H=1280,N=540,eps=1e-7;
const check=(p,m)=>{if(!p)throw Error(m)};
function compile(q){check(q&&Object.keys(q).sort().join(',')==='duration,fps,profile'&&q.duration===9&&q.fps===60&&q.profile==='depth-panel-v1','profile');return Object.freeze({...q})}
function state(p,f){
 check(p.profile==='depth-panel-v1'&&Number.isInteger(f)&&f>=0&&f<N,'frame');
 const u=f/(N-1), x=-.80+1.60*u;
 return {frame:f,camera:[-.55+.45*u,1.81,7-10*u],target:[.06,2.02,-12],panel:[x,1.65,-12],light:1.30+.50*u};
}
const mat=(color)=>new T.MeshLambertMaterial({color,side:T.DoubleSide});
function build(p){
 const scene=new T.Scene();scene.background=new T.Color('#78818d');scene.fog=new T.Fog('#78818d',15,40);
 const camera=new T.PerspectiveCamera(52,W/H,.08,70),ambient=new T.HemisphereLight('#f2f4ff','#3f424a',1.30),light=new T.DirectionalLight('#fff3de',2.0);light.position.set(-2,4,5);scene.add(ambient,light);
 const floor=mat('#6f7982'),wall=mat('#81919b'),dark=mat('#374550'),mid=mat('#617482'),panelMat=mat('#b68e65'),rail=mat('#28343b');
 const box=(w,h,d,m,x,y,z)=>{const b=R3.box(w,h,d,m,x,y,z);scene.add(b);return b};
 box(7,.12,31,floor,0,-.06,-3.5);
 box(7,.10,31,dark,0,4.62,-3.5);
 for(const s of [-1,1]){
  box(.12,4.6,31,wall,s*3.5,2.3,-3.5);
  for(let z=10;z>=-16;z-=3.25){
   box(.13,4.6,.24,mid,s*3.38,2.3,z);
   box(.1,.08,3.10,dark,s*3.32,.12,z-1.6);
  }
 }
 // Original neutral repeating bays, no historic wall covering, labels, or objects.
 for(let z=10;z>=-16;z-=3.25){
  box(7,.16,.24,mid,0,4.47,z);
  box(6.72,.018,.09,mid,0,.012,z);
 }
 box(7,4.6,.12,wall,0,2.3,-18);
 const lower=box(5.1,.08,.22,rail,0,.29,-12);
 const upper=box(5.1,.08,.22,rail,0,3.01,-12);
 const slider=box(2.30,2.64,.12,panelMat,0,1.65,-12);
 const stripe=R3.box(.12,2.50,.01,mid,-.70,0,.065);slider.add(stripe);
 const beam=box(.32,3.42,.32,dark,.10,1.71,-9.65);
 return {scene,camera,ambient,slider,beam,lower,upper};
}
function apply(p,g,f){
 const s=state(p,f);g.camera.position.set(...s.camera);g.camera.lookAt(...s.target);g.camera.updateMatrixWorld(true);g.slider.position.set(...s.panel);g.ambient.intensity=s.light;g.scene.updateMatrixWorld(true);return s;
}
function measure(g){
 const cam=g.camera,slider=g.slider;
 const corners=[];
 for(const x of [-1.15,1.15])for(const y of [-1.32,1.32])for(const z of [-.06,.06]){
  const a=slider.localToWorld(new T.Vector3(x,y,z)),d=a.clone().project(cam);check(d.z>-1&&d.z<1,'depth clip');corners.push([(d.x+1)*W/2,(1-d.y)*H/2])
 }
 const l=Math.min(...corners.map(x=>x[0])),r=Math.max(...corners.map(x=>x[0])),t=Math.min(...corners.map(x=>x[1])),b=Math.max(...corners.map(x=>x[1]));
 check(l>=12&&r<=W-12&&t>=12&&b<=H-12&&r-l>=32&&b-t>=32,'framing');
 let visible=0,blocked=0;
 const ray=new T.Raycaster(),origin=cam.position.clone();
 for(const x of [-.95,-.48,0,.48,.95])for(const y of [-1.0,0,1.0]){
  const v=slider.localToWorld(new T.Vector3(x,y,.061)),dir=v.clone().sub(origin);ray.set(origin,dir.clone().normalize());ray.far=dir.length()-eps;
  const oc=ray.intersectObject(g.beam,false);if(oc.length)blocked++;else visible++;
 }
 const sb=new T.Box3().setFromObject(slider),lb=new T.Box3().setFromObject(g.lower),ub=new T.Box3().setFromObject(g.upper);
 const gap=Math.max(Math.abs(sb.min.y-lb.max.y),Math.abs(sb.max.y-ub.min.y));
 check(gap<eps,'rail contact');check(Math.abs(g.camera.position.x)<3.15&&g.camera.position.y>.2&&g.camera.position.y<4.2&&g.camera.position.z>-8&&g.camera.position.z<11.5,'camera clearance');
 check(sb.min.x>=-2.55&&sb.max.x<=2.55&&!sb.intersectsBox(new T.Box3().setFromObject(g.beam)),'panel clearance');
 return {box:[l,t,r,b],visible,blocked,gap,depth:slider.position.distanceTo(cam.position)};
}
function checkAll(p,g){
 const traces=[],stats={frames:N,reverse:N,unique:0,contactGap:0,wallCollisions:0,minVisible:15,occlusionFrames:0,depthRange:0,maxCameraStep:0,maxPanelStep:0,minProjectedArea:Infinity},ds=[];
 let prev;
 for(let f=0;f<N;f++){
  const s=apply(p,g,f),m=measure(g);check(m.visible>=3,'visible panel');traces.push(JSON.stringify([s,m]));ds.push(m.depth);
  stats.contactGap=Math.max(stats.contactGap,m.gap);stats.minVisible=Math.min(stats.minVisible,m.visible);stats.occlusionFrames+=Number(m.blocked>0);stats.minProjectedArea=Math.min(stats.minProjectedArea,(m.box[2]-m.box[0])*(m.box[3]-m.box[1]));
  if(prev){stats.maxCameraStep=Math.max(stats.maxCameraStep,Math.hypot(...s.camera.map((x,i)=>x-prev.camera[i])));stats.maxPanelStep=Math.max(stats.maxPanelStep,Math.hypot(...s.panel.map((x,i)=>x-prev.panel[i])))}prev=s;
 }
 for(let f=N-1;f>=0;f--){const s=apply(p,g,f),m=measure(g);check(JSON.stringify([s,m])===traces[f],'reverse state/geometry')}
 stats.unique=new Set(traces).size;stats.depthRange=Math.max(...ds)-Math.min(...ds);
 check(stats.unique===N&&stats.occlusionFrames>=100&&stats.depthRange>8&&stats.maxCameraStep<.05&&stats.maxPanelStep<.01,'physical motion');
 return stats;
}
globalThis.NZ_LIMINAL=Object.freeze({compile,state,build,apply,measure,check:checkAll});
})();
