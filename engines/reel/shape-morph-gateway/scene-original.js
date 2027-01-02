// NZ original: a shape in motion, one continuous silhouette. Generic res/mixS/path/at/draw from pinned kit.
const {seg,lerp,clamp,text,E}=RS,N=160,F='"Segoe UI", Arial, sans-serif';
const PAL=[['#091d3b','#22406d']],INK=['#78dce4'];
const ids=['circulo','gota','curva','folha','asas','voo'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('Planos morph divergentes');
const TA=12.56; // design area units, conserved by contour normalization, not a physical claim.
function signedArea(p){let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2}
function centered(p){
 const a=signedArea(p);if(!(a>0))throw Error('Contour must be clockwise');
 let x=0,y=0;for(let i=0;i<p.length;i++){const u=p[i],v=p[(i+1)%p.length],c=u[0]*v[1]-v[0]*u[1];x+=(u[0]+v[0])*c;y+=(u[1]+v[1])*c}x/=6*a;y/=6*a;
 const s=Math.sqrt(TA/a);return p.map(q=>[(q[0]-x)*s,(q[1]-y)*s])
}
function symmetric(right){return [...right,...right.slice().reverse().filter(p=>Math.abs(p[0])>1e-8).map(([x,y])=>[-x,y])]}
function round(p,iterations=2){
 // Corner-cut the handmade contour first; keep first sample aligned to top center after resampling.
 let q=p;for(let k=0;k<iterations;k++){const r=[];for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];r.push([lerp(a[0],b[0],.23),lerp(a[1],b[1],.23)],[lerp(a[0],b[0],.77),lerp(a[1],b[1],.77)])}q=r}
 let j=q.reduce((j,p,i)=>p[1]<q[j][1]-1e-6||Math.abs(p[1]-q[j][1])<1e-6&&p[0]>q[j][0]?i:j,0);
 // Rotate to the exact top midpoint by symmetric top segment when needed.
 const first=q[j],prev=q[(j+q.length-1)%q.length];
 if(first[0]>0&&prev[0]<0&&Math.abs(first[1]-prev[1])<1e-5)return[[0,first[1]],...q.slice(j),...q.slice(0,j)];
 return [...q.slice(j),...q.slice(0,j)];
}
const shapes=[];
function init(){
 const rawCircle=Array.from({length:120},(_,i)=>{const a=i/120*Math.PI*2-Math.PI/2;return[2*Math.cos(a),2*Math.sin(a)]});
 const droplet=symmetric([[0,-2.75],[.27,-2.25],[.65,-1.67],[1.1,-.95],[1.48,-.1],[1.64,.67],[1.50,1.46],[1.05,2.00],[.55,2.22],[0,2.29]]);
 const leaf=symmetric([[0,-2.85],[.55,-2.13],[1.02,-1.28],[1.3,-.43],[1.29,.51],[.94,1.47],[.42,2.15],[0,2.58]]);
 // Stylized swallow, front view with wings and a forked tail in one contour.
 const bird=symmetric([[0,-1.8],[.38,-1.69],[.56,-1.20],[.88,-.97],[1.55,-1.13],[2.58,-1.54],[3.24,-1.23],[2.88,-.50],[2.13,.05],[1.40,.46],[.75,.60],[.50,1.11],[.74,1.62],[0,1.27]]);
 shapes.push(centered(res(rawCircle)),centered(res(round(droplet,2))),centered(res(round(leaf,2))),centered(res(round(bird,1))));
}
const times=[[.46,2.12],[2.17,4.40],[4.46,6.50]],colors=['#8bebf7','#51b5f1','#9ee9ae','#ffe0a0'],bg=[['#162d55','#245b7a'],['#12365d','#1d7490'],['#134a45','#247968'],['#342b60','#7b528d']];
function stage(t){
 for(let i=0;i<3;i++)if(t<times[i][1])return {a:i,b:i+1,q:((u)=>.32*u+.68*u*u*(3-2*u))(clamp((t-times[i][0])/(times[i][1]-times[i][0])))};
 return{a:3,b:3,q:0}
}
function tune(t){
 const v=stage(t),p=centered(mixS(shapes[v.a],shapes[v.b],v.q));
 const fly=seg(t,6.1,9.6,'io3'),rise=seg(t,0,.9,'io3');
 const dro=seg(t,.62,2.70,'io3'),lf=seg(t,2.17,4.40,'io3'),wing=seg(t,4.46,6.50,'io3');
 const flap=seg(t,6.28,6.8,'io3')*Math.sin((t-6.28)*Math.PI*2*.96);
 const shaped=centered(p.map(([x,y])=>[x, y-.30*flap*Math.max(0,Math.abs(x)-.65)**1.35]));
 // Center path is intentional: a drop falls, leaf turns, bird lifts and departs.
 const px=260+13*t+40*Math.sin(t*.85)-28*Math.sin(lf*Math.PI)+65*fly + 86*seg(t,1.53,3.63,'io3') - 72*seg(t,3.78,5.48,'io3');
 const py=lerp(500,518,rise)+128*dro-100*lf-68*wing-130*fly +8*flap;
 const rot=-.22+.085*t+.67*lf*(1-wing)-.65*fly;
 const scale=lerp(70,80,rise)*(1+.055*Math.sin(dro*Math.PI))*(1-.29*fly);
 const q=shaped.map(([x,y])=>[scale*(x*Math.cos(rot)-y*Math.sin(rot)),scale*(x*Math.sin(rot)+y*Math.cos(rot))]);
 const x=clamp(px,52-Math.min(...q.map(v=>v[0])),668-Math.max(...q.map(v=>v[0]))),y=clamp(py,200-Math.min(...q.map(v=>v[1])),885-Math.max(...q.map(v=>v[1])));
 return{p:shaped,x,y,rot,s:scale,col:RS.mix(colors[v.a],colors[v.b],v.q),bg0:RS.mix(bg[v.a][0],bg[v.b][0],v.q),bg1:RS.mix(bg[v.a][1],bg[v.b][1],v.q),leaf:lf*(1-wing),bird:wing,fly};
}
function frame(g,k){
 const t=k.t,o=tune(t),l=g.createRadialGradient(o.x,o.y,20,360,580,770);l.addColorStop(0,o.bg1);l.addColorStop(1,o.bg0);g.fillStyle=l;g.fillRect(0,0,720,1280);
 // Restrained radial contours communicate focus/space, not new particles.
 const ring=1+.10*o.fly;for(let i=0;i<3;i++){g.strokeStyle='rgba(255,255,255,.075)';g.lineWidth=2;g.beginPath();g.ellipse(o.x,o.y,ring*(232+i*45),ring*(232+i*45),0,0,Math.PI*2);g.stroke()}
 // Actual previous states, thin transparent line only. No duplicated solid hero.
 for(let i=7;i>0;i--){const old=tune(Math.max(0,t-i*.065)),a=.055*(1-i/8);g.save();g.globalAlpha=a;g.strokeStyle=old.col;g.lineWidth=2.8;g.translate(old.x,old.y);g.rotate(old.rot);g.stroke(path(old.p,old.s*(1+i*.012)));g.restore()}
 // Use original draw's gradient fill and glow; q=2 means no demo-style ghosts.
 draw(g,{i:0},o.p,o.p,2,{x:o.x,y:o.y,rot:o.rot,s:o.s,c:o.col,inside:(p)=>{
  g.save();g.clip(p);
  // Interior accent evolves with the same contour; no text is morphed.
  if(o.leaf>0){g.globalAlpha=.7*o.leaf;g.strokeStyle='#1d6e63';g.lineWidth=6;g.lineCap='round';g.beginPath();g.moveTo(0,-2.9*o.s);g.quadraticCurveTo(-.20*o.s,0,0,2.9*o.s);g.stroke();
   for(let j=-2;j<=2;j++){const y=j*.65*o.s;for(const side of [-1,1]){g.lineWidth=3.2;g.beginPath();g.moveTo(0,y+.38*o.s);g.quadraticCurveTo(side*.63*o.s,y,side*1.1*o.s,y-.38*o.s);g.stroke()}}
  }
  if(o.bird>0){g.globalAlpha=.45*o.bird;g.strokeStyle='#8c664e';g.lineWidth=5;for(const side of [-1,1]){g.beginPath();g.moveTo(0,.10*o.s);g.quadraticCurveTo(side*1.44*o.s,.18*o.s,side*2.8*o.s,-1.15*o.s);g.stroke()};g.fillStyle='#a57350';g.beginPath();g.moveTo(0,-.60*o.s);g.lineTo(.19*o.s,-.31*o.s);g.lineTo(-.19*o.s,-.31*o.s);g.fill();}
  g.restore();
 }});
 const marks=['FORMA','GOTA','CURVA','FOLHA','ASAS','VOO'];let z=0;const lengths=[1.5,1.6,1.6,1.6,1.6,1.7];
 for(let i=0;i<6;i++){const a=seg(t,z,z+.34,'io3'),x=110+i*100;RS.disc(g,x,1062,6+3*a,a>.01?'#ffffff':'rgba(255,255,255,.32)');text(g,marks[i],x,1098,{font:F,size:19,weight:600,align:'center',color:a>.01?'#ffffff':'#a4bbce'});z+=lengths[i]}
 // Abstract animation label: this is a graphic metamorphosis, not a factual claim.
 text(g,'UMA METAMORFOSE GRÁFICA',360,153,{font:F,size:27,weight:600,align:'center',color:'#d8f0f8'})
}
RS.define({init,step:60,scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{font:F,size:47,weight:700,y:980,color:'#ffffff',hi:'#ffdd9b',maxw:620,stroke:'rgba(0,0,0,.4)',sw:4},sound:{}});
if(globalThis.NZ_MORPH_TEST)globalThis.NZ_MORPH_TEST={shapes,tune,signedArea,TA};
