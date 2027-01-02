const fs=require('node:fs'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),path=require('node:path');
const out=process.argv[2],H=b=>createHash('sha256').update(b).digest('hex'),quant=v=>JSON.stringify(v,(_,x)=>typeof x==='number'?Math.round(x*1e6)/1e6:x),N=1800;
const r=JSON.parse(fs.readFileSync(path.join(out,'receipt.json'))),b=r.browser_native;
const read=n=>JSON.parse(fs.readFileSync(path.join(out,n))),hashes=n=>{const a=fs.readFileSync(path.join(out,n),'utf8').trimEnd().split('\n');assert.equal(a.length,N);assert.ok(a.every(x=>/^[a-f0-9]{64}$/.test(x)));return a;};
const jpg=hashes('paper-frame-hashes.txt'),roi=[hashes('paper-roi-a-hashes.txt'),hashes('paper-roi-b-hashes.txt')],states=read('paper-native-states.json'),bounds=read('paper-alpha-bounds.json'),seeks=read('paper-seeks.json'),witness=read('paper-witnesses.json'),info=read('paper-browser-info.json'),manifest=JSON.parse(fs.readFileSync('paper-multishot-stage/manifest.json'));
assert.match(info.version.product,/^(?:HeadlessChrome|Chrome)\/[0-9.]+$/);assert.equal(info.probe.attr.colorSpace,'srgb');assert.equal(info.probe.attr.willReadFrequently,true);assert.deepEqual(info.probe.px,[17,31,47,255]);assert.deepEqual(info.identity,r.identity);
assert.equal(new Set(jpg).size,N);assert.equal(H(jpg.join('\n')),b.rgba_sha256);assert.deepEqual(roi.map(a=>H(a.join('\n'))),b.roi_sha256);for(const a of roi)assert.ok(a.slice(1).every((h,i)=>h!==a[i]));
assert.equal(states.length,N);assert.equal(bounds.length,N);assert.equal(H(states.map(quant).join('\n')),b.native_state_sha256);assert.equal(b.native_state_sha256,r.source_vm.native_state_sha256);
for(let i=0;i<N;i++){const s=states[i],q=bounds[i];assert.equal(s.frame,i);assert.equal(s.actors.length,2);assert.equal(q.length,2);for(let k=0;k<2;k++){const a=s.actors[k],[x0,y0,x1,y1]=q[k];assert.ok(q[k].length===4&&q[k].every(Number.isInteger)&&x1>=x0&&y1>=y0&&x0>=(k?420:80)&&x1<=(k?680:360)&&y0>=190&&y1<=1000&&Math.max(a.x-x0,x1-a.x,a.y-y0,y1-a.y)-a.envelope<=2);}}
const ss=Array.from({length:10},(_,i)=>Math.round((N-1)*i/9)).reverse();assert.deepEqual(seeks.map(s=>s.frame),ss);
for(const s of seeks){const i=s.frame;assert.equal(s.rgba,true);assert.deepEqual(s.roi,[true,true]);assert.equal(s.sha256,jpg[i]);assert.deepEqual(s.roi_sha256,roi.map(a=>a[i]));assert.equal(s.state_sha256,H(quant(states[i])));}
const expected=manifest.chunks.flatMap(c=>c.witnesses.map(i=>({chunk:c.id,frame:i})));assert.deepEqual(witness.map(w=>({chunk:w.chunk,frame:w.frame})),expected);
for(const w of witness){const i=w.frame;assert.equal(w.rgba,true);assert.deepEqual(w.roi,[true,true]);assert.equal(w.sha256,jpg[i]);assert.deepEqual(w.roi_sha256,roi.map(a=>a[i]));}
console.log('native sidecars values verified');
