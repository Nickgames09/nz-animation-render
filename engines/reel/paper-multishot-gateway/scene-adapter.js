// Trusted full multi-shot paper stage; only closed data from validated profile.
const D=RS.story.data;
if(D.profile!=='paper-object-multishot-v1'||D.fps!==30||!Array.isArray(D.actors)||D.actors.length!==2||!Array.isArray(D.shots))throw Error('Invalid paper profile');
const bounds=D.shots.reduce((a,s)=>[...a,a.at(-1)+s.frames],[0]),end=bounds.at(-1);
if(end!==D.total_frames||D.shots.length!==RS.story.beats.length)throw Error('Invalid timeline');
const envelopeRadius=a=>a.kind==='star'?a.size+25:(a.kind==='bird'?250:230)*a.size/100+25;
function shortEase(u,n){const e=8/n;if(u<e)return u*u/(2*e*(1-e));if(u>1-e)return 1-(1-u)*(1-u)/(2*e*(1-e));return(u-e/2)/(1-e);}
function turn(j,i,n,u){const w=16,v=2,sg=k=>((k+i)%2?1:-1),a=u*n,b=n-a;if(j>0&&a<w)return sg(j)*v*a*(1-a/w)**2;if(j<D.shots.length-1&&b<w)return -sg(j+1)*v*b*(1-b/w)**2;return 0;}
function poseAt(j,t){const s=D.shots[j],u=Math.max(0,Math.min(1,t/s.frames)),q=shortEase(u,s.frames);
 return D.actors.map((a,i)=>{const v=s.poses[i],z=v.de.map((x,k)=>x+(v.para[k]-x)*q);return {...a,x:z[0]+turn(j,i,s.frames,u),y:z[1],rotation_deg:z[2],fold:z[3]/100,envelope:envelopeRadius(a)};});
}
function state(f){if(typeof f!=='number'||!Number.isFinite(f)||f<0||f>=end)throw Error('Frame outside manifest');const j=bounds.findIndex((v,i)=>i>0&&f<v)-1;return{frame:f,plan:D.shots[j].id,fundo:D.shots[j].fundo,actors:poseAt(j,f-bounds[j])};}
function actorPaint(g,a,t){const r=a.rotation_deg*Math.PI/180;if(a.kind==='star')return star(g,a.x,a.y,a.size,r);if(a.kind==='mail')return mail(g,a.x,a.y,a.size/100,r,a.fold);if(a.kind==='bird')return bird(g,a.x,a.y,a.size/100,r,t);throw Error('Invalid actor');}
function clock(t){return Math.max(0,Math.min(end-1,Math.round(t*30*1e9)/1e9));}
function compose(g,k){const f=clock(k.t),s=state(f);if(s.plan!==k.i+1)throw Error('Scene/clock mismatch');sky(g,{t:f/30},s.fundo);for(const a of s.actors)actorPaint(g,a,f/30);window.NZ_PAPER_DRAW_STATE=s;}
globalThis.NZ_PAPER_MULTISHOT={state,poseAt,actorPaint,clock};
RS.cues=()=>[];
RS.define({step:30,scenes:D.shots.map(()=>compose),transition:'cut',transDur:0,
caption:{font:'sans-serif',size:43,weight:800,x:360,y:1110,color:'#fffbee',hi:'#ffdc3d',stroke:'#151833',sw:7,maxw:635,upper:true,space:10,pop:true}});
