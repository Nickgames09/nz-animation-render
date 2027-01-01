// Standard Ubuntu runner browser probe. No install, no PATH lookup, no caller-supplied executable.
// Directed check pin: official runner image 20261129.29.1, confirmed read-only diagnostic 53108538487.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {createHash} from 'node:crypto';import {fileURLToPath} from 'node:url';
export const OFFICIAL_CHROMIUM='/usr/local/share/chromium/chrome-linux/chrome';
export const OFFICIAL_SHA256='87c0f8fc4446775e03d1156b2ae18817887684509a18f2d71b018fb0c4d938ee';
const standard=Object.freeze([OFFICIAL_CHROMIUM,'/opt/google/chrome/chrome','/usr/lib/chromium/chromium','/usr/lib64/chromium-browser/chromium-browser','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium']);
const expected=new Set(standard);
function elfHeader(p){const fd=fs.openSync(p,'r');try{const b=Buffer.alloc(4);return fs.readSync(fd,b,0,b.length,0)===4&&b.equals(Buffer.from([0x7f,0x45,0x4c,0x46]))}finally{fs.closeSync(fd)}}
function fileHash(p){const fd=fs.openSync(p,'r'),h=createHash('sha256'),buf=Buffer.alloc(1024*1024);try{let n;while((n=fs.readSync(fd,buf,0,buf.length,null))>0)h.update(buf.subarray(0,n));return h.digest('hex')}finally{fs.closeSync(fd)}}
const system=Object.freeze({realpath:p=>fs.realpathSync(p),stat:p=>fs.statSync(p),executable:p=>{fs.accessSync(p,fs.constants.X_OK);return true},elf:elfHeader,hash:fileHash,version:p=>spawnSync(p,['--version'],{encoding:'utf8',timeout:7000,shell:false,env:{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C',HOME:'/tmp'}})});
function verifyParents(real,io){for(let p=path.dirname(real);;p=path.dirname(p)){
 const st=io.stat(p);if(io.realpath(p)!==p||!st.isDirectory()||st.uid!==0||st.gid!==0||(st.mode&0o022)!==0)throw Error('untrusted or writable/noncanonical browser parent '+p);
 if(p==='/')break;
}}
// Dependency-injected test-only probe; fixed allowlist, never accepts external path input.
export function probeFixedStandardChrome(io=system,platform=process.platform){
 if(platform!=='linux')throw Error('Provisioned Chrome adapter supports the standard Linux runner only');
 const failures=[];
 for(const p of standard){try{
  const real=io.realpath(p);if(!expected.has(real))throw Error('nonstandard resolved path');
  const st=io.stat(real);if(!st.isFile()||st.uid!==0||st.gid!==0||(st.mode&0o022)!==0)throw Error('not a trusted root-owned regular executable');
  // Directed experiment permits exactly one officially documented payload; no fallback to another browser/image.
  if(real!==OFFICIAL_CHROMIUM||(st.mode&0o777)!==0o755)throw Error('not the documented exact pinned Chromium payload/mode');
  verifyParents(real,io);
  if(!io.executable(real)||!io.elf(real))throw Error('not executable browser ELF (wrapper/installer rejected)');
  if(io.hash(real)!==OFFICIAL_SHA256)throw Error('provisioned browser SHA mismatch; image review required');
  const version=io.version(real),m=/^(Google Chrome|Chromium)\s+(\d+\.\d+\.\d+\.\d+)/m.exec(String(version.stdout||''));
  if(version.error||version.status!==0||!m||m[0]!=='Chromium 158.0.8127.0')throw Error('browser version probe failed or image version differs');
  return Object.freeze({executablePath:real,version:m[0],sha256:OFFICIAL_SHA256,parentChain:'canonical root:root nonwritable'});
 }catch(e){failures.push(p+': '+String(e.message||e))}}
 throw Error('No allowed provisioned Chrome/Chromium; native check blocked. No installer fallback. '+failures.join('; '));
}
export function resolveProvisionedChrome(){return probeFixedStandardChrome().executablePath}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(probeFixedStandardChrome()));
