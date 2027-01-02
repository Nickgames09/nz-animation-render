import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
const root=process.cwd(),out=path.resolve(process.argv[2]),sha=b=>createHash('sha256').update(b).digest('hex');
assert(!fs.existsSync(out));fs.mkdirSync(out,{recursive:true});
const names=['/index.html','/engine/kit/char.js','/engine/kit/char-original.js','/engine/kit/char-rear-base.js','/engine/kit/core.js','/orientation.mjs','/cast.json'];
const html='<!doctype html><meta charset=utf-8><canvas id="c" width="540" height="960"></canvas>';
const server=http.createServer((req,res)=>{
 const u=req.url;if(!names.includes(u)){res.writeHead(404);res.end();return}
 const ext=path.extname(u);res.setHeader('Content-type',ext==='.html'?'text/html':ext==='.json'?'application/json':'application/javascript');
 res.end(u==='/index.html'?html:fs.readFileSync(path.join(root,u.slice(1))));
});
await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
const origin='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROME,args:['--no-sandbox','--disable-dev-shm-usage']});
try{
 const page=await browser.newPage({viewport:{width:540,height:960},deviceScaleFactor:1});
 let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('requestfailed',r=>errors.push(r.url()+': '+r.failure()?.errorText));await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort());
 await page.goto(origin+'/index.html');
 await page.evaluate(async()=>{
  const original=await import('/engine/kit/char-original.js'),rearBase=await import('/engine/kit/char-rear-base.js'),candidate=await import('/engine/kit/char.js'),{orientationOptions}=await import('/orientation.mjs');
  const cast=await fetch('/cast.json').then(x=>x.json()),c=document.querySelector('#c'),ctx=c.getContext('2d');
  const S={dur:2,tt:(x,d)=>x??d};
  const native={...cast.nick,outfit:'farmerVest',colors:{...cast.nick.colors,vest:'#294f52',shoeColor:'#714936'},headScale:1.24,pose:'down',idle:.16,spring:false,scale:1,x:0,y:0};
  const actor=(key,walk,old)=>{const a={id:'nick',orientacao:key,pose:'down',x:0,atuacao:walk?[[0,'andar',key.endsWith('esquerda')?-30:30,2]]:[]},p={frames:60,atores:[a]};const opts=orientationOptions(a,p,native,true);const A=(old==='rear-base'?rearBase:old?original:candidate).makeChar(S,opts);if(walk)A.move({to:[a.atuacao[0][2],0],t0:0,t1:2,gait:'walk'});return A};
  const actors=new Map();
  window.frame=(key,t,walk=false,old=false,hi=false)=>{
   const id=JSON.stringify([key,walk,old]);if(!actors.has(id))actors.set(id,actor(key,walk,old));const A=actors.get(id),F=A.frame(t);
   c.width=hi?720:540;c.height=hi?1280:960;ctx.setTransform(c.width/540,0,0,c.height/960,0,0);ctx.fillStyle='#a8b7a6';ctx.fillRect(0,0,540,960);ctx.fillStyle='#8d9d89';ctx.fillRect(0,778,540,182);
   ctx.save();ctx.translate(270,778);ctx.scale(3.4,3.4);ctx.save();ctx.translate(A.x+F.mx,A.y);ctx.scale(1,.21);const g=ctx.createRadialGradient(0,0,3,0,0,38);g.addColorStop(0,'rgba(26,34,27,.48)');g.addColorStop(.55,'rgba(26,34,27,.24)');g.addColorStop(1,'rgba(26,34,27,0)');ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(0,0,38,38,0,0,Math.PI*2);ctx.fill();ctx.restore();A.draw(ctx,t,'all');ctx.restore();
   const pixels=ctx.getImageData(0,0,c.width,c.height).data;
   let ink=0;for(let i=0;i<pixels.length;i+=4){const r=pixels[i],g=pixels[i+1],b=pixels[i+2];if(r<105&&g<115&&b<120)ink++}
   return {png:c.toDataURL('image/png'),ink,mx:F.mx,my:F.my,walk:F.walk,held:F.held.length,ta:F.ta,hta:F.hta};
  };
 });
 const view=async(k,t,w=false,o=false,hi=false)=>{const d=await page.evaluate(([k,t,w,o,hi])=>window.frame(k,t,w,o,hi),[k,t,w,o,hi]);const b=Buffer.from(d.png.split(',')[1],'base64');assert(d.ink>1200&&d.held===0);return {...d,png:undefined,sha:sha(b),bytes:b}};
 const front=['frente','3-4-direita','3-4-esquerda','perfil-direita','perfil-esquerda'];let legacy=0;
 for(const k of front)for(const t of [0,.5,1.5]){const a=await view(k,t),b=await view(k,t,false,true);assert.equal(a.sha,b.sha,'legacy pixels '+k+' '+t);legacy++}
 const rear=['costas','costas-3-4-direita','costas-3-4-esquerda'];const stills=[];
 for(const k of [...front,...rear]){const a=await view(k,.5),b=await view(k,.5);assert.equal(a.sha,b.sha);fs.writeFileSync(path.join(out,k+'.png'),a.bytes);stills.push({orientation:k,sha256:a.sha,visible_dark_pixels:a.ink})}
 let rearStaticExact=0;for(const k of rear)for(const t of [0,.5,1.5]){const a=await view(k,t),b=await view(k,t,false,'rear-base');assert.equal(a.sha,b.sha,'previous rear static pixels '+k+' '+t);rearStaticExact++}
 const motion=[], allHashes=[];let idx=0;fs.mkdirSync(path.join(out,'frames'));
 for(const k of rear.slice(1)){const hashes=[],data=[];for(let n=0;n<120;n++){const a=await view(k,n/60,true,false,true);hashes.push(a.sha);allHashes.push(a.sha);data.push({n,mx:a.mx,my:a.my,walk:a.walk});fs.writeFileSync(path.join(out,'frames',String(idx++).padStart(4,'0')+'.png'),a.bytes)}
  assert.equal(new Set(hashes).size,120,'duplicate native walking raster '+k);assert(Math.abs(data.at(-1).mx-data[0].mx)>29);
  for(const n of [0,30,60,90,119])assert.equal((await view(k,n/60,true,false,true)).sha,hashes[n]);
  motion.push({orientation:k,frames:120,native_time_samples_per_s:60,unique_rgba_png:new Set(hashes).size,seek_exact:5,displacement:data.at(-1).mx-data[0].mx,foot_contact_qa:'GEOMETRIC_NOMINAL_ONLY'});
 }
 assert.equal(new Set(allHashes).size,240);
 assert.equal(errors.length,0,errors.join('\n'));
 const sheet=await page.evaluate(async()=>{const c=document.createElement('canvas');c.width=1080;c.height=1280;const x=c.getContext('2d');x.fillStyle='#171e20';x.fillRect(0,0,1080,1280);const names=['frente','3-4-direita','3-4-esquerda','perfil-direita','perfil-esquerda','costas','costas-3-4-direita','costas-3-4-esquerda'];for(let i=0;i<names.length;i++){const d=window.frame(names[i],.5),im=new Image();im.src=d.png;await im.decode();const xx=(i%4)*270,yy=Math.floor(i/4)*640;x.drawImage(im,xx,yy+30,270,480);x.fillStyle='white';x.font='bold 18px sans-serif';x.fillText(names[i],xx+10,yy+24);}return c.toDataURL('image/png')});
 fs.writeFileSync(path.join(out,'folha.png'),Buffer.from(sheet.split(',')[1],'base64'));
 const receipt={status:'REAR_GAIT_PIXEL_PROOF_REVIEW_ONLY',publication:false,office_route_active:false,art_approved:false,legacy_exact_pixels:legacy,rear_static_exact_pixels:rearStaticExact,rear_stills:stills,motion,native_frame_hashes:allHashes,renderer:'original Toon-POV char kit + opt-in posterior painter',camera:'fixed comparison, not episode camera QA',limitations:['no rear props','no continuous turn','no rear lip sync','only nominal 30cm / 2s at scale 1, two steps','no episode or art approval']};
 fs.writeFileSync(path.join(out,'receipt.json'),JSON.stringify(receipt,null,2)+'\n');console.log(JSON.stringify(receipt));
}finally{await browser.close();server.close();}
