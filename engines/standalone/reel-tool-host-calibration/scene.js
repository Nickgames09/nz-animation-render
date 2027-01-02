const {seg,lerp,clamp,hash,E,disc,rr,text}=RS,F='"Arial Black", Arial, sans-serif',INK='#1d2433',PAPER='#fff9ec',C={teal:'#2ec4b6',yellow:'#ffd166',coral:'#ff6b5e',blue:'#4d8bff',purple:'#8a6bf0',green:'#5dd68a'};
const {state,SCALE,FLOOR}=NZTool;
const TOOL=[{name:'A',does:'',col:'#f1d596',tag:'A'},{name:'B',does:'',col:'#b9d9df',tag:'B'},{name:'C',does:'',col:'#d4c5e1',tag:'C'}];
// NATIVE_TOOL_HELPERS
function line(g,pts,w,col=INK){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.strokeStyle=col;g.lineWidth=w;g.lineCap='round';g.lineJoin='round';g.stroke();}
const SPEC=['#536b87','#9e5e4a','#497b75'];
function specimen(g,i,w,h){g.fillStyle=SPEC[i];g.fillRect(-w/2,-h/2,w,h);ink(g,3);g.strokeRect(-w/2,-h/2,w,h);g.fillStyle=PAPER;g.fillRect(-w/2+5,-h/2+4,Math.min(10,w/5),h-8);}
const SCREEN=Array.from({length:3},(_,i)=>(g,k,w,h)=>{g.fillStyle='#eef2f2';g.fillRect(0,0,w,h);const q=state(i*3,RS.story.calibration.profile);g.save();g.translate(w/2,h/2);g.scale(3,3);specimen(g,i,q.object.w,q.object.h);g.restore();});
function object(g,q){const o=q.object;g.save();g.translate(o.gx,o.gy);g.rotate(o.rot);g.translate(o.dx,0);specimen(g,q.index,o.w,o.h);g.restore();}
function drawHost(g,k){
 const q=state(k.t,RS.story.calibration.profile);
 g.fillStyle='rgba(30,35,51,.15)';g.fillRect(0,FLOOR,720,145);line(g,[[22,FLOOR],[698,FLOOR]],4,INK);
 rr(g,224,q.trayY,151,14,5,'#566273');ink(g,3);rr(g,238,q.trayY+14,12,FLOOR-q.trayY-14,4,'#566273');ink(g,3);rr(g,347,q.trayY+14,12,FLOOR-q.trayY-14,4,'#566273');ink(g,3);
 g.fillStyle='rgba(29,36,51,.20)';g.beginPath();g.ellipse(150,1006,44,9,0,0,Math.PI*2);g.fill();
 for(const l of q.legs){line(g,[[l.start.x,l.start.y],[l.mid.x,l.mid.y],[l.end.x,l.end.y]],15,INK);line(g,[[l.start.x,l.start.y],[l.mid.x,l.mid.y],[l.end.x,l.end.y]],9,C.teal);}
 for(const f of q.feet){rr(g,f.x-18,FLOOR-17,36,17,6,C.yellow);ink(g,3);}
 // Neutral calibration mechanism: trapezoidal chassis and one circular inspection housing, no face/old host.
 g.save();g.translate(q.rootX,q.rootY);g.scale(SCALE,SCALE);
 const chassis=RS.poly([[-56,-160],[56,-160],[72,-42],[44,-4],[-44,-4],[-72,-42]],true);g.fillStyle='#536b87';g.fill(chassis);g.strokeStyle=INK;g.lineWidth=6;g.stroke(chassis);
 rr(g,-21,-112,42,70,4,PAPER);ink(g,4);line(g,[[-10,-76],[10,-76]],5,'#497b75');
 arm(g,'L',...q.leftAngles);arm(g,'R',...q.rightAngles);
 rr(g,-12,-192,24,34,5,'#6f7e8e');ink(g,4);
 g.save();g.translate(0,-256);g.rotate(.11*q.lift);disc(g,0,0,63,'#e3ecee');g.strokeStyle=INK;g.lineWidth=6;g.stroke();disc(g,0,0,33,'#8296a8');g.strokeStyle=INK;g.lineWidth=4;g.stroke();line(g,[[-21,0],[21,0]],5,PAPER);g.restore();
 g.restore();object(g,q);if(q.attached){disc(g,q.right.end.x,q.right.end.y,10.3,C.yellow);ink(g,3);}
}
function qa(t){const q=state(t,RS.story.calibration.profile);const a=q.rightAngles[0]*Math.PI/180,b=(q.rightAngles[0]+q.rightAngles[1])*Math.PI/180,s=q.right.start,fx=s.x+SCALE*(62*Math.sin(a)+58*Math.sin(b)),fy=s.y+SCALE*(62*Math.cos(a)+58*Math.cos(b));const handFK=Math.hypot(fx-q.right.end.x,fy-q.right.end.y);
 const {object:o}=q,co=Math.cos(o.rot),si=Math.sin(o.rot),points=[];for(const x of [o.dx-o.w/2,o.dx+o.w/2])for(const y of [-o.h/2,o.h/2])points.push([o.gx+x*co-y*si,o.gy+x*si+y*co]);const box=[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))];
 const bound=[Math.min(q.rootX-74*SCALE,q.left.end.x-12),q.rootY-355*SCALE,Math.max(q.rootX+74*SCALE,q.right.end.x+12,box[2]),FLOOR];
 return {q,handFK,handGap:q.attached?Math.hypot(fx-o.gx,fy-o.gy):null,supportGap:q.attached?null:Math.abs(box[3]-q.trayY),bounds:bound,objectBox:box,cardClearance:Math.min(bound[1],box[1])-687,captionClearance:1080-bound[3],camera:[1,0,0,1,0,0]};}
function draw(g,k){scene(g,{...k,t:0});bar(g,k);drawHost(g,k);}
globalThis.NZ_TOOL={qa,state};
RS.define({step:60,scenes:Array(3).fill(draw),transition:'cut',transDur:0,caption:{font:F,size:42,y:1080,color:PAPER,hi:C.yellow}});
