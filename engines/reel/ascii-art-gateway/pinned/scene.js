(()=>{
  const { lerp, clamp, seg, hash, TAU } = RS, MONO = 'Consolas, "Cascadia Mono", "Courier New", monospace', C = 90, R = 91, CWD = 8, CHT = 14, RAMP = ' .\'`^",:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$'; 
let buffer,small;
function at(raw){const wall=clamp(raw/9)*9,t=Math.min(wall,8.85);const p=t/8.85, travel=t<7.85?t:7.85+(t-7.85)-.5*(t-7.85)**2, x=165+390*travel/8.35,y=660-260*Math.pow(Math.sin(Math.PI*p),1.45),land=smooth((t-7.45)/1.4),flap0=Math.sin(t*TAU*2.2)*(1-.48*land),flap=lerp(flap0,-.65,smooth((wall-8.85)/.15));return{t,x,y,land,flap,footY:y+54+46*land};}
const smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
window.nzStateAt=at;
function poly(g,pts,fill){g.beginPath();pts.forEach((v,i)=>i?g.lineTo(...v):g.moveTo(...v));g.closePath();g.fillStyle=fill;g.fill();}
function oval(g,x,y,rx,ry,fill){g.fillStyle=fill;g.beginPath();g.ellipse(x,y,rx,ry,0,0,TAU);g.fill();}
function drawSource(g,t){const q=at(t);g.setTransform(1,0,0,1,0,0);const sky=g.createLinearGradient(0,0,0,1280);sky.addColorStop(0,'#294463');sky.addColorStop(.55,'#527a91');sky.addColorStop(1,'#192d49');g.fillStyle=sky;g.fillRect(0,0,720,1280);
  // Layers of a fictional valley, all rooted and fixed to world.
  oval(g,557,340,53,53,'#f7d4a1');poly(g,[[0,635],[98,420],[208,615],[317,446],[445,666],[600,486],[720,625],[720,1280],[0,1280]],'#314e70');
  poly(g,[[0,760],[135,570],[255,745],[430,610],[555,720],[720,600],[720,1280],[0,1280]],'#294c5a');
  g.fillStyle='#152c46';g.fillRect(0,1000,720,280);
  for(let i=0;i<8;i++){const x=i*100;g.fillStyle='#6c5449';g.fillRect(x,770,18,530);g.strokeStyle='#d6af79';g.lineWidth=5;g.beginPath();g.moveTo(x+12,786);g.lineTo(x+98,950);g.stroke();}
  g.fillStyle='#e4bf8d';g.fillRect(0,760,720,20);g.fillStyle='#725a50';g.fillRect(0,780,720,27);g.fillStyle='#ab8162';g.fillRect(0,925,720,24);
  // Shadow remains on the bridge, weakens with altitude.
  g.globalAlpha=.22*(1-clamp((660-q.y)/400));oval(g,q.x,770,74,7,'#24172b');g.globalAlpha=1;
  g.save();g.translate(q.x,q.y);
  const w=q.flap,tipY=-70+132*w,tipX=-100-18*w;
  // Feather assemblies are attached to shoulder; terminal sampling provides glyph shading.
  const wing=g.createLinearGradient(-55,-140,42,65);wing.addColorStop(0,'#ffc785');wing.addColorStop(.42,'#ea884b');wing.addColorStop(1,'#9c4942');
  poly(g,[[-20,-12],[-52,-42],[tipX-35,tipY-30],[tipX-12,tipY+22],[-52,34],[10,25]],'#ae624e');
  poly(g,[[-55,-16],[-148,-45],[-115,4],[-151,34],[-58,25]],'#a85a3e');
  const body=g.createLinearGradient(0,-53,0,53);body.addColorStop(0,'#fff1bf');body.addColorStop(.55,'#ffb36b');body.addColorStop(1,'#d76945');oval(g,0,0,78,52,body);oval(g,60,-20,44,41,'#ffe1a0');
  poly(g,[[91,-27],[123,-9],[91,-1]],'#f9cf64');oval(g,72,-33,10,10,'#172238');oval(g,75,-36,3.4,3.4,'#fff');
  poly(g,[[-28,-19],[-54,-43],[tipX,tipY-28],[tipX-11,tipY+22],[-54,34],[9,22]],wing);
  g.strokeStyle='#b76746';g.lineWidth=5;for(let j=0;j<4;j++){g.beginPath();g.moveTo(-27+j*6,-10+j*9);g.lineTo(tipX+6*j,tipY-19+j*11);g.stroke();}
  const h=q.footY-q.y;g.strokeStyle='#ffc159';g.lineWidth=7;g.lineCap='round';for(const x of [15,37]){g.beginPath();g.moveTo(x,43);g.lineTo(x-6,h-6);g.lineTo(x+13,h-2);g.stroke();}g.restore();
}
function sample(t){const g=buffer.getContext('2d');drawSource(g,Math.max(0,t));const s=small.getContext('2d',{willReadFrequently:true});s.imageSmoothingQuality='high';s.globalCompositeOperation='copy';s.drawImage(buffer,0,0,C,R);s.globalCompositeOperation='source-over';return s.getImageData(0,0,C,R).data;}
function scene(g,k){const d=sample(k.t),prev=sample(k.t-1/60),cur=new Float32Array(C*R*3);for(let i=0;i<C*R;i++)for(let j=0;j<3;j++)cur[i*3+j]=d[i*4+j]*.7+prev[i*4+j]*.3;
g.fillStyle='#05070b';g.fillRect(0,0,720,1280);g.font=`700 14.5px ${MONO}`;g.textAlign='center';g.textBaseline='middle';
        for (let y = 0; y < R; y++) for (let x = 0; x < C; x++) { const i = (y * C + x) * 3, r = cur[i], q = cur[i + 1], b = cur[i + 2], l = (r * 0.3 + q * 0.59 + b * 0.11) / 255; if (l < 0.022) continue; const ch = RAMP[Math.min(69, 1 + Math.floor(Math.pow(l, 0.72) * 69))], m = Math.max(r, q, b, 1), z = (120 + 135 * Math.sqrt(m / 255)) / m; g.fillStyle = `rgb(${r * z | 0},${q * z | 0},${b * z | 0})`; g.fillText(ch, x * CWD + 4, y * CHT + 8); }  
  g.fillStyle='#111c31';g.fillRect(35,46,650,94);RS.text(g,'> PONTE DO VALE',56,80,{font:MONO,size:35,weight:700,color:'#ffd990'});RS.text(g,k.t<7.45?'TRAVESSIA':k.t<8.85?'POUSO':'APOIADO',56,119,{font:MONO,size:30,weight:700,color:'#baf8e7'});
}
RS.cues=()=>[];RS.define({init(){buffer=RS.mk(720,1280);small=RS.mk(C,R);},scenes:[scene,scene,scene],transition:'cut',caption:()=>{},after:(g,k)=>{RS.bloom(g,.4,10,{bright:1.1,contrast:1.2});}});
})();