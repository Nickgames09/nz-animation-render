(() => {
 const {lerp,clamp,seg,hash,TAU,E}=RS,F='"Segoe UI Light", "Segoe UI", "Helvetica Neue", sans-serif';
 const cx=360, cy=545, S=230, W2='#fff', a='#2879ae', b='#664ac4';
 const sq=(r=S)=>{const p=new Path2D();p.roundRect(cx-r,cy-r,2*r,2*r,r*.45);return p;};
 const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const signs=[[1,-1],[-1,-1],[-1,1],[1,1]], shape=[[32,32],[124,32],[142,80],[80,142],[32,124]];
 function hub(t){const e=t-4.2;if(e<=0)return 0;const a=.6,b=4.8-.18,omega=Math.PI/(4.8-.3-.09);if(e<a)return omega*e*e/(2*a);if(e<=b)return omega*(e-a/2);const d=Math.min(.18,e-b);return omega*(b-a/2+d-d*d/(2*.18));}
 function at(raw){const t=clamp(raw/9)*9,h=hub(t),hc=Math.cos(h),hs=Math.sin(h);return {t,hubAngle:h,pieces:signs.map(([sx,sy],j)=>{const u=smooth((t-[-1.4,-1.15,-.9,-.65][j])/[5.9,6.4,6.9,7.45][j]),offset=175*(1-u),angle=(1-u)*(j%2?.38:-.38),ca=Math.cos(angle),sa=Math.sin(angle);const local=shape.map(([x,y])=>[sx*(84+(x-84)*ca-(y-84)*sa+offset),sy*(84+(x-84)*sa+(y-84)*ca+offset)]);const pts=local.map(([x,y])=>[cx+x*hc-y*hs,cy+x*hs+y*hc]);return {j,sx,sy,u,offset,angle,local,pts};}),coreAngle:t*2.7};}
 window.nzStateAt=at;
 window.nzPhysicalAt=(g,t)=>{g.fillStyle='#131c38';g.fillRect(0,0,720,1280);mark(g,at(t));};
 function mark(g,q){for(const p of q.pieces){const cols=['#fdf9f4','#b9f3fb','#e9e2ff','#c4ffdf'];g.fillStyle=cols[p.j];g.beginPath();p.pts.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fill();const v=p.pts;g.strokeStyle='rgba(20,44,89,.20)';g.lineWidth=4;g.beginPath();g.moveTo(...v[0]);g.lineTo(...v[2]);g.stroke();}
   // Central gem rotates in its own fixed bounded pocket, no collision with four panels.
   g.save();g.translate(cx,cy);g.rotate(q.coreAngle);g.fillStyle='#fff0b5';g.beginPath();g.moveTo(0,-40);g.lineTo(40,0);g.lineTo(0,40);g.lineTo(-40,0);g.closePath();g.fill();g.fillStyle='#edb85a';g.beginPath();g.moveTo(0,-40);g.lineTo(40,0);g.lineTo(0,7);g.closePath();g.fill();g.restore();
 }
 function draw(g,k){const q=at(k.t);g.fillStyle='#131c38';g.fillRect(0,0,720,1280);
  // Native Reel Logo Reveal gradient tile, rounded-square mask, highlight and soft-light sweep; fixed scene transform.
  const gl=g.createRadialGradient(cx,cy,30,cx,cy,520);gl.addColorStop(0,b+'92');gl.addColorStop(.4,a+'30');gl.addColorStop(1,a+'00');g.fillStyle=gl;g.fillRect(0,0,720,1280);
  for(const t0 of [4.5,5.25,6,6.8]){const d=q.t-t0;if(d>0&&d<1.2){const z=E.out3(d/1.2);g.strokeStyle='#b9f4ff';g.globalAlpha=(1-z)*.36;g.lineWidth=lerp(6,1,z);g.beginPath();g.arc(cx,cy,S*.92+z*116,0,TAU);g.stroke();g.globalAlpha=1;}}
  const l=g.createLinearGradient(cx-S,cy-S,cx+S,cy+S);l.addColorStop(0,a);l.addColorStop(1,b);g.save();g.shadowColor=b+'aa';g.shadowBlur=60;g.shadowOffsetY=18;g.fillStyle=l;g.fill(sq());g.restore();
  g.save();g.clip(sq());const hi=g.createLinearGradient(0,cy-S,0,cy);hi.addColorStop(0,'rgba(255,255,255,.32)');hi.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hi;g.beginPath();g.ellipse(cx,cy-S*.9,S*1.4,S*.8,0,0,TAU);g.fill();
  const sw=[1.1,4.2,7.55].map(t=>(q.t-t)/.86).find(x=>x>0&&x<1);
  if(sw){g.globalCompositeOperation='soft-light';const X=cx-S*2+sw*S*4,s=g.createLinearGradient(X-70,cy-30,X+70,cy+30);s.addColorStop(0,'rgba(255,255,255,0)');s.addColorStop(.5,'rgba(255,255,255,1)');s.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=s;g.fillRect(cx-S,cy-S,2*S,2*S);g.globalCompositeOperation='source-over';}
  g.restore();g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=2;g.stroke(sq(S-1));
  mark(g,q);
  RS.text(g,'EXERCICIO VISUAL',cx,184,{font:F,size:29,weight:500,color:'#cadcf7',align:'center'});
  const wq=smooth((q.t-5.7)/1.2);g.globalAlpha=wq;RS.text(g,'FORMA 04',cx,882,{font:F,size:69,weight:300,color:'#f6f4ff',align:'center'});g.globalAlpha=1;
  const hq=smooth((q.t-6.5)/1.2),hl=g.createLinearGradient(cx-230*Math.max(.01,hq),0,cx+230*Math.max(.01,hq),0);hl.addColorStop(0,a+'00');hl.addColorStop(.5,'#fff');hl.addColorStop(1,b+'00');g.fillStyle=hl;g.fillRect(cx-230*hq,936,460*hq,2);
  RS.text(g,'EMBLEMA FICTICIO',cx,981,{font:F,size:27,weight:400,color:'#c9c9e4',align:'center'});
  for(let j=0;j<4;j++){g.fillStyle='rgba(255,255,255,.16)';g.fillRect(196+j*83,1080,68,5);g.fillStyle='#c7fbff';g.fillRect(196+j*83,1080,68*q.pieces[j].u,5);}
 }
 RS.cues=()=>[];RS.define({scenes:[draw,draw,draw],transition:'cut',caption:()=>{},after:(g,k)=>{RS.bloom(g,.3,18,{bright:.85,contrast:1.5});}});
})();