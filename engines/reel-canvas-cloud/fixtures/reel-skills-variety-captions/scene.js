(()=>{
// Original geometric drawing; native puffy/pop/phrases for silent timed captions.
const {seg,lerp,clamp,hash,E,disc}=RS,F='"Arial Rounded MT Bold", "Arial Black", Arial, sans-serif',D='#3a2358',BG=[['#ffd6ea','#ffb3d6'],['#fff0b8','#ffd97a'],['#ffd2c2','#ffab8f'],['#cfeaff','#9fd2ff'],['#e2d6ff','#c3adff'],['#cdf5df','#9ae6bd']],GR=[['#ff7ac0','#ff2f86'],['#ffb52e','#ff7a00'],['#ffd23f','#ff3d2e'],['#4fc3ff','#2b6bff'],['#c58bff','#7a35ff'],['#4fe0a0','#00a86b']];
const puffy = (g, s, x, y, size, fill, { rot = 0, scale = 1, align = 'center' } = {}) => { g.save(); g.translate(x, y); g.rotate(rot); g.scale(scale, scale); g.font = `400 ${size}px ${F}`; g.textAlign = align; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.shadowColor = 'rgba(58,35,88,.35)'; g.shadowOffsetY = size * 0.09; g.lineWidth = size * 0.4; g.strokeStyle = '#fff'; g.strokeText(s, 0, 0); g.shadowColor = 'transparent'; g.lineWidth = size * 0.2; g.strokeStyle = D; g.strokeText(s, 0, 0); if (Array.isArray(fill)) { const l = g.createLinearGradient(0, -size * 0.45, 0, size * 0.45); l.addColorStop(0, fill[0]); l.addColorStop(1, fill[1]); g.fillStyle = l; } else g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
  const pop = (a) => (a < 0 ? 0 : a < 0.1 ? lerp(0.3, 1.22, a / 0.1) : a < 0.2 ? lerp(1.22, 1, (a - 0.1) / 0.1) : 1), wig = (k, s = 0) => Math.sin(k.t * 9 + s) * 0.035;
  const phrases = (k) => { const out = [[]]; for (const w of k.words) { const l = out[out.length - 1]; if (l.length >= 3 || (l.length && l.reduce((n, q) => n + q.word.length + 1, 0) + w.word.length > 13)) out.push([]); out[out.length - 1].push(w); } return out; };
const MID=[337,600],V=Array.from({length:10},(_,i)=>{let a=-Math.PI/2+i*Math.PI/5,r=i%2?76:170;return [MID[0]+r*Math.cos(a),MID[1]+r*Math.sin(a)]});V.push(V[0]);
const L=[0];for(let i=1;i<V.length;i++)L.push(L.at(-1)+Math.hypot(V[i][0]-V[i-1][0],V[i][1]-V[i-1][1]));const LEN=L.at(-1),END=575/60;
const ease=x=>x*x*(3-2*x),ph=(t,a,b)=>ease(clamp((t-a)/(b-a)));
function point(s){let d=clamp(s)*LEN,i=0;while(i<9&&L[i+1]<d)i++;let a=V[i],b=V[i+1],q=(d-L[i])/(L[i+1]-L[i]);return {p:[lerp(a[0],b[0],q),lerp(a[1],b[1],q)],i};}
function pose(t){let q=clamp((t-1.18)/(9.2-1.18)),v=point(q),lift=ph(t,9.2,END),approach=ph(t,0,1.18);let tip=t<1.18?[lerp(138,V[0][0],approach),lerp(390,V[0][1],approach)]:[v.p[0]+46*lift,v.p[1]-22*lift];return {q,v,tip,contact:t>=1.18&&t<=9.2,hover:t<1.18?1-approach:lift};}
function path(g,pts,c,stroke=D,w=5){g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=c;g.fill();if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.stroke();}}
function pencil(g,p){g.save();g.translate(...p.tip);g.rotate(.90);
g.shadowColor='rgba(58,35,88,.25)';g.shadowOffsetX=5+10*p.hover;g.shadowOffsetY=4+10*p.hover;g.shadowBlur=8;
path(g,[[0,0],[-23,-38],[-23,-181],[23,-181],[23,-38]],'#ffd45e');g.shadowColor='transparent';path(g,[[-23,-38],[0,0],[23,-38]],'#efba83');path(g,[[-7,-13],[0,0],[7,-13]],D,D,2);path(g,[[-23,-181],[-23,-200],[23,-200],[23,-181]],'#ff7cae');path(g,[[-23,-166],[23,-166],[23,-179],[-23,-179]],'#c3b1ca',D,2);
g.restore();}
function frame(g,k){const p=pose(k.t),b=BG[k.i];g.fillStyle=b[0];g.fillRect(0,0,720,1280);
for(let y=36;y<1240;y+=68)for(let x=30+(Math.floor(y/68)%2)*32;x<720;x+=68)disc(g,x,y,9,b[1]);
g.save();g.shadowColor='rgba(58,35,88,.22)';g.shadowBlur=16;g.shadowOffsetY=10;RS.rr(g,72,294,576,592,25,'#fff');g.restore();
g.strokeStyle='#ecdde9';g.lineWidth=2;for(let y=350;y<850;y+=45){g.beginPath();g.moveTo(97,y);g.lineTo(623,y);g.stroke();}
if(p.q>0){let pts=V.slice(0,p.v.i+1).concat([p.v.p]);g.strokeStyle=D;g.lineWidth=17;g.lineCap='round';g.lineJoin='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();}
pencil(g,p);}
function highlight(k){const l=phrases(k),j=l.reduce((a,p,n)=>k.t>=p[0].start?n:a,-1);if(j<0)return null;const p=l[j],s=p.map(w=>w.word).join(' ');return {p,s,progress:p.map(w=>clamp((k.t-w.start)/Math.max(1e-6,w.end-w.start)))};}
function caption(g,k){const h=highlight(k);if(!h)return;const {p,s,progress}=h;g.font=`400 100px ${F}`;const size=Math.min(110,558/g.measureText(s).width*100);g.font=`400 ${size}px ${F}`;let width=g.measureText(s).width,reach=0;
for(let j=0;j<p.length;j++){let pre=p.slice(0,j).map(w=>w.word).join(' '),left=pre?g.measureText(pre+' ').width:0;if(progress[j]>0)reach=Math.max(reach,left+g.measureText(p[j].word).width*progress[j]);}
puffy(g,s,360,1050,size,'#fff',{rot:0,scale:1});
if(reach>0){g.save();g.beginPath();let pad=size*.22;g.rect(360-width/2-pad,934,reach+pad+(reach>=width-.05?pad:0),232);g.clip();puffy(g,s,360,1050,size,GR[k.i],{rot:0,scale:1});g.restore();}}
RS.cues=()=>[];RS.define({scenes:['chegar','tracar','pontas','continuar','fechar','estrela'].map(()=>frame),transition:'cut',transDur:0,caption,sound:{}});
if(globalThis.NZ_CAPTIONS_TEST)globalThis.NZ_CAPTIONS_TEST={pose,point,V,L,LEN,END,phrases,highlight};
})();
