(async()=>{
 const meta=window.SHOWCASE,n=Math.round(meta.duration*meta.fps);
 if(meta.fps!==30||n<5||n>300||meta.cues.length!==0)throw Error("pilot metadata");
 const canvas=document.querySelector(meta.canvas),capture=async f=>{await window.renderAt(f/30);return canvas.toDataURL('image/png')};
 const ids=[0,Math.floor((n-1)*.25),Math.floor((n-1)*.5),Math.floor((n-1)*.75),n-1],prior=new Map(),all=new Set();
 for(let f=0;f<n;f++){const p=await capture(f);all.add(p);if(ids.includes(f))prior.set(f,p);}
 if(all.size!==n||new Set(prior.values()).size!==5)throw Error("source frames repeated");
 for(const f of [...ids].reverse())if(await capture(f)!==prior.get(f))throw Error("non-deterministic canvas seek");
 return {frames:n,fps:30,source_unique:all.size,unique:5,deterministic:true,seek_frames:ids};
})()