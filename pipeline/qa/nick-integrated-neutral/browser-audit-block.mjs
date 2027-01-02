// Exact isolated proof browser witness; original renderer entry point is copied, never replaced.
if(cmd!=='integrated-neutral-witness'||pos.length!==2||FORMAT!=='9:16'||PIECE_DIR!==path.resolve('nick-integrated-piece'))throw Error('closed integrated proof command');
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted'||process.env.RUNNER_OS!=='Linux'||process.env.GITHUB_REPOSITORY!=='Nickgames09/nz-animation-render'||process.env.GITHUB_RUN_ATTEMPT!=='1'||process.env.GITHUB_REF!=='refs/heads/test/dot-nick-integrated-neutral-v4-20270102')throw Error('closed free runner proof');
if(PIECE.music!==false||PIECE.bloom!==false||fs.existsSync(path.join(PIECE_DIR,'voice','voice.wav')))throw Error('closed silent neutral proof');
const E=await start(),report={kind:'native_integrated_neutral_witness',native_pin:'2cd881e91c67aa8e9ecacf529e33a2cb36778ba9',approval:false,publication:false,production:false,encoded:false,audio:false,visual_QA:'PENDING_ARTISTIC',right_safe_margin:'not specified; proof design text restricted left',forward:0,reverse:0,ab:[],actorMotion:[],plantChecks:0,failures:[]};
const need=(v,m)=>{if(!v)throw Error(m)};
try{
 const page=await open(E.srv,E.browser),meta=await page.evaluate(()=>window.TIMELINE);
 need(meta.fps===30&&meta.frames===300&&meta.duration===10&&meta.width===1080&&meta.height===1920&&JSON.stringify(meta.shots.map(x=>x.key))===JSON.stringify(['front_action','rear_left','rear_right','grip_action']),'native integrated timeline');
 await page.evaluate(()=>{
  window.renderFrame(0);
  const ev=window.NZIntegrated;if(!ev)throw Error('integrated native proof missing');
  const c=document.createElement('canvas');c.width=1080;c.height=1920;const g=c.getContext('2d',{willReadFrequently:true});
  const frame=n=>{window.renderFrame(n/30);g.clearRect(0,0,c.width,c.height);g.drawImage(document.getElementById('c'),0,0);return g.getImageData(0,0,c.width,c.height).data};
  const sha=async a=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',a)),x=>x.toString(16).padStart(2,'0')).join('');
  const queue=[];
  const crop=(a,r)=>{const b=ev.clip(r),x=document.createElement('canvas');x.width=b[2]-b[0];x.height=b[3]-b[1];if(x.width<1||x.height<1)throw Error('empty crop');const q=x.getContext('2d'),im=q.createImageData(x.width,x.height);for(let y=0;y<x.height;y++){const off=((b[1]+y)*1080+b[0])*4;im.data.set(a.subarray(off,off+x.width*4),y*x.width*4)}q.putImageData(im,0,0);return x.toDataURL('image/png').split(',')[1]};
  window.integratedAudit=async(n,forward)=>{
   ev.setShadow(true);const a=frame(n),q=ev.inspect(n),isolated=ev.isolated(n),hash=await sha(a),actorHash=await sha(isolated);
   const native=forward?window.layoutAt(n/30):null;let motion=null;
   if(forward){if(queue[0]?.key!==q.key)queue.length=0;if(queue.length===15){const p=queue.shift();let changed=0;for(let i=0;i<isolated.length;i+=4)if(Math.max(Math.abs(isolated[i]-p.a[i]),Math.abs(isolated[i+1]-p.a[i+1]),Math.abs(isolated[i+2]-p.a[i+2]),Math.abs(isolated[i+3]-p.a[i+3]))>12)changed++;motion={key:q.key,frame:n,changed}}queue.push({a:isolated,key:q.key})}
   return {hash,actorHash,state:q,native,motion}
  };
  window.integratedAB=async n=>{
   ev.setShadow(true);const on=frame(n),q=ev.inspect(n);ev.setShadow(false);const off=frame(n),qOff=ev.inspect(n);ev.setShadow(true);const restored=frame(n);
   const item=ev.part(n,'item'),L=ev.part(n,'L'),R=ev.part(n,'R'),box=ev.bbox(item);
   if(!box)throw Error('empty native item mask');let changed=0,outside=0,opaqueHand=0,darkens=0,maxDelta=0;
   for(let i=0;i<on.length;i+=4){const d=Math.max(Math.abs(on[i]-off[i]),Math.abs(on[i+1]-off[i+1]),Math.abs(on[i+2]-off[i+2]),Math.abs(on[i+3]-off[i+3]));if(!d)continue;changed++;if(!item[i+3])outside++;if(Math.max(L[i+3],R[i+3])>=254)opaqueHand++;if(on[i]+on[i+1]+on[i+2]<off[i]+off[i+1]+off[i+2])darkens++;maxDelta=Math.max(maxDelta,d)}
   const r=ev.clip([box[0]-160,box[1]-160,box[2]+160,box[3]+160]);
   return {on:await sha(on),off:await sha(off),restored:await sha(restored),stateSame:JSON.stringify(q)===JSON.stringify(qOff),changed,outside,opaqueHand,darkens,maxDelta,box,handBoxes:[ev.bbox(L),ev.bbox(R)],cropBox:r,before:crop(off,r),after:crop(on,r),face:crop(on,q.head),full:crop(on,[0,0,1080,1920])}
  };
 });
 const frames=[],actors=[],states=[],qa=[];
 for(let n=0;n<300;n++){
  const a=await page.evaluate(n=>window.integratedAudit(n,true),n),q=a.state;
  need(!a.native.fails.length,'native layout frame '+n+' '+JSON.stringify(a.native.fails));
  need(a.hash.length===64&&a.actorHash.length===64,'actual source hashes');
  if(q.key==='grip_action'){need(q.held===1&&q.grip.L==='wrap'&&q.grip.R==='wrap','closed grip '+n);need(q.curl.every(v=>v.every((x,j)=>Math.abs(x-[.96,.98,.98,.98][j])<1e-8)),'native curl '+n)}
  if(q.feet){const p=qa.at(-1);for(const [side,f] of Object.entries(q.feet)){if(f.planted){need(Math.abs(f.lift)<1e-8,'planted floor '+n);if(p?.key===q.key&&p.feet?.[side]?.planted){need(Math.abs(f.x-p.feet[side].x)<1e-8,'planted drift '+n);report.plantChecks++}}}}
  if(a.motion){need(a.motion.changed>100,'actor-only real motion '+n+' '+JSON.stringify(a.motion));report.actorMotion.push(a.motion)}
  frames.push(a.hash);actors.push(a.actorHash);states.push(JSON.stringify(q));qa.push(q);report.forward++;
 }
 need(new Set(frames).size===300,'native source 300 unique');need(report.actorMotion.length===240&&report.plantChecks>0,'all four independent actor-motion ranges');
 for(let n=299;n>=0;n--){const a=await page.evaluate(n=>window.integratedAudit(n,false),n);need(a.hash===frames[n]&&a.actorHash===actors[n]&&JSON.stringify(a.state)===states[n],'native exact reverse '+n);report.reverse++}
 const evidence={};
 for(const n of [225,255,285]){
  const a=await page.evaluate(n=>window.integratedAB(n),n),{before,after,face,full,...m}=a;
  need(m.stateSame&&m.on===m.restored&&m.on===frames[n]&&m.off!==m.on,'native shadow restore '+n);
  need(m.changed>100&&m.outside===0&&m.opaqueHand===0&&m.darkens>=m.changed*.9&&m.maxDelta>10&&m.handBoxes.every(Boolean),'actual localized shadow '+n);
  for(const [suffix,png] of Object.entries({before,after,face,full})){const name='grip-'+n+'-'+suffix+'.png',b=Buffer.from(png,'base64');fs.writeFileSync(path.join('proof-out',name),b);evidence[name]=crypto.createHash('sha256').update(b).digest('hex')}
  report.ab.push({frame:n,...m})
 }
 report.source_unique=300;report.source_ordered_sha256=crypto.createHash('sha256').update(frames.join('\n')+'\n').digest('hex');report.actor_hash_sha256=crypto.createHash('sha256').update(actors.join('\n')+'\n').digest('hex');report.pngs=evidence;
 fs.writeFileSync('proof-out/frames-native-state.json',JSON.stringify(qa));
} catch(e){report.failures.push(e.message)} finally{report.status=report.failures.length?'blocked':'technical_browser_witness_pass';fs.writeFileSync('proof-out/integrated-browser-qa.json',JSON.stringify(report,null,2)+'\n');await E.done()}
console.log('NZ_INTEGRATED_WITNESS '+JSON.stringify(report));if(report.failures.length)process.exitCode=1;
