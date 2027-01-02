import { SVG } from './vendor/svg.esm.js';
import { modelAt, WIDTH, HEIGHT } from './hud-model.mjs';

// Presentation only: fixed lower HUD of the existing Cyber HUD V2 sculpture.
// No changes to world projection, Canvas scenes, rig, motion clock or original plan.
const COLORS=Object.freeze({base:'#0a2029', cyan:'#34f0ff', dim:'#22505a', red:'#ff6c91', ink:'#bdeff4', sub:'#a9dbe2'});
const FONT='"Cascadia Mono", Consolas, "Courier New", monospace';
function label(parent, str, x,y,size,fill,weight=500){
 return parent.plain(str).attr({x,y,fill,'font-size':size,'font-family':FONT,'font-weight':weight,'text-anchor':'middle'});
}
export function mountHud(host, originalPlan){
 if(!host || host.localName!=='main' || host.childNodes.length!==0)throw new Error('Fresh HUD host required');
 // Validate initial state before touching DOM.
 modelAt(0,originalPlan);
 const draw=SVG().addTo(host).size(WIDTH,HEIGHT).viewbox(0,0,WIDTH,HEIGHT)
  .attr({'role':'img','aria-label':'Indicador de dobradiças de escultura geométrica virtual'});
 draw.rect(WIDTH,HEIGHT).attr({fill:COLORS.base});
 const phase=label(draw,'ABRIR PARES',360,25,22,COLORS.cyan,700).attr({'data-phase':'1'});
 const panels=Array.from({length:6},(_,i)=>{
  const x=78+i*94;
  const group=draw.group().attr({'data-nz-panel':String(i),'data-active':'false'});
  const box=group.rect(82,82).attr({x,y:42,fill:'#0d2934',stroke:COLORS.dim,'stroke-width':2,'data-box':'1'});
  label(group,'P'+(i+1),x+41,68,20,COLORS.ink,600);
  const value=label(group,'0°',x+41,103,26,COLORS.cyan,700).attr({'data-value':'1'});
  return {group,box,value};
 });
 label(draw,'DOBRADIÇAS FIXAS • 6 PAINÉIS',360,157,20,COLORS.sub,500);
 draw.rect(440,4).attr({x:140,y:179,fill:COLORS.dim});
 const progress=draw.rect(0,4).attr({x:140,y:179,fill:COLORS.cyan,'data-progress':'1'});
 function seek(frame){
  const m=modelAt(frame,originalPlan);
  // Update text only from fixed known phase and bounded numeric degree formatting.
  phase.node.textContent=m.phase;
  m.panels.forEach((p,i)=>{
   const row=panels[i];
   row.group.attr({'data-active':String(p.active)});
   row.box.attr({stroke:p.active?COLORS.red:COLORS.dim,fill:p.active?'#382b3d':'#0d2934'});
   row.value.node.textContent=p.text;
   row.value.attr({fill:p.active?COLORS.red:COLORS.cyan});
  });
  progress.attr({width:m.progressWidth});
  return m;
 }
 seek(0);
 return Object.freeze({seek});
}
