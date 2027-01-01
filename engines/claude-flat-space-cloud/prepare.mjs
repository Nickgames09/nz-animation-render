import fs from 'node:fs';import vm from 'node:vm';import {createHash} from 'node:crypto';import assert from 'node:assert/strict';
const digest=x=>createHash('sha256').update(x).digest('hex');
const recovered=fs.readFileSync('recovered.cjs','utf8'),src=fs.readFileSync('original-template.html','utf8');
assert.equal(digest(recovered),'2c9a025a2fb8a5e04a83231c332b0609ee3ac7feac94db503efb10f886efcbf4');
assert.equal(digest(src),'ceffa5eeddfe6c917448b657067c113a2dc3b87964a039072c7093623021e175');
const unique=(s,a)=>{assert.equal(s.split(a).length,2,a);return s.indexOf(a)};
const between=(s,a,b)=>s.slice(unique(s,a),unique(s,b));
const generation=between(recovered,'const source=','const W=720');
const generate=new Function('fs','vm',generation+'\nreturn {defs,planet,moon,stars};');
const art=generate(fs,vm);assert.equal(art.stars.length,130);assert.ok(art.planet.includes('clipPath')&&art.moon.includes('clipPath'));
const state=between(recovered,'const W=720','const hash=b=>').replace('createCanvas(W,H)','document.getElementById("c")');
const seek=between(recovered,'async function seek(t){','(async()=>{const ts=').replace('const im=await loadImage(Buffer.from(svg));','const im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);await im.decode();').replace('return Buffer.from(g.getImageData(0,0,W,H).data);','return {state:q,image:canvas.toDataURL("image/jpeg",.94)};');
assert.ok(!seek.includes('Buffer.from')&&!seek.includes('loadImage'));
const measure=`window.measurePhysics=()=>{let clearance=Infinity,maxRadiusError=0,maxCenterError=0,maxStep=0,phaseError=0,prev=null;
 for(let i=0;i<N;i++){const q=at(i/f),p={x:2*baseX-q.x,y:2*baseY-q.y};clearance=Math.min(clearance,Math.hypot(q.x-p.x,q.y-p.y)-298);maxRadiusError=Math.max(maxRadiusError,Math.abs(Math.hypot(q.x-baseX,(q.y-baseY)*R/minor)-R));maxCenterError=Math.max(maxCenterError,Math.hypot((q.x+p.x)/2-baseX,(q.y+p.y)/2-baseY));phaseError=Math.max(phaseError,Math.abs(q.a-(-Math.PI/2+omega*i/f)));if(prev)maxStep=Math.max(maxStep,Math.hypot(q.x-prev.x,q.y-prev.y));prev=q;}
 return {states:N,turns:omega*9/(2*Math.PI),minimumProjectedClearance:clearance,maxRadiusError,maxCenterError,phaseError,maxStep,cameraFixed:true};};window.nzSeek=seek;window.nzStateAt=at;`;
const script='const {defs,planet,moon,stars}='+JSON.stringify(art)+';\n'+state+'\n'+seek+'\n'+measure+'\n';
new vm.Script(script,{filename:'scene.js'});
if(process.argv.includes('--check-only'))console.log('PASS exact recovered source/pinned helper; generated browser JS syntax and 130 star constants');
else{fs.writeFileSync('scene.js',script);console.log('Built original recovered SVG helper and Canvas adapter');}
