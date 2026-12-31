// Existing sceneAt(seconds) interface, exact Geo P01 at independent native 60 fps.
export const SOURCE_FPS=30,FPS=60,DURATION=6,FRAME_COUNT=360;
const exact=(o,s)=>o&&typeof o==='object'&&Object.keys(o).sort().join('|')===s.split(' ').sort().join('|');
const error=s=>{throw Error(s)};
export function validate(d){
 if(!exact(d,'schema source motor tipo titulo source_fps output_fps total_source_frames render_status intervals pilot')||d.schema!=='nz-ps1-pilot/1'||d.motor!=='low-poly-ps1'||d.tipo!=='episodio-autonomia'||d.source_fps!==30||d.output_fps!==60||d.total_source_frames!==2250||d.render_status!=='pilot')error('visual-only pilot contract');
 if(!exact(d.source,'pin zip_blob_sha json_sha256 plan_sha256 entry')||d.source.pin!=='54e2743bcd40e0c97151c8a4358c55f5f81e768d'||d.source.zip_blob_sha!=='0f79637b55a6d0eeb5826be98a5971dc7e4d6ced'||d.source.json_sha256!=='1df0f8e842c83b793a73ab52ec1868cb09c2d22f9b619a9e0a5d9c594a6eaa98'||d.source.plan_sha256!=='35d5be0f5155f455d6a81d9ec29b79fdbd8a63295eb7ae7d259e0e6ccc577b35')error('source identity');
 let end=0;if(d.intervals.length!==15)error('15 intervals');
 for(const [i,x] of d.intervals.entries()){if(!exact(x,'id start_frame end_frame status')||x.id!==i+1||x.start_frame!==end||x.end_frame<=end||x.status!==(i===0?'supported_pilot':'unsupported_pending_adapter'))error('invalid interval');end=x.end_frame}
 if(end!==2250||!exact(d.pilot,'id start_frame end_frame plan')||d.pilot.id!==1||d.pilot.start_frame!==0||d.pilot.end_frame!==180||d.intervals[0].end_frame!==180||!exact(d.pilot.plan,'acao atores camera destaque frames fundo id inicio_s texto')||d.pilot.plan.frames!==180||d.pilot.plan.id!==1||d.pilot.plan.inicio_s!==0||d.pilot.plan.destaque!=='farol'||d.pilot.plan.atores.join('|')!=='Iara|barco')error('P01 exact');
 return d;
}
export function requirePlan(d,id){const x=validate(d).intervals.find(p=>p.id===id);if(!x||x.status!=='supported_pilot')error('unsupported plan '+id);return x}
const smooth=(a,b,t)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)};
export function sceneAt(t){
 if(!Number.isFinite(t)||t<0||t>=6)error('outside native P01 interval');
 const flicker=t<.3?1:t<.4?.16+.68*(.5+.5*Math.sin(t*113)):0;
 return {t,sourceFrame:t*SOURCE_FPS,lamp:flicker,beamAngle:-1.05+Math.min(t,.4)*6.0,
 reaction:smooth(.4,1.24,t),headTilt:.43*smooth(.38,1.28,t),breath:.035*Math.sin(t*3.2),wavePhase:t*3.25,boatZ:-19.1+5.25*t/6,boatX:4.4-.16*t/6,boatRoll:.19*Math.sin(t*3.5),boatBob:.19*Math.sin(t*4.5),shake:.10*(1-smooth(.4,.65,t))*Math.sin((t-.4)*88)*smooth(.34,.4,t),lightning:.48*(1-smooth(.40,.62,t))*smooth(.34,.40,t),push:t/6};
}