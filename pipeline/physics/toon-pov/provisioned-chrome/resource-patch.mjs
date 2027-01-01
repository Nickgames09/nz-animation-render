// Proposed isolated neutral smoke fix. Pinned page icon is inert browser UI, no scene/clock/renderer options change.
// Diagnostics are extra logs only; existing [page error] lines and workflow gate are not altered.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
const hash=b=>createHash('sha256').update(b).digest('hex');
export const PAGE_SHA='2ba1973debc87fe99538bb55d1197ff845816ca2a91fdb4caf9da430572e4cb6',V2_RENDER_SHA='3a51a3d04e892187f935937612b5cbc1c6a74c16b66ee2bc5fe47fc268aed255';
function once(s,a,b){if(s.split(a).length!==2)throw Error('native resource anchor mismatch');return s.replace(a,b)}
export function patchPage(raw){if(hash(raw)!==PAGE_SHA)throw Error('page pin mismatch');return once(raw.toString('utf8'),'<title>toon-pov</title>','<title>toon-pov</title><link rel="icon" href="data:,">')}
export function patchResponseLog(raw){if(hash(raw)!==V2_RENDER_SHA)throw Error('already guarded launch adapter pin mismatch');let s=raw.toString('utf8');
 s=once(s,"import { resolveProvisionedChrome } from './nz-provisioned-chrome.mjs';","import { resolveProvisionedChrome } from './nz-provisioned-chrome.mjs';\nimport { localHttpFailure } from './nz-resource-diagnostics.mjs';");
 s=once(s,"  page.on('pageerror', (e) => console.log('  [page error]', e.message));","  page.on('pageerror', (e) => console.log('  [page error]', e.message));\n  page.on('response', (r) => { const q=localHttpFailure(r.url(),r.status(),srv.port);if(q)console.log('  [local http failure]',q.status,q.path); });");
 return s;
}
export function patchLocalResources(kitDir){const kit=path.resolve(kitDir),page=path.join(kit,'engine/page.html'),render=path.join(kit,'tools/render.mjs'),helper=path.join(kit,'tools/nz-resource-diagnostics.mjs');const a=patchPage(fs.readFileSync(page)),b=patchResponseLog(fs.readFileSync(render));if(fs.existsSync(helper))throw Error('unexpected diagnostics helper');fs.writeFileSync(helper,fs.readFileSync(new URL('./resource-diagnostics.mjs',import.meta.url)),{flag:'wx'});fs.writeFileSync(page,a);fs.writeFileSync(render,b);return {pageSha256:hash(a),renderSha256:hash(b),scope:'inert favicon and redacted local HTTP status/path diagnostics; strict gate unchanged'};}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){if(process.argv.length!==3)throw Error('Usage: node resource-patch.mjs <already guarded ephemeral kit>');console.log(JSON.stringify(patchLocalResources(process.argv[2])))}
