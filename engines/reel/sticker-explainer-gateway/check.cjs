const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),crypto=require('node:crypto');
const b=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),c={RS:{story:b,clamp:x=>Math.max(0,Math.min(1,x)),lerp:(a,b,t)=>a+(b-a)*t,define:d=>{}},NZ_STICKER_TEST:true};c.globalThis=c;vm.createContext(c);vm.runInContext(fs.readFileSync(process.argv[2],'utf8'),c);const pose=c.nzStickerState,j=JSON.stringify;
const half=[[90,77],[68,91],[84,80]],states=Array.from({length:576},(_,i)=>pose(i/60));let prev=states[0],pairs=0,moving=0,max=0,stored=[],closure=0;
for(let i=0;i<576;i++){const p=states[i];assert(p.bagY>=725&&p.bagY<=804&&p.settle>=0&&p.settle<=1&&p.lift>=0&&p.lift<=1);let step=Math.abs(p.bagY-prev.bagY)+Math.abs(p.settle-prev.settle)+Math.abs(p.lift-prev.lift);
 for(let k=0;k<3;k++){const v=p.items[k],old=prev.items[k],d=Math.hypot(v.x-old.x,v.y-old.y);assert(v.x>=120&&v.x<=600&&v.y>=475&&v.y<=697&&v.alpha<=old.alpha+1e-6&&d<=11);max=Math.max(max,d);step+=d+Math.abs(v.alpha-old.alpha)+Math.abs(v.scale-old.scale);if(old.alpha>0&&!v.alpha){assert(Math.abs(v.x-360)<1e-8&&v.y>=650);stored.push(k);}
 for(let h=k+1;h<3;h++){const w=p.items[h];if(v.alpha>.1&&w.alpha>.1){assert(Math.abs(v.x-w.x)>half[k][0]*v.scale+half[h][0]*w.scale||Math.abs(v.y-w.y)>half[k][1]*v.scale+half[h][1]*w.scale);pairs++;}}}
 if(step>1e-9)moving++;if(p.settle>0){assert(p.items.every(v=>v.alpha===0));closure++}prev=p;}
assert.equal(j(stored),j(b.sticker.order));assert(prev.items.every(v=>v.alpha===0)&&prev.settle===1&&prev.lift>.99&&moving>=300);
for(let i=575;i>=0;i--)assert.equal(j(states[i]),j(pose(i/60)));
assert.equal(new Set(states.map(j)).size,576);// Closing hands transition into lifting without a dead beat; retain movement through final frame.
const liftBridge=Array.from({length:31},(_,k)=>460+k),liftTail=Array.from({length:16},(_,k)=>560+k);
for(const i of liftBridge.concat(liftTail))assert.ok(Math.abs(states[i].bagY-states[i-1].bagY)>.1,'Bag movement stalls at frame '+i);
const minBagBridge=Math.min(...liftBridge.map(i=>Math.abs(states[i].bagY-states[i-1].bagY))),minBagTail=Math.min(...liftTail.map(i=>Math.abs(states[i].bagY-states[i-1].bagY)));
// The measured V2 export freeze was 0.966667–1.6 s (frames 58–96).
const opening=Array.from({length:39},(_,k)=>58+k);
const minBagOpening=Math.min(...opening.map(i=>states[i].bagY-states[i-1].bagY));
const bagOpeningTravel=states[96].bagY-states[58].bagY;
assert.ok(minBagOpening>.5&&bagOpeningTravel>50,'Opening bag idle in measured freeze window');
assert.ok(states[105].bagY===804,'Bag must settle before first prop insertion');
for(let i=0;i<105;i++)for(let k=0;k<3;k++)assert.ok(states[i].bagY-155>states[i].items[k].y+half[k][1]*states[i].items[k].scale,'Bag overlaps a waiting prop '+i);
const hash=crypto.createHash('sha256').update(states.map(j).join('\n')).digest('hex');
console.log(j({frames:576,reverse:576,intersections:0,pair_checks:pairs,moving,max_step:max,stored:stored.length,stored_order:stored,closure_frames:closure,min_bag_bridge:minBagBridge,min_bag_tail:minBagTail,min_bag_opening:minBagOpening,bag_opening_travel:bagOpeningTravel,state_sha256:hash,seek_states:Array.from({length:10},(_,i)=>Math.round(575*i/9)).map(f=>({f,state:states[f]}))}));
