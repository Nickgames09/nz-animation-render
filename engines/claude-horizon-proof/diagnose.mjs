import {chromium} from 'playwright';import fs from 'node:fs';import path from 'node:path';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';
const root=pathToFileURL(path.dirname(new URL(import.meta.url).pathname)+'/').href,folder=path.resolve('out'),chrome=process.env.CHROME;
fs.mkdirSync(folder,{recursive:true});
if(!chrome||!fs.existsSync(chrome))throw Error('Installed Chrome only');
const browser=await chromium.launch({executablePath:chrome,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-background-networking']});
let results=[];
for(const [variant,file] of [['mobile','scene.html'],['native','scene-native.html']]){
 const page=await browser.newPage({viewport:{width:720,height:1280},deviceScaleFactor:1});
 const err=[],info=[],row={variant,file};
 page.on('pageerror',e=>{err.push(e.message);console.error(variant,'PAGEERROR',e.stack||e.message)});
 page.on('console',m=>{if(['error','warning'].includes(m.type())){info.push({type:m.type(),text:m.text()});console.log(variant,'CONSOLE',m.type(),m.text())}});
 page.on('crash',()=>{err.push('page crashed');console.error(variant,'PAGE CRASHED')});
 try{
  await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
  await page.goto(root+file,{waitUntil:'load',timeout:180000});
  row.state=await page.evaluate(()=>({seek:typeof window.seek,title:document.getElementById('title')?.textContent,canvas:[document.querySelector('canvas')?.width,document.querySelector('canvas')?.height],ready:document.readyState,webgl2:!!document.querySelector('canvas')?.getContext('webgl2')}));
  console.log(variant,'STATE',JSON.stringify(row.state));
  if(err.length)throw Error(err.join('; '));
  await page.waitForFunction(()=>typeof window.seek==='function',undefined,{timeout:120000});
  row.samples=[];
  for(const t of [.35,2.9,5.3]){
    const m=await page.evaluate(t=>window.seek(t),t);
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(r)));
    const bytes=await page.screenshot({path:path.join(folder,variant+'-'+t+'.jpg'),type:'jpeg',quality:92});
    const h=createHash('sha256').update(bytes).digest('hex');
    row.samples.push({t,meta:m,sha256:h});
    console.log(variant,'STILL',t,m?.world,h);
  }
  if(err.length)throw Error(err.join('; '));
  row.status='success';
 }catch(e){row.status='failure';row.error=String(e);console.error(variant,'FAIL',e.stack||e)}
 finally{row.pageerrors=err;row.console=info;results.push(row);await page.close()}
}
await browser.close();
fs.writeFileSync(path.join(folder,'diagnostic.json'),JSON.stringify(results,null,2));
if(results.every(x=>x.status!=='success'))process.exitCode=1;
