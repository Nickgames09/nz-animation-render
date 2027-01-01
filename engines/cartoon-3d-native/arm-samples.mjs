// Screen-space interior of the solid sleeve, from the actual NZ poses and camera.
import {state,point,cameraAt} from './src/videos/nz/story.ts';
import {W,H} from './pixel-diff.mjs';
const minus=(a,b)=>a.map((x,i)=>x-b[i]);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>a.map(x=>x/Math.hypot(...a));

export function sleeve(f,rgba) {
  const {shoulder,elbow,hand}=state(f);
  const {position,look,fov}=cameraAt(f);
  const forward=unit(minus(look,position)),right=unit(cross(forward,[0,1,0])),up=cross(right,forward);
  function project(pt) {
    const d=minus(point(pt),position), k=H/(2*Math.tan(fov*Math.PI/360)*dot(d,forward));
    return [W/2+k*dot(d,right),H/2-k*dot(d,up)];
  }
  // Exclude the hand and the outer stroke. Check the interior of both segments.
  const seen=new Set(); let dark=0, minimum=255;
  const [hx,hy]=project(hand);
  for (const [from,to] of [[shoulder,elbow],[elbow,hand]]) {
    const a=project(from), b=project(to), dv=minus(b,a), [dx,dy]=unit(dv);
    for(let length=8;length<Math.hypot(...dv)-3;length+=1)for(let offset=-8;offset<=8;offset++) {
      const x=Math.floor(a[0]+length*dx-offset*dy),y=Math.floor(a[1]+length*dy+offset*dx);
      if(Math.hypot(x+.5-hx,y+.5-hy)<25)continue;
      if(x<0||x>=W||y<0||y>=H)throw Error('arm outside camera');
      const index=y*W+x;
      if(seen.has(index))continue;
      seen.add(index);
      const g=rgba[index*4+1];
      if(g<100)dark++;
      minimum=Math.min(minimum,g);
    }
  }
  return {f,interior:seen.size,dark,minimum};
}
