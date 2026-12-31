const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const source=fs.readFileSync(path.join(__dirname,'gelo.js'),'utf8'),plan=JSON.parse(fs.readFileSync(path.join(__dirname,'gelo.json'),'utf8'));
const lists=[],assets={},A={};const N='#16233f',W='#fdf5e3',COL={blue:'#2f6bd6',orange:'#f2762e',yellow:'#f6c332',teal:'#159a8c',red:'#d93a32',night:'#24346b'};
const g=new Proxy({}, {get:(o,k)=>o[k]||((...a)=>{for(const v of a)if(typeof v==='number')assert(Number.isFinite(v),String(k));}),set:(o,k,v)=>(o[k]=v,true)});
const s={A,N,W,COL,art:(w,h,fn)=>{assert(w>0&&h>0);fn(g,w,h);return {width:w+60,height:h+60}},strip:(str,size)=>({width:str.length*size*.62+size*.7+30,height:size*1.34+30}),board:(color,list)=>{lists.push(list);return ()=>{}},burst:()=>['*',0,0,0,'',0,()=>{}],disc:()=>{},RS:{story:{beats:plan.planos},define:d=>s.def=d,poly:p=>p,rr:()=>{},line:()=>{}},text:()=>{}};
vm.runInNewContext(source,s);
assert.equal(s.def.step,30);assert.equal(s.def.scenes.length,6);assert.equal(plan.planos.reduce((n,p)=>n+p.frames,0),270);
assert.equal(new Set(Array.from({length:270},(_,n)=>Math.floor(n/30*s.def.step+1e-6)/s.def.step)).size,270);
assert.equal(s.liquidPositions.length,s.icePositions.length);assert.equal(s.icePositions.length,6);
assert(s.volumeSolid.w>s.volumeLiquid.w&&s.volumeSolid.h>s.volumeLiquid.h);
const f=s.floatSpec;assert(f.cubeTop<f.waterY);assert(f.waterY<f.cubeTop+f.cubeH);assert(f.cubeTop+f.cubeH<f.tankBottom);assert(f.cubeTop+f.cubeH-f.waterY>f.waterY-f.cubeTop);
s.def.init();
for(const list of lists){
 for(const piece of list){
   const [name,x,y,rot,inn,at]=piece;if(name==='*')continue;assert(A[name],name+' sem arte');assert(at<=.75,name+' chega tarde');if(!['flyL','flyR','drop','rise'].includes(inn))assert(at<1);
   const a=A[name];if(typeof a==='function')continue;
   assert(x-a.width/2>3&&x+a.width/2<717,name+' fora horizontal');
   assert(y-a.height/2>75&&y+a.height/2<950,name+' invade legenda/borda');
 }
}
assert(plan.planos.every(p=>!p.texto.includes('%')));
console.log('270 instantes; ciência: seis moléculas em cada estado, maior volume, gelo parcial e majoritariamente submerso; '+lists.reduce((n,l)=>n+l.length,0)+' peças no quadro/legenda segura PASS');
