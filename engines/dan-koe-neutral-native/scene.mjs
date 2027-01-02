import {compile,state,check,N,FPS,topology} from './motion.mjs';
const need=(v,m)=>{if(!v)throw Error(m)},cfg=compile({profile:'branch-contact-v1',fps:60,duration:5.5});
const canvas=document.getElementById('c'),real=canvas.getContext('2d',{willReadFrequently:true});
need(real&&canvas.width===1080&&canvas.height===1920,'actual native Canvas2D');
let trace=[],path=null;
const ctx=new Proxy(real,{get(target,key){
 if(key==='beginPath')return()=>{path={};target.beginPath()};
 if(key==='moveTo')return(x,y)=>{target.moveTo(x,y);path.base=[x,y]};
 if(key==='lineTo')return(x,y)=>{target.lineTo(x,y);path.tip=[x,y]};
 if(key==='stroke')return()=>{target.stroke();need(path&&path.base&&path.tip,'native line trace');trace.push({...path,w:target.lineWidth})};
 const v=target[key];return typeof v==='function'?v.bind(target):v;
},set(target,k,v){target[k]=v;return true}});
const roi=document.createElement('canvas');roi.width=250;roi.height=300;const rc=roi.getContext('2d',{willReadFrequently:true});
const sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),x=>x.toString(16).padStart(2,'0')).join('');
const b64=b=>{let s='';for(let i=0;i<b.length;i+=8192)s+=String.fromCharCode(...b.subarray(i,i+8192));return btoa(s)};
function native(f){
 trace=[];const s=state(cfg,f,ctx),pixels=real.getImageData(0,0,1080,1920).data;
 const dark=(x,y)=>{let v=255;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){let u=((Math.round(y)+j)*1080+Math.round(x)+k)*4;v=Math.min(v,(pixels[u]+pixels[u+1]+pixels[u+2])/3)}return v};
 need(trace.length===s.rows.length,'actual stroke count');
 const rows=s.rows.map((b,i)=>{
  const p=trace[i];need(p.w===b.w&&p.base.every((x,j)=>Math.abs(x-b.base[j])<1e-9)&&p.tip.every((x,j)=>Math.abs(x-b.tip[j])<1e-9),'actual Canvas path coordinates');
  const mid=p.base.map((v,j)=>(v+p.tip[j])/2),samples=[dark(...p.base),dark(...mid),dark(...p.tip)];need(samples.every(v=>v<100),'actual painted base midpoint tip');
  return {...b,base:p.base,tip:p.tip,w:p.w,samples};
 });
 need(dark(...s.root)<100,'actual painted fixed root');
 // The measured ROI includes every branch and anchor (no captions, noise, sparks or camera).
 rc.drawImage(canvas,40,360,1000,1200,0,0,250,300);const rgba=rc.getImageData(0,0,250,300).data,gray=new Uint8Array(75000);
 for(let i=0;i<gray.length;i++)gray[i]=Math.round(.2126*rgba[i*4]+.7152*rgba[i*4+1]+.0722*rgba[i*4+2]);
 return {geometry:{f,rows,root:s.root,rootPixel:dark(...s.root)},pixels,gray};
}
window.nzReady={canvas:[1080,1920],fps:FPS,frames:N,renderer:'native Canvas2D',topology,analytic:check(cfg)};
window.nzCapture=async(f,exact=false)=>{
 const a=native(f),jpg=canvas.toDataURL('image/jpeg',.94);
 return {f,geometry:a.geometry,jpg,roi:b64(a.gray),rgba:exact?await sha(a.pixels):null};
};
