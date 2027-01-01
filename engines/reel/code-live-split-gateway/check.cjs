const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const story=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),source=fs.readFileSync(process.argv[2],'utf8');
assert(!/\beval\s*\(|\bnew\s+Function\b|\bFunction\s*\(|\bfetch\s*\(|\bimport\s*\(/.test(source));
globalThis.RS={story,clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,TAU:Math.PI*2,E:{io:q=>q<.5?2*q*q:1-2*(1-q)*(1-q)},define:()=>{}};
globalThis.NZ_CODE_TEST=true;vm.runInThisContext(source);
const {command,typing,execute,CODE}=NZ_CODE_TEST;let prev=execute(0),checks=0,seen=new Set(),stateChanges=Array(6).fill(0),dots=story.dataset.params[0],radius=story.dataset.params[1];
for(let i=0;i<576;i++){let t=i/60,o=execute(t),{T,S}=o;
 assert(T.complete>=prev.T.complete&&T.complete<=6);seen.add(T.complete);assert(T.partial===CODE[T.i].slice(0,T.typed));assert(o.apply>=0&&o.apply<=1);
 if(T.typed<CODE[T.i].length)assert(o.apply===0);
 if(T.complete<1)assert(S.dots===0);else assert(S.dots===dots);
 if(T.complete<3)assert(S.rings.length===1);else assert(S.rings.length===3);
 if(T.complete<4)assert(S.line===0);if(T.complete<5)assert(S.angle===0);if(T.complete<6)assert(S.mint===0);
 const pts=[];if(S.dots)for(const r of S.rings){if(r.a<=.001)continue;for(let j=0;j<dots;j++){let x=360+r.r*Math.cos(S.angle+j*Math.PI*2/dots-Math.PI/2),y=390+r.r*Math.sin(S.angle+j*Math.PI*2/dots-Math.PI/2);assert(x-18>=0&&x+18<=720&&y-18>=140&&y+18<=660);pts.push([x,y]);}}
 for(let k=0;k<pts.length;k++)for(let l=k+1;l<pts.length;l++){assert(Math.hypot(pts[k][0]-pts[l][0],pts[k][1]-pts[l][1])>=36-1e-8);checks++;}
 if(i&&JSON.stringify(S)!==JSON.stringify(prev.S))stateChanges[T.i]++;prev=o;
}
assert(prev.T.complete===6&&prev.S.dots===dots&&prev.S.rings.length===3&&prev.S.line===1&&prev.S.mint===1);
assert.deepEqual(prev.S.rings.map(r=>r.r),[radius-60,radius,radius+60]);assert(stateChanges.every(n=>n>15));
const noJoin=CODE.slice();noJoin[3]=null;assert(execute(575/60,noJoin).S.line===0);
const noSpin=CODE.slice();noSpin[4]=null;assert(execute(575/60,noSpin).S.angle===0);
const noColor=CODE.slice();noColor[5]=null;assert(execute(575/60,noColor).S.mint===0);
for(const s of ['anythingElse();','dots(5);import("https://bad")','globalThis.x=1','color("made-up");','dots(5);dots(6);'])assert.throws(()=>command(s));
assert.equal(command(CODE[5]).value,story.dataset.palette);assert.equal(seen.size,7);
console.log(JSON.stringify({samples:576,pair_checks:checks,completed:prev.T.complete,state_changes:stateChanges,final:prev.S,palette:story.dataset.palette,deletion_tests:3,malicious_command_rejected:5}));