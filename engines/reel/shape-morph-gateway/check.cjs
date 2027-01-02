const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
globalThis.NZ_MORPH_TEST={};let def;const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),lerp=(a,b,t)=>a+(b-a)*t,io3=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
const g=new Proxy({createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)});
globalThis.RS={story:JSON.parse(fs.readFileSync(process.argv[3])),clamp,lerp,E:{io3},seg:(t,a,b,e='lin')=>e==='io3'?io3(clamp((t-a)/(b-a))):clamp((t-a)/(b-a)),text:()=>{},disc:()=>{},mix:(a,b,t)=>a,poly:p=>p,define:d=>def=d};
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));def.init();
const {shapes,tune,signedArea,TA}=NZ_MORPH_TEST;
function cross(a,b,c){return(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])}
function intersect(a,b,c,d){return cross(a,b,c)*cross(a,b,d)<-1e-10&&cross(c,d,a)*cross(c,d,b)<-1e-10}
assert.equal(def.step,60);assert.equal(def.scenes.length,6);assert.equal(shapes.length,4);assert(shapes.every(p=>p.length===160));
let minx=Infinity,maxx=-Infinity,miny=Infinity,maxy=-Infinity,maxAreaError=0,maxStep=0,minGap=Infinity,prev=null,moving=0;
const forward=[];
for(let i=0;i<576;i++){
 const t=i/60,o=tune(t),p=o.p;forward.push(JSON.stringify(o));assert.equal(p.length,160);const area=signedArea(p);maxAreaError=Math.max(maxAreaError,Math.abs(area-TA));assert(area>0);
 for(let j=0;j<p.length;j++){const a=p[j],b=p[(j+1)%p.length];minGap=Math.min(minGap,Math.hypot(a[0]-b[0],a[1]-b[1]));for(let k=j+2;k<p.length;k++){if(j===0&&k===p.length-1)continue;assert(!intersect(a,b,p[k],p[(k+1)%p.length]),'self crossing at '+i+' '+j+' '+k)}}
 const sp=p.map(([x,y])=>[o.x+o.s*(x*Math.cos(o.rot)-y*Math.sin(o.rot)),o.y+o.s*(x*Math.sin(o.rot)+y*Math.cos(o.rot))]);let step=0;
 for(let j=0;j<sp.length;j++){const [x,y]=sp[j];assert(Number.isFinite(x)&&Number.isFinite(y));minx=Math.min(minx,x);maxx=Math.max(maxx,x);miny=Math.min(miny,y);maxy=Math.max(maxy,y);if(prev)step=Math.max(step,Math.hypot(x-prev[j][0],y-prev[j][1]));}
 if(prev&&step>.01)moving++;maxStep=Math.max(maxStep,step);prev=sp;def.scenes[0](g,{t});
}
for(let i=575;i>=0;i--)assert.equal(JSON.stringify(tune(i/60)),forward[i],'reverse mismatch '+i);
assert(maxAreaError<1e-8);assert(minGap>.005);assert(minx>=38&&maxx<=682&&miny>=190&&maxy<=910,'outside safe art bounds '+[minx,maxx,miny,maxy]);assert(maxStep<12);assert(moving===575);
console.log(JSON.stringify({frames:576,vertices:160,maxAreaError,minGap,minx,maxx,miny,maxy,maxStep,intersections:0,reverse:576,moving}));
