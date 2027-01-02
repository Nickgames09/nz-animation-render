(async()=>{
 const m=SHOWCASE,frames=[0,1,60,119,179,239,300,359,479,539];
 if(m.fps!==60||m.duration!==9||m.cues.length!==0||RS.def.step!==60||THREE.REVISION!=='160')throw Error('grid/pin');
 const canvas=document.querySelector(m.canvas),ctx=canvas.getContext('2d');
 const crop=document.createElement('canvas');crop.width=560;crop.height=720;const cc=crop.getContext('2d');
 const cap=async f=>{await renderAt(f/60);const pixels=ctx.getImageData(0,0,720,1280);cc.putImageData(ctx.getImageData(80,250,560,720),0,0);return [canvas.toDataURL('image/png'),crop.toDataURL('image/png'),NZ_LIMINAL_RUNTIME.state().frame,pixels.data.length]};
 for(const f of [...frames,...[...frames].reverse()])await cap(f);
 const physical=NZ_LIMINAL_RUNTIME.check();
 if(physical.frames!==540||physical.reverse!==540||physical.unique!==540||physical.minVisible<3||physical.occlusionFrames<100||physical.contactGap>1e-7)throw Error('physical');
 const seen=new Map();
 for(const f of frames){const p=await cap(f);if(p[2]!==f||p[3]!==720*1280*4)throw Error('actual frame');seen.set(f,p)}
 if(new Set([...seen.values()].map(x=>x[0])).size!==10||new Set([...seen.values()].map(x=>x[1])).size!==10)throw Error('duplicate seek');
 for(const f of [...frames].reverse()){const p=await cap(f),q=seen.get(f);if(JSON.stringify(p)!==JSON.stringify(q))throw Error('reverse seek '+f)}
 return {physical,unique_seeks:10,exact_same_context_rgba:10,exact_roi:10,prewarm:20};
})()
