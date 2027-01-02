function findProbes(T,q,cam){
 const centers=q.beads.map(p=>new T.Vector3(...p.c)),spheres=q.beads.map((p,i)=>new T.Sphere(centers[i],p.r)),screen=centers.map(v=>v.clone().project(cam)),rc=new T.Raycaster(),hit=new T.Vector3(),pairs=[[1,0],[0,2]],result=[];
 for(const [front,back] of pairs){
  const a=screen[front],b=screen[back],cx=Math.round((1+(a.x+b.x)/2)*360-.5),cy=Math.round((1-(a.y+b.y)/2)*640-.5);
  let found=null,best=-1;
  for(let dy=-36;dy<=36;dy+=9)for(let dx=-36;dx<=36;dx+=9){
   const x=cx+dx,y=cy+dy;if(x<4||x>715||y<4||y>1275)continue;
   rc.setFromCamera({x:(x+.5)/720*2-1,y:1-(y+.5)/1280*2},cam);
   const hits=[];for(let i=0;i<3;i++){const d=rc.ray.distanceToPoint(centers[i])/q.beads[i].r;if(rc.ray.intersectSphere(spheres[i],hit))hits.push({i,d,distance:hit.distanceTo(rc.ray.origin)});}
   hits.sort((a,b)=>a.distance-b.distance);
   if(hits.length<2||hits[0].i!==front||hits[1].i!==back||hits[0].d>=.86||hits[1].d>=.86)continue;
   const quality=1-Math.max(hits[0].d,hits[1].d);if(quality>best){best=quality;found={x,y,front,back,margin:Math.round(quality*1e6)/1e6};}
  }
  if(found)result.push(found);
 }
 return result;
}
module.exports={findProbes};
