const fs=require('fs'),vm=require('vm'),assert=require('assert');
const ids=['definir','medir','separar','mover','encaixar','concluir'];globalThis.NZ_AREA_TEST=true;globalThis.RS={story:{beats:ids.map(id=>({id}))},clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,define:d=>{}};
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));
const {pose,B,W,P}=NZ_AREA_TEST;function area(p){return Math.abs(p.reduce((s,a,i)=>{let b=p[(i+1)%p.length];return s+a[0]*b[1]-a[1]*b[0]},0)/2)}
function overlaps(a,b){for(const p of [a,b])for(let i=0;i<p.length;i++){let x=p[i][0]-p[(i+1)%p.length][0],y=p[i][1]-p[(i+1)%p.length][1];let axis=[y,-x],A=a.map(v=>axis[0]*v[0]+axis[1]*v[1]),B=b.map(v=>axis[0]*v[0]+axis[1]*v[1]);if(Math.max(...A)<=Math.min(...B)+1e-6||Math.max(...B)<=Math.min(...A)+1e-6)return false;}return true;}
assert.equal(area(P),370*260);assert.equal(area(B)+area(W),area(P));let prev=pose(0);
for(let i=0;i<576;i++){let t=i/60,p=pose(t);assert(Math.abs(area(p.p)-area(W))<1e-6);assert(!overlaps(p.p,B),'interior collision at '+t);assert(p.p.every(([x,y])=>x>=104&&x<=616&&y>=401&&y<=933));assert(Math.hypot(p.x-prev.x,p.y-prev.y)<8);prev=p;}
assert.equal(prev.x,370);assert.equal(prev.y,0);assert.equal(Math.max(...prev.p.map(v=>v[0])),615);console.log(JSON.stringify({areaSamples:576,area:area(P),wedge:area(W),collision:0,endpoint:true}));
