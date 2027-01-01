const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const story=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
globalThis.RS={story,define:()=>{}};globalThis.NZ_RACE_TEST=true;
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));
const {data,val,rank,K,MAX,X,W,Y,H,STEP}=NZ_RACE_TEST;
let prev=data(0),checks=0,leaders=new Set(),changed=0;
for(let i=0;i<576;i++){
 const t=i/60,rows=data(t),r=rank(t);leaders.add(r[0]);assert.equal(rows.length,5);
 if(i&&rows.some((row,j)=>row.v>prev[j].v))changed++;
 for(let j=0;j<5;j++){
  const a=rows[j],b=prev[j];assert(a.id===b.id&&a.v>=b.v&&a.v<=MAX&&a.v>=0);
  assert(Math.abs(a.w-W*a.v/MAX)<1e-9&&a.y===Y+j*STEP&&H<STEP&&X+a.w<=X+W+1e-8);
  assert(a.rank===1+rows.filter(o=>o.v>a.v).length);
  if(j<4)assert(val(t,r[j])>=val(t,r[j+1]));
  checks++;
 }
 prev=rows;
}
const final=prev.map(a=>a.v);assert.deepEqual(final,['manga','ceu','lilas','menta','coral'].map(id=>story.dataset[id][2][6]));
for(let j=0;j<7;j++)for(const [id,a] of Object.entries(story.dataset))assert.equal(val(K[j],id),a[2][j]);
assert(changed===575);
console.log(JSON.stringify({samples:576,rank_checks:checks,changed,knots:35,final,leaders:[...leaders]}));