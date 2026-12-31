/* Original cut-paper newspaper bicycle story. Native retro-collage halftone print, paper, tape, slap and stamp adapted; no photos or demo assets. */
(()=>{
 const {seg,hash,rng,text,TAU}=RS,H='Impact, sans-serif',S='Georgia, "Times New Roman", serif',C={paper:'#e9dfc8',ink:'#1d1a17',red:'#c8321f',mustard:'#d9a441',teal:'#4d7f7c',white:'#fbf6e9'},SP={},SH=['rgba(20,12,4,.5)',7,10,6],P=NZ_COLLAGE_PLAN;
 let st;
 const print=(c,cell=7)=>RS.border(RS.halftone(c,{cell,ink:C.ink,base:'#f3ecda',gain:.92}),9,C.white,28,.5);
 const WORDS='uma bicicleta de papel passa pela rua da vila enquanto o sol colore as casas flores praças janelas e caminhos de um passeio imaginário'.split(' ');
 const news=(seed,title)=>RS.cache('retroNews'+seed,(g,w,h)=>{
  g.fillStyle=C.paper;g.fillRect(0,0,w,h);const r=rng(seed);text(g,title,w/2,116,{font:S,size:46,align:'center',color:C.ink,ls:1});g.fillStyle=C.ink;g.fillRect(30,138,w-60,4);g.fillRect(30,146,w-60,1.5);text(g,'EDIÇÃO ILUSTRADA',34,170,{font:S,size:18,color:C.ink,weight:400});text(g,'FICÇÃO • 01',w-34,170,{font:S,size:18,color:C.ink,align:'right',weight:400});
  for(let c=0;c<4;c++)for(let y=200;y<h-20;y+=17){let x=32+c*168;while(x<164+c*168){const t=WORDS[Math.floor(r()*WORDS.length)];text(g,t,x,y,{font:S,size:13,weight:400,color:'rgba(40,34,28,.35)'});x+=t.length*6.6+5;}}
  RS.grain(g,.25,0,{blend:'multiply',scale:2});const l=g.createLinearGradient(0,0,w,h);l.addColorStop(0,'rgba(150,110,50,.16)');l.addColorStop(.5,'rgba(255,250,230,.12)');l.addColorStop(1,'rgba(120,80,40,.18)');g.fillStyle=l;g.fillRect(0,0,w,h);
 });
 const slap=(g,k,at,c,x,y,o={})=>{const a=k.u-at;if(a<0)return;g.save();if(a<.1){g.filter='brightness(1.5)';o={...o,scale:(o.scale||1)*1.08};}RS.put(g,c,x,y,{shadow:SH,...o});g.restore();};
 const head=(g,k,at,s,x,y,size,{bg=C.red,color=C.white,rot=-.03}={})=>{if(k.u<at)return;g.save();g.translate(x,y);g.rotate(rot);g.font=`400 ${size}px ${H}`;const w=g.measureText(s).width+36;g.shadowColor=SH[0];g.shadowOffsetX=6;g.shadowOffsetY=8;g.shadowBlur=4;g.fillStyle=bg;g.fill(RS.wobble([[-w/2,-size*.58],[w/2,-size*.6],[w/2,size*.56],[-w/2,size*.58]],9,s.length,true,8));g.shadowColor='transparent';text(g,s,0,size*.36,{font:H,weight:400,size,align:'center',color});g.restore();};
 const tape=(g,x,y,r)=>{g.save();g.translate(x,y);g.rotate(r);g.fillStyle='rgba(226,205,140,.72)';g.fillRect(-56,-17,112,34);g.fillStyle='rgba(255,255,255,.22)';g.fillRect(-56,-17,112,8);g.restore();};
 const stamp=(g,k,at,s,x,y,r=92,rot=-.2)=>{if(k.u<at)return;g.save();g.translate(x,y);g.rotate(rot);g.globalCompositeOperation='multiply';g.globalAlpha=.85;g.strokeStyle=C.red;for(const [w,q] of [[9,r],[3,r-13]]){g.lineWidth=w;g.beginPath();g.arc(0,0,q,0,7);g.stroke();}g.font=`400 ${r*.62}px ${H}`;const f=Math.min(1,r*1.5/g.measureText(s).width);text(g,s,0,r*.22,{font:H,weight:400,size:r*.62*f,align:'center',color:C.red});g.restore();};
 function sprite(w,h,fn,cell=6){const c=RS.mk(w,h),g=c.getContext('2d');fn(g,w,h);return print(c,cell);}
 function path(g,p,color,width){g.strokeStyle=color;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
 function init(){
  SP.wheel=sprite(174,174,(g,w,h)=>{const x=w/2,y=h/2;g.strokeStyle='#222';g.lineWidth=14;g.beginPath();g.arc(x,y,54,0,7);g.stroke();g.strokeStyle='#aaa';g.lineWidth=3;g.beginPath();g.arc(x,y,44,0,7);g.stroke();for(let i=0;i<10;i++)path(g,[[x,y],[x+Math.cos(i*Math.PI/5)*45,y+Math.sin(i*Math.PI/5)*45]],'#777',3);g.fillStyle='#555';g.beginPath();g.arc(x,y,11,0,7);g.fill();},4);
  SP.frame=sprite(430,230,(g,w,h)=>{g.translate(w/2,h/2);const A=[-124,40],B=[-36,-70],D=[0,40],F=[95,-65],G=[124,40];path(g,[A,B,D,A], '#444',13);path(g,[B,F,D,B], '#888',15);path(g,[F,G], '#555',13);path(g,[F,[104,-98],[127,-105]],'#333',10);path(g,[B,[-35,-82],[-56,-82]],'#333',12);g.fillStyle='#666';g.beginPath();g.arc(0,30,19,0,7);g.fill();g.fillStyle='#aaa';g.beginPath();g.arc(0,30,11,0,7);g.fill();},5);
  SP.torso=sprite(160,225,(g,w,h)=>{g.translate(w/2,0);g.fillStyle='#767676';g.beginPath();g.moveTo(-38,204);g.quadraticCurveTo(-55,160,-30,86);g.quadraticCurveTo(-6,48,26,67);g.lineTo(53,130);g.lineTo(20,204);g.closePath();g.fill();g.fillStyle='#d4d4d4';g.beginPath();g.roundRect(-22,83,52,93,24);g.fill();g.fillStyle='#aaa';g.beginPath();g.roundRect(-15,37,44,46,16);g.fill();},5);
  SP.head=sprite(122,126,(g,w,h)=>{g.fillStyle='#a0a0a0';g.beginPath();g.ellipse(w/2,h/2+3,32,38,.10,0,7);g.fill();g.fillStyle='#424242';g.beginPath();g.ellipse(w/2-3,h/2-21,37,24,0,Math.PI,TAU);g.lineTo(w/2+39,h/2);g.lineTo(w/2-38,h/2-6);g.closePath();g.fill();g.fillStyle='#333';g.beginPath();g.arc(76,59,3.7,0,7);g.fill();path(g,[[78,76],[69,80]],'#555',3);},4);
  SP.house=[0,1,2,3].map(i=>sprite(244,280,(g,w,h)=>{g.fillStyle='#a7a7a7';g.fillRect(48,93,148,156);g.fillStyle='#575757';g.beginPath();g.moveTo(28,110);g.lineTo(122,28+i*4);g.lineTo(216,110);g.closePath();g.fill();g.fillStyle='#eee';g.fillRect(61,135,45,48);g.fillRect(139,135,45,48);g.fillStyle='#777';g.fillRect(70,145,27,29);g.fillRect(148,145,27,29);g.fillStyle='#585858';g.fillRect(110,190,38,59);},7));
  SP.tree=sprite(220,300,(g,w,h)=>{g.fillStyle='#666';g.fillRect(100,170,24,106);g.fillStyle='#777';for(const [x,y,r] of [[110,83,62],[65,130,49],[145,130,49],[114,161,47]]){g.beginPath();g.arc(x,y,r,0,7);g.fill();}},7);
  SP.sun=RS.mk(166,166);const s=SP.sun.getContext('2d');s.fillStyle=C.mustard;s.beginPath();s.arc(83,83,69,0,7);s.fill();
 }
 function leg(g,hip,knee,foot,far){const p=[hip,knee,foot];path(g,p,C.white,32);path(g,p,far?'#66676b':'#41454a',22);path(g,[[foot[0]-8,foot[1]+4],[foot[0]+15,foot[1]+6]],C.white,19);path(g,[[foot[0]-8,foot[1]+4],[foot[0]+15,foot[1]+6]],'#262626',12);}
 function bike(g,q){g.save();g.translate(q.x,q.y);
  // World paper-ground contact preserved (wheel outline radius ~70).
  for(const x of [-124,124])RS.put(g,SP.wheel,x,40,{rot:q.roll,shadow:['rgba(20,12,4,.34)',3,4,2]});
  leg(g,P.hip,q.legs[0].knee,q.legs[0].foot,true);RS.put(g,SP.frame,0,0,{shadow:['rgba(20,12,4,.4)',3,4,2]});
  RS.put(g,SP.torso,-13,-156,{rot:.15,scale:.78,shadow:SH});leg(g,P.hip,q.legs[1].knee,q.legs[1].foot,false);
  path(g,[[1,-161],[56,-119],[105,-98]],C.white,30);path(g,[[1,-161],[56,-119],[105,-98]],'#929292',20);
  RS.put(g,SP.head,4,-220,{rot:.16,scale:.86,shadow:SH});
  // Original small red scarf moves like a strip of paper, attached to neck.
  g.fillStyle=C.red;g.beginPath();g.moveTo(-7,-191);g.quadraticCurveTo(-43,-185,-65-12*Math.sin(q.t*6),-191+8*Math.sin(q.t*4));g.lineTo(-63,-177);g.quadraticCurveTo(-35,-169,6,-178);g.closePath();g.fill();
  g.restore();
 }
 function scenery(g,q,phase){
  g.save();g.beginPath();g.rect(25,354,670,483);g.clip();const tint=phase===0?'#ded098':phase===1?'#9eb9ab':'#d8bba1';g.fillStyle=tint;g.fillRect(25,354,670,483);
  RS.put(g,SP.sun,560-q.scroll*.035,438,{scale:.9});
  for(let j=-1;j<5;j++){const x=95+j*219-((q.scroll*.51)%219);RS.put(g,SP.house[(j+5)%4],x,613,{scale:.88,rot:j%2?.025:-.025,shadow:SH});}
  for(let j=-1;j<4;j++){const x=155+j*320-((q.scroll*.82)%320);RS.put(g,SP.tree,x,654,{scale:.78,rot:.02*Math.sin(j),shadow:SH});}
  g.fillStyle='#a99a86';g.beginPath();g.moveTo(20,801);g.lineTo(700,791);g.lineTo(700,838);g.lineTo(20,838);g.closePath();g.fill();
  for(let j=-1;j<9;j++){const x=j*100-(q.scroll%100);g.fillStyle='rgba(251,246,233,.75)';g.fillRect(x,817,44,4);}
  g.restore();
 }
 function draw(g,k){const q=P.at(k.t);st=q;const i=Math.min(2,Math.floor(q.t/3));g.drawImage(news(23,'O JORNAL DA VILA'),0,0);scenery(g,q,i);
  // Newspaper cutouts slap on at each new beat, but paper rider moves per frame, no global step quantization.
  head(g,{u:q.t%3},0,['BORA PEDALAR!','PELA VILA!','ATÉ A PRAÇA!'][i],360,266,67,{bg:i===1?C.teal:C.red,rot:i===1?.025:-.025});
  tape(g,89,358,-.24);tape(g,625,355,.19);bike(g,q);
  g.save();g.fillStyle=C.white;g.shadowColor=SH[0];g.shadowOffsetY=7;g.shadowBlur=5;g.fillRect(55,892,610,196);g.restore();
  text(g,['Um passeio de papel','Rodas e ruas em movimento','Fim do passeio ilustrado'][i],360,951,{font:S,size:34,weight:700,color:C.ink,align:'center'});
  g.fillStyle='rgba(40,34,28,.25)';g.fillRect(95,980,530,2);text(g,'COLAGEM RETRÔ • ILUSTRAÇÃO ORIGINAL',360,1022,{font:S,size:20,color:C.ink,weight:700,align:'center'});
  if(q.t>7.1)stamp(g,{u:q.t},7.1,'CHEGOU',570,1118,63,-.17);
  g.fillStyle='#9b8b73';g.fillRect(96,1150,430,6);g.fillStyle=C.red;g.fillRect(96,1150,430*q.t/9,6);
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init,after:(g,k)=>RS.grain(g,.045,k.t,{blend:'multiply',fps:24,scale:1}),caption:()=>{}});
 window.nzState=()=>st;
})();