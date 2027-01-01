// Recovered source from prior explicit implementation. Original typographic pendulum, MIT kit.
(()=>{
 const {seg,lerp,clamp,text,E}=RS,F='"DejaVu Sans", sans-serif',C={hot:'#ff4b2b',ink:'#ffffff',dim:'#8d8d96'},L=[...'PESO'];
 const word=(g,s,x,y,size,o={})=>text(g,s,x,y,{font:F,weight:700,size,align:'center',base:'middle',...o});
 const pivot={x:360,y:348},length=400,omega=3.05,damping=.105,angle0=.52;
 const damped=Math.sqrt(omega*omega-damping*damping);
 const at=t=>{t=clamp(t/9)*9;const a=angle0*Math.exp(-damping*t)*(Math.cos(damped*t)+(damping/damped)*Math.sin(damped*t));
 const v=-angle0*Math.exp(-damping*t)*(omega*omega/damped)*Math.sin(damped*t);
 return {t,a,v,x:pivot.x+length*Math.sin(a),y:pivot.y+length*Math.cos(a)};};
 window.nzStateAt=at;
 const trace=(g,a)=>{g.lineWidth=2;g.strokeStyle='#44444b';g.beginPath();g.arc(pivot.x,pivot.y,length,Math.PI/2-.56,Math.PI/2+.56);g.stroke();
 for(let i=-4;i<=4;i++){let b=i*.13;g.strokeStyle=i===0?C.hot:'#66666d';g.lineWidth=i===0?4:2;g.beginPath();g.moveTo(pivot.x+(length-10)*Math.sin(b),pivot.y+(length-10)*Math.cos(b));g.lineTo(pivot.x+(length+10)*Math.sin(b),pivot.y+(length+10)*Math.cos(b));g.stroke();}};
 const hero=(g,q)=>{g.save();g.translate(pivot.x,pivot.y);g.rotate(-q.a);g.strokeStyle=C.ink;g.lineWidth=5;g.beginPath();g.moveTo(0,0);g.lineTo(0,length);g.stroke();g.translate(0,length);g.fillStyle='#101014';g.fillRect(-54,-126,108,252);
 for(let i=0;i<L.length;i++)word(g,L[i],0,-91+i*61,74,{color:i===3?C.hot:C.ink,sx:1.15});
 g.restore();g.fillStyle=C.hot;g.beginPath();g.arc(pivot.x,pivot.y,10,0,Math.PI*2);g.fill();};
 const draw=(g,k)=>{const q=at(k.t);const t=q.t;
 word(g,'O PESO',360,128,104,{color:C.ink});word(g,'DA PALAVRA',360,218,54,{color:C.hot,ls:3});
 trace(g,q.a);hero(g,q);
 const v=q.v,bar=clamp(Math.abs(v)/1.6),dir=v>=0?'DIREITA':'ESQUERDA';
 word(g,dir,360,1000,70,{color:C.ink});
 g.fillStyle='#2b2b30';g.fillRect(100,1072,520,11);g.fillStyle=C.hot;g.fillRect(360,1072,Math.sign(v)*260*bar,11);
 word(g,'VELOCIDADE RELATIVA',360,1119,23,{color:C.dim,ls:2});
 word(g,t<3?'1 · SOLTURA':t<6?'2 · MOVIMENTO': '3 · AMORTECE',360,1178,29,{color:C.hot,ls:1});
 };
 RS.define({creep:0,before:(g,k)=>{g.fillStyle='#000';g.fillRect(0,0,720,1280);},scenes:[draw,draw,draw],caption:{font:F,size:40,y:1250,color:C.ink},sound:{}});
})();
