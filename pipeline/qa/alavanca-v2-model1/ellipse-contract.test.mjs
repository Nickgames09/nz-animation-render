import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=fs.readFileSync(process.env.NZ_STORY_FILE||new URL('./story.js',import.meta.url),'utf8');
const start=source.indexOf('function ator('),finish=source.indexOf('\nfor(const p of plan.planos)',start);
assert(start>=0&&finish>start);
const draws=[],calls=[];
const ctorOptions=[];
const actor={x:10,y:0,scale:1,frame:()=>({mx:2,my:-4})};
const A=vm.runInNewContext(source.slice(start,finish)+'\nator',{cast:{nick:{height:169}},propPose:x=>x,core:{ellipse(...args){calls.push(['core.ellipse',...args]);return {p:'path'}}}});
const scene={char:(opts)=>{ctorOptions.push(opts);return actor},draw:(fn,opts)=>draws.push({fn,opts})};
const context={save(){calls.push(['save'])},restore(){calls.push(['restore'])},fill(...args){calls.push(['fill',...args])},translate(...args){calls.push(['translate',...args])},scale(...args){calls.push(['scale',...args])},beginPath(){calls.push(['beginPath'])},createRadialGradient(...args){calls.push(['gradient',...args]);return {addColorStop(...s){calls.push(['stop',...s])}}},ellipse(...args){if(args.length<7)throw new TypeError("Failed to execute 'ellipse' on 'CanvasRenderingContext2D': 7 arguments required, but only "+args.length+" present.");assert(args.length<=8);assert(args.every(x=>typeof x==='number'&&Number.isFinite(x)));assert(args[2]>=0&&args[3]>=0);calls.push(['ellipse',...args])}};
test('real lever ator ground shadow calls full Canvas ellipse, draws full circle and preserves gradient',()=>{
 A(scene,{id:'nick'},'puxar');assert.equal(draws.length,1);
 draws.pop().fn(context,1);
 assert.deepEqual(calls.find(x=>x[0]==='ellipse'),['ellipse',0,0,38,38,0,0,Math.PI*2]);
 assert.deepEqual(calls.find(x=>x[0]==='translate'),['translate',12,0]);
 assert.deepEqual(calls.filter(x=>x[0]==='stop').map(x=>x[1]),[0,.55,1]);
 assert.equal(calls.filter(x=>x[0]==='fill').length,1);assert.equal(calls.at(-1)[0],'restore');
});
test('non-lever existing core ellipse unaffected',()=>{
 calls.length=0;draws.length=0;A(scene,{id:'nick'},false);draws.pop().fn(context,1);
 assert.deepEqual(calls.find(x=>x[0]==='core.ellipse'),['core.ellipse',12,-4,32,5]);assert.deepEqual(calls.find(x=>x[0]==='fill'),['fill','path']);
 assert(!calls.some(x=>x[0]==='ellipse'));
});
