const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const here=__dirname, p4=fs.readFileSync(path.join(here,'papel_geo_lua.js'),'utf8').replace('RS.story.beats[0]','k.beat');
const episode=fs.readFileSync(path.join(here,'papel_geo_episode.js'),'utf8');
let def;const shots=[194,121,109,231,279,194,206,158,121,231,134,184];let start=0;
const beats=shots.map((frames,i)=>{const x={id:i+1,global_frame_start:start,frames,shot_start_frame:start,shot_frames:frames};start+=frames;return x});
const ctx={RS:{story:{beats},define:x=>def=x},sheet(){},cut:p=>p,hill(){},cloud(){}};
vm.createContext(ctx);vm.runInContext(p4+'\n'+episode,ctx);
assert.equal(def.step,30);assert.equal(def.scenes.length,12);
const {state,clockFor}=ctx.NZ_LUA_EP;let draws=0;const canvas=new Proxy({},{get:()=>()=>{draws++},set:()=>true});
let seq=[];function finite(x){if(typeof x==='number')assert.ok(Number.isFinite(x));else if(x&&typeof x==='object')Object.values(x).forEach(finite)}
for(let f=0;f<2162;f++){
 const m=state(f);finite(m);assert.equal(m.frame,f);assert.equal(m.plan,beats.find(b=>f>=b.global_frame_start&&f<b.global_frame_start+b.frames).id);
 assert.equal(clockFor(beats[m.plan-1],(f-beats[m.plan-1].global_frame_start)/30),f);
 if(m.plan>=4&&m.plan<=8)assert.ok(Math.abs(m.illumination-(1+Math.cos(m.a))/2)<1e-12);
 if(m.plan===4)assert.deepEqual(m.orbit,ctx.NZ_LUA_P4.model(f));
 def.scenes[m.plan-1](canvas,{u:(f-beats[m.plan-1].global_frame_start)/30,beat:beats[m.plan-1]});seq.push(m);
}
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
for(const s of seq.slice(655,1492)){
 const m=s.orbit,L=ctx.NZ_LUA_EP.diagramLayoutEP(s),{z,pan:p,focus}=L;
 const box=(x,y,w,h)=>[360+(x-360)*z+p-w*z/2,440+(y-440)*z-105*focus-h*z/2,360+(x-360)*z+p+w*z/2,440+(y-440)*z-105*focus+h*z/2];
 const objects=[box(115,455,146,146),box(414,455,124,124),box(m.moon.x,m.moon.y,72,72)];
 const {x:lx,y:ly}=L.moonLabel;
 const labels=[box(115,555,56,28),box(414,535,85,28),box(lx,ly,56,24)];
 for(const o of objects){assert.ok(o[0]>=10&&o[2]<=710&&o[1]>=165&&o[3]<=685,'body crop '+s.frame+' '+o);for(const l of labels)assert.ok(!overlap(o,l),'label collision '+s.frame+' '+o+' '+l)}
 for(let i=0;i<objects.length;i++)for(let j=i+1;j<objects.length;j++)assert.ok(!overlap(objects[i],objects[j]),'body overlaps '+s.frame);
 for(let i=0;i<labels.length;i++)for(let j=i+1;j<labels.length;j++)assert.ok(!overlap(labels[i],labels[j]),'label overlaps '+s.frame);
 const z2=L.insetScale,cy=L.insetY,inset=[360-218*z2,cy-147*z2,360+218*z2,cy+147*z2]; 
 const linebox=[168,L.lowerLine-11,552,L.lowerLine+11];
 for(const b of [...objects,...labels]){assert.ok(!overlap(b,inset),'inset collision '+s.frame);assert.ok(!overlap(b,linebox),'line label collision '+s.frame)}
 assert.ok(!overlap(linebox,inset),'line caption touches inset '+s.frame);
 assert.ok(inset[0]>=30&&inset[2]<=690&&inset[3]<1050);
}
for(const h of [[-58,116],[-79,2],[-89,13],[-69,13],[-99,30],[500,-500]]){const a=ctx.NZ_LUA_EP.armEP([-32,55],h,1);assert.ok(Math.abs(Math.hypot(a.elbow[0]-a.shoulder[0],a.elbow[1]-a.shoulder[1])-38)<1e-6);assert.ok(Math.abs(Math.hypot(a.elbow[0]-a.hand[0],a.elbow[1]-a.hand[1])-39)<1e-6)}
assert.equal(seq.length,2162);assert.ok(draws>2162*10);
for(const f of [2161,0,424,654,655,933,934,1127,1128,1333,1334,1491,1492])assert.deepEqual(state(f),seq[f]);
for(let f=655;f<1492;f++){assert.ok(seq[f].a<=seq[f-1].a+1e-8);assert.ok(Math.abs(seq[f].a-seq[f-1].a)<.045,'orbit discontinuity '+f)}
assert.ok(seq.slice(655,934).some(m=>m.illumination<.0001),'new moon');
assert.ok(seq.slice(934,1128).every((m,i,a)=>!i||m.illumination>=a[i-1].illumination),'waxing');
assert.ok(seq.slice(1128,1334).some(m=>m.illumination>.9999),'full moon');
assert.ok(seq[1128+Math.ceil(.24*206)].illumination>.99,'CHEIA highlight after phase has become full');
assert.ok(seq.slice(1334,1492).every((m,i,a)=>!i||m.illumination<=a[i-1].illumination),'waning');
assert.deepEqual(state(193).home.moon,state(194).home.moon);
assert.equal(state(314).home.moon.cover,0);
assert.equal(state(315).transition,0);assert.equal(state(423).transition,1);
assert.equal(state(1492).transition,0);
assert.throws(()=>state(-1));assert.throws(()=>state(2162));
for(const b of beats.slice(1))assert.equal(state(b.global_frame_start-1).plan,b.id-1);
const partial={...beats[3],global_frame_start:500,frames:30}; assert.equal(clockFor(partial,0),500);assert.equal(clockFor(partial,29/30),529);
console.log('OK: 2162 states and scene callbacks, 11 plan boundaries, deterministic seeks, preserved P4, absolute partial clock, new/waxing/full/waning phase math and transitions');
