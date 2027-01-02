const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict'),path=require('path');
const T=require(process.argv[2]);assert.equal(T.REVISION,'160');const source=fs.readFileSync(process.argv[3],'utf8');const files=process.argv[4];const c={THREE:{...T,WebGLRenderer:class{constructor(){this.shadowMap={};this.domElement={}}setPixelRatio(){}setSize(w,h){this.domElement.width=w;this.domElement.height=h}setClearColor(){}}},RS:{W:720,H:1280,TAU:Math.PI*2,story:{hero:{ciclo:'avance-curto'}},define(x){this.def=x}},window:{}};vm.createContext(c);vm.runInContext(source,c);c.R3=c.window.R3;c.R3.env=()=>null;
const hero=fs.readFileSync(path.join(files,'timeline.cjs'),'utf8').replace('module.exports={state,P};','return {state,P};');const scene=fs.readFileSync(path.join(files,'scene.js'),'utf8').replace('// NATIVE_MATERIAL_CALL',fs.readFileSync(path.join(files,'helpers.js'),'utf8'));
vm.runInContext('const NZHero=(()=>{'+hero+'})();(()=>{'+scene+'})();RS.def.init();',c);
const bboxArea=b=>(b[2]-b[0])*(b[3]-b[1]);
const bboxXor=(a,b)=>bboxArea(a)+bboxArea(b)-2*Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
const results=[];for(const p of ['avance-curto','recuo-longo']){c.RS.story.hero.ciclo=p;const projected=[];let maxShaft=0,maxSupport=0,minGap=Infinity,maxBounds=[Infinity,Infinity,-Infinity,-Infinity],contacts=0;
for(let i=0;i<480;i++){const q=c.NZ_HERO_CAL.qa(i/60);projected.push(q.bounds);maxShaft=Math.max(maxShaft,q.shaftGap);maxSupport=Math.max(maxSupport,q.traySupport);minGap=Math.min(minGap,q.gap);if(Math.abs(q.gap)<1e-8)contacts++;for(const b of q.bounds){maxBounds=[Math.min(maxBounds[0],b[0]),Math.min(maxBounds[1],b[1]),Math.max(maxBounds[2],b[2]),Math.max(maxBounds[3],b[3])]}}
// This is a conservative composition-motion proxy (sum of per-object bounding-box XOR areas), not rendered pixel motion.
const areas=projected.slice(30).map((b,j)=>b.reduce((n,r,k)=>n+bboxXor(r,projected[j][k]),0)).sort((a,b)=>a-b),bboxLag30Min=areas[0],bboxLag30Median=(areas[224]+areas[225])/2;
assert.ok(bboxLag30Min>=15000);
results.push({ciclo:p,poses:480,maxShaft,maxSupport,minGap,maxBounds,contacts,bboxLag30Min,bboxLag30Median});
assert.ok(maxShaft<1e-6&&maxSupport<1e-6&&minGap>=-1e-6&&maxBounds[0]>=18&&maxBounds[1]>=210&&maxBounds[2]<=702&&maxBounds[3]<=1000)
}
console.log(JSON.stringify(results));
