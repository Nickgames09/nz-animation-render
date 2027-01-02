(()=>{const {lerp,clamp,seg,hash,rng,TAU,E}=RS,F='"Arial Black","Segoe UI Black",Impact,sans-serif',K='#171b22',W2='#e7e8dc',Y2='#cad58e',R2='#bd8275',CUTS=NZ_GLITCH.CUTS;
  const big = (g, s, x, y, w, c, o = {}) => { g.save(); g.font = `900 100px ${F}`; const size = o.size || (100 * w) / g.measureText(s).width; g.font = `900 ${size}px ${F}`; g.translate(x, y); g.rotate(o.rot || 0); g.scale(1, o.sy || 1); g.textAlign = o.al || 'center'; if (o.edge) { g.lineWidth = 22; g.lineJoin = 'miter'; g.strokeStyle = o.edge; g.strokeText(s, 0, 0); } g.fillStyle = c; g.fillText(s, 0, 0); g.restore(); }, bg = (g, c) => { g.fillStyle = c; g.fillRect(0, 0, 720, 1280); };
  const tear = (g, t) => { let d = 9; for (const c of CUTS) { const f = Math.round((t - c) * 60); if (f >= -2 && f <= 5 && Math.abs(f) < Math.abs(d)) d = f; } if (d === 9) return; const p = 1 - Math.abs(d - 0.5) / 7, r = rng(Math.round(t * 60) * 7 + 3), c = g.canvas, A = RS.layer('gA'), ch = (col, dx) => { const L = RS.layer('gC'); L.drawImage(c, 0, 0, 720, 1280); L.globalCompositeOperation = 'multiply'; L.fillStyle = col; L.fillRect(0, 0, 720, 1280); L.globalCompositeOperation = 'source-over'; A.drawImage(L.canvas, dx, 0, 720, 1280); }; A.fillStyle = '#000'; A.fillRect(0, 0, 720, 1280); A.globalCompositeOperation = 'lighter'; const o = 6 * (0.6 + p); ch('#ff0000', -o); ch('#00ff00', 0); ch('#0000ff', o); A.globalCompositeOperation = 'source-over'; g.drawImage(A.canvas, 0, 0, 720, 1280); for (let i = 0; i < 7 + 9 * p; i++) { const y = r() * 1280, h = 8 + r() * 80, x = (r() - 0.5) * 80 * p; g.drawImage(A.canvas, 0, (y / 1280) * A.canvas.height, A.canvas.width, (h / 1280) * A.canvas.height, x, y, 720, h); } for (let i = 0; i < 26 * p; i++) { const s = 24 * (1 + Math.floor(r() * 3)), x = Math.floor(r() * 30) * 24, y = Math.floor(r() * 53) * 24, sx = Math.floor(r() * 28) * 24, sy = Math.floor(r() * 50) * 24; g.drawImage(A.canvas, (sx / 720) * A.canvas.width, (sy / 1280) * A.canvas.height, (s / 720) * A.canvas.width, (24 / 1280) * A.canvas.height, x, y, s * 2, 24); } for (let i = 0; i < 4 * p; i++) { g.fillStyle = ['#4f7d83','#9b7e8d','#a6b78c','#b5b5b0'][Math.floor(r() * 4)]; g.fillRect(r() * 500, r() * 1280, 60 + r() * 260, 5 + r() * 16); } };
function rect(g,x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h);}
function line(g,pts,w,c){g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';g.beginPath();pts.forEach((p,i)=>i?g.lineTo(...p):g.moveTo(...p));g.stroke();}
function poly(g,pts,fill,edge=K,w=4){const p=RS.poly(pts,true);g.fillStyle=fill;g.fill(p);g.strokeStyle=edge;g.lineWidth=w;g.lineJoin='miter';g.stroke(p);}
function postcard(g,q){const p=q.card;g.save();g.translate(p.x,p.y);g.rotate(p.rot);
 rect(g,-105+9,-75+12,210,150,'#2d3034');rect(g,-105,-75,210,150,W2);g.strokeStyle=K;g.lineWidth=5;g.strokeRect(-105,-75,210,150);
 rect(g,-84,-52,80,84,'#687f82');poly(g,[[-84,16],[-45,-20],[-4,20],[-4,32],[-84,32]],Y2,'#687f82',2);RS.disc(g,-62,-31,10,R2);
 for(let j=0;j<3;j++)rect(g,8,-10+j*18,62-j*7,4,'#677078');rect(g,75,-52,14,18,R2);g.restore();}
function envelope(g,q){const o=q.envelope,f=q.flap;g.save();g.translate(o.x,o.y);g.rotate(o.rot);
 // identical pocket/back across the cuts; hinge sits on the upper pocket edge.
 rect(g,-155+11,-115+12,310,230,'#242830');
 rect(g,-155,-115,310,230,'#b6c1ad');g.strokeStyle=K;g.lineWidth=7;g.strokeRect(-155,-115,310,230);
 const tip=-115-110*Math.cos(Math.PI*f);if(f<=.5){poly(g,[[-155,-115],[155,-115],[0,tip]],'#748b8a',K,7);line(g,[[-130,-115],[0,tip+4],[130,-115]],3,'#afc3ba');}
 g.restore();
 if(q.phase!==2)postcard(g,q); // letter behind the front panel after entering; no teleport.
 g.save();g.translate(o.x,o.y);g.rotate(o.rot);
 poly(g,[[-155,-115],[-155,115],[155,115],[155,-115],[0,10]],'#cfd6c4',K,7);
 line(g,[[-155,115],[0,10],[155,115]],4,'#64766f');
 if(f>.5){poly(g,[[-155,-115],[155,-115],[0,tip]],'#d6dca2',K,7);line(g,[[-132,-113],[0,tip-4],[132,-113]],3,'#a1ad84');}
 if(q.sealed){g.save();g.globalAlpha=q.imprint;RS.disc(g,0,-4,20*Math.max(.75,q.imprint),R2);g.strokeStyle=K;g.lineWidth=4;g.stroke();g.restore();}
 g.restore();}
function stamp(g,q){const p=q.stamp;if(!p.show)return;g.save();g.beginPath();g.rect(39,307,642,562);g.clip();g.translate(p.x,p.y);const squash=1-.24*p.press;
 rect(g,-24,-122+8*p.press,48,55,'#6f8587');g.strokeStyle=K;g.lineWidth=5;g.strokeRect(-24,-122+8*p.press,48,55);rect(g,-12,-68+5*p.press,24,50,'#c0c6b4');g.strokeStyle=K;g.lineWidth=4;g.strokeRect(-12,-68+5*p.press,24,50);
 g.save();g.scale(1+.13*p.press,squash);g.fillStyle='#a9b2a2';g.beginPath();g.ellipse(0,0,33,19,0,0,TAU);g.fill();g.strokeStyle=K;g.lineWidth=5;g.stroke();g.restore();g.restore();}
function draw(g,k){const q=NZ_GLITCH.state(k.t);bg(g,K);
 // Deliberately keep the picture's luminance, spatial layout and camera stable.
 rect(g,40,68,640,3,'#6a797b');rect(g,40,220,640,4,'#6a797b');
 const title=['CARTA','DOBRA','SEGUE'][q.phase],sub=['ALINHAR','GUARDAR','ENTREGAR'][q.phase];big(g,title,360,183,590,W2,{size:92});g.font='700 25px '+F;g.fillStyle=Y2;g.textAlign='center';g.fillText(sub,360,264);
 // One quiet poster panel, stable across cuts. No fast backgrounds or artificial jitter.
 rect(g,35,304,650,570,'#30383a');g.strokeStyle='#758484';g.lineWidth=4;g.strokeRect(35,304,650,570);
 for(let i=0;i<9;i++){const yy=334+i*61;line(g,[[55,yy],[665,yy]],2,'#43504f');}
 if(q.phase===0){line(g,[[88,535],[625,535]],5,'#697976');for(let x=96;x<640;x+=42)rect(g,x,529,13,4,'#a1aaa0');}
 if(q.phase===2){g.save();g.setLineDash([13,11]);g.strokeStyle='#899c8f';g.lineWidth=4;g.strokeRect(352,422,328,252);g.restore();}
 envelope(g,q);stamp(g,q);
 rect(g,40,935,640,4,'#697976');
 for(let j=0;j<3;j++){const x=40+j*220,done=j<=q.phase;rect(g,x,957,200,9,done?Y2:'#4e5b5c');}
}
function post(g,k){const q=NZ_GLITCH.state(k.t);if(!q.glitch)return;
 // Native tear, restricted to two thin strips (8.3% screen) and a low opacity envelope.
 g.save();g.beginPath();g.rect(0,470,720,58);g.rect(0,812,720,48);g.clip();g.globalAlpha=q.alpha;tear(g,k.t);g.restore();
}
RS.cues=()=>[];
RS.define({step:60,scenes:Array(3).fill(draw),transition:'cut',transDur:0,caption:{font:'"Segoe UI",Arial,sans-serif',size:46,weight:900,y:1070,color:W2,hi:Y2,box:{fill:K,r:0,px:16,py:9,per:'line'},maxw:600,lh:1.42},post});
})();
