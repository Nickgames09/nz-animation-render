// Explicit recovered manual compositor; NOT RS.renderAt.
if(document.readyState!=='loading'||typeof window.renderAt!=='undefined')throw Error('manual adapter must load synchronously, with native load suppressed');
const canvas=document.getElementById('c'),h=canvas.getContext('2d'),T=window.NZ_CAPTIONS_TEST,F='"Arial Rounded MT Bold", "Arial Black", Arial, sans-serif';
if(window.nzDef.init)window.nzDef.init();
if(STORY.fps!==60||STORY.duration!==9.6||STORY.beats.length!==6||typeof window.nzDef.caption!=='function'||typeof T.pose!=='function')throw Error('unsupported manual contract');
function kAt(i){if(!Number.isInteger(i)||i<0||i>=576)throw Error('bad manual frame');const t=i/60,j=Math.min(5,Math.floor(t/1.6));return {t,i:j,u:t-j*1.6,p:(t-j*1.6)/1.6,words:STORY.beats[j].words}}
function captionBounds(k){const a=T.highlight(k);if(!a)return null;h.save();h.font='400 100px '+F;const size=Math.min(110,558/h.measureText(a.s).width*100);h.font='400 '+size+'px '+F;h.textAlign='center';h.textBaseline='middle';const m=h.measureText(a.s),stroke=size*.2;const q={text:a.s,progress:a.progress,left:360-m.actualBoundingBoxLeft-stroke,right:360+m.actualBoundingBoxRight+stroke,top:1050-m.actualBoundingBoxAscent-stroke,bottom:1050+m.actualBoundingBoxDescent+stroke+size*.09};h.restore();return q}
window.nzStateAt=t=>{const k=kAt(Math.round(t*60)),p=T.pose(k.t);return {pose:p,beat:k.i,caption:captionBounds(k)}};
window.nzManualDraw=i=>{const k=kAt(i),p=T.pose(k.t),cap=captionBounds(k);
 if(!cap||cap.left<36||cap.right>684||cap.top<930||cap.bottom>1230)throw Error('caption bounds at '+i+': '+JSON.stringify(cap));
 if(p.contact&&Math.hypot(p.tip[0]-p.v.p[0],p.tip[1]-p.v.p[1])>1e-8)throw Error('tip lost contact');
 // Recreate historical monotonic context exactly, independently of seek order:
 const priorTrace=i>0&&(i-1)/60>1.18;h.lineCap=priorTrace?'round':'butt';h.lineJoin=priorTrace?'round':'miter';
 h.clearRect(0,0,720,1280);window.nzDef.scenes[k.i](h,k);window.nzDef.caption(h,k);
};
window.__ready=true;
