'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(read('provenance.json'));for(const p of ['material-native.js','glass-native.js','kinematics-native.js','spatial-native.js','warmup.js','LICENSE-upstream.txt'])if(sha(read(p))!==manifest[p+'_sha256'])throw Error('native fragment changed');
const cfgs={serial:{order:[0,1,2,3],offset:.70,start:.10,stagger:.47,dock:1.40,capStart:3.05,capEnd:4.65,spin:4.80,w:4.4,ramp:1.0},opostos:{order:[0,2,1,3],offset:.86,start:.12,stagger:.36,dock:1.35,capStart:2.78,capEnd:4.32,spin:4.55,w:4.9,ramp:1.0}};
function preset(p){if(!p||Object.getPrototypeOf(p)!==Object.prototype||Object.keys(p).length!==1||typeof p.perfil!=='string'||!Object.hasOwn(cfgs,p.perfil))throw Error('closed calibration preset');return JSON.parse(JSON.stringify(cfgs[p.perfil]));}
function timeline(p){return 'const CFG='+JSON.stringify(preset(p))+';\n'+read('kinematics-native.js')+read('timeline-neutral.js');}
function compile(p){return 'RS.cues=()=>[];\nconst NZProcess=(()=>{\n'+timeline(p)+'\nreturn{state};\n})();\n(()=>{\n'+read('scene-neutral.js').replace('// NATIVE_ST',read('material-native.js')).replace('// NATIVE_GLASS',read('glass-native.js')).replace('// NATIVE_SPATIAL',read('spatial-native.js'))+'\n})();\n';}
function nativeModel(p){const b={};vm.runInNewContext(timeline(p)+'\nglobalThis.calibrationState=state;',b);return b.calibrationState}
module.exports={preset,compile,nativeModel};
