// Render-time per-seek prop verification. Native positions, not pixel claims.
export function checkPropsFrame(report,count){
 const s=report.props,f=report.propsFrame;
 const finite=x=>typeof x==='number'&&Number.isFinite(x),box=b=>Array.isArray(b)&&b.length===4&&b.every(finite)&&b[0]<b[2]&&b[1]<b[3]&&b[0]>=-.98&&b[2]<=.98&&b[1]>=-.95&&b[3]<=.95;
 const at=(x,lo,hi)=>finite(x)&&x>=lo&&x<=hi;
 if(!s||s.frames!==count||!at(s.minSeparation,.08,100)||!at(s.maxCover,0,.50)||!at(s.maxFoot,0,.025)||!at(s.deskSupport,-.02,.02)||!at(s.globeSupport,-.02,.02)||!box(s.screen)||!box(s.targetScreen))
  throw Error('Native prop all-frame summary invalid');
 if(!f||!at(f.minSeparation,.08,100)||!at(f.cover,0,.50)||!at(f.deskSupport,-.02,.02)||!at(f.globeSupport,-.02,.02)||!box(f.screen)||!box(f.targetScreen))
  throw Error('Native per-seek prop support/collision/visibility invalid');
}
