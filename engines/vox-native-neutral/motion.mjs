// Original neutral two-wing paper mechanism, exact native per-time hinge state.
export const N=480,FPS=60,DURATION=8,T=.014,THICK=2*T,HX=.38,L=1.75,Y=2.15,FOLD=.09;
const need=(v,m)=>{if(!v)throw Error(m)};
export const cam=Object.freeze({x:0,y:.55,z:0,dist:12,el:62,az:0,fov:41});
export const ROI=Object.freeze([24,280,672,704]);
export function compile(q){need(q&&Object.keys(q).sort().join(',')==='duration,fps,profile'&&q.profile==='paper-hinges-v1'&&q.fps===FPS&&q.duration===DURATION,'closed profile');return Object.freeze({...q})}
const at=f=>{const t=f/FPS,a=2*Math.PI*t/3.6;return {f,t,left:.69+.43*Math.sin(a),right:.69+.43*Math.sin(a+Math.PI/2)}};
export function state(q,f){need(q.profile==='paper-hinges-v1'&&Number.isInteger(f)&&f>=0&&f<N,'native frame');return at(f)}
export function world(side,angle,x,y,z){return [side*(HX+x*Math.cos(angle)-z*Math.sin(angle)),THICK+x*Math.sin(angle)+z*Math.cos(angle),-y]}
export function projection(v){
 const e=cam.el*Math.PI/180,F=640/Math.tan(cam.fov*Math.PI/360),q=[v[0],v[1]-cam.y,v[2]];
 const den=cam.dist-(q[1]*Math.sin(e)+q[2]*Math.cos(e));
 return [360+F*q[0]/den,640-F*(q[1]*Math.cos(e)-q[2]*Math.sin(e))/den]
}
export const folds=Object.freeze([[0,0],[.6,FOLD],[1.1,-FOLD],[L,0]]);
export function geometry(s){
 const points=[];
 for(const [side,a] of [[-1,s.left],[1,s.right]])for(const [x,z] of folds)for(const y of [-Y,Y])for(const o of [0,THICK])points.push(world(side,a,x,y,z+o));
 const projected=points.map(projection),bbox=[Math.min(...projected.map(v=>v[0])),Math.min(...projected.map(v=>v[1])),Math.max(...projected.map(v=>v[0])),Math.max(...projected.map(v=>v[1]))];
 const tipL=projection(world(-1,s.left,L,0,0)),tipR=projection(world(1,s.right,L,0,0));
 return {points,bbox,tipL,tipR};
}
export function check(q){
 let minMargin=Infinity,minHeight=Infinity,maxGap=0,minLag30=Infinity,maxStep=0,minWidth=Infinity,minHeightPx=Infinity,minSideGap=Infinity;
 const rows=[],points=[];
 for(let i=0;i<2*N-1;i++){
  const s=at(i/2),g=geometry(s);minMargin=Math.min(minMargin,g.bbox[0],720-g.bbox[2],g.bbox[1],1280-g.bbox[3]);
  minWidth=Math.min(minWidth,g.bbox[2]-g.bbox[0]);minHeightPx=Math.min(minHeightPx,g.bbox[3]-g.bbox[1]);
  minHeight=Math.min(minHeight,...g.points.map(p=>p[1]));minSideGap=Math.min(minSideGap,Math.min(...g.points.slice(16).map(p=>p[0]))-Math.max(...g.points.slice(0,16).map(p=>p[0])));
  for(const [sg,a] of [[-1,s.left],[1,s.right]])for(const y of [-Y,Y])maxGap=Math.max(maxGap,Math.hypot(...world(sg,a,0,y,0).map((v,j)=>v-[sg*HX,THICK,-y][j])));
  if(i%2===0){rows.push(JSON.stringify(s));points.push([g.tipL,g.tipR])}
 }
 for(let f=0;f<N;f++){need(JSON.stringify(state(q,N-1-f))===rows[N-1-f],'actual analytic grid reverse');if(f)maxStep=Math.max(maxStep,...points[f].map((p,i)=>Math.hypot(p[0]-points[f-1][i][0],p[1]-points[f-1][i][1])));if(f>=30)minLag30=Math.min(minLag30,Math.max(...points[f].map((p,i)=>Math.hypot(p[0]-points[f-30][i][0],p[1]-points[f-30][i][1]))))}
 const r={frames:N,unique:new Set(rows).size,reverse:N,halfFrames:2*N-1,maxGap,minHeight,minMargin,minSideGap,minWidth,minHeightPx,maxStep,minLag30};
 need(r.unique===N&&maxGap<1e-9&&minHeight>=THICK-1e-9&&minMargin>24&&minSideGap>.65&&minWidth>350&&minHeightPx>450&&maxStep<5&&minLag30>30,'two physical paper hinges');return r;
}
