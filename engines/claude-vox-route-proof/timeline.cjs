(function(g){
 const FPS=60,DURATION=8,FRAMES=FPS*DURATION,A=[-1.8,-.35],J=[-1.15,-.35],B=[1.8,-.35],CAM={x:0,y:.035,z:0,dist:16.1,el:68,az:0,fov:38},BOARD={width:5.10,height:7.0,thick:.028,top:.028};
 const clamp=u=>Math.max(0,Math.min(1,u)),smooth=u=>{u=clamp(u);return u*u*(3-2*u)},grow=(t,a,b)=>smooth((t-a)/(b-a)),lerp=(a,b,u)=>a+(b-a)*u;
 const cubic=(p,t)=>p[0].map((v,i)=>(1-t)**3*v+3*(1-t)**2*t*p[1][i]+3*(1-t)*t*t*p[2][i]+t*t*t*p[3][i]);
 const segments=[[J,[-1.15,.38],[-1.15,1.10],[-.78,1.46]],[[-.78,1.46],[-.41,1.82],[.41,1.82],[.92,1.46]],[[.92,1.46],[1.43,1.10],[1.80,.30],B]];
 const points=[A.slice(),J.slice()];for(const seg of segments)for(let i=1;i<=220;i++)points.push(cubic(seg,i/220));
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),ds=[0];for(let i=1;i<points.length;i++)ds.push(ds.at(-1)+dist(points[i],points[i-1]));
 const FIRST=ds[1],TOTAL=ds.at(-1);
 function at(q){q=Math.max(0,Math.min(TOTAL,q));let a=0,b=ds.length-1;while(b-a>1){const m=(a+b)>>>1;if(ds[m]<=q)a=m;else b=m;}const u=(q-ds[a])/(ds[b]-ds[a]);return [lerp(points[a][0],points[b][0],u),lerp(points[a][1],points[b][1],u)];}
 function clearance(x,z,r){const dx=Math.max(0,Math.abs(x)-.64),dz=Math.max(0,-1.18-z,z+.29);return Math.hypot(dx,dz)-r;}
 function stateAt(t){
 const frame=Math.max(0,Math.min(FRAMES-1,Math.round(t*FPS))),tt=frame/FPS,d=tt<=1.85?FIRST*grow(tt,0,1.85):FIRST+(TOTAL-FIRST)*grow(tt,2.24,8.0),p=at(d),u=at(Math.max(0,d-.018)),v=at(Math.min(TOTAL,d+.018)),yaw=-Math.atan2(v[1]-u[1],v[0]-u[0]),hinge=grow(tt,1.4,2.28),tail=Math.max(0,d-.76),cord=[];
 if(tail>.02){const n=Math.ceil(tail/.045);for(let i=0;i<=n;i++){const q=at(tail*i/n);cord.push([q[0],.053,q[1]]);}}
 return {frame,t:tt,token:[p[0],.035,p[1]],yaw,d,hinge,cord,barrierClearance:clearance(p[0],p[1],.43),titleSwipe:grow(tt,.1,1.0),footer:grow(tt,7.18,7.85),camera:CAM};
 }
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>a.map(v=>v/Math.hypot(...a));
 const rad=Math.PI/180,eye=[CAM.x,CAM.y+CAM.dist*Math.sin(CAM.el*rad),CAM.z+CAM.dist*Math.cos(CAM.el*rad)],forward=norm(sub([CAM.x,CAM.y,CAM.z],eye)),right=norm(cross(forward,[0,1,0])),up=cross(right,forward),tan=Math.tan(CAM.fov*rad/2);
 function boxProject(b){const P=[];for(const x of [b[0],b[3]])for(const y of [b[1],b[4]])for(const z of [b[2],b[5]]){const r=sub([x,y,z],eye),d=dot(r,forward);P.push([dot(r,right)/(d*tan*9/16),dot(r,up)/(d*tan)]);}return {minX:Math.min(...P.map(p=>p[0])),minY:Math.min(...P.map(p=>p[1])),maxX:Math.max(...P.map(p=>p[0])),maxY:Math.max(...P.map(p=>p[1]))};}
 const layout={board:[-2.60,0,-3.55,2.60,.028,3.55],title:[-2.14,.028,-3.47,2.14,.043,-1.73],origin:[-2.38,.028,-1.57,-.92,.043,-1.13],dest:[.92,.028,-1.57,2.38,.043,-1.13],footer:[-1.64,.028,2.40,1.64,.043,3.30],barrier:[-.64,.028,-1.18,.64,.85,-.29]};
 function projectScene(s){const p={};for(const [k,b] of Object.entries(layout))p[k]=boxProject(b);p.token=boxProject([s.token[0]-.43,.028,s.token[2]-.43,s.token[0]+.43,.042,s.token[2]+.43]);p.all={minX:Math.min(...Object.values(p).map(x=>x.minX)),minY:Math.min(...Object.values(p).map(x=>x.minY)),maxX:Math.max(...Object.values(p).map(x=>x.maxX)),maxY:Math.max(...Object.values(p).map(x=>x.maxY))};return p}
 const overlapArea=(a,b)=>Math.max(0,Math.min(a.maxX,b.maxX)-Math.max(a.minX,b.minX))*Math.max(0,Math.min(a.maxY,b.maxY)-Math.max(a.minY,b.minY));
 const api={FPS,DURATION,FRAMES,A,J,B,CAM,BOARD,FIRST,TOTAL,points,ds,at,stateAt,clearance,layout,projectScene,overlapArea};if(typeof module!=='undefined')module.exports=api;else g.NZVOX=api;
})(globalThis);
