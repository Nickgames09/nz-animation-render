const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),assert=require('node:assert/strict');
const root=process.argv[2],read=f=>fs.readFileSync(path.join(root,f)),sha=f=>crypto.createHash('sha256').update(read(f)).digest('hex');
const c={document:{readyState:'loading'},addEventListener:()=>{},Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}}};c.window=c;vm.createContext(c);
for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(read(f).toString(),c,{filename:f,timeout:1500});
const [cx,cy,rx,ry,phase]=JSON.parse(read('brief.json')).geometry,at=c.nzStateAt,s=Array.from({length:540},(_,i)=>at(i/60)),j=JSON.stringify;assert.equal(c.STORY.duration,9);assert.equal(c.STORY.fps,60);assert.equal(c.STORY.beats.length,3);
let min=Infinity,max=0,gap=Infinity;for(let i=539;i>=0;i--){const q=s[i],p=q.fish;assert.equal(j(q),j(at(i/60)));
 assert.ok(Math.abs(((p.x-cx)/rx)**2+((p.y-cy)/ry)**2-1)<1e-8);
 assert.ok(p.x-Math.hypot(113,59)>0&&p.x+Math.hypot(113,59)<720&&p.y-Math.hypot(113,59)>172);
 gap=Math.min(gap,1020-p.y-Math.hypot(113,59));assert.ok(gap>10);
 if(i){const prev=s[i-1],dx=p.x-prev.fish.x,dy=p.y-prev.fish.y,step=Math.hypot(dx,dy);min=Math.min(min,step);max=Math.max(max,step);assert.ok(step>1.97&&step<2.39&&Math.cos(p.a)*dx+Math.sin(p.a)*dy>0);
 for(const b of q.bubbles){const z=prev.bubbles.find(x=>x.j===b.j);assert.ok(b.y>=286&&b.d>=0&&b.d<=4.3);if(z)assert.ok(b.y<z.y&&b.r>z.r&&Math.abs(b.x-z.x)<2);}}
}
for(let k=0;k<22;k++){const t=.18+k*.4,q=at(t),p=q.fish,b=q.bubbles.find(x=>x.j===k);assert.ok(b&&Math.abs(b.x-(p.x+65*Math.cos(p.a)))<1e-8&&Math.abs(b.y-(p.y+65*Math.sin(p.a)))<1e-8);}
console.log(j({samples:540,state_unique:new Set(s.map(j)).size,reverse_seeks:540,min_step:min,max_step:max,minimum_substrate_gap:gap,bubble_births:22,source_sha256:sha('scene.js'),brief_sha256:sha('brief.json'),seek_states:[0,60,120,180,240,299,359,419,479,539].map(f=>({f,state:s[f]})),pixel_qa:false}));
