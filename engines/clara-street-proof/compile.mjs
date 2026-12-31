import fs from 'node:fs';
import path from 'node:path';
import {stripTypeScriptTypes} from 'node:module';
const root=path.resolve(process.argv[2]), source=path.join(root,'source'), dst=path.join(root,'engine');
const names=fs.readdirSync(source,{recursive:true}).filter(x=>x.endsWith('.ts'));
if(names.length!==15)throw Error('unexpected module count');
for(const rel of names){
 let ts=fs.readFileSync(path.join(source,rel),'utf8');
 if(/\b(?:fetch|XMLHttpRequest|AudioContext|WebSocket)\s*\(|new\s+TextureLoader\b/.test(ts))throw Error('unexpected external asset in '+rel);
 // Explicit type-only spelling for Node's native transform; no change to runtime code.
 ts=ts.replace('import { evalTrack, Key }','import { evalTrack, type Key }');
 let js=stripTypeScriptTypes(ts,{mode:'transform',sourceMap:false});
 js=js.replace(/(^import\s+[^;\n]+?\s+from\s*["'])(\.[^"']+)(["'];?)/gm,(_,a,b,c)=>a+(b.endsWith('.js')?b:b+'.js')+c);
 for(const m of js.matchAll(/^import\s+[^;\n]+?\s+from\s*["']([^"']+)["']/gm)){
   if(m[1]==='three')continue;
   if(!m[1].startsWith('.')||!names.includes(path.normalize(path.join(path.dirname(rel),m[1].replace(/\.js$/,'.ts')))))throw Error('unallowlisted import '+rel+' '+m[1]);
 }
 const out=path.join(dst,rel.replace(/\.ts$/,'.js'));
 fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,'// Apache-2.0: Clara Vale Studio/roblox-animation, pinned source; TypeScript native transpilation only. See LICENSE-clara.txt.\n'+js);
}
console.log('15 code-only visual modules transformed; import closure verified');
