/* MIT native CRT matrix glyph-mask compositor, adapted to original non-logo digital aquarium. */
(()=>{
 const {seg,lerp,clamp,hash}=RS,CW=10,CH=15,NX=72,NY=86,SET='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ=+*<>'.split(''),LV=10;let atlas,mask,M,st;
 const COL=['#021a08','#053512','#08521c','#0b7428','#109a36','#18c247','#2fe362','#66f58c','#a8ffbf','#eafff0'];
 const gray=v=>'rgb('+v+','+v+','+v+')';
 const term = (fn, o = {}) => (g, k) => {
    const c = mask.getContext('2d', { willReadFrequently: true }); c.setTransform(NX / 720, 0, 0, NY / 1290, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, 720, 1290); M = c; fn(k); const d = c.getImageData(0, 0, NX, NY).data, fr = Math.floor(k.t * 10); g.fillStyle = '#010703'; g.fillRect(0, 0, 720, 1280);
    for (let x = 0; x < NX; x++) { const sp = 9 + hash(x) * 17, len = 14 + hash(x + 90) * 26, head = (k.t * sp * (o.speed || 1) + hash(x + 40) * 130) % (NY + len); for (let y = 0; y < NY; y++) { const v = d[(y * NX + x) * 4] / 255, b = head - y; let l, ch; if (v > 0.1) { g.fillStyle = `rgba(20,${90 + 120 * v | 0},50,${0.055 + v * 0.29})`; g.fillRect(x * CW, y * CH, CW, CH); l = (v < .28 ? 4 : 3 + Math.round(v * 6)) - (hash(x * 7 + y * 3 + (fr % 3)) > 0.86 ? 1 : 0); ch = Math.floor(hash(x * 13 + y * 31 + (hash(x + y) > 0.8 ? fr : 0)) * SET.length); } else { if (b < 0 || b > len) continue; l = b < 1 ? 5 : Math.max(0, Math.round(3.2 * (1 - b / len))); ch = Math.floor(hash(x * 17 + y * 5 + Math.floor(k.t * 3 + hash(x) * 9)) * SET.length); } g.drawImage(atlas, ch * CW * 2, Math.max(0, Math.min(LV - 1, l)) * CH * 2, CW * 2, CH * 2, x * CW, y * CH, CW, CH); } }
  };
 const orb=(x,y,r,v)=>{M.fillStyle=gray(v);M.beginPath();M.arc(x,y,r,0,7);M.fill();};
 const line=(p,v,w)=>{M.strokeStyle=gray(v);M.lineWidth=w;M.lineCap='round';M.beginPath();p.forEach(([x,y],i)=>i?M.lineTo(x,y):M.moveTo(x,y));M.stroke();};
 function fish(x,y,r,tail,v=255,small=false){
  M.save();M.translate(x,y);M.scale(r,r);
  M.fillStyle=gray(v*.72|0);M.beginPath();M.moveTo(-.78,-.05);M.quadraticCurveTo(-1.35,-.44-tail*.2,-1.73,-.67-tail*.11);M.quadraticCurveTo(-1.43,0,-1.72,.62-tail*.11);M.quadraticCurveTo(-1.25,.27-tail*.24,-.78,.05);M.closePath();M.fill();
  M.fillStyle=gray(v);M.beginPath();M.ellipse(0,0,1.10,.66,0,0,7);M.fill();
  M.fillStyle=gray(v*.8|0);M.beginPath();M.moveTo(-.55,-.52);M.quadraticCurveTo(-.11,-.97,.27,-.58);M.closePath();M.fill();
  M.fillStyle=gray(v*.65|0);M.beginPath();M.moveTo(-.24,.14);M.quadraticCurveTo(-.69,.72,.21,.39);M.quadraticCurveTo(.03,.23,-.24,.14);M.fill();
  M.fillStyle='#111';M.beginPath();M.arc(.64,-.16,.14,0,7);M.fill();M.fillStyle=gray(v);M.beginPath();M.arc(.67,-.20,.05,0,7);M.fill();
  M.strokeStyle=gray(v*.48|0);M.lineWidth=.04;M.beginPath();M.moveTo(.34,-.43);M.quadraticCurveTo(.18,0,.35,.44);M.stroke();
  M.beginPath();M.moveTo(.84,.22);M.quadraticCurveTo(.99,.29,1.05,.16);M.stroke();
  M.restore();
 }
 const frame=term(k=>{
  const q=NZ_CRT_PLAN.at(k.t);st=q;
  // Original fictional aquarium field, dim compared with bright fish glyphs.
  const field=M.createLinearGradient(0,255,0,1045);field.addColorStop(0,gray(29));field.addColorStop(.52,gray(34));field.addColorStop(1,gray(29));M.fillStyle=field;M.fillRect(40,255,640,790);for(let j=0;j<63;j++)for(let i=0;i<54;i++){if(hash(i*97+j*53)<.22){M.fillStyle=gray(18);M.fillRect(40+i*11.85,255+j*12.54,11.85,12.54);}}
  M.strokeStyle=gray(141);M.lineWidth=5;M.strokeRect(35,248,650,802);
  for(let x=75;x<680;x+=65){line([[x,260],[x,1030]],37,1);}for(let y=280;y<1050;y+=68)line([[40,y],[679,y]],37,1);
  M.fillStyle=gray(52);M.beginPath();M.moveTo(40,990);for(let i=0;i<=640;i+=18)M.lineTo(i+40,990+9*Math.sin(i*.027)+5*Math.sin(i*.085));M.lineTo(680,1045);M.lineTo(40,1045);M.fill();
  for(let j=0;j<11;j++){const x=62+j*60;line([[x,1035],[x+12*Math.sin(q.t*1.2+j),977],[x+24*Math.sin(q.t*1.2+j+.5),928-(j%4)*12]],85+j%3*17,8);}
  for(let j=0;j<10;j++){const age=(q.t*.24+j*.113)%1,bx=62+hash(j*17)*595+8*Math.sin(q.t*3+j),by=978-690*age;
   M.lineWidth=4;M.strokeStyle=gray(90+Math.floor(95*hash(j+7)));M.beginPath();M.arc(bx,by,9+hash(j*15)*14,0,7);M.stroke();}
  // Far fish schools stay smaller and dimmer. No asset or sprite from demo.
  for(let j=0;j<3;j++){let x=95+90*j+22*q.t,y=338+j*45+22*Math.sin(q.t*1.25+j);fish(x,y,32+j*2,Math.sin(q.t*9+j),154+j*12,true);}
  fish(q.x,q.y,q.r,q.tail,255);
  // Scan indicator visibly traverses tank; brighter while it crosses the fish.
  line([[42,q.scan],[679,q.scan]],78,3);
 },{speed:1.25});
 function init(){mask=RS.mk(NX,NY);atlas=RS.mk(SET.length*CW*2,LV*CH*2);const g=atlas.getContext('2d');g.font=`700 ${CH*1.75}px "Consolas","Liberation Mono",monospace`;g.textAlign='center';g.textBaseline='middle';for(let l=0;l<LV;l++)SET.forEach((s,i)=>{g.save();g.beginPath();g.rect(i*CW*2,l*CH*2,CW*2,CH*2);g.clip();g.fillStyle=COL[l];g.fillText(s,(i+.5)*CW*2,(l+.54)*CH*2);if(l>4)g.fillText(s,(i+.5)*CW*2+1,(l+.54)*CH*2);g.restore();});}
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(frame),transition:'cut',init,after:(g,k)=>{RS.bloom(g,.26,12,{bright:1.25,contrast:1.15});RS.scan(g,.16,4);const y=(k.t*190)%1500-200,l=g.createLinearGradient(0,y,0,y+200);l.addColorStop(0,'rgba(120,255,160,0)');l.addColorStop(.8,'rgba(120,255,160,.085)');l.addColorStop(1,'rgba(120,255,160,0)');g.fillStyle=l;g.fillRect(0,y,720,200);RS.vignette(g,.28,'0,4,1');},caption(g,k){const q=NZ_CRT_PLAN.at(k.t),font='"Liberation Mono","Courier New",monospace',i=Math.min(2,Math.floor(q.t/3));g.fillStyle='rgba(1,10,3,.94)';g.fillRect(36,80,648,125);g.fillRect(36,1090,648,113);RS.text(g,'AQUÁRIO DIGITAL',360,142,{font,size:42,weight:700,color:'#c6ffcf',align:'center',shadow:'#18a94a',blur:9});RS.text(g,['> VARRER O AQUÁRIO','> ACOMPANHAR O NADADOR','> CARDUME IDENTIFICADO'][i],360,185,{font,size:23,weight:700,color:'#7dffa0',align:'center'});RS.text(g,'SIMULAÇÃO VISUAL  /  01',360,1134,{font,size:22,weight:700,color:'#8befa4',align:'center'});g.fillStyle='#164b27';g.fillRect(92,1161,536,6);g.fillStyle='#8effa6';g.fillRect(92,1161,536*q.progress,6);},post(g){const p=new Path2D();p.rect(0,0,720,1280);p.moveTo(26,40);p.quadraticCurveTo(360,-6,694,40);p.quadraticCurveTo(734,640,694,1240);p.quadraticCurveTo(360,1286,26,1240);p.quadraticCurveTo(-14,640,26,40);g.fillStyle='#000';g.fill(p,'evenodd');}});
 window.nzState=()=>st;
})();