import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
export const W=720,H=1280;
export function readRGBA(path){const a=execFileSync('ffmpeg',['-v','error','-i',path,'-map','0:v:0','-pix_fmt','rgba','-f','rawvideo','-'],{maxBuffer:W*H*4+65536});if(a.length!==W*H*4)throw Error('PNG geometry mismatch '+path);return a}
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
