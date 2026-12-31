// Original floral zine. Native three-ink halftone helpers; explicit smooth registration states.
const ids=['folha','amarelo','rosa','azul','sobrepor','sair'];if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const PX=95,PY=342,PW=530,PH=576,inks=['y','p','b'],Cnames=['AMARELO','ROSA','AZUL'];let composite,layers;
const ease=x=>x*x*(3-2*x),ph=(t,a,b)=>ease(clamp((t-a)/(b-a)));
function pose(t){const off=75*(1-ph(t,0,1.1))+75*ph(t,7.35,9.58),v=[1.28,3.2,5.12].map(a=>clamp((t-a)/1.92)),n=t<3.2?0:t<5.12?1:2,q=v[n],yy=PY+(n===1?1-q:q)*PH;
const show=ph(t,.9,1.28)*(1-ph(t,7.04,7.35));return {off,v,n,yy,show};}
function init(){composite=RS.mk(720,1280);layers=inks.map(ink=>{pass=ink;const layer=RS.mk(720,1280),L=layer.getContext('2d');ctx=L;L.save();L.translate(...INK[ink][2]);paint(L);L.restore();return layer;});}
function polyPath(points){const p=new Path2D();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;}
const paint=(g)=>{pr(g,circ(360,577,130),{y:1});pr(g,circ(360,577,110),{p:.24});for(let j=0;j<7;j++){const a=j*Math.PI*2/7-.9;pr(g,circ(360+Math.cos(a)*92,577+Math.sin(a)*92,59),{p:.82,y:.22});}
pr(g,circ(360,577,58),{p:1,y:.75});pr(g,box(351,625,18,174),{b:1});pr(g,polyPath([[360,730],[238,676],[188,713],[262,760],[360,766]]),{b:.62,y:.3});pr(g,polyPath([[360,767],[482,710],[532,749],[458,795],[360,803]]),{b:.62,y:.3});
pr(g,circ(360,577,34),{b:1});pr(g,circ(280,490,12),{b:.70});pr(g,circ(427,600,12),{b:.70});
word(g,'FLOR',360,387,57,{b:1},{align:'center'});word(g,'3 TINTAS',360,862,37,{b:1},{align:'center'});};
function page(g,p){let q=composite.getContext('2d');q.clearRect(0,0,720,1280);q.fillStyle='#fff6df';q.fillRect(PX,PY,PW,PH);
q.strokeStyle='#b6a88e';q.lineWidth=2;q.strokeRect(PX,PY,PW,PH);
for(const [x,y] of [[PX+20,PY+20],[PX+PW-20,PY+20],[PX+20,PY+PH-20],[PX+PW-20,PY+PH-20]]){q.strokeStyle='#b6a88e';q.lineWidth=2;q.beginPath();q.moveTo(x-7,y);q.lineTo(x+7,y);q.moveTo(x,y-7);q.lineTo(x,y+7);q.stroke();}
for(let i=0;i<3;i++){if(p.v[i]<=0)continue;const layer=layers[i];
q.save();q.beginPath();const top= i===1?PY+PH*(1-p.v[i]):PY,ht=PH*p.v[i];q.rect(PX,top,PW,ht);q.clip();q.globalCompositeOperation='multiply';q.globalAlpha=.95;q.drawImage(layer,0,0);q.restore();}
g.save();g.shadowColor='#54442f33';g.shadowBlur=12;g.shadowOffsetY=10;g.drawImage(composite,0,p.off);g.restore();}
function frame(g,k){const t=k.t,p=pose(t);g.fillStyle='#f5efdf';g.fillRect(0,0,720,1280);
for(let i=0;i<3;i++){const x=155+i*205;g.fillStyle=INK[inks[i]][0];g.beginPath();g.arc(x,240,29,0,Math.PI*2);g.fill();g.fillStyle='#fff6df';g.beginPath();g.arc(x,240,15*(1-p.v[i]),0,Math.PI*2);g.fill();text(g,Cnames[i],x,289,{font:M,size:24,weight:900,align:'center',color:INK.b[0]});}
text(g,'TRÊS TINTAS',360,167,{font:H,size:57,weight:400,align:'center',color:INK.b[0]});
page(g,p);
if(p.show>0){g.save();g.globalAlpha=p.show;g.translate(0,p.off);let c=INK[inks[p.n]][0],y=p.yy;g.fillStyle='#2d3654';g.fillRect(PX-17,y-13,PW+34,26);g.fillStyle=c;g.fillRect(PX-11,y-7,PW+22,14);g.fillStyle='#fff8df';g.fillRect(PX-20,y-21,10,42);g.fillRect(PX+PW+10,y-21,10,42);g.restore();}
g.strokeStyle=INK.b[0];g.lineWidth=3;g.beginPath();g.moveTo(53,1060);g.lineTo(667,1060);g.stroke();text(g,'OFICINA GRÁFICA',360,1025,{font:M,size:24,align:'center',color:INK.b[0]});
}
RS.cues=()=>[];RS.define({init,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1125,size:42,weight:900,mode:'line',color:'#273a70',key:'#db2874'},sound:{}});
if(globalThis.NZ_INK_TEST)globalThis.NZ_INK_TEST={pose,PX,PY,PW,PH};
