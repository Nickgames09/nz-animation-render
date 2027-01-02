/* Neutral module measurements on fixed native isometric lattice. */
(()=>{
 const N=540,FPS=60,D=9,OX=90,OY=210,groups=5,period=108,drop=54;
 const ranges=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i);
 const make=(xs,ys)=>xs.flatMap(x=>ys.map(y=>[x,y]));
 const profiles={
  quadrados:[make(ranges(-6,-2),ranges(1,5)),make(ranges(1,5),ranges(-6,-2))],
  retangulos:[make(ranges(-6,-3),ranges(0,5)),make(ranges(0,5),ranges(-6,-3))]
 };
 const fail=x=>{throw Error(x)};
 function compile(q){if(!q||typeof q!=='object'||Array.isArray(q)||Object.keys(q).sort().join(',')!=='duration,fps,profile,version'||q.version!==1||q.fps!==FPS||q.duration!==D||!Object.hasOwn(profiles,q.profile))fail('schema');const pads=profiles[q.profile];return {profile:q.profile,pads,total:pads.reduce((s,p)=>s+p.length*groups,0),fps:FPS,duration:D};}
 const color=(p,z)=>p===0?(z%2?'indigo':'azure'):(z%2?'coral':'ochre');
 function state(p,f){
  if(!Number.isSafeInteger(f)||f<0||f>=N)fail('frame');
  const cells=[],g=Math.min(groups-1,Math.floor(f/period)),local=f-g*period;
  for(let i=0;i<p.pads.length;i++){
   // Offset phases: each frame moves at least one real rigid panel, not background jitter.
   const remaining=Math.max(0,drop-Math.floor((local+i+1)/2));
   for(const [x,y] of p.pads[i]){
    for(let z=-1;z<=0;z++)cells.push({x,y,z,dy:0,layer:z,pad:i,c:z===0?'base':'foot'});
    for(let z=1;z<=g;z++)cells.push({x,y,z,dy:0,layer:z,pad:i,c:color(i,z)});
    const target=g+1,z=target+Math.floor(remaining/5),dy=-(remaining%5);
    cells.push({x,y,z,dy,layer:target,pad:i,c:color(i,target)});
   }
  }
  return {f,ox:OX,oy:OY,cells,count:cells.filter(b=>b.layer>0&&5*b.z-b.dy===5*b.layer).length};
 }
 const project=(b)=>[OX+(b.x-b.y)*5-5,Math.round(OY+(b.x+b.y)*2.5-5*b.z+b.dy)];
 function check(p){
  let history=[],prev=null,movingFrames=0,introducedFrames=0,minSeparation=Infinity,maxStep=0,finalPlaced=0,contacts=0,minCrop=Infinity;
  for(let f=0;f<N;f++){const q=state(p,f),key=new Set(),col=new Map(),by=[[],[]],moving=[],introduced=[];
   for(const b of q.cells){const k=[b.x,b.y,b.z].join(',');if(key.has(k))fail('occupied lattice');key.add(k);
    const xy=[b.x,b.y].join(','),a=col.get(xy)||[];a.push(b);col.set(xy,a);
    const [x,y]=project(b);if(x<7||x+10>173||y<71||y+11>264)fail('crop '+f+' '+x+' '+y);
    minCrop=Math.min(minCrop,x-7,173-(x+10),y-71,264-(y+11));by[b.pad].push([x,x+10]);}
   for(const a of col.values()){
    a.sort((x,y)=>(5*x.z-x.dy)-(5*y.z-y.dy));for(let i=0;i<a.length;i++){
     const b=a[i],h=5*b.z-b.dy,below=i?5*a[i-1].z-a[i-1].dy+5:-5;
     if(h<below)fail('physical penetration');if(h===5*b.layer){if(h!==below)fail('static unsupported');contacts++;}
     if(prev){const old=prev.get([b.x,b.y,b.layer].join(','));if(old!==undefined){const step=old-h;if(step<0||step>1)fail('physical step');maxStep=Math.max(maxStep,step);if(step>0)moving.push(b);}else introduced.push(b);}
    }
   }
   if(moving.length)movingFrames++;else if(introduced.length)introducedFrames++;else if(f)fail("unchanged assembly");
   const sep=Math.min(...by[1].map(a=>a[0]))-Math.max(...by[0].map(a=>a[1]));minSeparation=Math.min(minSeparation,sep);if(sep<6)fail('projected pad overlap');
   if(f&&q.count<finalPlaced)fail('count reversed');finalPlaced=q.count;
   prev=new Map(q.cells.map(b=>[[b.x,b.y,b.layer].join(','),5*b.z-b.dy]));history.push(JSON.stringify(q));
  }
  if(finalPlaced!==p.total)fail('incomplete');for(let f=N-1;f>=0;f--)if(history[f]!==JSON.stringify(state(p,f)))fail('non deterministic');
  return {frames:N,reverseEqual:N,movingFrames,introducedFrames,finalPlaced,minSeparation,maxStep,contacts,minCrop};
 }
 globalThis.NZ_PIXEL={compile,state,check,project};
})();
