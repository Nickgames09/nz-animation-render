/* NZ original fictional retro arcade cruise; screen-space art units only. */
globalThis.NZ_VHS_PLAN=(()=>{
 const duration=9,fps=60,beats=[{t:0,d:2.8,label:'Partida'},{t:2.8,d:3.4,label:'Arcos de neon'},{t:6.2,d:2.8,label:'Chegada'}];
 const clamp=x=>Math.max(0,Math.min(1,x)),lerp=(a,b,p)=>a+(b-a)*p,smooth=p=>{p=clamp(p);return p*p*(3-2*p)};
 function at(raw){const t=Math.max(0,Math.min(duration-.0001,raw)),i=t<2.8?0:t<6.2?1:2,hy=582+17*Math.sin(t*.66),vx=360+42*Math.sin(t*.72),phase=t*.64;
  const center=q=>vx+86*Math.sin(phase+q*1.35)*Math.pow(q,1.35),half=q=>lerp(24,570,Math.pow(q,1.27));
  const q=.69,foot=hy+q*(1280-hy),x=center(q)+42*Math.sin(t*1.07)*(1-smooth((t-6.7)/1.2)),width=252+28*smooth(t/2.3),height=143;
  const gates=[{start:-.15,color:'cyan'},{start:2.24,color:'pink'},{start:4.59,color:'gold'},{start:6.35,color:'cyan'}].map((p,j)=>{const a=clamp((t-p.start)/2.58),d=.025+.98*Math.pow(a,2.05),alpha=smooth((t-p.start)/.20)*(1-smooth((d-.84)/.14));return {...p,j,d,alpha,visible:t>=p.start&&a<1};});
  return{t,i,hy,vx,phase,car:{x,foot,width,height,q},gates};
 }
 function center(q,d){return q.vx+86*Math.sin(q.phase+d*1.35)*d**1.35;}function half(d){return lerp(24,570,d**1.27);}
 return{duration,fps,beats,at,center,half};
})();
globalThis.STORY={title:'Vila Neon — passeio de fantasia',duration:NZ_VHS_PLAN.duration,fps:NZ_VHS_PLAN.fps,beats:NZ_VHS_PLAN.beats.map(b=>({...b,line:b.label,seconds:b.d,words:[]}))};
