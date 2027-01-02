// Neutral contact probe and calibration trace; no old character, art or story.
function frame(g,k){
 const p=pose(k.t),b=['#e6f0f5','#f0ebda','#f2e9f4','#e6f1e9','#e8edf7','#f5e9e2'][k.i];
 g.fillStyle=b;g.fillRect(0,0,720,1280);RS.rr(g,72,294,576,592,25,'#fff');
 g.strokeStyle='#dbe2e9';g.lineWidth=2;for(let y=350;y<850;y+=45){g.beginPath();g.moveTo(97,y);g.lineTo(623,y);g.stroke();}
 for(let x=120;x<625;x+=55){g.beginPath();g.moveTo(x,330);g.lineTo(x,850);g.stroke();}
 if(p.q>0){const pts=V.slice(0,p.v.i+1).concat([p.v.p]);g.strokeStyle='#25466b';g.lineWidth=17;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
 g.save();g.translate(...p.tip);g.rotate(.90);
 // One abstract rigid calibration probe, bounded inside the historical geometry envelope.
 g.fillStyle='#234460';g.fillRect(-21,-171,42,130);
 g.fillStyle='#80b8c9';g.fillRect(-14,-161,28,36);
 g.fillStyle='#e5f2f6';for(let j=0;j<4;j++)g.fillRect(-12,-106+j*14,24,4);
 g.fillStyle='#dc6a45';g.fillRect(-16,-40,32,23);
 g.strokeStyle='#234460';g.lineWidth=6;g.beginPath();g.moveTo(0,-17);g.lineTo(0,0);g.stroke();
 disc(g,0,0,5,'#25466b');g.restore();
}
RS.cues=()=>[];
RS.define({scenes:Array(6).fill(frame),transition:'cut',transDur:0,caption,sound:{}});
if(globalThis.NZ_CAPTIONS_TEST)globalThis.NZ_CAPTIONS_TEST={pose,point,V,L,LEN,END,phrases,highlight};
