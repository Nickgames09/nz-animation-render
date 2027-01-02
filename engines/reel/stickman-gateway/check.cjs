const assert=require('node:assert/strict'),crypto=require('node:crypto'),{state,events}=require(process.argv[2]);
const quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e9)/1e9:v),frames=[],starts=[0,0];let prev=null;
for(let i=0;i<540;i++){let q=state(i/60);frames.push(quant(q));if(prev)for(let j=0;j<2;j++)if(q.feet[j].swing&&!prev.feet[j].swing)starts[i<216?0:1]++;prev=q;}
for(let i=539;i>=0;i--)assert.equal(quant(state(i/60)),frames[i]);
assert.equal(new Set(frames).size,540);
console.log(JSON.stringify({states:540,unique:540,reverse:540,events:events.length,swing_starts:starts,state_sha256:crypto.createHash('sha256').update(frames.join('\n')).digest('hex')}));
