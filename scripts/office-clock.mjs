// Ephemeral office-only 30fps estimated stage; all other upstream behavior unchanged.
import fs from 'node:fs'; import path from 'node:path'; import {createHash} from 'node:crypto'; import {fileURLToPath} from 'node:url';
export const RUNTIME_SHA='112e49c84167104e3911971b89d912a8f173051218b7ea2bd83846ebd28ffe3b';
const sha=x=>createHash('sha256').update(x).digest('hex');
export function patchRuntime(raw){
 if(sha(raw)!==RUNTIME_SHA)throw Error('office runtime pin mismatch');
 const s=raw.toString('utf8'),anchor='const FRAMES = Math.ceil(DURATION * FPS);';
 if(s.split(anchor).length!==2)throw Error('office runtime clock anchor mismatch');
 return s.replace(anchor,`const FRAMES = (() => {
 const value=DURATION*FPS, exact=Math.round(value);
 if(PIECE.fps!==30 || FPS!==30 || PIECE.duration!==undefined || VOICE.estimated!==true || DURATION!==VOICE.duration ||
    !Number.isSafeInteger(exact) || exact<1 || exact>3600 ||
    Math.abs(value-exact)>Number.EPSILON*Math.max(1,Math.abs(value))*4)
   throw Error('office estimated integer frame clock mismatch');
 return exact;
})();`);
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 if(process.argv.length!==3)throw Error('usage: node scripts/office-clock.mjs <ephemeral pinned kit>');
 const f=path.resolve(process.argv[2],'engine/runtime.js');
 if(!fs.lstatSync(f).isFile()||fs.realpathSync(f)!==f)throw Error('office runtime not regular');
 const b=patchRuntime(fs.readFileSync(f));fs.writeFileSync(f,b);
 console.log(JSON.stringify({runtime_before:RUNTIME_SHA,runtime_after:sha(b),scope:'estimated stage 30fps integer count only'}));
}
