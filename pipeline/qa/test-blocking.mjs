import assert from 'node:assert/strict';
import {checkFrame} from './blocking-contract.mjs';
const A={left:.10,right:.38,top:.20,bottom:.44}, B={left:.62,right:.90,top:.2,bottom:.44};
const C={left:.35,right:.63,top:.20,bottom:.44};
const pair=(rects,t=0,contacts=[])=>checkFrame({t,required:['a','b'],rects,contacts});
const c={pair:['b','a'],from:1,to:2,reason:'mão entrega objeto',maxOverlapFraction:.12};
assert(pair({a:A,b:B}).ok); // separated
assert(!pair({a:A,b:C}).ok); // crossed
assert(!pair({a:A,b:C},.9,[c]).ok); // outside interval
assert(pair({a:A,b:C},1.1,[c]).ok); // bounded declared overlap
assert(!pair({a:A,b:A},1.1,[c]).ok); // full hiding is not contact
assert(!pair({a:{...A,left:-.02},b:B}).ok); // cropped
assert(!pair({a:A,b:{...B,bottom:.8}}).ok); // overlay
assert(!pair({a:A}).ok); // missing cast
assert(checkFrame({t:0,required:['a'],rects:{a:A}}).ok); // solo authorized
assert(!pair({a:A,b:{...B,left:.39}}).ok); // minimum gap
assert.throws(()=>pair({a:A,b:B},0,[{...c,reason:''}]));
console.log('11 pure checks PASS (no renderer dependencies)');
const base={t:0,required:['a','b'],rects:{a:A,b:B}};
let invalidCount=0;
function fails(p) { invalidCount++; try { assert.equal(checkFrame({...base,...p}).ok,false); } catch(e) { if(e.code==='ERR_ASSERTION')throw e; } }
for(const field of ['margin','minGap','maxBottom']) for(const v of [NaN,Infinity,-1,1.1,null,'0.1',true])fails({[field]:v});
for(const p of [{rects:undefined},{rects:null},{rects:[]},{rects:'bad'},{rects:{a:A,b:{...B,right:Infinity}}},{rects:{a:A,b:{...B,left:-1e308}}},{required:['a','a']},{required:['constructor'],rects:{constructor:A}},{required:['a b'],rects:{'a b':A}},{t:-1},{contacts:null},{contacts:{}},{contacts:[{...c,from:-1}]},{contacts:[{...c,reason:'   '}]},{contacts:[c,{...c,pair:['a','b'],from:1.6,to:2.5}]},{contacts:[{...c,unexpected:true}]},{margin:.49,maxBottom:.1},{minGap:0},{margin:0},{margin:undefined},{maxBottom:undefined},{contacts:undefined},{maxbottom:.8}])fails(p);
console.log(`${invalidCount} additional invalid/contradictory input checks PASS`);
