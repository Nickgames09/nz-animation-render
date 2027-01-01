import crypto from 'node:crypto';
import fs from 'node:fs';
import {inflateSync} from 'node:zlib';
export const W=720,H=1280;
const signature=Buffer.from([137,80,78,71,13,10,26,10]);
const table=Array.from({length:256},(_,n)=>{let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xedb88320^(c>>>1)):(c>>>1);return c>>>0});
const crc32=b=>{let c=0xffffffff;for(let x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0};
const paeth=(a,b,c)=>{const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c};
export function decodeRGBA(buf){
 if(buf.length<33||!buf.subarray(0,8).equals(signature))throw Error('Not PNG');
 let pos=8,w=0,h=0,channels=0,ended=false,ihdr=false;const idats=[];
 while(pos+12<=buf.length){
  const n=buf.readUInt32BE(pos),end=pos+12+n;if(end>buf.length)throw Error('Truncated PNG chunk');
  const typ=buf.subarray(pos+4,pos+8).toString('ascii'),data=buf.subarray(pos+8,pos+8+n);
  if(crc32(buf.subarray(pos+4,pos+8+n))!==buf.readUInt32BE(pos+8+n))throw Error('PNG CRC failure '+typ);
  if(!ihdr&&typ!=='IHDR')throw Error('PNG IHDR must be first');
  if(typ==='IHDR'){
   if(ihdr||n!==13)throw Error('Bad PNG IHDR');ihdr=true;w=data.readUInt32BE(0);h=data.readUInt32BE(4);const [depth,type,comp,filter,interlace]=data.subarray(8);
   if(w!==W||h!==H||depth!==8||(type!==2&&type!==6)||comp||filter||interlace)throw Error('Unsupported exact PNG encoding '+[w,h,depth,type,comp,filter,interlace]);
   channels=type===2?3:4;
  }else if(typ==='IDAT'){idats.push(data)}else if(typ==='IEND'){if(n)throw Error('Bad IEND');ended=true;pos=end;break}
  else if(typ==='tRNS'||(typ[0]===typ[0].toUpperCase()&&typ!=='PLTE'))throw Error('Unsupported critical/transparency PNG chunk '+typ);
  pos=end;
 }
 if(!ended||pos!==buf.length||!idats.length)throw Error('Bad PNG termination');
 const stride=w*channels,raw=inflateSync(Buffer.concat(idats),{maxOutputLength:h*(stride+1)});
 if(raw.length!==h*(stride+1))throw Error('PNG scanline length mismatch');
 const samples=Buffer.alloc(w*h*channels);
 for(let y=0;y<h;y++){const src=y*(stride+1),dst=y*stride,f=raw[src];if(f>4)throw Error('Invalid PNG row filter');
  for(let x=0;x<stride;x++){const a=x>=channels?samples[dst+x-channels]:0,b=y?samples[dst-stride+x]:0,c=y&&x>=channels?samples[dst-stride+x-channels]:0;
   const pred=f===0?0:f===1?a:f===2?b:f===3?((a+b)>>>1):paeth(a,b,c);samples[dst+x]=(raw[src+1+x]+pred)&255;
  }
 }
 if(channels===4)return samples;
 const rgba=Buffer.alloc(w*h*4);for(let i=0,j=0;i<samples.length;i+=3,j+=4){rgba[j]=samples[i];rgba[j+1]=samples[i+1];rgba[j+2]=samples[i+2];rgba[j+3]=255}return rgba;
}
export function readRGBA(path){return decodeRGBA(fs.readFileSync(path))}
export function compareRGBA(a,b,w=W,h=H,roi=[110,325,630,1105]){
 if(a.length!==w*h*4||b.length!==a.length)throw Error('Bad RGBA length');
 let changed=0,roiChanged=0,maxAbs=0,sum=0,roiSum=0,roiPx=0;
 for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(j*w+i)*4;let d=0;
  for(let c=0;c<4;c++){let v=Math.abs(a[o+c]-b[o+c]);d+=v;maxAbs=Math.max(maxAbs,v)}
  if(d)changed++;sum+=d;const inside=i>=roi[0]&&i<roi[2]&&j>=roi[1]&&j<roi[3];if(inside){roiPx++;roiSum+=d;if(d)roiChanged++}}
 return {sha256_a:crypto.createHash('sha256').update(a).digest('hex'),sha256_b:crypto.createHash('sha256').update(b).digest('hex'),exact:a.equals(b),changed_pixels:changed,max_channel_abs:maxAbs,mean_abs_channel:sum/(w*h*4),roi_changed_pixels:roiChanged,roi_mean_abs_channel:roiPx?roiSum/(roiPx*4):0};
}
export function groundWhite(a,w=W,h=H,roi=[65,970,450,1150]){
 let white=0,total=0;
 for(let j=roi[1];j<Math.min(roi[3],h);j++)for(let i=roi[0];i<Math.min(roi[2],w);i++){
  const k=(j*w+i)*4,lo=Math.min(a[k],a[k+1],a[k+2]),hi=Math.max(a[k],a[k+1],a[k+2]);
  if(lo>=240&&hi-lo<=12)white++;total++;
 }
 return {white_pixels:white,pixels:total,fraction:total?white/total:0};
}
