/* Original fictional lighthouse diorama, native 10x11 tile sprites, isometric painter and 16-color palette. MIT adaptation. */
(()=>{
 const {seg,lerp,clamp,hash}=RS,W=180,H=320,U=4,A=5,B=5,PAL=['#1b1a33','#3b3a6e','#6d4c9c','#c44f6a','#ef8354','#ffcf6b','#fff4dc','#b9c4d9','#7486a8','#2f7a6b','#4fae5c','#a5d65a','#2b64b8','#4a9be8','#a3defa','#8a5a44'];
 const C={grass:['#a5d65a','#4fae5c','#2f7a6b'],dirt:['#8a5a44','#8a5a44','#3b3a6e'],water:['#4a9be8','#2b64b8','#3b3a6e'],white:['#fff4dc','#b9c4d9','#7486a8'],red:['#ef8354','#c44f6a','#6d4c9c'],dark:['#7486a8','#3b3a6e','#1b1a33'],blue:['#a3defa','#4a9be8','#2b64b8'],amber:['#ffcf6b','#ef8354','#c44f6a'],stone:['#b9c4d9','#7486a8','#3b3a6e'],leaf:['#4fae5c','#2f7a6b','#3b3a6e'],sand:['#ffcf6b','#ef8354','#8a5a44'],wood:['#ef8354','#8a5a44','#3b3a6e']},tiles={};
 let V,st;
   const tile = (c) => { if (tiles[c]) return tiles[c]; const m = RS.mk(10, 11), g = m.getContext('2d'), [t, l, r] = C[c], f = (x, y, w, h, q) => { g.fillStyle = q; g.fillRect(x, y, w, h); }; f(4, 0, 2, 1, t); f(2, 1, 6, 1, t); f(0, 2, 10, 2, t); f(2, 4, 6, 1, t); f(4, 5, 2, 1, t); for (let x = 0; x < 10; x++) { const y = x < 5 ? 4 + Math.floor((x + 0) / 2) : 8 - Math.floor((x + 1) / 2) + 1; f(x, Math.min(6, Math.max(4, y)), 1, 5, x < 5 ? l : r); } return (tiles[c] = m); };
  const draw = (g, ox, oy) => { const L = [...V.values()].filter(([x, y, z]) => !(V.has(`${x + 1},${y},${z}`) && V.has(`${x},${y + 1},${z}`) && V.has(`${x},${y},${z + 1}`))); L.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2] || a[2] - b[2]); g.save(); g.scale(U, U); g.imageSmoothingEnabled = false; for (const [x, y, z, c, dy] of L) g.drawImage(tile(c), Math.round(ox + (x - y) * A - 5), Math.round(oy + (x + y) * 2.5 - z * B + dy)); g.restore(); };

 const put=(x,y,z,c)=>V.set(x+','+y+','+z,[x,y,z,c,0]),T=(g,s,x,y,c,z=1)=>PX.draw(g,s,Math.round(x)*U,Math.round(y)*U,U*z,c,{align:'center',outline:'#1b1a33'});
 const cloud=(g,x,y,w)=>{g.fillStyle='#fff4dc';x=Math.round(x)*U;y=Math.round(y)*U;w*=U;g.fillRect(x,y,w,6*U);g.fillRect(x+w*.2,y-4*U,w*.5,4*U);g.fillStyle='#b9c4d9';g.fillRect(x,y+5*U,w,U);};
 function scenery(g,q){
  g.fillStyle=RS.vgrad(g,[[0,'#a3defa'],[1,'#4a9be8']],0,760);g.fillRect(0,0,720,1280);
  g.fillStyle='#4a9be8';g.fillRect(0,460,720,820);g.fillStyle='#2b64b8';g.fillRect(0,1050,720,230);
  // Fixed horizon, synchronized waves moving coherently along bay; all are native-grid positions.
  const sunX=round8(136+2*Math.sin(q.t*.32)),sunY=round8(65);
  g.fillStyle='#ffcf6b';g.fillRect(sunX*4-24,sunY*4-24,48,48);g.fillRect(sunX*4-16,sunY*4-32,32,64);
  cloud(g,((24+q.t*8.6)%230)-28,65,33);cloud(g,((115+q.t*5.8)%230)-28,86,45);cloud(g,((182+q.t*6.9)%230)-28,105,27);
  for(let j=0;j<76;j++){const y=116+Math.floor(hash(j+500)*134),speed=12+hash(j+733)*22,x=((hash(j+249)*232+q.t*speed)%232)-24,w=8+Math.floor(hash(j+819)*11+3*Math.sin(q.t*1.3+j));g.fillStyle=j%3===0?'#a3defa':'#2b64b8';g.fillRect(Math.round(x)*U,y*U,Math.max(5,w)*U,(j%4===0?2:1)*U);}
 }
 function round8(x){return Math.round(x);}
 function beam(g,q){if(q.t<3.9)return;const a=q.beam+1.1,x=q.ox,y=q.oy-60,R=148,w=.17+.028*Math.sin(q.t*1.8);g.save();g.scale(U,U);g.globalAlpha=.28;g.fillStyle='#fff4dc';g.beginPath();g.moveTo(x,y);g.lineTo(Math.round(x+R*Math.cos(a-w)),Math.round(y+R*Math.sin(a-w)));g.lineTo(Math.round(x+R*Math.cos(a+w)),Math.round(y+R*Math.sin(a+w)));g.closePath();g.fill();g.restore();}
 function sailboat(g,q){const b=q.boat,x=Math.round(b.x),y=Math.round(b.y),mast=Math.round(b.roll*10),wave=(xx,yy,L,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(xx)*U,Math.round(yy)*U,Math.max(1,Math.round(L))*U,h*U);};
  // Wake in world space: each streak remains at its original emission coordinates as length dissipates.
  for(const w of q.wake){wave(w.x-w.len,w.y,w.len,w.age<.35?2:1,w.age<.43?'#fff4dc':w.age<.82?'#a3defa':'#4a9be8');}
  // Hull intersects waterline, bow to the right, sail attached to mast; per-pixel bob follows water phase.
  wave(x-21,y-2,42,4,'#1b1a33');wave(x-19,y+2,37,3,'#3b3a6e');wave(x-15,y+5,28,2,'#2b64b8');wave(x-19,y-3,37,2,'#ffcf6b');wave(x-18,y-5,34,2,'#c44f6a');
  const mx=x-4;for(let j=0;j<25;j++){const m=mx+Math.round(mast*(1-j/25)),yy=y-28+j;wave(m,yy,2,1,'#8a5a44');const width=Math.round((j/24)*22+Math.sin(j*.24+b.sail)*1.5);if(j>2&&j<23)wave(m+2,yy,Math.max(2,width),1,j>17?'#b9c4d9':'#fff4dc');}
  wave(mx+mast-1,y-30,9,2,'#ef8354');wave(mx+mast-1,y-28,6,2,'#c44f6a');wave(x+6,y-8,6,3,'#ffcf6b');
  // Short foam at bow, on the water, not a free-floating part.
  wave(x+19,y+3,5,1,'#a3defa');wave(x+17,y+5,4,1,'#fff4dc');
 }
 function frame(g,k){
  const q=NZ_DIORAMA_PLAN.at(k.t);st=q;scenery(g,q);beam(g,q);V=new Map();
  // All construction cells occupy their final supported coordinate on appearance. No offsets, no falling loose parts.
  for(const b of NZ_DIORAMA_PLAN.base)put(b.x,b.y,b.z,b.c);
  for(const b of NZ_DIORAMA_PLAN.build){if(b.at>q.t)break;put(b.x,b.y,b.z,b.c);}
  draw(g,q.ox,q.oy);sailboat(g,q);
  // Brief grounded sparkle on the current lantern and new seated top, no detached blocks.
  if(q.t>4.05){const x=q.ox,y=q.oy-60;const a=Math.round(Math.abs(Math.sin(q.t*5))*2);g.fillStyle='#fff4dc';g.fillRect((x-2)*U,(y-a)*U,4*U,U);g.fillRect(x*U,(y-2-a)*U,U,4*U);}
 }
 RS.cues=()=>[];
 RS.define({res:[W,H],scenes:Array(3).fill(frame),transition:'cut',small:c=>RS.palettize(c,PAL,10),caption(g,k){const q=NZ_DIORAMA_PLAN.at(k.t),i=Math.min(2,Math.floor(q.t/3));g.fillStyle='#1b1a33';g.fillRect(36,42,648,145);g.fillStyle='#3b3a6e';g.fillRect(44,50,632,129);T(g,'FAROL DA BAIA',90,20,'#fff4dc',1.25);T(g,['TORRE EM CONSTRUCAO','FAROL E CASINHA','BAIA COMPLETA'][i],90,34,'#ffcf6b',.75);
  g.fillStyle='#1b1a33';g.fillRect(60,1080,600,126);g.fillStyle='#3b3a6e';g.fillRect(68,1088,584,110);T(g,q.count+' / '+NZ_DIORAMA_PLAN.build.length+' BLOCOS',90,278,'#fff4dc',1);
  g.fillStyle='#7486a8';g.fillRect(101,1152,518,12);g.fillStyle='#a5d65a';g.fillRect(101,1152,Math.floor(518*q.progress),12);
  T(g,Math.floor(q.progress*100)+'%',90,293,'#ffcf6b',1);
 }});
 window.nzState=()=>st;
})();