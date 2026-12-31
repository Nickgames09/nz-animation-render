const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'papel.js'),'utf8');
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name+'.json'),'utf8'));
function check(plan) {
  const events=[],cache=new Map(),transitions=[];
  const g=new Proxy({}, {get:(o,k)=>o[k]||((...args)=>{for(const v of args)if(typeof v==='number') assert(Number.isFinite(v),String(k))}),set:(o,k,v)=>(o[k]=v,true)});
  const sandbox={
    sheet:(g,p,c,z)=>{assert(p.every(v=>v.every(Number.isFinite)));events.push([p,c,z])},
    cut:p=>p,disc:(x,y,r,n=24)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]),hill:()=>{},cloud:()=>{}
  };
  sandbox.RS={story:{beats:plan.planos},seg:(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a))),define:d=>sandbox.dir=d,grain:()=>{},cache:(name,draw,w,h)=>{if(!cache.has(name)){draw(g,w,h);cache.set(name,{width:w,height:h})}return cache.get(name)},TRANS:{fade:()=>transitions.push('fade'),page:()=>transitions.push('page'),tear:()=>transitions.push('tear')}};
  vm.runInNewContext(source,sandbox);
  assert.equal(sandbox.dir.scenes.length,plan.planos.length);
  if(plan.titulo!=='O jardim da semente')assert.equal(sandbox.dir.step,12);
  if(plan.titulo==='O jardim da semente'){
    assert.equal(typeof sandbox.gardenCamera,'function');
    const levels=new Set();
    for(const p of plan.planos)for(let i=0;i<=8;i++){
      const {s,x,y}=sandbox.gardenCamera(p.id,{p:i/8});
      assert(s>=1);
      assert(x-360/s>=-1e-8 && x+360/s<=720+1e-8);
      assert(y-640/s>=-1e-8 && y+640/s<=1280+1e-8);
      levels.add(Math.round(s*10));
    }
    assert(levels.size>=10);
    assert.equal(sandbox.dir.step,30);
    // O renderAt original arredonda o relógio por step. Em 30 fps cada
    // instante precisa chegar distinto à câmera e ao movimento.
    const poses=Array.from({length:399},(_,n)=>Math.floor(n/30*sandbox.dir.step+1e-6)/sandbox.dir.step);
    assert.equal(new Set(poses).size,399);
    assert(poses.every((t,n)=>Math.abs(t-n/30)<1e-9));
    assert(sandbox.dir.transDur>=.48);
    assert.equal(typeof sandbox.dir.transition,'function');
    assert(sandbox.dir.caption.y>=1020);
    assert(sandbox.dir.caption.maxw>=600);
    for(let i=1;i<plan.planos.length;i++){
      const A=sandbox.gardenCamera(plan.planos[i-1].id,{p:1}), B=sandbox.gardenCamera(plan.planos[i].id,{p:0});
      assert(Math.abs(A.s-B.s)<.001 && Math.abs(A.x-B.x)<.1 && Math.abs(A.y-B.y)<.1,'fronteira de câmera contínua');
    }
    assert(sandbox.gardenCamera('raizes',{p:.8}).s>=2);
    assert(typeof sandbox.gardenCachedBackdrop==='function');
    assert.equal(sandbox.seedFalling(1).x,360);assert.equal(sandbox.seedFalling(1).y,724);
    let t=0;for(const p of sandbox.RS.story.beats){p.t=t;t+=p.frames/30}
    for(const p of sandbox.RS.story.beats.slice(1))sandbox.dir.transition(g,{}, {},.5,{t:p.t});
    assert.equal(transitions.join(','),'fade,fade,page,page,fade');
  }

  for(const f of sandbox.dir.scenes)for(let i=0;i<=8;i++){
    events.length=0;f(g,{p:i/8,u:i/8,t:i/8});assert(events.length>0);
  }
  if(plan.titulo==='O jardim da semente'){
    assert.equal(cache.size,4);for(const v of cache.values())assert(v.width===2160&&v.height===3840);
  }
}
const previous=read('correio'),next=read('jardim');
assert.equal(next.planos.reduce((n,p)=>n+p.frames,0),399);
assert(next.planos.every(p=>p.frames>=60&&p.frames<=75));
assert.equal(new Set(next.planos.map(p=>p.id)).size,6);
assert(!next.planos.some(p=>previous.planos.some(a=>a.id===p.id||a.acao===p.acao)));
check(previous);check(next);
console.log('12 planos, 108 amostras de geometria finita e câmera sem bordas; 399 instantes de pose distintos em 30fps, duração, transições e câmera encadeada');
