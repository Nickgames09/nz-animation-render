import fs from 'node:fs';
import assert from 'node:assert/strict';
const expected={'@remotion/three':'4.0.534','three':'0.179.1','@react-three/fiber':'9.3.0','@react-three/postprocessing':'3.0.4','postprocessing':'6.37.8'};
const before=JSON.parse(fs.readFileSync('baseline-lock.json','utf8'));const after=JSON.parse(fs.readFileSync('package-lock.json','utf8'));const manifest=JSON.parse(fs.readFileSync('package.json','utf8'));
const p=after.packages;const old=before.packages;
const priorDirect={'@remotion/bundler':'4.0.534','@remotion/cli':'4.0.534','@remotion/renderer':'4.0.534','react':'19.3.0','react-dom':'19.3.0','remotion':'4.0.534'};
assert.deepEqual(manifest.dependencies,{...priorDirect,...expected});assert.equal(Object.keys(manifest.scripts).length,0);assert.equal(after.lockfileVersion,3);
for(const [name,version] of Object.entries({...priorDirect,...expected})){assert.equal(p['node_modules/'+name]?.version,version,name);}
for(const [k,v] of Object.entries(p)){if(!k)continue;assert.ok(v.version&&/^https:\/\/registry\.npmjs\.org\//.test(v.resolved||'')&&/^sha512-[A-Za-z0-9+/=]+$/.test(v.integrity||'')&&!v.link,k+' non-registry or no integrity');}
function resolve(from,name){let cur=from;while(true){const key=(cur?cur+'/':'')+'node_modules/'+name;if(p[key])return key;if(!cur)return null;const pos=cur.lastIndexOf('/node_modules/');cur=pos>=0?cur.slice(0,pos):''}}
let seen=new Set();function visit(k){if(seen.has(k))return;seen.add(k);const v=p[k];for(const n of Object.keys({...v.dependencies,...v.optionalDependencies,...v.peerDependencies})){const r=resolve(k,n);if(r)visit(r)}}
for(const n of Object.keys(expected))visit('node_modules/'+n);
const deltas=[];for(const [k,v] of Object.entries(p)){if(!k)continue;const prev=old[k];if(!prev||prev.version!==v.version||prev.integrity!==v.integrity){assert.ok(seen.has(k),'Unrelated package changed: '+k);deltas.push({path:k,version:v.version,integrity:v.integrity,from:prev?.version||null,hasInstallScript:!!v.hasInstallScript,license:v.license||null});}}
const removed=Object.keys(old).filter(k=>k&&!p[k]);assert.deepEqual(removed,[],'Existing locked packages removed');
console.log(JSON.stringify({direct:expected,baseline: Object.keys(old).length-1,total:Object.keys(p).length-1,new_or_changed:deltas,lifecycle_scripts:'disabled by npm ci --ignore-scripts',registry_integrity:'verified lock metadata'},null,2));
