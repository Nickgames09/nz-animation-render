/* Fictional visual story: star-shaped heirloom found by matching a book cover, note and box. */
globalThis.NZ_CASE_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:3,label:'Marca no livro'},{t:3,d:3,label:'Bilhete encontrado'},{t:6,d:3,label:'A estrela perdida'}],nodes=[[425,365],[1040,930],[470,1490]],atTimes=[-1,2.30,5.05];
 const clamp=x=>Math.max(0,Math.min(1,x)),smooth=q=>{q=clamp(q);return q*q*(3-2*q);},lerp=(a,b,q)=>a+(b-a)*q;
 function at(raw){const t=Math.max(0,Math.min(8.99999,raw));const a=smooth((t-1.93)/1.57),b=smooth((t-4.45)/1.80),c=smooth((t-7.15)/1.68),cx=lerp(lerp(lerp(nodes[0][0],nodes[1][0],a),nodes[2][0],b),730,c)+10*Math.sin(t*.87),cy=lerp(lerp(lerp(nodes[0][1],nodes[1][1],a),nodes[2][1],b),910,c)+8*Math.cos(t*.73);
 const z=lerp(.97+.022*Math.sin(t*1.1),.44,c),cards=atTimes.map(x=>x<0?1:clamp((t-x)/.18)),thread=(smooth((t-1.75)/1.8)+smooth((t-4.4)/1.85))/2,reveal=c;
 return{t,cx,cy,z,cards,thread,reveal};}
 return{duration,fps,beats,nodes,atTimes,at};
})();
globalThis.STORY={title:'O segredo da estrela',duration:NZ_CASE_PLAN.duration,fps:NZ_CASE_PLAN.fps,beats:NZ_CASE_PLAN.beats.map(b=>({...b,seconds:b.d,line:b.label,words:[]}))};