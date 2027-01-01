RS.cues = () => [];
(() => {
  const { seg, lerp, clamp, text, line, disc, E } = RS;
  const eq = (g, parts, x, y, size, q = 1, align = 'center') => { const f = (s, i) => `${i ? 'italic' : ''} 400 ${s}px ${S}`, ws = parts.map(([s, , z = 1]) => { g.font = f(size * z, /[a-z]/i.test(s)); return g.measureText(s).width; }), w = ws.reduce((a, b) => a + b, 0); let X = align === 'center' ? x - w / 2 : x; parts.forEach(([s, c, z = 1, dy = 0], i) => { const a = clamp(q * parts.length - i); if (a > 0) text(g, s, X, y + dy * size + (1 - a) * 12, { font: S, weight: 400, style: /[a-z]/i.test(s) ? 'italic' : '', size: size * z, color: c, alpha: a }); X += ws[i]; }); };
// Original geometry; MIT native eq() from Reel math-manim (pinned).
const ids=['definir','medir','separar','mover','encaixar','concluir'];
if(RS.story.beats.map(b=>b.id).join('|')!==ids.join('|'))throw Error('IDs');
const B=[[245,402],[615,402],[475,662],[245,662]], W=[[245,402],[245,662],[105,662]], P=[[245,402],[615,402],[475,662],[105,662]];
const C={bg:'#101114',ink:'#f2f2ee',dim:'#6f727a',a:'#58c4dd',w:'#f5c542',h:'#83c167'},S='Cambria, "Times New Roman", serif';
const smooth=x=>x*x*(3-2*x),phase=(t,a,b)=>smooth(clamp((t-a)/(b-a)));
const pose=t=>{const x=370*phase(t,4.1,6.05),y=270*(phase(t,2.75,4.1)-phase(t,6.05,7.75));return {x,y,p:W.map(([a,b])=>[a+x,b+y])};};
const poly=(g,p,fill,stroke,w=4)=>{g.beginPath();p.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=fill;g.fill();g.strokeStyle=stroke;g.lineWidth=w;g.lineJoin='round';g.stroke();};
const label=(g,s,x,y,sz=30,col=C.ink,alpha=1)=>text(g,s,x,y,{font:S,weight:400,size:sz,align:'center',color:col,alpha});
const strokePath=(g,p,q,c,w=4)=>{let lengths=p.slice(1).map((a,i)=>Math.hypot(a[0]-p[i][0],a[1]-p[i][1])),dist=q*lengths.reduce((a,b)=>a+b,0),pts=[p[0]];for(let i=0;i<lengths.length&&dist>0;i++){let a=p[i],b=p[i+1],r=Math.min(1,dist/lengths[i]);pts.push([lerp(a[0],b[0],r),lerp(a[1],b[1],r)]);dist-=lengths[i];}if(pts.length>1)line(g,pts,c,w);};
const arrowDim=(g,a,b,c,q,tag,x,y)=>{if(q<=0)return;const d=[lerp(a[0],b[0],q),lerp(a[1],b[1],q)];RS.arrow(g,...a,...d,c,3,14);RS.arrow(g,...d,...a,c,3,14);label(g,tag,x,y,32,c,q);};
const frame=(g,k)=>{const t=k.t;g.fillStyle=C.bg;g.fillRect(0,0,720,1280); 
 label(g,'GEOMETRIA',360,215,26,C.dim,phase(t,0,.5));label(g,t<7.75?'Paralelogramo':'Retângulo',360,285,55,C.ink,phase(t,0,1.1));
 const p=pose(t),q=phase(t,0,1.45),cut=phase(t,1.65,2.75);
 if(t<2.75){g.save();g.globalAlpha=1;poly(g,P,'#163541','#163541',1);g.restore();strokePath(g,[...P,P[0]],q,C.a,5);if(cut>0){g.save();g.globalAlpha=cut;poly(g,W,'#655726',C.w,4);g.restore();}}
 else {poly(g,B,'#163541',C.a,4);g.save();if(p.y>.5||p.x>.5&&p.x<369.5)g.shadowColor='#0008',g.shadowBlur=16,g.shadowOffsetY=7;poly(g,p.p,'#655726',C.w,4);g.restore();}
 const d=phase(t,1.05,2.25);
 if(t<2.75){arrowDim(g,[105,702],[475,702],C.a,d,'b',290,747);arrowDim(g,[648,402],[648,662],C.h,d,'h',674,532);g.save();g.globalAlpha=cut;line(g,[[245,402],[245,662]],C.w,4,[12,8]);g.restore();}
 if(t>=2.75&&t<7.75){line(g,[[245,402],[245,662]],C.dim,2,[9,8]);if(t>4.1&&t<6.05){RS.arrow(g,245,978,lerp(245,615,phase(t,4.1,6.05)),978,C.w,4,16);} }
 if(t>=7.75){const sweep=clamp((t-7.75)/1.84),right=245+370*sweep;g.save();g.beginPath();g.rect(245,402,370,260);g.clip();g.fillStyle='#83c16766';g.fillRect(245,402,370*sweep,260);for(let j=1;j<5;j++){const xx=245+74*j;if(xx<right)line(g,[[xx,402],[xx,662]],'#d2ecd3',2);} for(let j=1;j<4;j++)line(g,[[245,402+65*j],[right,402+65*j]],'#d2ecd3',2);line(g,[[right,402],[right,662]],C.h,5);g.restore();}
 if(t>7.3){const r=phase(t,7.3,8.15);g.save();g.globalAlpha=r;g.strokeStyle=C.ink;g.lineWidth=5;g.strokeRect(245,402,370,260);g.restore();arrowDim(g,[245,702],[615,702],C.a,r,'b',430,752);arrowDim(g,[648,402],[648,662],C.h,r,'h',674,532);}
 if(t<2.75)eq(g,[['A',C.ink],[' = ?',C.dim]],360,913,59,phase(t,.65,1.65)); 
 if(t>=7.75)eq(g,[['A',C.ink],[' = ',C.ink],['b',C.a],[' × ',C.ink],['h',C.h]],360,935,83,phase(t,7.75,9.55)); 
};
RS.cues=()=>[];RS.define({scenes:ids.map(()=>frame),transition:'cut',transDur:0,caption:{y:1115,size:42,weight:700,mode:'line',color:C.ink,key:C.w},sound:{}});
if(globalThis.NZ_AREA_TEST)globalThis.NZ_AREA_TEST={pose,poly,B,W,P};

})();
