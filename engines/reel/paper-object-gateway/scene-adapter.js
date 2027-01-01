// Trusted paper-object-stage-v1 renderer. No client code, text, or dynamic evaluation.
const D=RS.story.data;
if(D.profile!=='paper-object-stage-v1'||!Array.isArray(D.actors)||!Array.isArray(D.shots))throw Error('Perfil inválido');
const bounds=D.shots.reduce((a,s)=>[...a,a.at(-1)+s.frames],[0]),end=bounds.at(-1),I=D.interval;
if(end!==D.total_frames||I.start_frame!==bounds[I.shot_id-1]||I.frames!==D.shots[I.shot_id-1].frames)throw Error('Intervalo inválido');
function envelopeRadius(a){return a.kind==='star'?a.size+25:(a.kind==='bird'?250:230)*a.size/100+25;}
function state(f){
 if(typeof f!=='number'||!Number.isFinite(f)||f<0||f>=end)throw Error('Frame fora do manifesto');
 const j=bounds.findIndex((v,i)=>i>0&&f<v)-1,s=D.shots[j],u=Math.max(0,Math.min(1,(f-bounds[j])/(s.frames-1))),q=u*u*(3-2*u);
 const actors=D.actors.map((a,i)=>{const v=s.poses[i],z=v.de.map((x,k)=>x+(v.para[k]-x)*q);return {...a,x:z[0],y:z[1],rotation_deg:z[2],fold:z[3]/100,envelope:envelopeRadius(a)};});
 return {frame:f,plan:s.id,fundo:s.fundo,actors};
}
function actorPaint(g,a,t){
 const r=a.rotation_deg*Math.PI/180;
 if(a.kind==='star')return star(g,a.x,a.y,a.size,r);
 if(a.kind==='mail')return mail(g,a.x,a.y,a.size/100,r,a.fold);
 if(a.kind==='bird')return bird(g,a.x,a.y,a.size/100,r,t);
 throw Error('Ator fora do contrato');
}
function clock(t){return I.start_frame+Math.max(0,Math.min(I.frames-1,Math.round(t*30*1e9)/1e9));}
function compose(g,k){
 const f=clock(k.t),s=state(f);
 if(s.plan!==I.shot_id)throw Error('Plano/clock fora do intervalo');
 sky(g,{t:f/30},s.fundo);
 for(const a of s.actors)actorPaint(g,a,f/30);
}
globalThis.NZ_PAPER_OBJECT={state,actorPaint,clock};
RS.cues=()=>[];
RS.define({step:30,scenes:[compose],transition:'cut',transDur:0,
 caption:{font:'sans-serif',size:43,weight:800,x:360,y:1110,color:'#fffbee',hi:'#ffdc3d',stroke:'#151833',sw:7,maxw:635,upper:true,space:10,pop:true}});
