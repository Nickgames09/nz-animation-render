// Caption diagnostic only: no frame render, export, encoding, or alternate success gate.
if(cmd!=='caption-diagnostic'||pos.length!==2||FORMAT!=='9:16'||PIECE_DIR!==path.resolve('proof-piece'))throw Error('closed diagnostic command');
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted'||process.env.RUNNER_OS!=='Linux'||process.env.GITHUB_REPOSITORY!=='Nickgames09/nz-animation-render'||process.env.GITHUB_RUN_ATTEMPT!=='1')throw Error('diagnostic requires isolated public free runner');
for(const [file,sha] of Object.entries({'roteiro.json':'52837a449f82e430f201b6e330be2f469740d0dfcd367937c75374ff991ba859','orientation-policy.mjs':'4c00b18c507d7c889349da90c89ef1f813929d2a206ad366b01acc2303e4d638','piece.json':'a8b99c23d07d6383a9e8753f6fc66c3dc50fc0184fe100caaa80a237688fbf56','voice.json':'93867d5c2bea21db2edd1986a1307aebac2f66800a0646505c115fe0140e8d0c','story.js':'7c38a3d322fecfcddc189a1549f5b46f04417c8f882eb102d3364eef8d8dd854'})){
 const target=path.join(PIECE_DIR,file);
 if(!fs.lstatSync(target).isFile()||crypto.createHash('sha256').update(fs.readFileSync(target)).digest('hex')!==sha)throw Error('diagnostic pin mismatch '+file);
}
if(fs.existsSync(path.join(PIECE_DIR,'voice','voice.wav'))||PIECE.music!==false)throw Error('diagnostic silent-only');
const E=await start();
let report={kind:'native_caption_diagnostic_only',rendered:false,exported:false,approval:false,shots:[],warnings:[],failures:[]};
try{
 const page=await open(E.srv,E.browser);
 const meta=await page.evaluate(()=>window.TIMELINE);
 if(meta.fps!==30||meta.frames!==1800||meta.duration!==60||meta.shots.length!==18||meta.width!==1080||meta.height!==1920)throw Error('long calibration timeline mismatch');
 const rows=new Map();
 page.on('console',m=>{
   const message=m.text(),prefix='NZ_CAPTION_DIAGNOSTIC ';
   if(message.startsWith(prefix)){try{const row=JSON.parse(message.slice(prefix.length));if(rows.has(row.shot))throw Error('duplicate diagnostic row '+row.shot);rows.set(row.shot,row)}catch(e){report.failures.push('diagnostic parse: '+e.message)}}
   else if(m.type()==='warning'&&(/^(measure:|font ToonHead)/).test(message))report.warnings.push(message);
 });
 page.on('pageerror',e=>report.failures.push('page error: '+e.message));
 for(const shot of meta.shots){
   let rejection=null;
   try{await page.evaluate(t=>window.textBoxes(t),(shot.t0+shot.t1)/2)}catch(e){rejection=e.message;report.failures.push(shot.key+': native check rejected')}
   const row=rows.get(shot.key)||null,expectedFrames=Math.round((shot.t1-shot.t0)*30);
   if(!row||row.frames!==expectedFrames||row.options.length!==2||row.options.some(o=>o.frames!==expectedFrames))report.failures.push(shot.key+': incomplete native measurements');
   report.shots.push({id:shot.key,rejection,diagnostic:row});
   console.log('NZ_CAPTION_SHOT '+JSON.stringify({id:shot.key,rejected:!!rejection,diagnostic:!!row}));
 }
 if(rows.size!==18)report.failures.push('not all 18 native caption rows');
 if(report.warnings.length)report.failures.push('native measurement/font warnings');
}finally{
 report.status=report.failures.length?'blocked':'diagnostic_only_no_export';
 fs.writeFileSync('proof-out/caption-diagnostic.json',JSON.stringify(report,null,2)+'\n');
 await E.done();
}
if(report.failures.length)process.exitCode=1;
console.log('NZ_CAPTION_DIAGNOSTIC_STATUS '+report.status+' '+report.shots.length+'/18');
