import {compareRGBA,groundWhite} from './pixel-diff.mjs';
import assert from 'node:assert/strict';
const a=Buffer.alloc(4*4*4,64),b=Buffer.from(a);b[4*(1*4+2)+1]=65;
let d=compareRGBA(a,b,4,4,[1,1,3,3]);assert.equal(d.changed_pixels,1);assert.equal(d.max_channel_abs,1);assert.equal(d.roi_changed_pixels,1);assert.equal(d.exact,false);assert.notEqual(d.sha256_a,d.sha256_b);
assert.equal(compareRGBA(a,a,4,4,[0,0,4,4]).exact,true);
assert.equal(groundWhite(Buffer.alloc(4*4*4,255),4,4,[0,0,4,4]).white_pixels,16);
assert.equal(groundWhite(a,4,4,[0,0,4,4]).white_pixels,0);
console.log('PASS exact raw pixel regression and contact-white gate');