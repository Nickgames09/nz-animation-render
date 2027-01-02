/* Source-only actual Three camera projection; not a raster renderer or a decoded QA substitution. */
const T=require(require('node:path').resolve(process.argv[2])),{state}=require(require('node:path').resolve(process.argv[3]));
const key=process.argv[4],cam=new T.PerspectiveCamera(36,720/1280,.1,100),v=new T.Vector3(),frames=[];
for(let i=0;i<540;i++){const q=state(key,i/60);cam.position.fromArray(q.camera);cam.lookAt(...q.target);cam.updateMatrixWorld(true);
 const right=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,0),up=new T.Vector3().setFromMatrixColumn(cam.matrixWorld,1);
 const projected=q.beads.map(p=>{const c=new T.Vector3(...p.c),sc=c.clone().project(cam),r=c.clone().addScaledVector(right,p.r).project(cam),u=c.clone().addScaledVector(up,p.r).project(cam);return {x:(sc.x+1)*90,y:(1-sc.y)*160,rx:Math.abs(r.x-sc.x)*90,ry:Math.abs(u.y-sc.y)*160};});
 frames.push(projected);
}
function summary(a){const s=[...a].sort((x,y)=>x-y);return {min:s[0],median:s[Math.floor(s.length/2)],max:s.at(-1)}}
// Sum of independent projected center displacements and silhouette-area motion proxy.
// At 0.5s this is physics/readability evidence; no raster/decoded claim.
const windows=[],steps=[];for(let i=1;i<540;i++){const d=frames[i].reduce((v,p,j)=>v+Math.hypot(p.x-frames[i-1][j].x,p.y-frames[i-1][j].y),0);steps.push(d);}
for(let i=30;i<540;i++){let center=0,kinetic=0;for(let j=0;j<3;j++){const a=frames[i-30][j],b=frames[i][j],d=Math.hypot(a.x-b.x,a.y-b.y),rad=Math.sqrt(a.rx*a.ry);center+=d;kinetic+=Math.min(Math.PI*rad*rad,2*rad*d);}windows.push({start:(i-30)/60,center,kinetic});}
const originalBad=[[1.93333,2.43333],[2.43333,2.95],[3.41667,3.91667],[3.91667,4.45],[4.45,5.05],[5.05,5.56667],[5.56667,6.06667],[6.06667,6.56667]];
const bad=originalBad.map(([a,b])=>{const lo=Math.round(a*60),hi=Math.round(b*60);let d=0,k=0;for(let j=0;j<3;j++){const p=frames[lo][j],q=frames[hi][j],v=Math.hypot(p.x-q.x,p.y-q.y),rad=Math.sqrt(p.rx*p.ry);d+=v;k+=Math.min(Math.PI*rad*rad,2*rad*v);}return {a,b,center:d,kinetic:k};});
console.log(JSON.stringify({key,projected_center_30:summary(windows.map(w=>w.center)),projected_kinetic_area_30:summary(windows.map(w=>w.kinetic)),adjacent_center:summary(steps),failure_intervals:bad}));
