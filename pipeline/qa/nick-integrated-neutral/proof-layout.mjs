// Isolated Nick QA helper. Requires native measured ink and actual subject bounds.
// Left text lane is a proof composition choice, NOT an official right-side safe-margin percentage.
export const PROOF_SIZE=Object.freeze({w:1080,h:1920});
const {w:W,h:H}=PROOF_SIZE;
const TOP=Math.ceil(H*.12),BOTTOM=Math.floor(H*.8);
const LEFT=[64,TOP,W/2,BOTTOM],GAP=30;
const finite=n=>typeof n==='number'&&Number.isFinite(n);
const rect=r=>Array.isArray(r)&&r.length===4&&r.every(finite)&&r[0]<r[2]&&r[1]<r[3];
const fitIn=(r,b)=>r[0]>=b[0]&&r[1]>=b[1]&&r[2]<=b[2]&&r[3]<=b[3];
export const clear=(a,b)=>Math.max(b[0]-a[2],a[0]-b[2],b[1]-a[3],a[1]-b[3]);
const add=(r,x,y)=>[r[0]+x,r[1]+y,r[2]+x,r[3]+y];
export function assertScreenFrame(actor,head){
 if(!rect(actor)||!rect(head)||!fitIn(head,[0,0,W,H]))throw Error('native head/clipping outside render');
 if(clear(actor,[0,0,W,H])>=0)throw Error('native actor absent');
}
export function chooseTextLayout(frames,captionInk,tagInk,diagnose){
 if(!Array.isArray(frames)||!frames.length||!rect(captionInk)||!rect(tagInk))throw Error('invalid native proof geometry');
 for(const f of frames)assertScreenFrame(f.actor,f.head);
 // Explicit single stable placement over ALL actual frames in a shot, or fail; no per-frame jitter.
 const boxes=(r)=>{
   const width=r[2]-r[0],height=r[3]-r[1],left=Math.ceil(LEFT[0]),right=Math.floor(LEFT[2]-width);
   const top=Math.ceil(LEFT[1]),bottom=Math.floor(LEFT[3]-height);
   if(left>right||top>bottom)return [];
   const xs=Array.from(new Set([left,Math.round((left+right)/2),right]));
   const ys=Array.from(new Set([top,Math.ceil(top+(bottom-top)*.25),Math.round((top+bottom)/2),Math.floor(top+(bottom-top)*.75),bottom]));
   return ys.flatMap(y=>xs.map(x=>({x:x-r[0],y:y-r[1],box:[x,y,x+width,y+height]}))).filter(v=>fitIn(v.box,LEFT));
 };
 const free=r=>frames.every(f=>clear(r,f.actor)>=GAP&&clear(r,f.head)>=GAP&&(f.prop===undefined||(rect(f.prop)&&clear(r,f.prop)>=GAP)));
 const capAll=boxes(captionInk),tagAll=boxes(tagInk);
 const cap=capAll.filter(v=>free(v.box)),tag=tagAll.filter(v=>free(v.box));
 const candidates=cap.flatMap(c=>tag.filter(t=>clear(c.box,t.box)>=GAP).map(t=>({caption:c,tag:t})));
 if(typeof diagnose==='function'){
  const stats=all=>all.map(v=>({box:v.box,rejected:frames.flatMap((f,n)=>clear(v.box,f.actor)<GAP||clear(v.box,f.head)<GAP||(f.prop!==undefined&&(!rect(f.prop)||clear(v.box,f.prop)<GAP))?[n]:[])}));
  diagnose({lane:LEFT,gap:GAP,caption:{total:capAll.length,free:cap.length,grid:stats(capAll)},tag:{total:tagAll.length,free:tag.length,grid:stats(tagAll)},pairs:candidates.length});
 }
 if(!candidates.length)throw Error('no clear left text placement for all native frames');
 // Caption lower, name/level higher. Geometry chooses a single deterministic pair; no claim of official right margin.
 candidates.sort((a,b)=>(b.caption.box[3]-a.caption.box[3])||(a.tag.box[1]-b.tag.box[1])||(a.caption.box[0]-b.caption.box[0])||(a.tag.box[0]-b.tag.box[0]));
 return candidates[0];
}
export function assertOverlayBox(layout,actualCaption,actualTag,frame){
 assertScreenFrame(frame.actor,frame.head);
 if(!rect(actualCaption)||!rect(actualTag)||!fitIn(actualCaption,LEFT)||!fitIn(actualTag,LEFT))throw Error('native overlay outside proof safe lane');
 if(!fitIn(actualCaption,layout.caption.box)||!fitIn(actualTag,layout.tag.box))throw Error('actual overlay exceeds measured ink');
 for(const b of [actualCaption,actualTag]){
   if(clear(b,frame.actor)<GAP||clear(b,frame.head)<GAP||frame.prop!==undefined&&(!rect(frame.prop)||clear(b,frame.prop)<GAP))throw Error('overlay occludes subject');
 }
 if(clear(actualCaption,actualTag)<GAP)throw Error('overlay collides');
 return true;
}

// Native portrait layout requires the head-centre in [.30,.70]. Keep head at .65 and reserve the left lane.
export function rearTrackingCamera(hb){
 if(!hb||!finite(hb.cx))throw Error('native rear head centre unavailable');
 const h=295;return {x:hb.cx-(.65-.5)*W*h/H,y:-87,h,rot:0};
}
