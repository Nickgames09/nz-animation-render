// New neutral five-layer material calibration, original renderer helpers above.
const assembly=new THREE.Group();scene.add(assembly);
const heights=[],boundsLocal=[],palette=[0x56758c,0xcf9c56,0x527f75,0xab7d68,0x9aa6b4],anchors=[];
for(let i=0;i<5;i++){
 const w=CFG.w[i],l=CFG.l[i],t=CFG.thickness[i],g=part(0);
 const map=tex(512,512,(x,W,H)=>{x.fillStyle='#eaeaea';x.fillRect(0,0,W,H);x.strokeStyle='#a2aab1';x.lineWidth=3;for(let j=1;j<5;j++){x.beginPath();x.moveTo(W*j/5,0);x.lineTo(W*j/5,H);x.stroke();}x.strokeStyle='#919da4';x.lineWidth=5;x.strokeRect(20,20,W-40,H-40);});
 const m=new THREE.MeshStandardMaterial({color:palette[i],metalness:.48,roughness:.36,map});
 const hole=CFG.aperture[i]?rrPath(w*.30,l*.30,.18):undefined;
 const mesh=slab(w,l,.30,t,m,.025,hole);mesh.geometry.computeBoundingBox();mesh.geometry.translate(0,-mesh.geometry.boundingBox.min.y,0);mesh.geometry.computeBoundingBox();faceUV(mesh,w,l);
 const b=mesh.geometry.boundingBox;heights.push(b.max.y-b.min.y);boundsLocal.push([b.min.y,b.max.y]);g.add(mesh);assembly.add(g);
 // Physical anchors lie on the measured external envelope, away from any aperture.
 const x=b.max.x-.03,ym=(b.min.y+b.max.y)/2;
 if(i===2)anchors.push([i,[x,ym,-l*.34]],[i,[x,ym,l*.34]]);
 else anchors.push([i,[x,ym,0]]);
}
const ANCHORS=anchors;
// NATIVE_LEADER
// NATIVE_CAMERA_BOUNDS
function layerBounds(q){
 let y=0;const pos=[],actualGaps=[];
 for(let i=0;i<5;i++){parts[i].position.y=y;pos.push(y);if(i<4)y+=heights[i]+q.gaps[i];}
 assembly.updateMatrixWorld(true);
 // Exact actual mesh positions in assembly coordinates; disjoint y-intervals prove no overlap.
 for(let i=0;i<4;i++){
  const a=parts[i].children[0].geometry.boundingBox,b=parts[i+1].children[0].geometry.boundingBox;
  actualGaps.push(parts[i+1].position.y+b.min.y-(parts[i].position.y+a.max.y));
 }
 return{pos,actualGaps};
}
function poseAt(t){
 const m=motionAt(t,CFG),physical=layerBounds(m);assembly.rotation.y=THREE.MathUtils.degToRad(m.rotationY);assembly.rotation.x=THREE.MathUtils.degToRad(m.rotationX);assembly.updateMatrixWorld(true);
 const el=THREE.MathUtils.degToRad(m.elevation),look=new THREE.Vector3(0,m.lookY,0);let d=m.distance,b;
 function place(){camera.clearViewOffset();camera.position.set(d*Math.cos(el)*.22,look.y+d*Math.sin(el),d*Math.cos(el));camera.lookAt(look);camera.updateProjectionMatrix();camera.updateMatrixWorld();}
 // Existing historical V2 exact iterative camera geometry fit, no old model coordinates.
 for(let n=0;n<6;n++){place();b=modelBounds();const k=Math.max((b[2]-b[0])/m.layoutWidth,(b[3]-b[1])/m.layoutHeight);if(Math.abs(k-1)<.003)break;d=Math.max(16,d*k*1.003);}
 place();b=modelBounds();camera.setViewOffset(W,H,(b[0]+b[2])/2-m.centerX,(b[1]+b[3])/2-m.centerY,W,H);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 return{m,physical,bounds:modelBounds()};
}
poseAt(6.4);
{
 const y=L.map(([n,tt,ss,pi,a])=>proj(parts[pi],a)[1]),sorted=y.map((v,i)=>[v,i]).sort((a,b)=>a[0]-b[0]),slots=[420,585,750,915,1080,1245];
 sorted.forEach(([_,i],k)=>{rank[i]=k;LY[i]=slots[k];labEls[i].querySelector('.n').textContent=String(k+1).padStart(2,'0')});
}
function partROI(i){
 const o=parts[i].children[0],b=o.geometry.boundingBox,a=[];for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z]){const v=new THREE.Vector3(x,y,z).applyMatrix4(o.matrixWorld).project(camera);a.push([(v.x+1)*360,(1-v.y)*640]);}
 return[Math.min(...a.map(v=>v[0])),Math.min(...a.map(v=>v[1])),Math.max(...a.map(v=>v[0])),Math.max(...a.map(v=>v[1]))];
}
function renderAt(t){
 const {m,physical,bounds}=poseAt(t);renderer.render(scene,camera);renderer.getContext().finish();const metric=[];
 L.forEach(([n,tt,s,pi,anchor],i)=>{
 const q=labelAt(t,rank[i]),a=q.leader,la=q.text,[ax,ay]=proj(parts[pi],anchor),ex2=LX,ey=LY[i],mx=Math.min(ex2-12,Math.max(ax+35,ex2-105));
 const dx=mx-ax,dy=ey-ay,first=Math.hypot(dx,dy),second=ex2-mx,rem=a*(first+second),out=[[ax,ay]];
 if(rem<=first)out.push([ax+dx*rem/Math.max(first,.001),ay+dy*rem/Math.max(first,.001)]);else out.push([mx,ey],[mx+rem-first,ey]);
 lineEls[i].setAttribute('points',out.map(p=>p[0].toFixed(1)+','+p[1].toFixed(1)).join(' '));lineEls[i].setAttribute('opacity',a*.85);
 dotEls[i].setAttribute('cx',ax);dotEls[i].setAttribute('cy',ay);dotEls[i].setAttribute('opacity',a>0?1:0);
 labEls[i].style.opacity=la;labEls[i].style.transform=`translate(${LX+18+16*(1-la)}px,${ey-32}px)`;
 const rect=labEls[i].getBoundingClientRect(),word=labEls[i].querySelector('.t'),note=labEls[i].querySelector('.s');
 metric.push({rank:rank[i],layer:pi,label:tt,opacity:la,leader:a,anchor:[ax,ay],points:out,box:[rect.left,rect.top,rect.right,rect.bottom],wordOverflow:word.scrollWidth>word.clientWidth+1,noteOverflow:note.scrollWidth>note.clientWidth+1});
 });
 return{t,m,physical,bounds,labels:metric,roi:partROI(4),heights,visible:metric.filter(q=>q.opacity>.99).length};
}
await document.fonts.ready;window.seek=renderAt;window.addEventListener('hf-seek',e=>window.seek(e.detail.time));renderAt(0);built(true);
