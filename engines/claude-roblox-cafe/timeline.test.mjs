import test from 'node:test';import assert from 'node:assert/strict';
import {FRAME_COUNT,FPS,stateAt} from './timeline.mjs';
test('two cup paths do not overlap; moves are continuous, wrong reaction and resolution are distinct',()=>{
 let last;for(let f=0;f<FRAME_COUNT;f++){let s=stateAt(f/FPS);assert(Math.hypot(s.A[0]-s.B[0],s.A[1]-s.B[1],s.A[2]-s.B[2])>.66,JSON.stringify(s));
 for(let k of ['n','m'])assert(s[k].weight>=0&&s[k].weight<=1.001);
 if(last)for(let k of ['A','B'])assert(Math.hypot(...s[k].map((x,i)=>x-last[k][i]))<.19);
 last=s;}
 assert(stateAt(4).wrong);assert(!stateAt(11).wrong&&stateAt(11).resolved);
 assert(Math.hypot(...stateAt(8.1).A.map((x,i)=>x-stateAt(8.2).A[i]))<1e-8);assert(Math.hypot(...stateAt(8.1).B.map((x,i)=>x-stateAt(8.2).B[i]))<1e-8);
});
