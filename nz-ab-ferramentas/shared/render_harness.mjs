// Playwright deterministico frame a frame (tecnica do lab PR #1). Uso: node render_harness.mjs <rota> <saida.mp4>
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [route,out]=process.argv.slice(2);
const root=path.resolve('shared');
const srv=http.createServer((req,res)=>{const p=path.join(root,req.url.split('?')[0]==='/'?'harness.html':req.url.split('?')[0]);
 fs.readFile(p,(e,d)=>{if(e){res.writeHead(404);res.end()}else{res.writeHead(200,{'Content-Type':p.endsWith('.svg')?'image/svg+xml':'text/html'});res.end(d)}})});
await new Promise(r=>srv.listen(0,r)); const port=srv.address().port;
const browser=await chromium.launch(); const page=await browser.newPage({viewport:{width:1080,height:1920}});
await page.goto(`http://127.0.0.1:${port}/harness.html?route=${route}`);
await page.waitForFunction(()=>window.ready);
const ff=spawn('ffmpeg',['-y','-f','image2pipe','-framerate','30','-i','-','-i','shared/dialog-10s.wav',
 '-c:v','libx264','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
 '-r','30','-t','10','-c:a','aac','-ar','48000','-shortest','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
const t0=Date.now();
for(let f=0;f<300;f++){await page.evaluate(n=>window.renderFrame(n),f);
 ff.stdin.write(await page.screenshot({type:'png'}));}
ff.stdin.end(); await new Promise(r=>ff.on('close',r));
console.log(JSON.stringify({route,frames:300,render_ms:Date.now()-t0,out}));
await browser.close(); srv.close();
