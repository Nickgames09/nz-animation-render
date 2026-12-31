// Use the exact audited native template and replace its stock SCENE, as its SKILL.md directs.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {DURATION} from './timeline.mjs';
const raw=fs.readFileSync('upstream/skills/ps2/template.html'),sha=createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
if(sha!=='0726fda0c7ed222a737016a1e86e35bcaccef6de')throw Error('Wrong pinned PS2 template');
const source=raw.toString('utf8'), marker='END OF THE STYLE KIT';
const at=source.indexOf(marker),nl=source.indexOf('\n',at);
if(at<0||nl<0)throw Error('Native Style Kit marker missing');
let kit=source.slice(0,nl+1);
const spec=JSON.parse(fs.readFileSync('horror.ps2.json','utf8'));
if(Math.abs(4.4+spec.hold-DURATION)>1e-8)throw Error('The spec duration differs');
kit=kit.replace('__DURATION__',String(DURATION)).replace('__SPEC__',JSON.stringify(spec).replace(/<\//g,'<\\/'))
.replace('./vendor/three/three.module.js','./node_modules/three/build/three.module.js')
.replace('./vendor/three/addons/','./node_modules/three/examples/jsm/')
.replace("url(fonts/Newsreader-500-normal.woff2) format('woff2')","local('Liberation Serif')")
.replace('fonts/archivo-black-400-normal.woff2','node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff2')
.replace('</style>','html,body{width:720px;height:1280px} #root{transform:scale(.6666666666667);transform-origin:0 0}\n</style>');
for(const marker of ['class Stage','function person','function car','function wetMat','function makeTitle','function drawRadar','END OF THE STYLE KIT'])if(!kit.includes(marker))throw Error('Missing native kit '+marker);
if(kit.includes('SCENE: grandma')||kit.includes('granPath')||kit.includes('fruit stall'))throw Error('Stock example must not be used');
const scene=fs.readFileSync('scene.mjs','utf8');
fs.writeFileSync('scene.html',kit+'\n'+scene+'\n</script>\n</div>\n</body></html>\n');
console.log('Audited native PS2 Style Kit plus original NZ scene; duration',DURATION,'blob',sha);

