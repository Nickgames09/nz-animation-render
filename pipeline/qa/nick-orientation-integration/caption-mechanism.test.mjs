import fs from 'node:fs';import assert from 'node:assert/strict';import crypto from 'node:crypto';
const [gate,dir,charFile,coreFile,runtimeFile]=process.argv.slice(2);
const original=fs.readFileSync(gate,'utf8');
assert.equal(crypto.createHash('sha256').update(original).digest('hex'),'e8e8a1ee77815c8db5ed1b8ae9c2c4c2088dfa9cc2cf2f1ae81e6b2d803bdf3a');
const mutate=`files['story.js']+='\\n// caption mechanism test '+globalThis.mode;
const q=JSON.parse(files['roteiro.json']);
if(globalThis.mode==='legacy')for(const p of q.planos)delete p.legenda_ancora;
if(globalThis.mode==='collision')q.planos[1].legenda_ancora='inferior';
if(globalThis.mode==='wrong')q.planos[1].legenda_ancora='top';
if(globalThis.mode==='prop')q.planos[1].atores[0].objeto='luneta';
if(globalThis.mode==='ui')q.planos[1].hud=[];
if(['closed','legacy'].includes(globalThis.mode))files['orientation-policy.mjs']='export const ALLOW_REAR = true;\\n';
files['roteiro.json']=JSON.stringify(q);
`;
const replacements=[
 ['const coreUrl=',mutate+'const coreUrl='],
 ['const scenes={};globalThis.TOON=',"globalThis.document={fonts:globalThis.mode==='font'?[]:[{family:'ToonHead',status:'loaded'}],createElement(){return {getContext(){return {measureText(w){return globalThis.mode==='metrics'?{width:w.length*42}:{width:w.length*42,actualBoundingBoxLeft:0,actualBoundingBoxRight:w.length*42,actualBoundingBoxAscent:35,actualBoundingBoxDescent:35}}}}}}};const scenes={};globalThis.TOON="],
 ['const S={dur:2.5,','core.setLook(\'day\');const S={dur:2.5,'],
 ['look(){},char(opts)',"look(name,over={}){S.lookName=name;S.lookOver=over},char(opts)"],
 ['captions(){},cam:{frame(a,o){S.camera=o}',"captions(){},bounds(A,t){return globalThis.mode==='bounds'?null:boxes(A,t).body},cam:{get(){return S.computed},frame(a,o){S.camera=o;const q=computeCam(S,o);S.computed={x:q.x,y:q.y,h:q.h,rot:0}}"]
];
let s=original;for(const [a,b] of replacements){assert.equal(s.split(a).length,2,a);s=s.replace(a,b)}
const expected={collision:/sem 30px/,wrong:/inválida/,prop:/elenco não registrado/,ui:/camada não registrada/,closed:/aguarda QA/,font:/fonte ToonHead/,metrics:/Métrica real/,bounds:/geometria nativa inválida/};
process.argv=['node','mechanism',dir,charFile,coreFile,runtimeFile];
for(const mode of ['legacy','valid',...Object.keys(expected)]){globalThis.mode=mode;try{await import('data:text/javascript;base64,'+Buffer.from(s+'\n//'+mode).toString('base64'));assert(!expected[mode]);console.log('GREEN',mode)}catch(e){if(!expected[mode])throw e;assert.match(e.message,expected[mode]);console.log('RED',mode,e.message)}}
console.log(JSON.stringify({status:'MECHANISM_PASS',geometry:'native analytic probe; simulated S.bounds and font metrics',pixelRender:false,accepted:2,rejected:8}));
