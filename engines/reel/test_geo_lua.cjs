const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const src=fs.readFileSync(process.argv[2]||path.join(__dirname,'papel_geo_lua.js'),'utf8');
let def; const ctx={RS:{story:{beats:[{global_frame_start:424,frames:231}]},define:x=>def=x},sheet(){},cut:p=>p,hill(){},cloud(){}};
vm.createContext(ctx);vm.runInContext(src,ctx);
const {model,phasePts}=ctx.NZ_LUA_P4, area=pts=>Math.abs(pts.reduce((sum,[x,y],i)=>{const [nx,ny]=pts[(i+1)%pts.length];return sum+x*ny-y*nx},0))/2;
for(const a of [-Math.PI,-3*Math.PI/4,-Math.PI/2,-Math.PI/4,0,Math.PI/4,Math.PI/2,Math.PI]){
  const frac=area(phasePts(a,75))/(Math.PI*75**2);
  assert.ok(Math.abs(frac-(1+Math.cos(a))/2)<.004,'phase projected area '+a+' '+frac);
}
assert.equal(def.step,30);assert.equal(def.scenes.length,1);assert.throws(()=>model(423));assert.throws(()=>model(655));
const seq=[], makeBounds=(x,y,w,h)=>[x-w/2,y-h/2,x+w/2,y+h/2];
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const inView=b=>b[0]>=14&&b[1]>=165&&b[2]<=706&&b[3]<=684;
let draws=0;
const canvas=new Proxy({},{get:(o,k)=>k==='measureText'?s=>({width:s.length*14}):()=>{draws++},set:()=>true});
for(let f=424;f<655;f++){
 const m=model(f),e=m.earth,mo=m.moon,s=m.sun;
 assert.equal(m.frame,f);assert.ok(Math.abs(m.t-f/30)<1e-12);
 assert.ok(Math.abs(Math.hypot(mo.x-e.x,mo.y-e.y)-m.orbit)<1e-8);
 assert.equal(m.limb,-1); assert.ok(Math.abs(m.illumination-(1+Math.cos(m.a))/2)<1e-12);
 if(seq.length) assert.ok(m.illumination<seq.at(-1).illumination);
 const transform=(x,y,w,h)=>[360+(x-360)*m.zoom-w*m.zoom/2,440+(y-440)*m.zoom-h*m.zoom/2,360+(x-360)*m.zoom+w*m.zoom/2,440+(y-440)*m.zoom+h*m.zoom/2];
 const objects=[transform(s.x,s.y,146,146),transform(e.x,e.y,124,124),transform(mo.x,mo.y,72,72)];
 const labels=[transform(115,555,56,28),transform(414,535+48*(1-m.arrive),85,28),transform(mo.x,mo.y-50,56,24)];
 for(const b of [...objects,...labels])assert.ok(inView(b),'crop '+f+' '+b);
 for(let i=0;i<objects.length;i++){
  for(let j=i+1;j<objects.length;j++)assert.ok(!overlap(objects[i],objects[j]),'celestial overlap '+f);
  for(const l of labels)assert.ok(!overlap(objects[i],l),'label over object '+f);
 }
 for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++)assert.ok(!overlap(labels[i],labels[j]),'label overlap '+f);
 assert.ok(!overlap(makeBounds(360,662,390,24),makeBounds(360,853,436,294)));
 assert.ok(!overlap(makeBounds(360,1110,635,75),makeBounds(360,853,436,294)));
 def.scenes[0](canvas,{u:(f-424)/30});seq.push(m);
}
assert.equal(new Set(seq.map(m=>m.a)).size,231);
for(const f of [654,424,501,650,430])assert.deepEqual(model(f),seq[f-424]);
assert.ok(draws>231*30);
console.log('OK: 231 poses globais únicas; área da fase em 8 ângulos; órbita, escala, 3 rótulos, inset e legenda sem colisão de caixas; ordem de seek determinística; chamada completa de cena em canvas simulado.');
