// Verify standard loopback HTTP serving of audited local kit, no frame loop/FFmpeg.
import fs from 'node:fs';import {createServer} from 'node:http';import {resolve} from 'node:path';
import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const root=resolve('kit'),paths=new Set(['/nz/diag-min.html','/nz/index.html','/nz/context.js','/nz/brief.js','/nz/story.js','/kit/story-kit.js','/kit/pixel-font.js','/kit/word-captions.js']);
fs.writeFileSync(root+'/nz/diag-min.html','<!doctype html><canvas id="c" width="720" height="1280"></canvas><script src="context.js"></script><script>window.__ready=true</script>');
const server=createServer((req,res)=>{
 const pathname=new URL(req.url,'http://127.0.0.1').pathname;
 if(req.method!=='GET'||!paths.has(pathname)){res.writeHead(404);return res.end('Not found');}
 const p=root+pathname;
 res.writeHead(200,{'Content-Type':pathname.endsWith('.js')?'application/javascript; charset=utf-8':'text/html; charset=utf-8','Cache-Control':'no-store'});
 res.end(fs.readFileSync(p));
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const origin='http://127.0.0.1:'+server.address().port;
const p=await openPage(null,{size:[720,1280]});
const goto=async path=>{
 await p.send('Page.navigate',{url:origin+path+'?scale=1'});
 for(let i=0;i<100;i++){const ready=await p.evaluate('location.pathname==='+JSON.stringify(path)+'&&document.readyState==="complete"&&window.__ready===true').catch(()=>false);if(ready)break;if(i===99)throw Error('local page not ready');await sleep(100);}
 return p.evaluate(`(()=>{
  const c=document.getElementById('c');let g=null,err=String(window.__error||'');try{g=c?.getContext('2d',{willReadFrequently:true})}catch(e){err=e.message}
  const out={url:location.protocol,ready:window.__ready,context:!!g,err,attr:g?.getContextAttributes()};
  if(g){g.fillStyle='rgb(17,31,47)';g.fillRect(0,0,1,1);out.pixel=Array.from(g.getImageData(0,0,1,1).data);}
  return out;
 })()`);
};
try{
 const min=await goto('/nz/diag-min.html');console.log('Minimal '+JSON.stringify(min));
 const app=await goto('/nz/index.html');console.log('Application '+JSON.stringify(app));
 const result={min,app,product:(await p.send('Browser.getVersion')).product};
 fs.writeFileSync('gateway-out/loopback-context.json',JSON.stringify(result,null,2));
 if(!min.context||!app.context||app.err||app.attr.colorSpace!=='srgb'||JSON.stringify(app.pixel)!=='[17,31,47,255]')throw Error('Loopback diagnostic failed');
 console.log('Loopback app context verified; no frame loop or MP4.');
}finally{await p.close();await new Promise(r=>server.close(r));}
