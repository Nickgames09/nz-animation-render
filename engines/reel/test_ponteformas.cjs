const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const ids=['aproximar','erguer','cruzar','atravessar','chegar','sinal'];
globalThis.NZ_BAUHAUS_TEST=true;
globalThis.RS={story:{beats:ids.map(id=>({id}))},define:d=>{}};
vm.runInThisContext(fs.readFileSync(process.argv[2],'utf8'));
const {pose,R,ground,edges,view}=NZ_BAUHAUS_TEST;
let prev=pose(0),roll=0,bridge=0,flag=0,contacts=0;
assert.ok(pose(6.4).x-R>=edges[1],'arrival caption before the whole disc crosses');
assert.ok(pose(7).flag>0 && pose(8).flag>pose(7).flag);
assert.ok(pose(3.2+1/60).x-3<.002,'abrupt start');
assert.ok(view && view.pole*60+4<=684,'pole too close to edge');
for(let i=0;i<576;i++){
 const q=pose(i/60);
 assert.ok(q.x>=2&&q.x<=10&&q.bridgeY>=12&&q.bridgeY<=15&&q.flag>=0&&q.flag<=1);
 assert.equal(q.y+R,ground);
 if(q.x+R>edges[0]&&q.x-R<edges[1])assert.ok(Math.abs(q.bridgeY-ground)<1e-8);
 assert.ok(q.x+R<view.pole && (q.x-R)*60-2>=36 && (q.x+R)*60+2<=684);
 assert.ok(view.flagBottom<ground-2*R);
 if(q.flag>0)assert.ok(q.x-R>=edges[1]);
 contacts++;
 if(i){
  const d=q.x-prev.x;
  assert.ok(d>=-1e-9&&Math.abs(d-(q.rotation-prev.rotation)*R)<1e-9);
  if(d>1e-8)roll++;
  if(q.bridgeY<prev.bridgeY)bridge++;
  if(q.flag>prev.flag)flag++;
  assert.ok(d>1e-9||q.bridgeY!==prev.bridgeY||q.flag!==prev.flag);
 }
 prev=q;
}
assert.ok(prev.x===10&&prev.bridgeY===12&&prev.flag>.999);
console.log(JSON.stringify({bauhausSamples:576,contacts,roll,bridge,flag,final:true}));
