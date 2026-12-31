(function(g){
 const SPEC=typeof module!=='undefined'?require('./spec.json'):g.__HORIZON_SPEC__;
 const FPS=SPEC.fps,FRAMES=Math.round(SPEC.duration*FPS),CUT=SPEC.lastCut;
 const HZ={apex:960,edge:1037,cx:540,R:(540*540+77*77)/(2*77)};HZ.cy=HZ.apex+HZ.R;
 const clip=u=>Math.max(0,Math.min(1,u)),mix=(a,b,v)=>a+(b-a)*v,smooth=u=>{u=clip(u);return u*u*(3-2*u)};
 const nativeCut=names=>{const n=names.length-1,w=names.slice(0,n).map((_,i)=>{const k=n-1-i;return k>=4?18:6+k*.8}),sum=w.reduce((a,b)=>a+b,0)||1;let a=0;
 return names.map((name,i)=>{const at=Math.round(a*(CUT*30/FPS)/sum)*FPS/30;if(i<n)a+=w[i];return {name,at}});};
 const SHOTS=nativeCut(SPEC.worlds);
 const horizon=x=>HZ.cy-Math.sqrt(HZ.R*HZ.R-(x-HZ.cx)**2),theta=x=>Math.asin((x-HZ.cx)/HZ.R);
 const o=SPEC.orbit,up=52+o.extraLift,a0=theta(o.xStart),a1=theta(o.xEnd),timeStart=CUT/FPS,timeEnd=SPEC.duration;
 function stationAt(t){
  const a=mix(a0,a1,clip((t-timeStart)/(timeEnd-timeStart))),x=HZ.cx+Math.sin(a)*HZ.R;
  const center=[x+Math.sin(a)*up,horizon(x)-Math.cos(a)*up],pts=[];
  for(const lx of [-118,118])for(const ly of [-59,59]){const sx=lx*o.nativeScale,sy=ly*o.nativeScale;pts.push([center[0]+sx*Math.cos(a)-sy*Math.sin(a),center[1]+sx*Math.sin(a)+sy*Math.cos(a)]);}
  const box=[Math.min(...pts.map(p=>p[0])),Math.min(...pts.map(p=>p[1])),Math.max(...pts.map(p=>p[0])),Math.max(...pts.map(p=>p[1]))];
  const area=(box[2]-box[0])*(box[3]-box[1]),inside=Math.max(0,Math.min(1080,box[2])-Math.max(0,box[0]))*Math.max(0,Math.min(1920,box[3])-Math.max(0,box[1]));
  return {x,arc:(HZ.R+up)*a,theta:a,center,bbox:box,visibleFraction:Math.max(0,Math.min(1,inside/area)),totalLift:up,scale:o.nativeScale};
 }
 function stateAt(t){
  const frame=Math.max(0,Math.min(FRAMES-1,Math.round(t*FPS))),tt=frame/FPS;
  let i=SHOTS.length-1;while(i>0&&frame<SHOTS[i].at)i--;
  const s=SHOTS[i],station=s.name==='orbit'?stationAt(tt):null;
  return {frame,t:tt,world:s.name,at:s.at,x:station?station.x:SPEC.startX+SPEC.speed*tt,local:tt-s.at/FPS,lift:station?o.extraLift:0,curve:[1037,960,1037],camera:[540,960,HZ.R],station,title:smooth((tt-(timeStart+.18))/(.55-.18))};
 }
 const api={FPS,FRAMES,HZ,SHOTS,stateAt,stationAt};if(typeof module!=='undefined')module.exports=api;else g.NZHorizon=api;
})(globalThis);
