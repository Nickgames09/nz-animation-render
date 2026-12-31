// Run inside prepared native film. Does not render or publish media.
import fs from 'node:fs';
import {launch,openFilm} from '../tools/lib.js';
const [film,out]=process.argv.slice(2);
if(!film||!out)throw Error('usage: node src/nz-blocking-preflight.mjs film.html report.json');
const browser=await launch();
try{
 const {page,errors}=await openFilm(browser,film,{quiet:true});
 const report=await page.evaluate(()=>{
  if(window.blockingEnabled===false)return {status:'not_requested',samples:0,violations:[],shots:[]};
  if(window.blockingEnabled!==true||typeof window.blockingPreflight!=='function')throw Error('missing blocking candidate gate');
  const duration=window.DUR, boundaries=window.blockingShots;
  if(!Number.isFinite(duration)||duration<=0||!Array.isArray(boundaries))throw Error('invalid film duration');
  const times=[...new Set([...Array.from({length:Math.round(duration*30)},(_,i)=>i/30),...boundaries])].sort((a,b)=>a-b);
  const shots={},violations=[];
  for(const t of times){
   let row;
   try{row=window.blockingPreflight(t);}catch(e){violations.push({t,error:String(e)});continue;}
   const s=shots[row.shot]||={samples:0,failures:0,passes:0};s.samples++;
   if(!row.ok){s.failures++;violations.push(row);}else{s.passes++;s.firstPass??=row;}
  }
  return {status:violations.length?'failed':'passed',samples:times.length,shots,violations};
 });
 if(errors.length){report.status='failed';report.pageErrors=errors;}
 fs.writeFileSync(out,JSON.stringify(report,null,2));
 console.log(JSON.stringify({status:report.status,samples:report.samples,violations:report.violations.length,shots:Object.fromEntries(Object.entries(report.shots).map(([id,s])=>[id,{samples:s.samples,failures:s.failures,passes:s.passes}]))}));
 if(report.status==='failed')process.exitCode=1;
}finally{await browser.close();}
