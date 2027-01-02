 // Sparse native ROI preview (same original central physical-motion crop; full decoded QA still mandatory).
 if(checkOnly){
  const indices=Array.from({length:10},(_,i)=>Math.round(i*(N-1)/9)),sha256=[];
  for(const f of indices)sha256.push((await capture(f,.93)).hash);
  if(new Set(sha256).size!==10)throw Error('seek sample duplicate');
  const lag=await page.evaluate(()=>{
   const src=document.getElementById('c'),m=document.createElement('canvas');m.width=180;m.height=320;
   const g=m.getContext('2d',{willReadFrequently:true}),cache=new Map(),rs=[];
   const crop=f=>{if(cache.has(f))return cache.get(f);window.renderAt(f/60);g.drawImage(src,0,0,180,320);const p=g.getImageData(23,75,134,197).data,y=[];for(let i=0;i<p.length;i+=4)y.push(.299*p[i]+.587*p[i+1]+.114*p[i+2]);cache.set(f,y);return y};
   for(let f=30;f<540;f+=15){let a=crop(f),b=crop(f-30),sum=0;for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j]);rs.push({f,mad:sum/a.length})}return rs;
  });
  if(lag.length!==34||lag.some(x=>!Number.isFinite(x.mad)||x.mad<1)||errors.length)throw Error('native physical ROI or runtime rejected');
  const sha=f=>hash(fs.readFileSync(path.join(base,f))),origin=JSON.parse(fs.readFileSync(path.join(base,'envelope.json'),'utf8')).origem_sha256;
  fs.writeFileSync(path.join(out,'native-check.json'),JSON.stringify({schema:'nz-ui-launch-native-check/1',mode:'check-only',samples:10,seek_exact:true,indices,sha256,lag,min:Math.min(...lag.map(x=>x.mad)),render_executado:false,source_sha256:sha('scene.js'),plan_sha256:sha('plan.js'),renderer_sha256:sha('render.mjs'),brief_sha256:sha('brief.json'),origin_sha256:origin,compiled_sha256:sha('render-scene.mjs'),publicacao:false}));
 }
 if(!checkOnly){
