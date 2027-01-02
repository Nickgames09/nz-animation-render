// Isolated original Toon browser witness: no export, audio or encoding.
if(cmd!=='grip-shadow-witness'||pos.length!==2||FORMAT!=='9:16'||PIECE_DIR!==path.resolve('grip-proof-piece'))throw Error('closed grip proof command');
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted'||process.env.RUNNER_OS!=='Linux'||process.env.GITHUB_REPOSITORY!=='Nickgames09/nz-animation-render'||process.env.GITHUB_RUN_ATTEMPT!=='1')throw Error('grip proof requires isolated public free runner');
const pins={'piece.json':'d3171ae4041921cf954f2f5c5b86fba6a4c8e383989f47f13c745069d7904fec','voice.json':'a03b900d6757d676897fff89bd42b9fd562bf0aec2909d96f0ba62fb3d22347d','story.js':'92973e861f3823228730657bf8bd92a7d8cc9caf37abd987600dcf80ada75c5a','elenco.json':'b316d0ed59662a2a3bf687cc0e715deb1f09c7c5154654c3b6bee1cc241cc667','lever-calibration.mjs':'0797a4ad1af133f8492f826b085438b87589826ae56fafb121b662def5757d8f','grip-contact-shadow.mjs':'bb8055c660fcf92a4a228055b1ea307083cbb0822e364f14004f41f9bf33daf1'};
for(const [name,sha] of Object.entries(pins)){const f=path.join(PIECE_DIR,name);if(!fs.lstatSync(f).isFile()||crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')!==sha)throw Error('grip proof pin '+name)}
if(PIECE.music!==false||PIECE.bloom!==false||fs.existsSync(path.join(PIECE_DIR,'voice','voice.wav')))throw Error('closed silent neutral proof');
const E=await start(),report={kind:'native_grip_shadow_browser_witness',native_pin:'2cd881e91c67aa8e9ecacf529e33a2cb36778ba9',approval:false,publication:false,production:false,encoded:false,audio:false,decoded_QA:'not_applicable_no_video',pins,forward:0,reverse:0,ab:[],failures:[]};
const assert=(ok,msg)=>{if(!ok)throw Error(msg)};
try{
 const page=await open(E.srv,E.browser),meta=await page.evaluate(()=>window.TIMELINE);
 assert(meta.fps===30&&meta.frames===90&&meta.duration===3&&meta.width===1080&&meta.height===1920&&meta.shots.length===1&&meta.shots[0].key==='grip_calibration','native proof timeline');
 await page.evaluate(()=>{
   window.renderFrame(0);
   const ev=window.NZGripEvidence;if(!ev)throw Error('grip control unavailable');
   if(!Array.from(document.fonts).some(f=>f.family==='ToonHead'&&f.status==='loaded'))throw Error('font ToonHead absent');
   const c=document.createElement('canvas');c.width=1080;c.height=1920;const ctx=c.getContext('2d',{willReadFrequently:true});
   const capture=t=>{window.renderFrame(t);ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(document.getElementById('c'),0,0);return ctx.getImageData(0,0,c.width,c.height).data};
   const sha=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
   const state=t=>{const q=ev.state(t);delete q.shadow;return q};
   const bbox=(a)=>{let x0=1080,y0=1920,x1=-1,y1=-1;for(let i=3;i<a.length;i+=4)if(a[i]>40){const n=(i-3)/4,x=n%1080,y=Math.floor(n/1080);x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}return x1<0?null:[x0,y0,x1+1,y1+1]};
   const crop=(a,r)=>{const x=document.createElement('canvas');x.width=r[2]-r[0];x.height=r[3]-r[1];const g=x.getContext('2d');const px=g.createImageData(x.width,x.height);for(let y=0;y<x.height;y++){const at=((r[1]+y)*1080+r[0])*4;px.data.set(a.subarray(at,at+x.width*4),y*x.width*4)}g.putImageData(px,0,0);return x.toDataURL('image/png').split(',')[1]};
   window.__nzGripFrame=async(t,checkLayout)=>{ev.setShadow(true);const q=state(t),a=capture(t),layout=checkLayout?window.layoutAt(t):null;return {hash:await sha(a),state:q,layout}};
   window.__nzGripAB=async(t)=>{
     ev.setShadow(true);const q=state(t),on=capture(t);
     ev.setShadow(false);const qOff=state(t),off=capture(t);
     ev.setShadow(true);const restored=capture(t);const item=ev.mask(t,'item'),L=ev.mask(t,'L'),R=ev.mask(t,'R');
     const box=bbox(item);if(!box)throw Error('empty native item mask');
     let changed=0,outside=0,opaqueHand=0,darkens=0,maxDelta=0;
     for(let i=0;i<on.length;i+=4){const d=Math.max(Math.abs(on[i]-off[i]),Math.abs(on[i+1]-off[i+1]),Math.abs(on[i+2]-off[i+2]),Math.abs(on[i+3]-off[i+3]));if(!d)continue;changed++;if(!item[i+3])outside++;if(Math.max(L[i+3],R[i+3])>=254)opaqueHand++;if(on[i]+on[i+1]+on[i+2]<off[i]+off[i+1]+off[i+2])darkens++;maxDelta=Math.max(maxDelta,d)}
     const r=[Math.max(0,box[0]-160),Math.max(0,box[1]-160),Math.min(1080,box[2]+160),Math.min(1920,box[3]+160)];
     return {on:await sha(on),off:await sha(off),restored:await sha(restored),stateSame:JSON.stringify(q)===JSON.stringify(qOff),changed,outside,opaqueHand,darkens,maxDelta,box,handBoxes:[bbox(L),bbox(R)],cropBox:r,before:crop(off,r),after:crop(on,r),full:crop(on,[0,0,1080,1920])};
   };
 });
 const frames=[],states=[];
 for(let i=0;i<90;i++){const q=await page.evaluate(t=>window.__nzGripFrame(t,true),i/30);assert(!q.layout.fails.length,'native layout frame '+i+' '+JSON.stringify(q.layout.fails));assert(q.state.held===1&&q.state.grip.L==='wrap'&&q.state.grip.R==='wrap','closed native grip '+i);assert(q.state.curl.every(v=>v.every((x,j)=>Math.abs(x-[.96,.98,.98,.98][j])<1e-8)),'native curled fingers '+i);frames.push(q.hash);states.push(JSON.stringify(q.state));report.forward++}
 assert(new Set(frames).size===90,'90 native raw source unique');
 for(let i=89;i>=0;i--){const q=await page.evaluate(t=>window.__nzGripFrame(t,false),i/30);assert(q.hash===frames[i]&&JSON.stringify(q.state)===states[i],'native reverse '+i);report.reverse++}
 for(const i of [15,45,75]){const q=await page.evaluate(t=>window.__nzGripAB(t),i/30),{before,after,full,...m}=q;assert(m.stateSame&&m.on===m.restored&&m.on===frames[i]&&m.off!==m.on,'restoration/state '+i);assert(m.changed>100&&m.outside===0&&m.opaqueHand===0&&m.darkens>=m.changed*.9&&m.maxDelta>10&&m.handBoxes.every(Boolean),'localized actual Chromium shadow '+i+' '+JSON.stringify(m));for(const [name,png] of [['before',before],['after',after],['full',full]])fs.writeFileSync('proof-out/grip-'+i+'-'+name+'.png',Buffer.from(png,'base64'));report.ab.push({frame:i,...m})}
 report.source_unique=90;report.source_ordered_sha256=crypto.createHash('sha256').update(frames.join('\n')+'\n').digest('hex');
} catch(e){report.failures.push(e.message)} finally{report.status=report.failures.length?'blocked':'technical_browser_witness_pass';fs.writeFileSync('proof-out/grip-browser-qa.json',JSON.stringify(report,null,2)+'\n');await E.done()}
console.log('NZ_GRIP_WITNESS '+JSON.stringify(report));if(report.failures.length)process.exitCode=1;
