import {test} from 'node:test';import assert from 'node:assert/strict';import {checkPropsFrame} from '../props-gate.mjs';
const good={frames:240,minSeparation:.84,maxCover:.47,maxFoot:1e-7,deskSupport:0,globeSupport:1e-8,screen:[-.2,-.2,.2,.12],targetScreen:[-.08,-.03,.12,.13]};
const frame={minSeparation:.85,cover:.4,deskSupport:0,globeSupport:1e-8,screen:[-.2,-.2,.2,.12],targetScreen:[-.08,-.03,.12,.13]};
const check=(f=frame,g=good)=>checkPropsFrame({props:g,propsFrame:f},240);
test('accept exact gate',()=>assert.doesNotThrow(()=>check()));
for(const [name,field,value] of [['hit','minSeparation',.01],['overlap','cover',.51],['badfloat','cover',NaN],['desk','deskSupport',.12],['globe','globeSupport',.12],['crop','screen',[-1,-.2,.2,.12]],['targetcrop','targetScreen',[0,-1,.2,.12]],['invalid area','targetScreen',[1,1,0,0]]])test(name,()=>assert.throws(()=>check({...frame,[field]:value})));
test('summary frame mismatch',()=>assert.throws(()=>check(frame,{...good,frames:239})));
test('missing frame evidence',()=>assert.throws(()=>checkPropsFrame({props:good},240)));
