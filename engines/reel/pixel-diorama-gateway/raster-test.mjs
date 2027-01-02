/* Test-only logical 180x320 raster for the exact native tile and paint calls. No browser or substitute renderer deliverable. */
import fs from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const rgba=s=>{if(!/^#[0-9a-f]{6}$/i.test(s))throw Error('unexpected color '+s);return (parseInt(s.slice(1),16)+1)>>>0};
function surface(w,h,base=1){const data=new Uint32Array(w*h),stack=[];let scale=base,fill='#ffffff';const g={
 set fillStyle(x){fill=x},get fillStyle(){return fill},save(){stack.push(scale)},restore(){scale=stack.pop()},scale(x,y){assert.equal(x,y);scale*=x},
 fillRect(x,y,a,b){const c=rgba(fill),l=Math.round(x*scale),t=Math.round(y*scale),r=Math.round((x+a)*scale),d=Math.round((y+b)*scale);for(let j=Math.max(0,t);j<Math.min(h,d);j++)for(let i=Math.max(0,l);i<Math.min(w,r);i++)data[j*w+i]=c},
 drawImage(src,x,y){assert.equal(scale,1);assert.ok(Number.isInteger(x)&&Number.isInteger(y));for(let j=0;j<src.h;j++)for(let i=0;i<src.w;i++){const v=src.data[j*src.w+i];if(v&&x+i>=0&&x+i<w&&y+j>=0&&y+j<h)data[(y+j)*w+x+i]=v}}
 };return{w,h,data,getContext:()=>g};}
const c={window:null,RS:{mk:(w,h)=>surface(w,h)},console};c.window=c;vm.createContext(c);for(const f of ['plan.js','tile-adapter.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);
const gray=v=>{v--;return .2126*((v>>16)&255)+.7152*((v>>8)&255)+.0722*(v&255)};
function mad(a,b){let s=0;for(let i=0;i<a.length;i++)s+=Math.abs(a[i]-b[i]);return s/a.length}
for(const request of JSON.parse(fs.readFileSync('examples.json'))){
 const p=c.NZ_PIXEL.compile(request),frames=[],hashes=[],w=180,h=320,ss=surface(w,h,.25);let freezeAnchor=0,maxBelow=0,lagMin=Infinity,lagMedian=[],minLuma=Infinity,minRange=Infinity,minBright=Infinity;
 for(let f=0;f<540;f++){const q=c.NZ_PIXEL.state(p,f);c.NZ_PIXEL_DRAW.paint(ss.getContext(),q);
  hashes.push(createHash('sha256').update(Buffer.from(ss.data.buffer)).digest('hex'));
  const l=Float32Array.from(ss.data,gray);frames.push(l);let sum=0,lo=255,hi=0,bright=0;for(const x of l){sum+=x;lo=Math.min(lo,x);hi=Math.max(hi,x);if(x>40)bright++;}
  minLuma=Math.min(minLuma,sum/l.length);minRange=Math.min(minRange,hi-lo);minBright=Math.min(minBright,bright/l.length);
  if(f>0){const m=mad(l,frames[freezeAnchor]);if(m>=255*Math.pow(10,-50/20))freezeAnchor=f;else maxBelow=Math.max(maxBelow,f-freezeAnchor);}
  if(f>=30){const m=mad(l,frames[f-30]);lagMin=Math.min(lagMin,m);lagMedian.push(m);}
 }
 const result={profile:p.profile,logicalRasterUnique:new Set(hashes).size,adjacentDuplicates:hashes.slice(1).filter((h,i)=>h===hashes[i]).length,minLag30:lagMin,medianLag30:lagMedian.sort((x,y)=>x-y)[Math.floor(lagMedian.length/2)],maxBelowProxyFrames:maxBelow,minLuma,minRange,minBright,sourceOnly:true};
 console.log(JSON.stringify(result));assert.equal(result.logicalRasterUnique,540);assert.equal(result.adjacentDuplicates,0);assert.ok(maxBelow<30);assert.ok(lagMin>.806);assert.ok(minLuma>=40&&minRange>=60&&minBright>=.4);
}
