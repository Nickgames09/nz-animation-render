// Reconstructed original fictional desk route candidate; not executed post-recovery.
const NZ=NZVOX;
lamp(scene,{dir:[-.95,1.35,1.15],color:0xfff1de,intensity:2.8,size:.18,map:2048,span:7});
// One native shadow key; soft ambient illumination retains paper shading at lower CPU cost.
scene.add(new THREE.HemisphereLight(0xfff6ea,0xa89c83,1.02),desk('#c5b8a5'));
const boardCV=canvas(1020,1400,(g,w,h)=>{
 g.fillStyle='#e8e6df';g.fillRect(0,0,w,h);const p=(x,z)=>[(x/NZ.BOARD.width+.5)*w,(z/NZ.BOARD.height+.5)*h];
 g.strokeStyle='rgba(88,114,111,.16)';g.lineWidth=1.2;
 for(let x=-2.3;x<2.5;x+=.32){g.beginPath();g.moveTo(...p(x,-3.3));g.lineTo(...p(x,3.3));g.stroke()}
 for(let z=-3.3;z<3.4;z+=.32){g.beginPath();g.moveTo(...p(-2.35,z));g.lineTo(...p(2.35,z));g.stroke()}
 const stroke=(pts,c,width,dash=[])=>{g.strokeStyle=c;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.setLineDash(dash);g.beginPath();pts.forEach((q,i)=>i?g.lineTo(...p(...q)):g.moveTo(...p(...q)));g.stroke();g.setLineDash([])};
 stroke([NZ.A,NZ.B],'#909b96',6,[17,12]);stroke(NZ.points.slice(1),'#aebbb8',4,[10,12]);
 for(const [x,z] of [NZ.A,NZ.B]){const [u,v]=p(x,z);g.fillStyle='#f7f2e7';g.beginPath();g.arc(u,v,36,0,7);g.fill();g.strokeStyle=SPEC.line;g.lineWidth=7;g.stroke()}
 g.strokeStyle='#c4bba7';g.lineWidth=3;g.strokeRect(15,15,w-30,h-30);
});
const board=flat(sheet(rectCut(NZ.BOARD.width,NZ.BOARD.height,17,.025),{tex:texture(boardCV),box:[-2.55,-3.5,2.55,3.5],thick:NZ.BOARD.thick,back:'#e2dccc'}));
board.position.y=NZ.BOARD.thick/2;scene.add(board);
const titleMesh=headline(SPEC.title,{width:4.20,highlight:SPEC.highlight,padX:.23,padY:.28,seed:14});
if(titleMesh.userData.height>1.65)throw Error('headline exceeds layout');
const headCard=flat(titleMesh);headCard.position.set(0,.035,-2.60);scene.add(headCard);
function paperTag(text,w,h,seed,bg,fg){const cv=canvas(w*220,h*220,(g,W,H)=>{g.fillStyle=bg;g.fillRect(0,0,W,H);g.font='400 '+Math.round(H*.49)+'px '+FONT.black;g.textAlign='center';g.textBaseline='middle';g.fillStyle=fg;g.fillText(text,W/2,H/2,W*.89)});return flat(sheet(rectCut(w,h,seed,.008),{tex:texture(cv),box:[-w/2,-h/2,w/2,h/2],back:bg,thick:.014}))}
const origin=paperTag('ORIGEM',1.34,.36,22,PAPER,INK);origin.position.set(-1.65,.035,-1.35);
const dest=paperTag('DESTINO',1.34,.36,23,PAPER,INK);dest.position.set(1.65,.035,-1.35);scene.add(origin,dest);
const footer=paperTag('Caminho livre',3.18,.48,24,SPEC.accent,INK);scene.add(footer);
const closeCV=canvas(580,370,(g,w,h)=>{g.fillStyle='#e8b55b';g.fillRect(0,0,w,h);g.strokeStyle='#3a4948';g.lineWidth=10;g.strokeRect(14,14,w-28,h-28);g.font='400 75px '+FONT.black;g.fillStyle='#2f4345';g.textAlign='center';g.textBaseline='middle';g.fillText('FECHADO',w/2,h/2,w*.90);g.strokeStyle='#5d7775';g.lineWidth=8;g.beginPath();g.moveTo(70,52);g.lineTo(w-70,52);g.moveTo(70,h-52);g.lineTo(w-70,h-52);g.stroke()});
const closureMesh=sheet([[-.58,0],[.58,0],[.58,.74],[-.58,.74]],{tex:texture(closeCV),box:[-.58,0,.58,.74],thick:.014,back:'#b9b39b'}),closure=popup(closureMesh,{x:0,y:.035,z:-.35,lean:.30});scene.add(closure);
const envelopeCV=canvas(420,280,(g,w,h)=>{g.fillStyle='#cdcdcd';g.beginPath();g.roundRect(17,31,w-34,h-62,13);g.fill();const L=g.createLinearGradient(0,31,0,h-31);L.addColorStop(0,'#e9e9e9');L.addColorStop(1,'#b6b6b6');g.fillStyle=L;g.beginPath();g.roundRect(28,40,w-56,h-80,8);g.fill();g.strokeStyle='#666';g.lineWidth=7;g.lineJoin='round';g.beginPath();g.moveTo(31,44);g.lineTo(w/2,h*.63);g.lineTo(w-31,44);g.stroke();g.beginPath();g.moveTo(31,h-44);g.lineTo(w*.36,h*.53);g.moveTo(w-31,h-44);g.lineTo(w*.64,h*.53);g.stroke();g.fillStyle='#797979';g.fillRect(w-101,55,54,42)});
const envelopeMesh=cutout(halftone(envelopeCV,{pitch:13,keep:.28,gamma:.95}),{width:.62,edge:.030,thick:.014});envelopeMesh.geometry.computeBoundingBox();const eb=envelopeMesh.geometry.boundingBox;
if(Math.hypot(Math.max(Math.abs(eb.min.x),Math.abs(eb.max.x)),Math.max(Math.abs(eb.min.y),Math.abs(eb.max.y)))>.43)throw Error('envelope footprint exceeds QA circle');
const envelope=flat(envelopeMesh);scene.add(envelope);const cord=thread(.025,SPEC.line,420);scene.add(cord);
function draw(t){const s=NZ.stateAt(t);envelope.position.set(...s.token);envelope.rotation.y=s.yaw;closure.open(s.hinge);titleMesh.userData.swipe(s.titleSwipe);cord.visible=s.cord.length>=2;if(cord.visible)cord.lay(s.cord,0);footer.visible=s.footer>.02;footer.position.set(0,.035,2.92-.21*s.footer);aim(NZ.CAM);develop(s.t,new V3(0,.035,0),.42);envelope.updateMatrixWorld(true);window.NZ_MOTION_LAST={...s,drawnToken:envelope.getWorldPosition(new V3()).toArray(),projectedEnvelope:NZ.projectScene(s),drawnHinge:closure.children[0].rotation.x,drawnCamera:camera.position.toArray(),drawnFov:camera.fov};return window.NZ_MOTION_LAST}
const renderAt=t=>draw(Math.max(0,t));window.seek=renderAt;window.addEventListener('hf-seek',e=>renderAt(e.detail.time));renderAt(window.__hfThreeTime||0);window.__ready=true;window.__built=true;
