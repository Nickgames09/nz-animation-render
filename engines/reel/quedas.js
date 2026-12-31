// NZ original: illustrated pegboard. Fixed-time ballistic arcs, seeded routes; not a calibrated physical experiment.
const {seg,lerp,clamp,text,disc,rng,E}=RS;
const F='Consolas, monospace',C={bg:'#07070d',cold:[90,150,255],hot:'#ffc04d',ink:'#e9ecf8',dim:'#8493b4'};
const rgba=a=>`rgba(${C.cold.join(',')},${a})`;
const N=20,R=11,P=7,D=R+P,CX=360,DX=39,DY=64,PY=290,BOTTOM=892,ROWS=6,RELEASE=.26,FALL=.28,HOP=.25,EXIT=.32,DROP=.36;
const ids=['pergunta','queda','desvio','trajetos','acumulo','distribuicao'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('Planos divergentes');
const pegs=Array.from({length:ROWS},(_,r)=>Array.from({length:r+1},(_,j)=>[CX+(2*j-r)*DX,PY+r*DY])).flat();
const binX=b=>CX+(2*b-ROWS)*DX;
const paths=[],counts=Array(ROWS+1).fill(0);
const seed=RS.rng(2741);
function init(){
 for(let i=0;i<N;i++){
  let x=CX,side=0;
  const nodes=[[x,PY-D]],choices=[];
  for(let r=0;r<ROWS;r++){
   const direction=seed()<.5?-1:1;choices.push(direction);if(direction===1)side++;
   x+=direction*DX;nodes.push([x,PY+(r+1)*DY-D]);
  }
  const rank=counts[side]++;const endY=BOTTOM-R-rank*2*R;
  const t0=.28+i*RELEASE,land=t0+FALL+(ROWS-1)*HOP+EXIT+DROP;
  paths.push({i,nodes,choices,bin:side,rank,endY,t0,land});
 }
}
function hop(a,b,u){return[lerp(a[0],b[0],u),a[1]-27*u+(b[1]-a[1]+27)*u*u]}
function pos(p,t){
 const v=t-p.t0;if(v<0)return null;
 if(v<FALL){const f=v/FALL;return[CX,lerp(193,PY-D,f*f)]}
 const z=v-FALL,n=Math.floor(z/HOP);
 if(n<ROWS-1)return hop(p.nodes[n],p.nodes[n+1],clamp((z-n*HOP)/HOP));
 const w=z-(ROWS-1)*HOP,a=p.nodes[ROWS-1],b=p.nodes[ROWS];
 if(w<EXIT)return hop(a,b,clamp(w/EXIT));
 if(w<EXIT+DROP){let f=(w-EXIT)/DROP;return[b[0],lerp(b[1],p.endY,f*f)]}
 // Rebound on the upper surface of the stack, never pass through it.
 const u=clamp((t-p.land)/.18);
 return[b[0],p.endY-5*Math.sin(Math.PI*u)*(1-u)];
}
function histogram(t){const bins=Array(ROWS+1).fill(0);for(const p of paths)if(t>=p.land)bins[p.bin]++;return bins}
function board(g,k){
 const t=k.t,final=seg(t,7.65,8.45,'io3');
 g.fillStyle=C.bg;g.fillRect(0,0,720,1280);
 for(let i=0;i<350;i++){const x=RS.hash(i+3)*720,y=RS.hash(i+999)*1280;g.fillStyle=rgba(.035+.05*RS.hash(i+50));g.fillRect(x,y,2,2)}
 text(g,'LABORATÓRIO DE QUEDAS',360,92,{font:F,size:35,color:C.ink,align:'center'});
 label(g,'SIMULAÇÃO ILUSTRATIVA',135,{size:25,color:C.dim});
 RS.rr(g,56,161,608,771,24,'#0c1323');
 g.strokeStyle='#243d61';g.lineWidth=3;g.strokeRect(71,176,578,742);
 // Funnel and guide lines, static coordinates preserve continuity across beats.
 RS.line(g,[[305,183],[343,220],[343,249]],'#39618f',4);
 RS.line(g,[[415,183],[377,220],[377,249]],'#39618f',4);
 const bins=histogram(t),landed=bins.reduce((a,b)=>a+b,0),released=paths.filter(p=>t>=p.t0).length;
 for(let b=0;b<=ROWS;b++){
  const x=binX(b),edge=x-DX;g.fillStyle='#121d36';g.fillRect(edge+5,688,2*DX-10,BOTTOM-688);
  if(final>0){g.fillStyle=rgba(.15*final);g.fillRect(x-28,BOTTOM-bins[b]*2*R,56,bins[b]*2*R)}
  RS.line(g,[[edge,693],[edge,BOTTOM],[edge+2*DX,BOTTOM]],'#344d70',3);
  text(g,String(bins[b]),x,921,{font:F,align:'center',size:26,color:bins[b]?C.ink:C.dim});
 }
 RS.line(g,[[binX(ROWS)+DX,693],[binX(ROWS)+DX,BOTTOM]],'#344d70',3);
 // Additive trajectories (same seeded particle paths, no unrelated example content).
 g.save();g.globalCompositeOperation='lighter';
 for(const p of paths){if(t<p.t0)continue;const points=[],end=Math.min(t,p.land);
  for(let j=0;j<=Math.floor((end-p.t0)*26);j++){const q=pos(p,p.t0+j/26);if(q)points.push(q)}
  const q=pos(p,end);if(q)points.push(q);
  if(points.length>1)RS.line(g,points,p.i===0?`rgba(255,192,77,${.42-.22*final})`:rgba(.10-.045*final),p.i===0?3.2:1.8);
 }
 g.restore();
 for(const [x,y] of pegs){disc(g,x,y,P+3,'#142645');disc(g,x,y,P,'#8da5c9');disc(g,x-1.8,y-2,2.8,'#d3dff5')}
 // Each ball remains one visible entity until stacked, no clone for histogram.
 for(const p of paths){const q=pos(p,t);if(!q)continue;const[x,y]=q,hot=p.i===0;
  if(t<p.land){const z=t-p.t0-FALL;const h=z>=0&&z<(ROWS-1)*HOP?z%HOP:1;if(h<.065){const a=1-h/.065;disc(g,x,y,R+5*a,hot?`rgba(255,192,77,${.20*a})`:rgba(.20*a))}}
  disc(g,x,y,R,hot?C.hot:'#71aeff');disc(g,x-3,y-3,3.3,hot?'#fff0bd':'#cfe8ff');
 }
 text(g,`EM FILA ${N-released}  •  EM QUEDA ${released-landed}  •  NAS COLUNAS ${landed}`,360,980,{font:F,size:21,weight:400,align:'center',color:C.ink});
 text(g,final>.4?'CONTAGEM DESTA RODADA':'UMA BOLA = UMA CONTAGEM',360,1026,{font:F,size:24,weight:400,align:'center',color:C.dim});
 if(final>0){const scan=lerp(-1,7,seg(t,7.65,9.45,'io3'));for(let j=0;j<7;j++){const x=binX(j),a=final*(.34+.46*Math.max(0,1-Math.abs(scan-j)));RS.line(g,[[x-21,BOTTOM-bins[j]*2*R-3],[x+21,BOTTOM-bins[j]*2*R-3]],rgba(a),3);if(bins[j]&&Math.abs(scan-j)<1.2){g.fillStyle=rgba(.11*(1-Math.abs(scan-j)/1.2));g.fillRect(x-28,BOTTOM-bins[j]*2*R,56,bins[j]*2*R)}}}
}
RS.define({init,step:60,scenes:ids.map(()=>board),transition:'cut',transDur:0,caption:{font:F,size:44,weight:700,y:1118,color:C.ink,hi:C.hot,maxw:620},sound:{}});
if(globalThis.NZ_PROB_TEST)globalThis.NZ_PROB_TEST={N,R,P,pegs,paths,pos,histogram,counts,ROWS,binX,BOTTOM,init};
