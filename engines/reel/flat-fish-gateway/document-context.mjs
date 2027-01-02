// Same native JS bytes on a synthetic document, diagnostic only (no frame loop).
import fs from 'node:fs';import {resolve} from 'node:path';import {openPage} from '../../../kit/scripts/lib/chrome.mjs';
const root=resolve('kit'),sleep=ms=>new Promise(r=>setTimeout(r,ms));
const p=await openPage(null,{size:[720,1280]});
const inspect=`(()=>{let c=document.getElementById('c');if(!c){c=document.createElement('canvas');c.id='c';c.width=720;c.height=1280;document.body.append(c)}try{const g=c.getContext('2d',{willReadFrequently:true});if(!g)return{available:false,url:location.protocol};g.fillStyle='rgb(17,31,47)';g.fillRect(0,0,1,1);return {available:true,url:location.protocol,px:Array.from(g.getImageData(0,0,1,1).data),attr:g.getContextAttributes()}}catch(e){return{error:e.message,url:location.protocol}}})()`;
try{
 const base=await p.evaluate(inspect);console.log('Blank '+JSON.stringify(base));
 // Unlike previous file diagnostics, no context wrapper injected in this page.
 fs.writeFileSync(root+'/nz/diag-plain.html','<!doctype html><canvas id="c" width="720" height="1280"></canvas><script>window.__ready=true</script>');
 await p.goto(root+'/nz/diag-plain.html','scale=1');const plain=await p.evaluate(inspect);console.log('Unwrapped file '+JSON.stringify(plain));
 // New blank document; execute exact pinned native source and compiled story in
 // one CDP task. No network loads and no edits to JS engine/scene bytes.
 await p.send('Page.navigate',{url:'about:blank'});
 for(let i=0;i<100;i++){if(await p.evaluate('location.href==="about:blank"&&document.readyState==="complete"').catch(()=>false))break;await sleep(50);}
 const canvas=await p.evaluate(inspect);
 const js=['nz/context.js','nz/brief.js','kit/pixel-font.js','kit/story-kit.js','nz/story.js'].map(f=>fs.readFileSync(root+'/'+f,'utf8'));
 const result=await p.evaluate(`(()=>{window.RS_SCALE=1;window.RS_PACK='';window.RS_KIT='';window.__ready=false;window.__error='';(0,eval)(${JSON.stringify(js.join('\n'))});return true;})()`);
 for(let i=0;i<100;i++){if(await p.evaluate('window.__ready===true').catch(()=>false))break;await sleep(50);}
 const app=await p.evaluate('({ready:window.__ready,error:String(window.__error||""),duration:window.SHOWCASE?.duration,hasSeek:typeof window.renderAt==="function",canvas:!!document.getElementById("c")?.getContext("2d")})').catch(e=>({error:e.message}));
 const report={base,plain,canvas,app,result};console.log('Inline '+JSON.stringify(report));fs.writeFileSync('gateway-out/document-context.json',JSON.stringify(report,null,2));
 if(!app.ready||app.error||!app.hasSeek||!app.canvas)throw Error('Actual native inline document unavailable');
 console.log('Exact pinned native source loaded in blank synthetic document; no render loop or MP4.');
}finally{await p.close();}
