// Data-derived calibration shapes using exact historical general orb/line/term.
const frame=term(k=>{
 const q=NZ_PATTERN.at(k.t);st=q;
 M.fillStyle=gray(35);M.fillRect(40,255,640,790);
 M.strokeStyle=gray(135);M.lineWidth=5;M.strokeRect(35,248,650,802);
 for(let x=75;x<680;x+=65)line([[x,260],[x,1030]],45,1);
 for(let y=280;y<1050;y+=68)line([[40,y],[679,y]],45,1);
 // Two different numerical foreground masks with continuously varying placement.
 if(q.mode==='bars'){
  for(let j=0;j<5;j++){
   const a=.34+.60*(.5+.5*Math.sin(q.phase+j*1.03)),w=q.r*.22,h=2*q.r*a;
   const x=q.x+(j-2)*q.r*.36-w/2,y=q.y+h/2;
   M.fillStyle=gray(250-j*8);M.fillRect(x,y-h,w,h);
  }
  line([[q.x-q.r,q.y+q.r],[q.x+q.r,q.y+q.r]],180,6);
 }else{
  for(let j=0;j<3;j++){
   const r=q.r*(.29+j*.28+.035*Math.sin(q.phase+j));
   M.strokeStyle=gray(250-j*23);M.lineWidth=11;M.beginPath();M.arc(q.x,q.y,r,0,Math.PI*2);M.stroke();
  }
  const a=q.phase,rr=q.r*.83;line([[q.x-Math.cos(a)*rr,q.y-Math.sin(a)*rr],[q.x+Math.cos(a)*rr,q.y+Math.sin(a)*rr]],238,9);
  orb(q.x,q.y,11,255);
 }
},{speed:1.25});
RS.cues=()=>[];
RS.define({scenes:Array(3).fill(frame),transition:'cut',init,after:phosphorAfter,post:bezel,caption(g,k){
 const q=NZ_PATTERN.at(k.t),font='"Liberation Mono","Courier New",monospace';
 g.fillStyle='rgba(1,10,3,.94)';g.fillRect(36,80,648,125);g.fillRect(36,1090,648,113);
 RS.text(g,'CALIBRAÇÃO CRT',360,142,{font,size:42,weight:700,color:'#c6ffcf',align:'center'});
 RS.text(g,q.mode==='bars'?'MATRIZ DE BARRAS':'MATRIZ RADIAL',360,185,{font,size:23,weight:700,color:'#7dffa0',align:'center'});
 RS.text(g,'PADRÃO NUMÉRICO · 60 FPS',360,1134,{font,size:22,weight:700,color:'#8befa4',align:'center'});
 g.fillStyle='#164b27';g.fillRect(92,1161,536,6);g.fillStyle='#8effa6';g.fillRect(92,1161,536*q.progress,6);
}});
window.nzState=()=>st;
// Expose only raw grayscale mask, not CRT rain/grain/HUD as proof of actual movement.
window.NZ_CRT_MASK=()=>mask.getContext('2d').getImageData(0,0,NX,NY).data;
