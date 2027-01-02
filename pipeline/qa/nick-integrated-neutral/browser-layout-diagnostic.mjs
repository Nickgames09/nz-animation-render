// Isolated V3 diagnostic only. No image file, export, or production route.
if(cmd!=='integrated-layout-diagnostic'||pos.length!==2||FORMAT!=='9:16'||PIECE_DIR!==path.resolve('nick-integrated-piece'))throw Error('closed layout diagnostic scope');
if(process.env.GITHUB_ACTIONS!=='true'||process.env.RUNNER_ENVIRONMENT!=='github-hosted'||process.env.RUNNER_OS!=='Linux'||process.env.GITHUB_REPOSITORY!=='Nickgames09/nz-animation-render'||process.env.GITHUB_RUN_ATTEMPT!=='1'||process.env.GITHUB_REF!=='refs/heads/test/dot-nick-integrated-neutral-v3-diagnostic-20270102')throw Error('closed free diagnostic runner');
const report={kind:'native_layout_diagnostic_only',approval:false,publication:false,production:false,encoded:false,visual_QA:'PENDING',frames:0,shots:[],failures:[]};
const E=await start();
try{
 const page=await open(E.srv,E.browser),meta=await page.evaluate(()=>window.TIMELINE);
 if(meta.fps!==30||meta.frames!==300||meta.width!==1080||meta.height!==1920||meta.shots.length!==4)throw Error('unexpected diagnostic timeline');
 for(const shot of meta.shots){
  const q=await page.evaluate(s=>{
   let gate=null,error=null;
   try{gate=window.layoutAt((s.t0+s.t1)/2)}catch(e){error=String(e.message||e)}
   return {key:s.key,diag:window.NZLayoutDiagnostic?.[s.key]??null,error,gate:gate?{fails:gate.fails,warns:gate.warns}:null}
  },shot);
  report.shots.push(q);
  if(q.diag?.frames)report.frames+=q.diag.frames.length;
  if(!q.diag||!q.diag.grid)report.failures.push(q.key+': incomplete geometry');
 }
 if(report.frames!==300)report.failures.push('expected 300 measured native states');
}catch(e){report.failures.push(String(e.message||e))}
finally{
 report.status=report.failures.length?'diagnostic_incomplete':'diagnostic_complete_review_only';
 fs.writeFileSync('proof-out/layout-diagnostic.json',JSON.stringify(report,null,2)+'\n');
 await E.done()
}
console.log('NZ_LAYOUT_DIAGNOSTIC '+JSON.stringify({status:report.status,frames:report.frames,shots:report.shots.map(s=>({key:s.key,error:s.error,gate:s.gate,grid:s.diag?.grid?{caption:s.diag.grid.caption.free,tag:s.diag.grid.tag.free,pairs:s.diag.grid.pairs}:null})),failures:report.failures}));
if(report.failures.length)process.exitCode=1;
