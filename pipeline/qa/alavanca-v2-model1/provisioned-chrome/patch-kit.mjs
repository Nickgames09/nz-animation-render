// Apply one audited launch-path-only patch to an ephemeral pinned Toon-POV kit.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
export const PIN='2cd881e91c67aa8e9ecacf529e33a2cb36778ba9',RENDER_SHA='8bb64501fb0df34b9e26993c94efef96b2715ef0c6ebc5f52d54982e8495ab7d',LOCK_SHA='9e44b0784024aaa1eed683d37a699dbcf114fdaf7ec7a7b0070446c67267b5a4';
const hash=b=>createHash('sha256').update(b).digest('hex');
function one(s,a,b){if(s.split(a).length!==2)throw Error('audited render anchor mismatch');return s.replace(a,b)}
export function patchRaw(raw,lock){if(hash(raw)!==RENDER_SHA||hash(lock)!==LOCK_SHA)throw Error('wrong audited renderer or dependency lock');let s=raw.toString('utf8');
 s=one(s,"import { serve } from './server.mjs';","import { serve } from './server.mjs';\nimport { resolveProvisionedChrome } from './nz-provisioned-chrome.mjs';");
 s=one(s,"  const srv = await serve({ '/engine/': path.join(SKILL, 'engine'), '/piece/': PIECE_DIR });\n  const browser = await chromium.launch({ args: flag('no-gpu') ? [] : GPU_ARGS });","  const executablePath = resolveProvisionedChrome();\n  const srv = await serve({ '/engine/': path.join(SKILL, 'engine'), '/piece/': PIECE_DIR });\n  const browser = await chromium.launch({ executablePath, args: flag('no-gpu') ? [] : GPU_ARGS });");
 return s;
}
export function verifyLockedDependencies(kitDir){
 const root=fs.realpathSync(kitDir),nm=path.join(root,'node_modules');
 for(const pkg of ['playwright','playwright-core']){const f=path.join(nm,pkg,'package.json');if(fs.realpathSync(f)!==f||JSON.parse(fs.readFileSync(f,'utf8')).version!=='1.58.0')throw Error('missing or unpinned local dependency '+pkg);}
 return true;
}
export function patchKit(kitDir){
 const kit=path.resolve(kitDir),target=path.join(kit,'tools/render.mjs'),lock=fs.readFileSync(path.join(kit,'package-lock.json')),raw=fs.readFileSync(target),patched=patchRaw(raw,lock);
 verifyLockedDependencies(kit);
 const helper=path.join(kit,'tools/nz-provisioned-chrome.mjs');if(fs.existsSync(helper))throw Error('unexpected existing local helper; preserve source');
 fs.writeFileSync(helper,fs.readFileSync(new URL('./provisioned-chrome.mjs',import.meta.url)),{flag:'wx'});fs.writeFileSync(target,patched);
 return {pin:PIN,sourceRenderSha256:RENDER_SHA,lockSha256:LOCK_SHA,patchedRenderSha256:hash(patched),helperSha256:hash(fs.readFileSync(helper)),scope:'import and executablePath only; native launch options/check/render unchanged'};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(process.argv.length!==3)throw Error('Usage: node patch-kit.mjs <audited ephemeral kit directory>');console.log(JSON.stringify(patchKit(process.argv[2])))}
