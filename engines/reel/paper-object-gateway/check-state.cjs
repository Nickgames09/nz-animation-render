const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const story=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),src=fs.readFileSync(process.argv[2],'utf8');
const sb={RS:{story,define:d=>{sb.def=d}},Math};sb.globalThis=sb;vm.createContext(sb);vm.runInContext(src,sb);
const M=sb.NZ_PAPER_OBJECT;assert.equal(sb.def.scenes.length,1);
const states=Array.from({length:story.data.total_frames*2},(_,i)=>M.state(i/2));
console.log(JSON.stringify({states,clock:[M.clock(0),M.clock((story.data.interval.frames-1)/30)]}));