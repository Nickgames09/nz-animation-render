/* Fictional decorative aurora-glass color flow. Native frosted glass, aurora field, pill shapes and thin type (MIT). */
(()=>{
 const {lerp,clamp,seg,noise,TAU,hash}=RS,F='"Segoe UI Variable Display","Segoe UI","Helvetica Neue",sans-serif',PAL=[['#ff8fb1','#7a5cff','#37c8ff','#1b1446'],['#ffb35c','#3aa8ff','#6a5cff','#141a4a'],['#ff7a5c','#ffcf6b','#b14cff','#2a1040']],P=NZ_AURORA_PLAN;let st;
   const field = (g, k, p) => { g.fillStyle = p[3]; g.fillRect(0, 0, 720, 1280); for (let i = 0; i < 4; i++) { const a = k.t * 0.16 + i * 1.9, x = 360 + Math.sin(a * 1.3 + i) * 260, y = [260, 620, 980, 430][i] + Math.cos(a + i * 2) * 120, r = [430, 460, 520, 330][i], l = g.createRadialGradient(x, y, 0, x, y, r), c = p[i % 3]; l.addColorStop(0, c); l.addColorStop(0.35, c + 'aa'); l.addColorStop(1, c + '00'); g.fillStyle = l; g.fillRect(0, 0, 720, 1280); } };
  /** frosted glass: what is behind it, blurred 26 px, 14 % white, one bright hairline on the light side */
  const glass = (g, path, box, o = {}) => { const [x, y, w, h] = box, L = RS.layer('frost'), m = g.getTransform(); L.filter = `blur(${o.blur ?? 26}px) saturate(1.25)`; L.drawImage(g.canvas, 0, 0, 720, 1280); L.filter = 'none'; g.save(); g.shadowColor = 'rgba(10,6,40,.34)'; g.shadowBlur = 50; g.shadowOffsetY = 26; g.fillStyle = 'rgba(10,6,40,.16)'; g.fill(path); g.shadowColor = 'transparent'; g.save(); g.clip(path); g.setTransform(1, 0, 0, 1, 0, 0); g.scale(g.canvas.width / 720, g.canvas.height / 1280); g.drawImage(L.canvas, 0, 0, 720, 1280); g.setTransform(m); g.fillStyle = `rgba(255,255,255,${o.fill ?? 0.14})`; g.fillRect(x, y, w, h); const l = g.createLinearGradient(x, y, x + w, y + h); l.addColorStop(0, 'rgba(255,255,255,.34)'); l.addColorStop(0.35, 'rgba(255,255,255,0)'); l.addColorStop(1, 'rgba(255,255,255,.10)'); g.fillStyle = l; g.fillRect(x, y, w, h); o.inside?.(); g.restore(); const e = g.createLinearGradient(x, y, x + w, y + h); e.addColorStop(0, 'rgba(255,255,255,.95)'); e.addColorStop(0.5, 'rgba(255,255,255,.25)'); e.addColorStop(1, 'rgba(255,255,255,.6)'); g.strokeStyle = e; g.lineWidth = 1.6; g.stroke(path); g.restore(); };
  const pill = (x, y, w, h, r = Math.min(w, h) / 2) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
  const word = (g, s, x, y, size, a = 1, al = 'center', w = 300) => { if (a <= 0) return; g.save(); g.globalAlpha = a; g.font = `${w} ${size}px ${F}`; g.textAlign = al; g.fillStyle = '#fff'; g.shadowColor = 'rgba(10,6,40,.35)'; g.shadowBlur = 18; g.fillText(s, x, y); g.restore(); }, ent = (k, d = 0) => seg(k.u, d, d + 0.9, 'out3');

 const U={x:73,y:240,w:226,h:350},L={x:421,y:690,w:226,h:350};
 function curve(g,q){g.beginPath();for(let j=0;j<=60;j++){const p=P.path(j/100,q.lowerY);if(!j)g.moveTo(...p);else g.lineTo(...p);}return g;}
 function conduit(g,q){g.save();curve(g,q);g.lineCap='round';g.lineWidth=32;g.strokeStyle='rgba(12,12,47,.20)';g.shadowColor='rgba(8,6,40,.3)';g.shadowBlur=14;g.shadowOffsetY=6;g.stroke();g.shadowColor='transparent';g.lineWidth=27;g.strokeStyle='rgba(255,255,255,.60)';g.stroke();g.lineWidth=20;g.strokeStyle='rgba(64,195,255,.18)';g.stroke();g.lineWidth=11;g.strokeStyle='rgba(226,255,255,.14)';g.stroke();
  for(const d of q.drops)if(d.u<=.60)packet(g,d,q,false);
  g.restore();
 }
 function packet(g,d,q,fall){const [x,y]=d.pos,r=Math.min(9,3+Math.sqrt(d.mass)*42),a=Math.min(1,d.mass/.005);if(a<=.005)return;const l=g.createRadialGradient(x-r*.3,y-r*.25,1,x,y,r);l.addColorStop(0,'rgba(237,255,255,'+Math.min(1,.9*a)+')');l.addColorStop(.6,'rgba(112,235,255,'+(.83*a)+')');l.addColorStop(1,'rgba(44,135,241,'+(.6*a)+')');g.fillStyle=l;g.beginPath();g.ellipse(x,y,r,fall?r*1.27:r,0,0,TAU);g.fill();}
 function wave(u,t,a){const x=(u-.5)*TAU;return a*(Math.sin(x*2)*Math.cos(t*3.5)+.55*Math.sin(x)*Math.sin(t*2.1));}
 function liquid(g,b,surf,q,origin){const x=b.x+4,w=b.w-8,h=b.h,yBot=b.y+b.h-8,activity=origin?q.transit:q.transit+.025,amp=4+9*activity,t=q.t;
  g.save();g.beginPath();g.moveTo(x,yBot);g.lineTo(x,surf);for(let i=0;i<=64;i++){const u=i/64;g.lineTo(x+w*u,surf+wave(u,t,amp));}g.lineTo(x+w,yBot);g.closePath();const grad=g.createLinearGradient(x,surf,x+w,yBot);
  if(origin){grad.addColorStop(0,'rgba(191,247,255,.95)');grad.addColorStop(.42,'rgba(48,191,255,.88)');grad.addColorStop(1,'rgba(88,91,238,.90)');}
  else{grad.addColorStop(0,'rgba(193,255,244,.95)');grad.addColorStop(.48,'rgba(68,224,190,.83)');grad.addColorStop(1,'rgba(47,104,225,.91)');}g.fillStyle=grad;g.fill();g.clip();
  // Slow vapor-like highlights rise inside liquid, not additional volume. They are clipped at the surface.
  for(let j=0;j<12;j++){const a=(t*(.12+hash(j+10)*.13)+hash(j+2))%1,bx=x+15+hash(j+40)*(w-30)+5*Math.sin(t*1.7+j),by=yBot-9-a*(yBot-surf-7),r=1.5+hash(j+95)*3;g.strokeStyle='rgba(255,255,255,'+(.12+.32*(1-a))+')';g.lineWidth=1.3;g.beginPath();g.arc(bx,by,r,0,TAU);g.stroke();}
  g.restore();
  g.save();g.strokeStyle='rgba(231,255,255,.92)';g.lineWidth=2.6;g.beginPath();for(let i=0;i<=64;i++){const u=i/64;g.lineTo(x+w*u,surf+wave(u,t,amp));}g.stroke();g.restore();
 }
 function vessel(g,b,q,origin){const p=pill(b.x,b.y,b.w,b.h,30),surf=origin?q.upperY:q.lowerY;
  glass(g,p,[b.x,b.y,b.w,b.h],{fill:.18,blur:20,inside:()=>{
   if(!origin)for(const d of q.drops)if(d.u>.60)packet(g,d,q,true);
   liquid(g,b,surf,q,origin);
   const hi=g.createLinearGradient(b.x+15,b.y,b.x+50,b.y);hi.addColorStop(0,'rgba(255,255,255,.0)');hi.addColorStop(.45,'rgba(255,255,255,.19)');hi.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hi;g.fillRect(b.x+15,b.y+12,35,b.h-24);
  }});
  word(g,origin?'ORIGEM':'DESTINO',b.x+b.w/2,b.y-19,24,1,'center',600);
  word(g,Math.round((origin?q.upper:q.lower)*100)+'%',b.x+b.w/2,b.y+52,38,1,'center',500);
 }
 function draw(g,k){const q=P.at(k.t);st=q;field(g,k,PAL[0]);
  // The tube begins at the source bottom and ends at the destination opening.
  conduit(g,q);vessel(g,U,q,true);vessel(g,L,q,false);
  // Two bright couplings visibly connect transparent channel and glass boundaries.
  for(const [x,y] of [[186,590],[534,690]]){g.strokeStyle='rgba(255,255,255,.92)';g.lineWidth=3;g.beginPath();g.arc(x,y,13,0,TAU);g.stroke();}
  // Thin labels, progress and separate transit accounting over the native aurora.
  word(g,'AURORA',360,121,79,1,'center',300);word(g,'FLUXO DE COR',360,166,28,1,'center',600);
  word(g,'Volume ilustrativo',480,340,23,1,'center',400);
  word(g,'Em trânsito',480,398,29,1,'center',500);word(g,Math.round(q.transit*100)+'%',480,452,41,1,'center',300);
  const status=q.progress>=.999?'TRANSFERÊNCIA COMPLETA':q.depart>.001?'TRANSFERÊNCIA EM CURSO':'PREPARANDO O FLUXO';
  word(g,status,360,1110,26,1,'center',600);
  g.fillStyle='rgba(255,255,255,.16)';g.beginPath();g.roundRect(108,1138,504,12,6);g.fill();const l=g.createLinearGradient(108,0,612,0);l.addColorStop(0,'#8fe3ff');l.addColorStop(1,'#aaffdf');g.fillStyle=l;g.beginPath();g.roundRect(108,1138,Math.max(2,504*q.progress),12,6);g.fill();
  word(g,Math.round(q.progress*100)+'%',360,1203,46,1,'center',400);
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',after:(g,k)=>RS.grain(g,.035,k.t,{fps:24}),caption:()=>{}});
 window.nzState=()=>st;
})();