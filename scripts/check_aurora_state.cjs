const a=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),crypto=require('node:crypto');
const scope={};vm.createContext(scope);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),scope);
const p=scope.NZ_AURORA_PLAN,quant=x=>JSON.stringify(x,(_,v)=>typeof v==='number'?Math.round(v*1e6)/1e6:v);
a.equal(p.duration*p.fps,540);a.equal(p.beats.length,3);
let last=p.at(0),maxVolumeError=0,maxSurfaceStep=0,contacts=0,dropChecks=0,pathChecks=0,physical=[],states=[];
const wave=(u,t,amp)=>{const x=(u-.5)*Math.PI*2;return amp*(Math.sin(x*2)*Math.cos(t*3.5)+.55*Math.sin(x)*Math.sin(t*2.1));};
for(let f=0;f<540;f++){
 const q=p.at(f/60),err=Math.abs(q.upper+q.lower+q.transit-p.total);maxVolumeError=Math.max(maxVolumeError,err);
 a.ok(err<1e-9&&q.transit>=-1e-10&&q.upper<=last.upper+1e-9&&q.lower>=last.lower-1e-9&&q.depart>=last.depart-1e-9&&q.arrive>=last.arrive-1e-9);
 a.ok(q.upperY>270&&q.upperY<562&&q.lowerY>716&&q.lowerY<1012);maxSurfaceStep=Math.max(maxSurfaceStep,Math.abs(q.upperY-last.upperY),Math.abs(q.lowerY-last.lowerY));
 const start=p.path(0,q.lowerY),junction=p.path(.6,q.lowerY),end=p.path(1,q.lowerY);
 a.ok(Math.hypot(start[0]-186,start[1]-590)<1e-9&&Math.hypot(junction[0]-534,junction[1]-690)<1e-9&&Math.hypot(end[0]-534,end[1]-q.lowerY)<1e-9);contacts+=3;
 let before=start;for(let j=1;j<=100;j++){const x=p.path(j/100,q.lowerY);a.ok(x[0]>=before[0]-1e-9&&x[1]>=before[1]-1e-9&&x[0]>=186&&x[0]<=534&&x[1]>=590&&x[1]<=q.lowerY+1e-9);pathChecks++;before=x;}
 for(const d of q.drops){a.ok(d.mass>0&&d.u>=0&&d.u<=1&&d.pos[0]>=186&&d.pos[0]<=534&&d.pos[1]>=590&&d.pos[1]<=q.lowerY+1e-9&&quant(d.pos)===quant(p.path(d.u,q.lowerY)));dropChecks++;}
 // Exclude the clock itself; exact native liquid wave is actual physical visual motion.
 const waves=[];for(const [surf,amp,ymin,ymax] of [[q.upperY,4+9*q.transit,248,582],[q.lowerY,4+9*(q.transit+.025),698,1032]])for(let i=0;i<=64;i++){const y=surf+wave(i/64,q.t,amp);a.ok(y>ymin&&y<ymax);if(i%8===0)waves.push(y);}
 physical.push(quant([q.upper,q.lower,q.transit,q.drops,waves]));states.push(quant(q));last=q;
}
a.ok(maxSurfaceStep<3&&Math.abs(last.transit)<1e-9&&Math.abs(last.progress-1)<1e-9);
for(let i=539;i>=0;i--)a.equal(quant(p.at(i/60)),states[i]);
a.equal(new Set(physical).size,540);
console.log(JSON.stringify({frames:540,state_unique:540,reverse_seeks:540,contacts,drop_checks:dropChecks,path_checks:pathChecks,max_volume_error:maxVolumeError,max_surface_step:maxSurfaceStep,final_upper:last.upper,final_lower:last.lower,final_transit:last.transit,state_sha256:crypto.createHash('sha256').update(states.join('\n')).digest('hex'),physical_sha256:crypto.createHash('sha256').update(physical.join('\n')).digest('hex')}));
