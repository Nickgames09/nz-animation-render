/* Original benign virtual geometric sculpture; fixed triangular panel hinges and supported central sphere. */
globalThis.NZ_CYBER_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Abrir'},{t:3,d:3,label:'Desdobrar'},{t:6,d:3,label:'Acomodar'}],R=1.2,apothem=R*Math.cos(Math.PI/6),h=2.07,coreR=.92,baseHeight=.36,centerY=baseHeight+coreR,TAU=Math.PI*2,clamp=x=>Math.max(0,Math.min(1,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
 const ring=Array.from({length:6},(_,i)=>[R*Math.cos(i*TAU/6),0,R*Math.sin(i*TAU/6)]);
 const hinge=ring.map((a,i)=>{const b=ring[(i+1)%6],m=[(a[0]+b[0])/2,0,(a[2]+b[2])/2],n=[m[0]/apothem,0,m[2]/apothem];return{a,b,m,n};});
 function facetGeometry(yaw){return Array.from({length:8},(_,j)=>{const a=yaw+j*TAU/8,lat=j%2?.22:-.21,cols=[lat-.36,lat+.36];return{color:j%2?'#effcff':'#34c7ff',pts:[[cols[0],a-.29],[cols[0],a+.29],[cols[1],a+.29],[cols[1],a-.29]].map(([b,l])=>[coreR*Math.cos(b)*Math.cos(l),centerY+coreR*Math.sin(b),coreR*Math.cos(b)*Math.sin(l)])};});}
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw)),panels=hinge.map((e,i)=>{const pair=i%3,open=smooth((t-[0,.45,.90][pair])/[4.8,5.1,5.5][pair]),settle=smooth((t-(6.45+.30*pair))/1.8),angle=.06+(Math.PI/2-.06)*open-.50*settle,tip=[e.m[0]+e.n[0]*h*Math.sin(angle),h*Math.cos(angle),e.m[2]+e.n[2]*h*Math.sin(angle)];return{id:i,a:e.a,b:e.b,tip,angle,open,settle};});return{t,panels,coreYaw:t*1.85,facets:facetGeometry(t*1.85),opened:panels.filter(a=>a.open===1).length,progress:panels.reduce((s,a)=>s+a.open,0)/6};}
 return{duration,fps,beats,ring,apothem,coreR,baseHeight,centerY,at};
})();
globalThis.STORY={title:'DOBRA.EXE',duration:NZ_CYBER_PLAN.duration,fps:NZ_CYBER_PLAN.fps,beats:NZ_CYBER_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};