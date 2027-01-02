// New abstract calibration plate, not a geographic map or old route/scene.
export const FPS=30,FRAMES=270,DURATION=9,PROFILES=['ida','volta'],TRACK_HALF=.68,MARKER_RADIUS=.40,TRACK_Y=.14;
export const OBSTACLES=[[-6,3,1,1,1.6],[-6,-4,1,1,1.2],[0,-3,1,1,1.7],[0,4,1,1,1.4],[6,3,1,1,1.3],[6,-5,1,1,1.8]];
const WP=[[-9,6],[-9,0],[-3,0],[-3,-6],[3,-6],[3,-1],[9,-1],[9,-8]];
export function waypoints(profile){if(!PROFILES.includes(profile))throw Error('closed profile');return(profile==='ida'?WP:[...WP].reverse()).map(p=>[...p]);}
const R=x=>Number(x.toFixed(9)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
export function state(native,i){if(!Number.isInteger(i)||i<0||i>=FRAMES)throw Error('native frame index');const p=i/(FRAMES-1),hp=native.pathAt(p),lag=native.pathAt(Math.max(0,p-.025)),intro=smooth(p/.18),fin=smooth((p-.76)/.24);
 // Original native lag-head camera, changing distance/polar/azimuth; new abstract scale and target.
 const tx=lag.x,tz=lag.y,dist=36-7*intro+10*fin,pol=(30+8*intro-10*fin)*Math.PI/180,az=(28-18*smooth(p))*Math.PI/180;
 const camera=[R(tx+dist*Math.sin(pol)*Math.sin(az)),R(dist*Math.cos(pol)),R(tz+dist*Math.sin(pol)*Math.cos(az))],target=[R(tx),0,R(tz-1.7)];
 return {i,p:R(p),x:R(hp.x),z:R(hp.y),segment:Math.floor(p*(native.N-1)),camera,target};
}
export function clearance(x,z,hw=MARKER_RADIUS){return Math.min(...OBSTACLES.map(([bx,bz,w,d])=>Math.hypot(Math.max(0,Math.abs(x-bx)-w/2),Math.max(0,Math.abs(z-bz)-d/2))-hw));}
// Centroid of one actual 48-segment CylinderGeometry top fan triangle.
// Avoid projecting the shared cap-center vertex, whose triangle edge ray test is numerically ambiguous.
export function capFaceSample(q,y){const a=2*Math.PI/48;return [q.x+MARKER_RADIUS*Math.sin(a)/3,y,q.z+MARKER_RADIUS*(1+Math.cos(a))/3];}
