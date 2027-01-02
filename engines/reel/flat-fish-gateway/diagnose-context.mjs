// Runtime-only diagnostic: no frame loop, no FFmpeg, no visible video output.
import fs from 'node:fs';import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const expression=`(()=>{
 function inspect(c,options){let g;try{g=c.getContext('2d',options)}catch(e){return {error:e.message}}if(!g)return {available:false};g.fillStyle='rgb(17,31,47)';g.fillRect(0,0,1,1);return {available:true,px:Array.from(g.getImageData(0,0,1,1).data),attrs:g.getContextAttributes()};}
 const fresh=document.createElement('canvas');fresh.width=720;fresh.height=1280;document.body.append(fresh);
 const freshReport=inspect(fresh,{willReadFrequently:true});fresh.remove();
 const c=document.getElementById('c');
 const out={url:location.protocol,ready:document.readyState,error:String(window.__error||''),c:c?{tag:c.tagName,w:c.width,h:c.height,connected:c.isConnected,report:inspect(c,{willReadFrequently:true})}:null,fresh:freshReport};
 return out;
})()`;
const root=resolve('kit/nz');fs.writeFileSync(root+'/diag-min.html','<!doctype html><canvas id="c" width="720" height="1280"></canvas><script src="context.js"></script><script>window.__ready=true</script>');
const results=[];
for(const gpu of [false,true]){
 let page=null;
 try{
  page=await openPage(null,{size:[720,1280],gpu});const chrome=await page.send('Browser.getVersion');const blank=await page.evaluate(expression);
  const min=await page.goto(root+'/diag-min.html','scale=1').then(()=>page.evaluate(expression)).catch(e=>({error:e.message}));
  // The pinned helper throws if __error; inspect the delivered document
  // rather than repeating any frame render. Error details are diagnostic only.
  let app;
  try{await page.goto(root+'/index.html','scale=1');app=await page.evaluate(expression);}
  catch(e){app={loadError:e.message,report:await page.evaluate(expression).catch(x=>({error:x.message}))};}
  const result={gpu,product:chrome.product,blank,min,app};results.push(result);console.log(JSON.stringify(result));
 }catch(e){results.push({gpu,error:e.message});console.log(e.message);}
 finally{if(page)await page.close();}
}
fs.writeFileSync('gateway-out/context-diagnosis.json',JSON.stringify(results,null,2));
console.log('Context diagnosis only. No render performed.');
