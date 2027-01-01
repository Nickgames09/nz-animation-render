// Adapter-local visual contract. Geo source intact; only P01 is implemented.
export const FPS=30, SOURCE_SHA='4e5b12848c4e1b85d39a644a699ba2c7fc7bd566998894708fd138adba6cb8e5';
const fields=(o,k)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).sort().join('|')===k.split(' ').sort().join('|');
const fail=(x)=>{throw Error(x)};
export function validateVisual(d){
 if(!fields(d,'schema motor tipo title source fps total_frames render_status intervals pilot'))fail('unknown/missing visual-only envelope fields');
 if(d.schema!=='nz-roblox-native-pilot/1'||d.motor!=='roblox-nativo'||d.tipo!=='episodio-autonomia'||d.fps!==FPS||d.total_frames!==2250||d.render_status!=='pilot')fail('pilot identity/length mismatch');
 if(!fields(d.source,'pin zip_blob_sha json_sha256 path entry plan_sha256')||d.source.json_sha256!==SOURCE_SHA||d.source.pin!=='54e2743bcd40e0c97151c8a4358c55f5f81e768d'||d.source.zip_blob_sha!=='0f79637b55a6d0eeb5826be98a5971dc7e4d6ced'||d.source.plan_sha256!=="0bbf4cc573dabb63acfaae8b64b314c808a2d63e823de6a9d827b5c353fb59f5")fail('source pin/hash mismatch');
 if(!Array.isArray(d.intervals)||d.intervals.length!==13)fail('expected 13 episode plan intervals');
 let end=0;
 for(let i=0;i<d.intervals.length;i++){
  const a=d.intervals[i],id='P'+String(i+1).padStart(2,'0');
  if(!fields(a,'id start_frame end_frame status')||a.id!==id||a.start_frame!==end||!Number.isInteger(a.end_frame)||a.end_frame<=end||a.status!==(i===0?'supported_pilot':'unsupported_pending_adapter'))fail('invalid interval/status '+id);
  end=a.end_frame;
 }
 if(end!==d.total_frames)fail('episode intervals incomplete');
 const p=d.pilot;if(!fields(p,'id start_frame end_frame plan visual_cast progresso_visivel')||p.id!=='P01'||p.start_frame!==0||p.end_frame!==150||d.intervals[0].end_frame!==150)fail('pilot interval must be exact P01');
 if(!fields(p.plan,'id frames acao fundo camera texto destaque atores')||p.plan.id!==p.id||p.plan.frames!==150||!Array.isArray(p.plan.atores)||p.plan.atores.length!==2||p.plan.atores[0].nome!=='Nico'||p.plan.atores[1].nome!=='Rafa'||p.plan.atores[1].atuacao!=='Fora de quadro.'||p.plan.destaque!=='quinta vez'||!p.plan.texto.includes(p.plan.destaque))fail('source P01 plan mismatch');
 if(!p.plan.atores.every(a=>fields(a,'nome atuacao')&&typeof a.atuacao==='string')||!Array.isArray(p.visual_cast)||p.visual_cast.length!==1||!fields(p.visual_cast[0],'nome descricao')||p.visual_cast[0].nome!=='Nico')fail('only visible Nico is staged');
 return d;
}
export function requireSupported(d,id){
 const p=d.intervals.find(q=>q.id===id);if(!p||p.status!=='supported_pilot')fail('Unsupported plan: '+id+'; no picture generated');
 return p;
}
export const CONTACT_FRAMES=[15,34,53,72,91]; // translator's blocking, not Geo supplied frame times
const clamp=x=>Math.max(0,Math.min(1,x)), S=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k);};
const W=(a,b,c,d,f)=>S(a,b,f)*(1-S(c,d,f));
export function createTimeline(doc,id='P01'){
 const interval=requireSupported(validateVisual(doc),id), count=interval.end_frame-interval.start_frame;
 const stateAtFrame=f=>{
  if(!Number.isFinite(f)||f<interval.start_frame-1e-6||f>=interval.end_frame-1e-6)fail('frame outside supported global pilot interval '+f);
  const g=Math.round(f),u=f-interval.start_frame;if(g<0||g>=count)fail('nonexistent frame');
  const p=Math.max(...CONTACT_FRAMES.map(c=>W(c-5,c,c+1,c+7,u)));
  const foot=Math.max(...CONTACT_FRAMES.map(c=>W(c-10,c-5,c-2,c,u)));
  const reach=S(0,9,u)*(1-S(99,113,u));
  const pause=S(99,119,u);
  const press=p>.999, completed=CONTACT_FRAMES.filter(c=>u>=c+2).length;
  // Enter mid-gesture. The glance leads the counter-swing by two frames.
  // Both ease out before the first contact. The two planted-foot tracks stay unchanged.
  const anticipation=(1-clamp(u/15))**2;
  const glance=(1-clamp(u/11))**2;
  const freeArm=5-24*(1-clamp(u/13))**2;
  const buttonDepression=.065*p;
  return {global_frame:g,frame:u,t:f/FPS,press,pressWeight:p,pressCompleted:completed,
   // Local to the beveled panel. The actuator depresses IN, the tip reaches its moving face.
   buttonDepression,buttonFaceZ:.38-buttonDepression,tipZ:.38-buttonDepression+.22*(1-p),
   anticipation,freeArm,reach,footTap:foot,footDeg:22*foot,headPitch:mix(8,1,pause)-14*glance,headTurn:18*glance-6+14*Math.sin(u*.24)*(1-pause)+27*pause,
   headTip:mix(-3,5,pause),expression:u<100?'focus':u<129?'worry':'sideeye',
   doorClosed:true,panelLights:[false,false,false,false,false,false],pause};
 };
 const stateAt=t=>stateAtFrame(t*FPS);
 return {FPS,DURATION:count/FPS,FRAME_COUNT:count,START:interval.start_frame,END:interval.end_frame,stateAtFrame,stateAt};
}
const mix=(a,b,p)=>a+(b-a)*p;
