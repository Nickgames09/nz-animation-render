// Analytic only: native scene state, exact seek order, conservative geometry.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const brief=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));let def;
const ctx={RS:{story:brief,define:x=>{def=x}}};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),ctx);
assert.equal(def.scenes.length,6);
const all=[],seen=new Set();let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity,maxStep=0;
for(let i=0;i<576;i++){
 const q=JSON.parse(JSON.stringify(ctx.nzFishState(i/60)));assert.ok(Object.values(q).every(Number.isFinite));assert.equal(q.wing,0);
 for(const x of [-146,86])for(const y of [-58,67]){
  const X=q.x+1.12*(x*Math.cos(q.rot)-y*Math.sin(q.rot)),Y=q.y+1.12*(x*Math.sin(q.rot)+y*Math.cos(q.rot));
  minX=Math.min(minX,X);maxX=Math.max(maxX,X);minY=Math.min(minY,Y);maxY=Math.max(maxY,Y);
 }
 if(i){assert.ok(q.x>all[i-1].x);maxStep=Math.max(maxStep,Math.hypot(q.x-all[i-1].x,q.y-all[i-1].y));}
 all.push(q);seen.add(JSON.stringify(q));
}
assert.equal(seen.size,576);assert.ok(minX>=20&&maxX<=700&&minY>=680&&maxY<=1000,JSON.stringify({minX,maxX,minY,maxY}));
for(let i=575;i>=0;i--)assert.equal(JSON.stringify(ctx.nzFishState(i/60)),JSON.stringify(all[i]));
assert.ok(maxStep<2);
console.log(JSON.stringify({states:all.length,reverse:all.length,minX,maxX,minY,maxY,maxStep}));
