const N=540,FPS=60,FOV=35,W=720,H=1280,aspect=W/H,tan=Math.tan(FOV*Math.PI/360);
const LAYERS=[
 {id:0,x:-.4,z:4,w:2.2,h:3.8,color:'#f2684a',frame:true},
 {id:1,x:.25,z:0,w:2.7,h:4.3,color:'#1f8a86',frame:false},
 {id:2,x:-.8,z:-4,w:3.8,h:5.5,color:'#f7b733',frame:true},
 {id:3,x:1.0,z:-9,w:4.5,h:6.0,color:'#7a5cff',frame:false}
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=n=>Math.round(n*1e9)/1e9;
function state(key,t){
 if(!['trilho-curto','trilho-longo'].includes(key))throw Error('Closed camera path');
 const d=key==='trilho-curto'?3.6:4.2,x=rnd(-d/2+d*clamp(t/9,0,1));
 return {layers:LAYERS,camera:[x,2.2,25],target:[x,2.2,0],fov:FOV};
}
const bounds=(p,c)=>{const s=tan*(c[2]-p.z),a=s*aspect;return {minX:(p.x-p.w/2-c[0])/a,maxX:(p.x+p.w/2-c[0])/a,minY:-c[1]/s,maxY:(p.h-c[1])/s};};
function materialAt(px,py,q){
 const nx=(px+.5)/W*2-1,ny=1-(py+.5)/H*2;
 const hits=[],holes=[];
 for(const p of q.layers){
  const s=tan*(q.camera[2]-p.z),wx=q.camera[0]+nx*s*aspect,wy=q.camera[1]+ny*s;
  const u=(wx-p.x)/p.w+.5,v=1-wy/p.h;
  // Same opaque support post as painted on the native texture, touching y=0.
  if(v>=.895&&v<=1&&u>=.435&&u<=.565){
   if([.46,.54].some(k=>Math.abs(u-k)<.025)||Math.abs(v-.92)<.025||1-v<.025)return null;
   if(v>.92&&u>.46&&u<.54){hits.push(p.id);continue;}
  }
  if(u<.04||u>.96||v<.04||v>.96)continue;
  // Reject points near all analytic alpha edges; no edge anti-alias / texture ambiguity.
  if([.08,.92].some(k=>Math.abs(u-k)<.025||Math.abs(v-k)<.025))return null;
  if(u<.08||u>.92||v<.08||v>.92)continue;
  if(p.frame){
   if([.24,.76].some(k=>Math.abs(u-k)<.025)||[.22,.78].some(k=>Math.abs(v-k)<.025))return null;
   if(u>.24&&u<.76&&v>.22&&v<.78){holes.push(p.id);continue;}
  }
  hits.push(p.id);
 }
 return hits.length?{px,py,front:hits[0],hits,holes:holes.filter(i=>i<hits[0]),color:q.layers[hits[0]].color}:null;
}
function probes(q){
 const selected=new Map();let over=null,aperture=null;
 for(let y=96;y<=1184;y+=24)for(let x=28;x<=692;x+=16){const p=materialAt(x,y,q);if(!p)continue;
 if(!selected.has(p.front))selected.set(p.front,p);
 if(!over&&p.hits.length>1)over=p;
 if(!aperture&&p.holes.length)aperture=p;
 }
 return {layers:[...selected.values()],over,aperture};
}
module.exports={state,bounds,probes,materialAt,LAYERS,N,FPS,W,H,FOV};
