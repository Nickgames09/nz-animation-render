// Numerical diagnostics only; no pixel bytes or creative state in output.
import {createHash} from 'node:crypto';
const sha=b=>createHash('sha256').update(b).digest('hex');
export function rgbaDiff(a,b,w,h){
 if(!Buffer.isBuffer(a)||!Buffer.isBuffer(b)||a.length!==w*h*4||b.length!==a.length)throw Error('bad RGBA shape');
 let changed=0,channels=[0,0,0,0],abs=[0,0,0,0],max=[0,0,0,0],x0=w,y0=h,x1=-1,y1=-1;
 for(let i=0;i<a.length;i+=4){let diff=false;for(let j=0;j<4;j++){const d=Math.abs(a[i+j]-b[i+j]);if(d){diff=true;channels[j]++;abs[j]+=d;max[j]=Math.max(max[j],d);}}
  if(diff){changed++;const k=i/4,x=k%w,y=Math.floor(k/w);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
 }
 return {equal:changed===0,expected_sha256:sha(a),actual_sha256:sha(b),changed_pixels:changed,total_pixels:w*h,bbox:changed?[x0,y0,x1+1,y1+1]:null,channel_changed:channels,channel_mad:abs.map(d=>d/(w*h)),channel_max:max};
}
export function byteDiff(a,b){
 if(!Buffer.isBuffer(a)||!Buffer.isBuffer(b)||a.length!==b.length)throw Error('bad byte shape');
 let changed=0,abs=0,max=0;for(let i=0;i<a.length;i++){const d=Math.abs(a[i]-b[i]);if(d)changed++;abs+=d;max=Math.max(max,d);}
 return{equal:changed===0,expected_sha256:sha(a),actual_sha256:sha(b),changed,total:a.length,mad:abs/a.length,max};
}
export function contextDiff(a,b){
 const d={};for(const k of new Set([...Object.keys(a),...Object.keys(b)])){if(JSON.stringify(a[k])!==JSON.stringify(b[k]))d[k]={expected:a[k]??null,actual:b[k]??null};}return d;
}
export function compare(expected,actual,w=720,h=1280){
 const rgba=rgbaDiff(expected.rgba,actual.rgba,w,h),roi=byteDiff(expected.roi,actual.roi),stateEqual=expected.state===actual.state,jpegEqual=expected.jpeg===actual.jpeg;
 return {jpeg_equal:jpegEqual,expected_jpeg_sha256:expected.jpeg,actual_jpeg_sha256:actual.jpeg,state_equal:stateEqual,expected_state_sha256:sha(expected.state),actual_state_sha256:sha(actual.state),roi,rgba,context_before_changes:contextDiff(expected.before,actual.before),context_after_changes:contextDiff(expected.after,actual.after),strict_equal:jpegEqual&&stateEqual&&roi.equal&&rgba.equal};
}
