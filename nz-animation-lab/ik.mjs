// Two-bone planar IK, screen coordinates. Pure function, no dependencies.
export function solveIK(root,target,a,b,bend=1){
 if(![root.x,root.y,target.x,target.y,a,b].every(Number.isFinite)||a<=0||b<=0||![1,-1].includes(bend))throw new RangeError('Invalid IK input');
 const dx=target.x-root.x,dy=target.y-root.y,d=Math.hypot(dx,dy);
 const ux=d?dx/d:1,uy=d?dy/d:0;
 const r=Math.max(Math.abs(a-b),Math.min(a+b,d));
 const end={x:root.x+ux*r,y:root.y+uy*r};
 const along=r?(a*a-b*b+r*r)/(2*r):0;
 const h=Math.sqrt(Math.max(0,a*a-along*along));
 const joint={x:root.x+ux*along-uy*h*bend,y:root.y+uy*along+ux*h*bend};
 return {root:{...root},joint,end,error:Math.hypot(end.x-target.x,end.y-target.y),reachable:d>=Math.abs(a-b)&&d<=a+b};
}
