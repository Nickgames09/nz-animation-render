// NZ uses the original model and original leader DOM. Retimed camera and deterministic safe-area layout only.
import {motionAt,labelAt,FPS,DURATION,FRAME_COUNT} from './timeline.mjs';
const box3=new THREE.Box3(),p3=new THREE.Vector3(),rank=L.map((_,i)=>i);
function modelBounds(){
 let x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity;
 for(const p of parts){box3.setFromObject(p);
  for(const x of [box3.min.x,box3.max.x])for(const y of [box3.min.y,box3.max.y])for(const z of [box3.min.z,box3.max.z]){
   p3.set(x,y,z).project(camera);const px=(p3.x+1)*W/2,py=(1-p3.y)*H/2;
   x0=Math.min(x0,px);x1=Math.max(x1,px);y0=Math.min(y0,py);y1=Math.max(y1,py);
  }
 }
 return [x0,y0,x1,y1];
}
function poseAt(t){
 const m=motionAt(t);parts.forEach((p,i)=>p.position.y=m.y[i]);
 phone.rotation.y=THREE.MathUtils.degToRad(m.rotationY);
 phone.rotation.x=THREE.MathUtils.degToRad(m.rotationX);
 phone.position.y=m.float;phone.updateMatrixWorld(true);
 const el=THREE.MathUtils.degToRad(m.elevation),look=new THREE.Vector3(0,m.lookY,0);
 let d=m.distance,b;
 function place(){camera.clearViewOffset();camera.position.set(d*Math.cos(el)*.22,look.y+d*Math.sin(el),d*Math.cos(el));camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();}
 // Fit the actual exploded geometry to the left lane, rather than shrinking labels.
 // Three iterations absorb perspective; shifts remain continuous functions of the pose.
 for(let n=0;n<4;n++){place();b=modelBounds();const k=Math.max(1,(b[2]-b[0])/540,(b[3]-b[1])/1000);if(k<1.0001)break;d*=k*1.004;}
 place();b=modelBounds();camera.setViewOffset(W,H,(b[0]+b[2])/2-350,(b[1]+b[3])/2-905,W,H);camera.updateProjectionMatrix();camera.updateMatrixWorld();return modelBounds();
}
poseAt(5.9);
{
 const y=L.map(([n,tt,ss,pi,anchor])=>proj(parts[pi],anchor)[1]);
 const sorted=y.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]);
 const slots=[445,615,785,955,1125,1295];
 sorted.forEach(([_,i],k)=>{rank[i]=k;LY[i]=slots[k];labEls[i].querySelector('.n').textContent=String(k+1).padStart(2,'0')});
}
function renderAt(t){
 const bounds=poseAt(t);renderer.render(scene,camera);
 const metric=[];
 L.forEach(([n,tt,s,pi,anchor],i)=>{
  const q=labelAt(t,rank[i]),a=q.leader,la=q.text,[ax,ay]=proj(parts[pi],anchor),ex2=LX,ey=LY[i];
  const mx=Math.min(ex2-12,Math.max(ax+35,ex2-105));
  const dx=mx-ax,dy=ey-ay,first=Math.hypot(dx,dy),second=ex2-mx,rem=a*(first+second);
  const out=[[ax,ay]];
  if(rem<=first)out.push([ax+dx*rem/Math.max(first,.001),ay+dy*rem/Math.max(first,.001)]);
  else out.push([mx,ey],[mx+rem-first,ey]);
  lineEls[i].setAttribute('points',out.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' '));
  lineEls[i].setAttribute('opacity',a*.85);dotEls[i].setAttribute('cx',ax);dotEls[i].setAttribute('cy',ay);dotEls[i].setAttribute('opacity',a>0?1:0);
  labEls[i].style.opacity=la;labEls[i].style.transform=`translate(${LX+18+16*(1-la)}px,${ey-32}px)`;
  const rect=labEls[i].getBoundingClientRect(),word=labEls[i].querySelector('.t'),note=labEls[i].querySelector('.s');
  metric.push({rank:rank[i],label:tt,opacity:la,anchor:[ax,ay],box:[rect.left,rect.top,rect.right,rect.bottom],wordOverflow:word.scrollWidth>word.clientWidth+1,noteOverflow:note.scrollWidth>note.clientWidth+1});
 });
 return {t,bounds,labels:metric,final:motionAt(t).y[4]>5.649};
}
const foot=document.createElement('div');foot.id='nz-foot';foot.textContent='ESQUEMA ILUSTRATIVO';foot.style.cssText='position:absolute;left:110px;top:1470px;font:500 22px JB,monospace;color:#a2aba9;letter-spacing:.08em;';document.getElementById('root').append(foot);
await document.fonts.ready;
window.seek=t=>renderAt(t);
window.addEventListener('hf-seek',e=>window.seek(e.detail.time));
renderAt(0);built(true);
