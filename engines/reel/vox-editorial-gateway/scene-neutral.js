(()=>{
// EXACT_NATIVE_VOX
let runner,st;
const image=(w,h,fn,o)=>art(w,h,fn,o);
function init(){
 A.title=strip('TRAJETO',62,N,W,22);A.tag=strip(CFG.count===1?'01':'02',42,COL.yellow,N,23);
 for(const [k,c] of Object.entries({a:COL.red,b:COL.yellow,c:COL.teal,d:COL.blue})){
   A[k]=image(72,72,(g,w,h)=>{g.fillStyle=c;g.fillRect(0,0,w,h);});
 }
 // Native paper halftone with a precise nominal circular edge. b=0 fixes contact radius; other cutouts keep torn border.
 for(const [name,c] of [['disc1',COL.red],['disc2',COL.teal]]){
  const im=A[name]=image(136,136,(g)=>disc(g,68,68,68,c),{b:0}),a=im.getContext('2d').getImageData(0,0,im.width,im.height).data;
  let max=0,minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(a[4*(y*im.width+x)+3]>0){const xx=x+.5-im.width/2,yy=y+.5-im.height/2;max=Math.max(max,Math.hypot(xx,yy));minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minY=Math.min(minY,yy);maxY=Math.max(maxY,yy);}
  if(max>69.5||minX> -67||maxX<67||minY> -67||maxY<67)throw Error('native paper disk edge geometry');
 }
 const under=(g,k)=>{
   const q=nativeState(k.t,CFG);g.save();const tr=g.getTransform();
   // Continuous original native board transform, all contact coordinates measured in this composited frame.
   g.fillStyle='#efe7cd';g.fill(RS.wobble([[70,335],[650,338],[655,967],[67,960]],5,55,true,10));
   g.strokeStyle=N;g.lineWidth=18;g.beginPath();g.arc(q.cx,q.cy,q.R+q.r+9,0,RS.TAU);g.stroke();g.beginPath();g.arc(q.cx,q.cy,q.R-q.r-9,0,RS.TAU);g.stroke();
   g.strokeStyle='#c2ae86';g.lineWidth=2;g.beginPath();g.arc(q.cx,q.cy,q.R,0,RS.TAU);g.stroke();
   const contacts=[],rois=[];
   for(const [i,p] of q.items.entries()){
      const img=A['disc'+(i+1)];RS.put(g,img,p.x,p.y,{});
      // Measured contact and viewport on actual draw transform and exact native disk geometry.
      const radial=Math.hypot(p.x-q.cx,p.y-q.cy),scale=Math.hypot(tr.a,tr.b);
      contacts.push({inner:(radial-q.r-(q.R-q.r))*scale,outer:(q.R+q.r-(radial+q.r))*scale});
      const c=tr.transformPoint(new DOMPoint(p.x,p.y));rois.push([c.x-q.r*scale,c.y-q.r*scale,c.x+q.r*scale,c.y+q.r*scale]);
   }
   const separation=q.items.length===2?Math.hypot(q.items[0].x-q.items[1].x,q.items[0].y-q.items[1].y)-2*q.r:999;
   st={q,contacts,rois,separation};g.restore();
 };
 // Exact original board uses its backdrop, decoration, native art sprites, slaps/pop, torn edges and shadows.
 // The moving disks are explicit physical cut-outs in the original under-layer, not decorative jitter or confetti.
 runner=board(COL.blue,[['title',360,180,0,'slap',-1],['tag',360,1100,0,'pop',-1],['a',130,260,0,'pop',-1],['b',590,260,0,'pop',-1],['c',130,1060,0,'pop',-1],['d',590,1060,0,'pop',-1]],{under});
}
function draw(g,k){runner(g,{...k,shakeAmt:0});}
RS.cues=()=>[];RS.define({scenes:[draw],step:60,transition:'cut',init,caption(){}});
window.nzState=()=>st;
})();
