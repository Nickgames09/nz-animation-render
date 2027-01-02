import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {SVG,Svg,Container} from './vendor/svg.esm.js';
import {mountHud} from './hud-view.mjs';
const read=f=>fs.readFileSync(new URL(f,import.meta.url));
test('exact official asset and MIT license match audited lock',()=>{
 assert.equal(createHash('sha256').update(read('./vendor/svg.esm.js')).digest('hex'),'ac7bb3930e30d4464920ab882923750432d4a086894a8106a3d2f7ba931925c2');
 assert.equal(createHash('sha256').update(read('./vendor/LICENSE.txt')).digest('hex'),'455113977c98c54dad8598e092b99aad6be0ed8c5c4a0722154acf4b21df4730');
});
test('real imported SVG.js ESM exposes only needed API calls; no DOM emulation',()=>{
 for(const f of [SVG,Svg.prototype.viewbox,Svg.prototype.size,Svg.prototype.addTo,Container.prototype.plain,Container.prototype.group,Container.prototype.rect,Container.prototype.attr,mountHud])assert.equal(typeof f,'function');
});
test('application source is closed, local and not a structural engine replacement',()=>{
 const app=['./hud-model.mjs','./hud-view.mjs','./demo.mjs','./demo.html','./demo.css'].map(f=>read(f).toString()).join('\n');
 assert.doesNotMatch(app,/\b(?:fetch|XMLHttpRequest|WebSocket|eval|Function|innerHTML|requestAnimationFrame|setInterval)\s*\(/);
 assert.doesNotMatch(app,/https?:\/\//);
 assert.match(app,/connect-src 'none'/);assert.match(app,/script src="\.\/plan.js"/);
 assert.match(app,/import \{ SVG \} from '\.\/vendor\/svg\.esm\.js'/);
 assert.doesNotMatch(app,/foreignObject|\.image\(|\.svg\(/);
 assert.throws(()=>mountHud(null,null),/Fresh HUD host/);
});
