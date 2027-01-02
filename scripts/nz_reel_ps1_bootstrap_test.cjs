const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const read=p=>fs.readFileSync(p,'utf8'),sha=s=>crypto.createHash('sha256').update(s).digest('hex');
async function test(kit,story,config,brief,warmup){
 const errors=[],loads=[],renders=[];
 function canvas(){const c={width:720,height:1280,toDataURL:()=> 'data:image/png;mock-only'};let g={canvas:c,createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),getImageData:()=>({data:new Uint8ClampedArray(4)}),createLinearGradient:()=>({addColorStop(){}})};
 g=new Proxy(g,{get:(o,k)=> k in o?o[k]:(()=>{})});c.getContext=()=>g;return c}
 const out=canvas(),c={STORY:structuredClone(brief),NZ_REQUEST:structuredClone(config),RS_PACK:'story.js',RS_KIT:'../kit/',RS_SCALE:1,console:{log(){},warn(){},error(e){errors.push(String(e))}}};c.window=c;c.Path2D=class {roundRect(){}arc(){}};
 const pinned={'../kit/vendor/three.min.js':'kit/vendor/three.min.js','../kit/story-3d.js':'kit/story-3d.js'};
 c.document={readyState:'complete',fonts:{ready:Promise.resolve()},getElementById:()=>out,querySelector:()=>out,createElement:k=> k==='canvas'?canvas():{},head:{appendChild(s){loads.push(s.src);try{
 if(s.src==='story.js')vm.runInContext(story,c,{filename:'story.js'});
 else if(pinned[s.src]){vm.runInContext(read(path.join(kit,pinned[s.src])),c,{filename:s.src});
 if(s.src.includes('three.min')){assert.equal(c.THREE.REVISION,'160');c.THREE.WebGLRenderer=class {constructor(){this.domElement=canvas()}setPixelRatio(){}setSize(){}setClearColor(){}getContext(){return {finish(){}}}render(scene,camera){assert(scene.isScene&&camera.isPerspectiveCamera);renders.push(camera.position.toArray())}}}
 }else throw Error('unexpected script '+s.src);
 }catch(e){errors.push(String(e))}s.onload()}}};
 vm.createContext(c);vm.runInContext(warmup,c,{filename:'warmup.js'});vm.runInContext(read(path.join(kit,'kit/story-kit.js')),c,{filename:'story-kit.js'});
 for(let i=0;i<10&&!c.__ready;i++)await new Promise(r=>setImmediate(r));
 if(!c.__ready||c.__error||errors.length)throw Error(JSON.stringify({error:c.__error,errors,loads}));
 assert.deepEqual(loads,['story.js','../kit/vendor/three.min.js','../kit/story-3d.js']);assert.equal(c.SHOWCASE.fps,60);assert.equal(c.SHOWCASE.duration,9);assert.equal(c.SHOWCASE.cues.length,0);assert.equal(c.NZ_PS_PREWARM.count,16);
 const physical=c.NZ_PS.check();assert.equal(physical.frames,540);assert.equal(physical.reverse,540);const p=c.NZ_PS_LIB.compile(c.NZ_REQUEST),poses=[];for(let i=0;i<540;i++){c.renderAt(i/60);const actual=JSON.stringify(c.NZ_PS.state());assert.equal(actual,JSON.stringify(c.NZ_PS_LIB.state(p,i)));poses.push(actual)}
 assert.equal(new Set(poses).size,540);assert.equal(renders.length,557);
 return {profile:config.profile,loads,physical,actual_states:poses.length,unique_states:new Set(poses).size,render_calls_mocked:renders.length,qa:'MOCK_DOM_GL_ONLY_NO_PIXELS'};
}
module.exports={test};
if(require.main===module){const [kit,stage]=process.argv.slice(2);if(!kit||!stage)throw Error('kit and stage');const cfg=JSON.parse(read(path.join(stage,'config.json'))),brief=JSON.parse(read(path.join(stage,'brief.json')));test(kit,read(path.join(stage,'story.js')),cfg,brief,read(path.join(stage,'warmup.js'))).then(r=>console.log(JSON.stringify(r))).catch(e=>{console.error(e);process.exitCode=1});}
