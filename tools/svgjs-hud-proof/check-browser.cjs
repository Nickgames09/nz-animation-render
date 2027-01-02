'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url'),{createHash}=require('node:crypto'),{chromium}=require('playwright');
const root=__dirname, file=n=>pathToFileURL(path.join(root,n)).href;
const allowed=new Set(['demo.html','demo.css','plan.js','demo.mjs','hud-model.mjs','hud-view.mjs','vendor/svg.esm.js'].map(file));
const digest=b=>createHash('sha256').update(b).digest('hex');
const chrome=process.env.CHROME;
assert.ok(chrome && path.isAbsolute(chrome) && fs.existsSync(chrome),'Existing browser executable required');
assert.equal(digest(fs.readFileSync(path.join(root,'vendor/svg.esm.js'))),'ac7bb3930e30d4464920ab882923750432d4a086894a8106a3d2f7ba931925c2');
assert.equal(digest(fs.readFileSync(path.join(root,'vendor/LICENSE.txt'))),'455113977c98c54dad8598e092b99aad6be0ed8c5c4a0722154acf4b21df4730');
assert.equal(digest(fs.readFileSync(path.join(root,'plan.js'))),'01528c03d4f56b95d56812f0c120d4538458e7e72250c4a0f8a6cf22a61e2026');
(async()=>{
 const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--allow-file-access-from-files']});
 try{
  const context=await browser.newContext({viewport:{width:720,height:210},deviceScaleFactor:1,offline:true});
  const page=await context.newPage(),errors=[],net=[];
  await page.route('**/*',r=>allowed.has(r.request().url())?r.continue():r.abort());
  page.on('request',r=>net.push(r.url()));page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(file('demo.html'),{waitUntil:'load'});await page.waitForFunction(()=>window.__hudReady===true,null,{timeout:4000});
  assert.equal(await page.locator('#hud > svg').count(),1,'One SVG HUD mounted');
  assert.equal(await page.locator('[data-nz-panel]').count(),6);
  const r=await page.evaluate(()=>{
   const root=document.querySelector('#hud > svg'), nodes=[...root.querySelectorAll('*')];
   const pins=[...root.querySelectorAll('[data-nz-panel]')];
   const q=window.NZ_CYBER_PLAN;
   const expect=(ok,msg)=>{if(!ok)throw Error(msg)};
   const states=[];
   for(let f=0;f<540;f++){
    window.seekHUD(f);const s=q.at(f/60);
    for(let i=0;i<6;i++){
     const p=s.panels[i],g=pins[i],v=g.querySelector('[data-value]'),r=g.querySelector('[data-box]'),active=(p.open>0&&p.open<1)||(p.settle>0&&p.settle<1);
     expect(v.textContent===Math.round(p.angle*180/Math.PI)+'°','value '+f+' '+i);
     expect(r.getAttribute('x')===String(78+i*94),'fixed geometry');
     expect(g.getAttribute('data-active')===String(active),'activity '+f+' '+i);
    }
    expect(Math.abs(Number(root.querySelector('[data-progress]').getAttribute('width'))-440*s.progress)<1e-8,'progress');
    expect(root.querySelector('[data-phase]').textContent===['ABRIR PARES','DESDOBRAR','ACOMODAR'][Math.floor(f/180)],'phase');
    states.push(root.outerHTML);
   }
   for(let f=539;f>=0;f--){window.seekHUD(f);expect(root.outerHTML===states[f],'reverse DOM '+f)}
   const current=[...root.querySelectorAll('*')];expect(current.length===nodes.length&&current.every((n,i)=>n===nodes[i]),'DOM rebuilt');
   for(const n of root.querySelectorAll('image,script,use,foreignObject,a,[href],[xlink\\:href]'))throw Error('Forbidden SVG node '+n.tagName);
   expect(root.getAttribute('viewBox')==='0 0 720 210','viewBox');
   return {states:states.length,reverseSeeks:540,nodeCount:nodes.length,stableNodes:true}
  });
  await page.evaluate(()=>document.fonts.ready);
  const screenshots=[],samples=[0,30,66,114,147,204,270,315,390,480,539];
  for(const f of samples){
   await page.evaluate(f=>window.seekHUD(f),f);const a=await page.screenshot({animations:'disabled'});
   await page.evaluate(()=>window.seekHUD(0));await page.evaluate(f=>window.seekHUD(f),f);const b=await page.screenshot({animations:'disabled'});
   assert.equal(digest(a),digest(b),'pixel seek '+f);screenshots.push({f,hash:digest(a)});
   if(f===204&&process.env.QA_STILL)fs.writeFileSync(process.env.QA_STILL,a,{flag:'wx'});
  }
  assert.ok(new Set(screenshots.map(s=>s.hash)).size>=8,'representative pixel change');
  assert.ok(net.every(u=>allowed.has(u)),JSON.stringify(net));assert.deepEqual(errors,[]);
  console.log(JSON.stringify({browser:browser.version(),offline:true,allowedRequests:net.length,externalRequests:0,dom:r,screenshots,renderedVideo:false,scope:'isolated HUD only, no scene replacement'}));
 }finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
