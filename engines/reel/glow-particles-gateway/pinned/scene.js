/* Original decorative light fountain. Native glow particle radial sprites, additive composition and bloom (MIT). Fixed camera and analytic animation-space gravity. */
(()=>{
 const {lerp,clamp,seg,hash,rng,TAU,E}=RS,F='"Segoe UI Light","Segoe UI",sans-serif',P=NZ_GLOW_PLAN,C={cyan:'#3ad0ff',rose:'#ff6cb1',blue:'#7d88ff',gold:'#ffd18a'},dot={};let st;
 const sprite=(c)=>{const s=RS.mk(16,16),g=s.getContext('2d'),l=g.createRadialGradient(8,8,0,8,8,8),[r,q,b]=RS.rgb(c);l.addColorStop(0,'#fff');l.addColorStop(.28,`rgba(${r},${q},${b},.95)`);l.addColorStop(1,`rgba(${r},${q},${b},0)`);g.fillStyle=l;g.fillRect(0,0,16,16);return s;};
 function init(){for(const c of Object.keys(C))dot[c]=sprite(C[c]);}
 function ellipse(g,x,y,rx,ry,fill,stroke,w=2){g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);if(fill){g.fillStyle=fill;g.fill();}if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke();}}
 function ambient(g){g.fillStyle='#081528';g.fillRect(0,0,720,1280);const l=g.createRadialGradient(360,560,15,360,560,660);l.addColorStop(0,'rgba(63,93,175,.64)');l.addColorStop(1,'rgba(8,21,40,0)');g.fillStyle=l;g.fillRect(0,0,720,1280);g.strokeStyle='rgba(97,137,190,.13)';g.lineWidth=1;g.beginPath();for(let x=60;x<720;x+=60){g.moveTo(x,185);g.lineTo(x,1020);}for(let y=220;y<=1000;y+=60){g.moveTo(42,y);g.lineTo(678,y);}g.stroke();}
 function basinBack(g,q){const y=P.surface;ellipse(g,360,998,270,26,'rgba(0,0,0,.45)');const base=g.createLinearGradient(0,y,0,980);base.addColorStop(0,'#263c7a');base.addColorStop(.42,'#121d47');base.addColorStop(1,'#080d23');g.fillStyle=base;g.beginPath();g.moveTo(98,y);g.quadraticCurveTo(122,952,216,966);g.lineTo(504,966);g.quadraticCurveTo(598,952,622,y);g.closePath();g.fill();g.strokeStyle='rgba(105,183,255,.56)';g.lineWidth=2;g.stroke();
  const water=g.createLinearGradient(0,y-34,0,y+24);water.addColorStop(0,'#1b3572');water.addColorStop(.46,'#174466');water.addColorStop(1,'#37668d');ellipse(g,360,y,265,40,water,'rgba(160,220,255,.8)',3);
  for(const [i,x] of [[0,222],[1,360],[2,498]]){ellipse(g,x,y+1,21,8,'#0c183a','rgba(173,239,255,.78)',2);ellipse(g,x,y,10,4,i===2?'#ffafd6':'#91eaff');}
  for(const p of q.ripples){const u=p.age/.62;ellipse(g,p.x,y+3,9+48*u,2+10*u,null,'rgba(175,232,255,'+(.32*(1-u))+')',1.5);}
 }
 function basinFront(g){const y=P.surface;g.strokeStyle='rgba(142,223,255,.95)';g.lineWidth=4;g.beginPath();g.ellipse(360,y,265,40,0,0,Math.PI);g.stroke();g.strokeStyle='rgba(82,155,255,.5)';g.lineWidth=2;g.beginPath();g.ellipse(360,y+8,249,37,0,0,Math.PI);g.stroke();}
 function draw(g,k){const q=P.at(k.t);st={t:q.t,live:q.points.length,air:q.air,ripples:q.ripples.length,samples:q.points.filter(p=>p.id%113===0).map(p=>[p.id,p.x,p.y,p.air])};ambient(g);basinBack(g,q);
  g.save();g.globalCompositeOperation='lighter';for(const p of q.points){if(p.alpha<=.002)continue;const s=p.size;g.globalAlpha=Math.min(1,p.alpha);g.drawImage(dot[p.color],p.x-s,p.y-s,2*s,2*s);}g.restore();basinFront(g);
  RS.text(g,'JARDIM DE LUZ',360,132,{font:F,size:61,weight:300,color:'#eff8ff',align:'center',shadow:'rgba(4,5,15,.95)',blur:16,dy:0});RS.text(g,'FONTE ORNAMENTAL ILUSTRADA',360,181,{font:F,size:26,weight:600,color:'#a8cbef',align:'center'});
  const label=['ACENDER','ENTRELAÇAR','CHUVA DE LUZ'][Math.min(2,Math.floor(q.t/3))];RS.text(g,label,360,1095,{font:F,size:33,weight:500,color:'#f1fbff',align:'center',shadow:'rgba(0,6,25,.8)',blur:10});
  g.fillStyle='rgba(108,160,222,.22)';g.fillRect(130,1126,460,3);const l=g.createLinearGradient(130,0,590,0);l.addColorStop(0,'#3ad0ff');l.addColorStop(.55,'#ff6cb1');l.addColorStop(1,'#ffd18a');g.fillStyle=l;g.fillRect(130,1126,460*q.t/9,3);
  RS.text(g,'Movimento de partículas • ilustração fictícia',360,1190,{font:F,size:23,weight:400,color:'#9dbce2',align:'center'});
 }
 RS.cues=()=>[];
 RS.define({scenes:Array(3).fill(draw),transition:'cut',init,after:(g,k)=>RS.bloom(g,.42,14,{bright:.94,contrast:1.25}),caption:()=>{}});
 window.nzState=()=>st;
})();