(()=>{
// Original authored text, native exact-width kinetic set() and word-time logic.
const {lerp,clamp,seg,TAU,E}=RS,F='DejaVu Sans',SF='"Segoe UI", Arial, sans-serif',BG=['#12304a','#12304a','#b8321f','#12304a','#b8321f','#0c2236'],CR='#f6ecd6',YE='#ffc629';
const word = (k, re) => k.words.find((w) => re.test(w.word)), at = (k, re, d = 0.16) => clamp((k.t - word(k, re).start) / d);
  const set = (g, k, re, s, x, y, w, o = {}) => { const q = o.q ?? at(k, re); if (q <= 0) return 0; g.save(); g.font = `700 100px ${F}`; const size = o.size || (100 * w) / g.measureText(s).width; g.font = `700 ${size}px ${F}`; g.translate(x, y); if (o.rot) g.rotate(o.rot); const z = lerp(1.35, 1, E.out3(q)); g.scale(z, z); g.globalAlpha *= clamp(q * 3); g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; g.fillStyle = o.c || CR; if (o.fill != null) { g.fillStyle = 'rgba(246,236,214,.58)'; g.fillText(s, 0, 0); const h = size * 0.82; g.beginPath(); g.rect(-w, -h * o.fill, 2 * w, h * o.fill + 12); g.clip(); g.fillStyle = YE; } g.fillText(s, 0, 0); g.restore(); return size; };
const parts=[['UM','PLANO',190,530],['GANHA','FORMA',420,540],['QUANDO É','TESTADO',540,540],['CADA','ERRO',320,500],['APONTA UM','AJUSTE',540,530],['QUE NOS FAZ','AVANÇAR',560,540]];
const smooth=x=>x*x*(3-2*x);
function pose(t){const i=Math.min(5,Math.floor(t/1.6)),u=clamp((t-i*1.6)/(95/60)),q=smooth(u),a=1-q;let xa=360+(i%2?-42:42)*a,xb=360+(i%2?45:-45)*a,ya=410-35*a,yb=740+35*a,rot=i===3?-.07*a:i===4?.055*a:0;
return {i,u,q,xa,xb,ya,yb,rot,fill:u};}
function frame(g,k){const p=pose(k.t),[a,b,wa,wb]=parts[p.i];g.fillStyle=BG[p.i];g.fillRect(0,0,720,1280);
g.fillStyle=CR;g.font=`700 24px ${SF}`;g.textAlign='center';g.textBaseline='middle';g.fillText('TEXTO AUTORAL',360,145);
g.strokeStyle='rgba(246,236,214,.22)';g.lineWidth=2;g.beginPath();g.moveTo(65,190);g.lineTo(655,190);g.moveTo(65,885);g.lineTo(655,885);g.stroke();
set(g,k,/.*/,a,p.xa,p.ya,wa,{q:1,c:CR});
set(g,k,/.*/,b,p.xb,p.yb,wb,{q:1,fill:p.fill,rot:p.rot});
const x=70,w=580,y=930;g.fillStyle='rgba(246,236,214,.15)';g.fillRect(x,y,w,16);g.fillStyle=YE;g.fillRect(x,y,w*p.u,16);
g.fillStyle=CR;g.font=`600 25px ${SF}`;g.textAlign='center';g.fillText(String(p.i+1).padStart(2,'0')+' / 06',360,980);
g.fillStyle='rgba(246,236,214,.28)';for(let i=0;i<6;i++){if(i<=p.i)g.fillStyle=i===p.i?YE:CR;else g.fillStyle='rgba(246,236,214,.22)';g.fillRect(230+i*46,1024,32,7);}
}
RS.cues=()=>[];RS.define({scenes:Array(6).fill(frame),transition:'cut',transDur:0,sound:{}});
if(globalThis.NZ_QUOTE_TEST)globalThis.NZ_QUOTE_TEST={pose,parts};
})();
