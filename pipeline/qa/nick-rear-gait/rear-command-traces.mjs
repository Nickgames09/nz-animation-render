import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
const [old,newer,core,castFile]=process.argv.slice(2), original=fs.readFileSync(old,'utf8'),patched=fs.readFileSync(newer,'utf8'),coreUrl=pathToFileURL(core).href,cast=JSON.parse(fs.readFileSync(castFile));
const instrument=(src)=>src.replace("from './core.js'","from '"+coreUrl+"'").replace(/function (drawPerson|drawHead|drawTorso|drawNeck|drawRearHead|drawRearTorso|drawRearNeck|drawLegs|drawArm|drawHands|drawHair)\(([^)]*)\)\s*\{/g,(m,n)=>m+"globalThis.calls.push('"+n+"');");
function recordPath(name,args){assert(args.every(x=>typeof x!=='number'||Number.isFinite(x)),name+' nonfinite');return [name,...args.map(a=>a instanceof Path2D?a.ops:a)]}
globalThis.Path2D=class {constructor(){this.ops=[]}};
for(const [name,min] of Object.entries({moveTo:2,lineTo:2,closePath:0,bezierCurveTo:6,quadraticCurveTo:4,arc:5,ellipse:7,roundRect:5,rect:4,addPath:1,arcTo:5})){Path2D.prototype[name]=function(...a){assert(a.length>=min,name+' arg count');this.ops.push(recordPath(name,a))}}
const recorder=()=>{
 let matrix=[1,0,0,1,0,0],stack=[],ops=[],values={globalAlpha:1};
 function mul([a,b,c,d,e,f]){const [A,B,C,D,E,F]=matrix;matrix=[A*a+C*b,B*a+D*b,A*c+C*d,B*c+D*d,A*e+C*f+E,B*e+D*f+F]}
 const add=(k,a)=>ops.push(recordPath(k,a));const makeGradient=(k,...a)=>{add(k,a);return {addColorStop(...s){add('colorStop',s)}}};
 const ctx=new Proxy({getTransform:()=>({a:matrix[0],b:matrix[1],c:matrix[2],d:matrix[3],e:matrix[4],f:matrix[5]}),save(){stack.push([matrix.slice(),{...values}]);add('save',[])},restore(){assert(stack.length);[matrix,values]=stack.pop();add('restore',[])},translate(x,y){mul([1,0,0,1,x,y]);add('translate',[x,y])},scale(x,y){mul([x,0,0,y,0,0]);add('scale',[x,y])},rotate(a){mul([Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0]);add('rotate',[a])},createLinearGradient(...a){return makeGradient('linear',...a)},createRadialGradient(...a){return makeGradient('radial',...a)}},{get(t,k){if(k in t)return t[k];if(k in values)return values[k];if(['fill','stroke','clip','fillRect','strokeRect','beginPath','closePath','moveTo','lineTo','bezierCurveTo','quadraticCurveTo','rect','roundRect','arc','ellipse'].includes(k))return (...a)=>{if(k==='ellipse')assert(a.length>=7);add(k,a)};throw Error('unknown ctx '+String(k))},set(t,k,v){values[k]=v;add('set:'+String(k),[typeof v==='object'?'gradient':v]);return true}});
 return {ctx,ops,finish(){assert.equal(stack.length,0);return createHash('sha256').update(JSON.stringify(ops)).digest('hex')}};
};
const moduleFor=src=>import('data:text/javascript;base64,'+Buffer.from(instrument(src)).toString('base64'));
const orig=await moduleFor(original),candidate=await moduleFor(patched),S={dur:3,tt:(x,d)=>x??d};
const nick={...cast.nick,outfit:'farmerVest',colors:{...cast.nick.colors,vest:'#294f52',shoeColor:'#714936'},headScale:1.24,pose:'down',idle:0,spring:false};
function draw(mod,o,t,part='all',walk=false){globalThis.calls=[];const A=mod.makeChar(S,o);if(walk)A.move({to:[o.nzRearView.endsWith('esquerda')?-30:30,0],t0:0,t1:2,gait:'walk'});const rec=recorder();A.draw(rec.ctx,t,part);return {hash:rec.finish(),calls:[...globalThis.calls],A,ops:rec.ops.length};}
let legacy=0,rear=0,errors=0,hashes=new Set();
for(const turn of [-1,-.5,0,.5,1])for(const t of [0,.5,1.5])for(const part of ['all','body','arms']){const o={...nick,turn};const a=draw(orig,o,t,part),b=draw(candidate,o,t,part);assert.equal(a.hash,b.hash);assert.deepEqual(a.calls,b.calls);legacy++;}
for(const k of ['costas','costas-3-4-direita','costas-3-4-esquerda'])for(const t of [0,.4,1.0,1.6,2.5])for(const part of ['all','body','arms']){const o={...nick,nzRearView:k},walk=k!=='costas';const a=draw(candidate,o,t,part,walk),b=draw(candidate,o,t,part,walk);assert.equal(a.hash,b.hash);assert.deepEqual(a.calls,b.calls);assert(!a.calls.some(x=>['drawHead','drawTorso','drawNeck'].includes(x)));if(part!=='arms'){assert(a.calls.includes('drawRearHead')&&a.calls.includes('drawRearTorso')&&a.calls.includes('drawRearNeck')&&a.calls.includes('drawLegs'));assert(a.calls.indexOf('drawRearTorso')<a.calls.indexOf('drawRearHead'))}else assert(!a.calls.includes('drawRearHead')&&!a.calls.includes('drawRearTorso'));assert(a.A.frame(t).held.length===0);hashes.add(a.hash);rear++;}
const good={...nick,nzRearView:'costas-3-4-direita'};
for(const bad of [{...good,nzRearView:'invalid'},{...good,seed:'not-nick'},{...good,hair:'bun'},{...good,outfit:'hoodie'},{...good,pose:'wave'},{...good,turn:0},{...good,headTurn:0}]){assert.throws(()=>candidate.makeChar(S,bad),/NZ rear view/);errors++}
const A=candidate.makeChar(S,good);for(const action of [()=>A.hold(()=>{},{}),()=>A.turn(1),()=>A.turnHead(0),()=>A.pose('reach'),()=>A.stance('crouch'),()=>A.head({tilt:3}),()=>A.look(1,0),()=>A.talk(0,1),()=>A.move({to:[-30,0],t0:0,t1:1,gait:'walk'}),()=>A.move({to:[30,0],t0:0,t1:1,gait:'run'})]){assert.throws(action,/NZ rear/);errors++}
const rearA=candidate.makeChar(S,{...nick,nzRearView:'costas'});assert.throws(()=>rearA.move({to:[30,0],t0:0,t1:1}),/NZ rear/);errors++;
const red=draw(orig,good,.4);assert(red.calls.includes('drawHead')&&!red.calls.includes('drawRearHead'));
assert.equal(legacy,45);assert.equal(rear,45);assert.equal(errors,18);
console.log(JSON.stringify({legacyExactPaintCommandTraces:legacy,rearDeterministicPaintCommandTraces:rear,uniqueRearCommandTraces:hashes.size,rejectedUnsupported:errors,baselineRedDrawnFront:true,rearRendererPixelQA:false}));

const rearBaseline=await moduleFor(fs.readFileSync(process.argv[6],'utf8'));let stills=0;
for(const k of ['costas','costas-3-4-direita','costas-3-4-esquerda'])for(const t of [0,.5,1.5])for(const part of ['all','body','arms']){const opts={...nick,nzRearView:k};assert.equal(draw(rearBaseline,opts,t,part).hash,draw(candidate,opts,t,part).hash);stills++;}
assert.equal(stills,27);console.log(JSON.stringify({rearStaticExactCommandTraces:stills}));
