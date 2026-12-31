const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'papel.js'),'utf8');
const read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,name+'.json'),'utf8'));
function check(plan) {
  const events=[];
  const g=new Proxy({}, {get:(o,k)=>o[k]||((...args)=>{for(const v of args)if(typeof v==='number') assert(Number.isFinite(v),String(k))}),set:(o,k,v)=>(o[k]=v,true)});
  const sandbox={
    sheet:(g,p,c,z)=>{assert(p.every(v=>v.every(Number.isFinite)));events.push([p,c,z])},
    cut:p=>p,disc:(x,y,r,n=24)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(i*2*Math.PI/n),y+r*Math.sin(i*2*Math.PI/n)]),hill:()=>{},cloud:()=>{}
  };
  sandbox.RS={story:{beats:plan.planos},seg:(v,a,b)=>Math.max(0,Math.min(1,(v-a)/(b-a))),define:d=>sandbox.dir=d,grain:()=>{}};
  vm.runInNewContext(source,sandbox);
  assert.equal(sandbox.dir.scenes.length,plan.planos.length);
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
    assert(sandbox.gardenCamera('fenda',{p:.5}).s>=2.75);
    assert(sandbox.gardenCamera('raizes',{p:.5}).s>=2.6);
  }

  for(const f of sandbox.dir.scenes)for(let i=0;i<=8;i++){
    events.length=0;f(g,{p:i/8,u:i/8,t:i/8});assert(events.length>0);
  }
}
const previous=read('correio'),next=read('jardim');
assert.equal(next.planos.reduce((n,p)=>n+p.frames,0),270);
assert.equal(new Set(next.planos.map(p=>p.id)).size,6);
assert(!next.planos.some(p=>previous.planos.some(a=>a.id===p.id||a.acao===p.acao)));
check(previous);check(next);
console.log('12 planos, 108 amostras de geometria finita e câmera sem bordas; 270 quadros previstos na peça nova');
