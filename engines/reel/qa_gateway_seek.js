(async()=>{
 const meta=window.SHOWCASE,n=Math.round(meta.duration*meta.fps);
 if(meta.fps!==30||n<5||n>300||meta.cues.length!==0)throw Error("pilot metadata");
 const frames=[0,Math.floor((n-1)*.25),Math.floor((n-1)*.5),Math.floor((n-1)*.75),n-1];
 const canvas=document.querySelector(meta.canvas);
 const capture=async f=>{await window.renderAt(f/30);return canvas.toDataURL('image/png')};
 const prior=new Map();
 for(const f of frames)prior.set(f,await capture(f));
 const unique=new Set(prior.values()).size;
 if(unique!==frames.length)throw Error("identical seeks");
 for(const f of [...frames].reverse())if(await capture(f)!==prior.get(f))throw Error("non-deterministic canvas seek");
 return {frames:n,fps:meta.fps,unique,deterministic:true,seek_frames:frames};
})()