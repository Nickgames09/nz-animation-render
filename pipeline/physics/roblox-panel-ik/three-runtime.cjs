// Use an existing audited Three.js CJS/UMD file; no fetch/install or vendored runtime.
const fs=require('node:fs'),path=require('node:path'),{createHash}=require('node:crypto');
if(!process.env.NZ_THREE_SOURCE)throw Error('Set NZ_THREE_SOURCE to an already audited local Three.js r160 file');
const src=path.resolve(process.env.NZ_THREE_SOURCE),expected='170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa';
if(createHash('sha256').update(fs.readFileSync(src)).digest('hex')!==expected)throw Error('Three.js source hash does not match the audited r160 fixture pin');
const T=require(src);if(T.REVISION!=='160')throw Error('Three revision mismatch');module.exports=T;
