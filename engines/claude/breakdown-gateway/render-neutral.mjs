import fs from 'node:fs';import path from 'node:path';import {fileURLToPath,pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';import {chromium} from 'playwright';
const N=480,root=path.dirname(fileURLToPath(import.meta.url)),out=path.join(root,'out');fs.mkdirSync(path.join(out,'frames'),{recursive:true});const read=n=>JSON.parse(fs.readFileSync(path.join(out,n))),r=read('receipt.json'),expected=read('states.json'),hash=b=>createHash('sha256').update(b).digest('hex');
assert.equal(hash(fs.readFileSync(path.join(root,'scene.html'))),r.source_sha256);assert.equal(hash(JSON.stringify(expected)),r.state_sha256);
const chrome=process.env.CHROME;if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
const allowed=pathToFileURL(root+'/').href;
try{
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1}),errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',e=>{if(e.type()==='error')errors.push(e.text());});await page.route('**/*',r=>r.request().url().startsWith(allowed)||r.request().url().startsWith('data:')?r.continue():r.abort());
 await page.goto(pathToFileURL(path.join(root,'scene.html')).href,{waitUntil:'load'});await page.waitForFunction(()=>typeof window.seek==='function',{timeout:45000});
 const init=await page.evaluate(()=>({charset:document.characterSet,canvas:[document.getElementById('c').width,document.getElementById('c').height],fps:document.getElementById('root').dataset.fps,title:document.getElementById('hdt').textContent}));assert.deepEqual(init,{charset:'UTF-8',canvas:[720,1280],fps:'60',title:'MÓDULO'});
 async function capture(f,inspect=false){const st=await page.evaluate(t=>window.seek(t),f/60);await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));const b=await page.screenshot({type:'jpeg',quality:94});const png=inspect?hash(await page.screenshot()):null;return{st,b,jpeg:hash(b),png};}
 const seeks=[0,24,126,234,282,372,462,479],first=new Map();for(const f of seeks)first.set(f,await capture(f,true));for(const f of [...seeks].reverse()){const a=first.get(f),b=await capture(f,true);assert.equal(a.jpeg,b.jpeg);assert.equal(a.png,b.png);assert.deepEqual(a.st,b.st);}
 const hashes=[],roi=[],physical=[];let prev=null;
 // Detect proper intersection of active leader polylines (excluding shared endpoints).
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]),intersect=(a,b,c,d)=>cross(a,b,c)*cross(a,b,d)<-1e-7&&cross(c,d,a)*cross(c,d,b)<-1e-7;
 function check(st,e,f){
  assert.equal(st.t,f/60);const m=st.m;for(const k of Object.keys(e)){if(Array.isArray(e[k]))assert(m[k].every((x,i)=>Math.abs(x-e[k][i])<1e-9),k);else assert(Math.abs(m[k]-e[k])<1e-9,k);}
  const q=st.physical;assert(q.pos.length===5&&q.actualGaps.length===4&&st.heights.length===5);for(let i=0;i<4;i++){assert(q.actualGaps[i]>=-1e-9&&Math.abs(q.actualGaps[i]-m.gaps[i])<1e-8);if(prev)assert(q.actualGaps[i]>=prev[i]-1e-9);}prev=q.actualGaps;
  const [x0,y0,x1,y1]=st.bounds;assert(st.bounds.every(Number.isFinite)&&x0>=55&&x1<=(f/60<4?1000:650)&&y0>=325&&y1<=1450);
  const b=st.roi;assert(b[0]>14&&b[1]>50&&b[2]<706&&b[3]<1230&&b[2]-b[0]>100&&b[3]-b[1]>90);
  const vis=st.labels.filter(q=>q.opacity>.15).sort((a,b)=>a.rank-b.rank),leaders=st.labels.filter(q=>q.leader>.01);
  assert.equal(st.labels.length,6);for(let i=0;i<vis.length;i++){const a=vis[i],old=vis[i-1];assert(!a.wordOverflow&&!a.noteOverflow&&a.anchor[0]<=660&&a.box[0]>=455&&a.box[2]<=675&&a.box[1]>=250&&a.box[3]<=1000&&(!old||a.box[1]-old.box[3]>=12));}
  const rankedLeaders=[...leaders].sort((a,b)=>a.rank-b.rank);
  for(let i=0;i<rankedLeaders.length;i++){const a=rankedLeaders[i],prevLeader=rankedLeaders[i-1];assert(a.anchor.every(Number.isFinite)&&a.anchor[0]<630);assert(a.points[0].every((x,i)=>Math.abs(x-a.anchor[i])<1e-8));if(prevLeader)assert(a.anchor[1]-prevLeader.anchor[1]>20,'anchor vertical order');}
  for(let i=0;i<leaders.length;i++)for(let j=i+1;j<leaders.length;j++)for(let a=1;a<leaders[i].points.length;a++)for(let b=1;b<leaders[j].points.length;b++)assert(!intersect(leaders[i].points[a-1],leaders[i].points[a],leaders[j].points[b-1],leaders[j].points[b]),'leader collision');
  if(f===0)assert(q.actualGaps.every(v=>Math.abs(v)<1e-8));if(f===N-1)assert(q.actualGaps.every(v=>v>.70)&&st.visible===6);
 }
 for(let f=0;f<N;f++){const a=await capture(f);try{check(a.st,expected[f],f);}catch(e){fs.writeFileSync(path.join(out,'physical-diagnostic.json'),JSON.stringify({frame:f,error:String(e),state:a.st,expected:expected[f]},null,2));throw e;}
 hashes.push(a.jpeg);roi.push(a.st.roi);physical.push(a.st.physical.actualGaps);fs.writeFileSync(path.join(out,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.b);}
 const lag=roi.slice(30).map((q,i)=>q.reduce((v,x,j)=>v+Math.abs(x-roi[i][j]),0)),dups=[],seen=new Map();for(let f=0;f<N;f++){if(seen.has(hashes[f]))dups.push([f,seen.get(hashes[f])]);else seen.set(hashes[f],f);}
 fs.writeFileSync(path.join(out,'duplicate-diagnostic.json'),JSON.stringify({unique:seen.size,duplicates:dups,min_roi_lag:Math.min(...lag)},null,2));assert.equal(seen.size,N);assert(Math.min(...lag)>2);assert.equal(errors.length,0,errors.join('\n'));
 const roiCanonical=JSON.stringify(roi),physicalCanonical=JSON.stringify(physical);
 fs.writeFileSync(path.join(out,'native.json'),JSON.stringify({unique:N,seeks:8,physical_samples:N,physical_gaps:physical,physical_gaps_canonical:physicalCanonical,physical_gaps_sha256:hash(physicalCanonical),min_roi_lag:Math.min(...lag),hashes,frame_list_sha256:hash(hashes.join('\n')+'\n'),projected_roi:roi,projected_roi_canonical:roiCanonical,projected_roi_sha256:hash(roiCanonical),receipt:r},null,2));
}finally{await browser.close();}
