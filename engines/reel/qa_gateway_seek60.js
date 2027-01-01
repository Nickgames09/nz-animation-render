(async()=>{
 const meta=window.SHOWCASE,n=Math.round(meta.duration*meta.fps);if(meta.fps!==60||n!==388||meta.cues.length!==0||RS.def.step!==60)throw Error("revision metadata");
 const frames=[0,1,2,192,193,194,386,387];const c=document.querySelector(meta.canvas);
 const capture=async(i)=>{if(window.NZ_LUA_EP.state(i/2).frame!==i/2)throw Error("source half-frame");await window.renderAt(i/60);return c.toDataURL('image/png')};
 const first=new Map();for(const i of frames)first.set(i,await capture(i));
 const unique=new Set(first.values()).size;if(unique!==frames.length)throw Error("duplicate half-frame seek");
 for(const i of [...frames].reverse())if(await capture(i)!==first.get(i))throw Error("non-deterministic seek");
 return {frames:n,fps:meta.fps,unique,deterministic:true,seek_frames:frames,source_step:RS.def.step};
})()