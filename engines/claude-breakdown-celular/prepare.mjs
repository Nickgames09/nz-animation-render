// Preserve the audited original breakdown model/materials; replace only explicit framework adapter, labels, timing, generic texture text.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {DURATION,FPS} from './timeline.mjs';
const raw=fs.readFileSync('upstream/skills/breakdown/template.html'),sha=createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
if(sha!=='0b181a7f03ef399ffcd9c4dbbed7d34221dbd93d')throw Error('Wrong pinned breakdown template');
let s=raw.toString('utf8');const marker='// ------------------------------------------------------------ time';
const ix=s.indexOf(marker);if(ix<0)throw Error('Timing marker missing');s=s.slice(0,ix);
const spec=JSON.parse(fs.readFileSync('celular.breakdown.json','utf8'));if(Math.abs(4.2+spec.hold-DURATION)>1e-9)throw Error('Duration mismatch');
s=s.replace('__DURATION__',String(DURATION)).replace('data-fps="30"',`data-fps="${FPS}"`).replace('__SPEC__',JSON.stringify(spec).replace(/<\//g,'<\\/'))
.replace('./vendor/three/three.module.js','./node_modules/three/build/three.module.js')
.replace('./vendor/three/addons/','./node_modules/three/examples/jsm/')
.replace('fonts/inter-500-normal.woff2','node_modules/@fontsource/montserrat/files/montserrat-latin-500-normal.woff2')
.replace('fonts/inter-600-normal.woff2','node_modules/@fontsource/montserrat/files/montserrat-latin-600-normal.woff2')
.replace('fonts/inter-700-normal.woff2','node_modules/@fontsource/montserrat/files/montserrat-latin-700-normal.woff2')
.replace("url(fonts/jetbrains-mono-latin-500-normal.woff2) format('woff2')","local('Liberation Mono')")
.replace("antialias: true, alpha: true","antialias: true, alpha: true, preserveDrawingBuffer:true")
.replace('renderer.setSize(W, H, false)','renderer.setSize(720, 1280, false)')
.replace("x.fillText('Li-ion', 60, 120)","x.fillText('BATERIA', 60, 120)")
.replace("x.fillText('3,582 mAh', 60, 172); x.fillText('13.9 Wh  3.88 V', 60, 214)","x.fillText('ENERGIA', 60, 172); x.fillText('ESQUEMA', 60, 214)")
.replace('const LX = 690','const LX = 685')
.replace('</style>','html,body{width:720px;height:1280px} #root{transform:scale(.6666666666667);transform-origin:0 0} .lb .t{font-size:34px} .lb .s{font-size:23px;color:#b3bdbe} .lb .n{font-size:25px}\n</style>');
for(const token of ['function slab','const back = part','const inner = part','const frame = part','const disp = part','const glass = part','function faceUV','const ANCHORS'])if(!s.includes(token))throw Error('Native geometry missing '+token);
if(/3,582|13\.9 Wh|3\.88 V/.test(s))throw Error('Fake device specs must not remain in graphics');
fs.writeFileSync('scene.html',s+'\n'+fs.readFileSync('timing.mjs','utf8')+'\n</script>\n</div>\n</body></html>\n');
