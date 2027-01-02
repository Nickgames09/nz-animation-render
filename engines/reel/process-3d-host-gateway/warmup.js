// Readiness gate for the native Reel template. Do not count these source seeks
// as exported frames. Cold-start readback transient observed in run 53017377935.
(()=>{
 let ready=false,warmed=false;
 const frames=[0,1,95,199,291,300,420,539],order=[...frames,...[...frames].reverse()];
 Object.defineProperty(window,'__ready',{
  configurable:true,
  get:()=>ready,
  set(v){
   if(v!==true){ready=v;return}
   if(warmed||window.__error){ready=true;return}
   try{
    const meta=window.SHOWCASE;
    if(meta.fps!==60||meta.duration!==9||typeof window.renderAt!=='function')throw Error("native prewarm metadata");
    const canvas=document.querySelector(meta.canvas);
    if(!canvas)throw Error("native prewarm canvas absent");
    // This scene uses synchronous renderAt; readback reproduces the actual renderer
    // path, including assembly, cap contact and spin states.
    for(const f of order){
     const p=window.renderAt(f/60);
     if(p&&typeof p.then==='function')throw Error("asynchronous prewarm requires a different readiness contract");
     if(!canvas.toDataURL('image/png').startsWith('data:image/png'))throw Error("native prewarm readback failed");
    }
    window.NZ_PROCESS_PREWARM={count:order.length,order:order.slice(),fps:60};
    warmed=true;
   }catch(e){window.__error='Process prewarm: '+String(e)}
   ready=true;
  }
 });
})();
