// Readiness gate for the native Reel template. Do not count these source seeks
// as exported frames. Cold-start readback transient observed in run 53017377935.
(()=>{
 let ready=false,warmed=false;
 const frames=[0,1,72,126,183,246,301,359],order=[...frames,...[...frames].reverse()];
 Object.defineProperty(window,'__ready',{
  configurable:true,
  get:()=>ready,
  set(v){
   if(v!==true){ready=v;return}
   if(warmed||window.__error){ready=true;return}
   try{
    const meta=window.SHOWCASE;
    if(meta.fps!==60||meta.duration!==6||typeof window.renderAt!=='function')throw Error("native prewarm metadata");
    const canvas=document.querySelector(meta.canvas);
    if(!canvas)throw Error("native prewarm canvas absent");
    // This scene uses synchronous renderAt; readback reproduces the actual renderer
    // path, including walking and handoff states.
    for(const f of order){
     const p=window.renderAt(f/60);
     if(p&&typeof p.then==='function')throw Error("asynchronous prewarm requires a different readiness contract");
     if(!canvas.toDataURL('image/png').startsWith('data:image/png'))throw Error("native prewarm readback failed");
    }
    window.NZ_VIZ_PREWARM={count:order.length,order:order.slice(),fps:60};
    warmed=true;
   }catch(e){window.__error='Audio Viz prewarm: '+String(e)}
   ready=true;
  }
 });
})();
