// Standard Ubuntu runner browser probe. No install, no PATH lookup, no caller-supplied executable.
import fs from 'node:fs';import path from 'node:path';import {spawnSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
const standard=Object.freeze(['/opt/google/chrome/chrome','/usr/lib/chromium/chromium','/usr/lib64/chromium-browser/chromium-browser','/usr/bin/google-chrome','/usr/bin/google-chrome-stable','/usr/bin/chromium']);
const expected=new Set(standard);
function elfHeader(p){const fd=fs.openSync(p,'r');try{const b=Buffer.alloc(4);return fs.readSync(fd,b,0,b.length,0)===4&&b.equals(Buffer.from([0x7f,0x45,0x4c,0x46]))}finally{fs.closeSync(fd)}}
const system=Object.freeze({realpath:p=>fs.realpathSync(p),stat:p=>fs.statSync(p),executable:p=>{fs.accessSync(p,fs.constants.X_OK);return true},elf:elfHeader,version:p=>spawnSync(p,['--version'],{encoding:'utf8',timeout:7000,shell:false,env:{PATH:'/usr/bin:/bin',LANG:'C',LC_ALL:'C',HOME:'/tmp'}})});
// Dependency-injected *test-only* probe; fixed allowlist, never accepts external path input.
export function probeFixedStandardChrome(io=system,platform=process.platform){
 if(platform!=='linux')throw Error('Provisioned Chrome adapter supports the standard Linux runner only');
 const failures=[];
 for(const p of standard){try{
  const real=io.realpath(p);if(!expected.has(real))throw Error('nonstandard resolved path');
  const st=io.stat(real);if(!st.isFile()||st.uid!==0||(st.mode&0o022)!==0)throw Error('not a trusted root-owned regular executable');
  if(!io.executable(real)||!io.elf(real))throw Error('not executable browser ELF (wrapper/installer rejected)');
  const version=io.version(real),m=/^(Google Chrome|Chromium)\s+(\d+\.\d+\.\d+\.\d+)/m.exec(String(version.stdout||''));
  if(version.error||version.status!==0||!m)throw Error('browser version probe failed');
  return Object.freeze({executablePath:real,version:m[0]});
 }catch(e){failures.push(p+': '+String(e.message||e))}}
 throw Error('No allowed provisioned Chrome/Chromium; native check blocked. No installer fallback. '+failures.join('; '));
}
export function resolveProvisionedChrome(){return probeFixedStandardChrome().executablePath}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(JSON.stringify(probeFixedStandardChrome()));
