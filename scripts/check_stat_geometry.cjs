const vm=require('node:vm'),fs=require('node:fs'),a=require('node:assert/strict');
const input=JSON.parse(fs.readFileSync(process.argv[2]));let summaries=[];
for(const c of input){const {source,caps}=c,total=caps.reduce((x,y)=>x+y,0);
 const scope={RS:{clamp:x=>Math.max(0,Math.min(1,x)),lerp:(x,y,t)=>x+(y-x)*t,define:()=>{}},NZ_STAT_TEST:true};
 vm.createContext(scope);vm.runInContext(source,scope,{timeout:1000});const pose=t=>scope.NZ_STAT_TEST.pose(t);
 let min=Infinity,max=0,pairs=0,prev=null,counts=[],states=[];
 for(let i=0;i<576;i++){let p=pose(i/60);a.equal(p.items.length,total);a.equal(new Set(p.items.map(x=>x.id)).size,total);
 a.ok(!prev||p.count>=prev.count);a.equal(p.count,p.items.filter(x=>x.landed).length);
 for(let g=0;g<4;g++){a.equal(p.groups[g].count,p.items.filter(x=>x.g===g&&x.landed).length);a.equal(p.items.filter(x=>x.g===g).length,caps[g]);}
 if(counts.at(-1)!==p.count)counts.push(p.count);
 let v=p.items.filter(x=>x.visible);for(let j=0;j<v.length;j++){let x=v[j];a.ok(x.x-23.5>=0&&x.x+23.5<=720&&x.y-23.5>=470&&x.y+23.5<=1100);
 for(let k=j+1;k<v.length;k++){let y=v[k],sep=Math.max(Math.abs(x.x-y.x),Math.abs(x.y-y.y));a.ok(sep>=47,`overlap ${caps} ${i}`);min=Math.min(min,sep);pairs++;}}
 if(prev)for(let j=0;j<total;j++){let x=p.items[j],y=prev.items[j];a.equal(x.id,y.id);if(x.visible&&y.visible)max=Math.max(max,Math.hypot(x.x-y.x,x.y-y.y));}
 states.push(JSON.stringify(p));prev=p;
 }
 a.equal(new Set(states).size,576);for(let i=575;i>=0;i--)a.equal(JSON.stringify(pose(i/60)),states[i]);a.ok(max<10);a.deepEqual(counts,Array.from({length:total+1},(_,i)=>i));a.deepEqual(Array.from(prev.groups,g=>g.count),caps);a.equal(prev.count,total);a.equal(prev.shiftX,1);a.equal(prev.shiftY,1);
 summaries.push({caps,total,states:576,unique:576,reverse_exact:true,pairs,min_axis:min,max_step:max,state_sha256:require("node:crypto").createHash("sha256").update("["+states.join(",")+"]").digest("hex")});
}console.log(JSON.stringify(summaries));