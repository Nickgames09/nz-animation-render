// Assemble only the pinned native /roblox STYLE KIT, replacing the sample story.
import fs from 'node:fs';import {createHash} from 'node:crypto';
import {DURATION} from './timeline.mjs';
const raw=fs.readFileSync('upstream-template.html'),sha=createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
if(sha!=='b2cc58b0ddff32bf39087e473e6dd9e41be960e4')throw Error('Wrong audited upstream template');
const marker='// #  SCENE   ';
let source=raw.toString('utf8');
const markerStart=source.indexOf(marker);
if(markerStart<0)throw Error('Native STYLE KIT marker missing');
const start=source.lastIndexOf('// ####',markerStart);
let kit=source.slice(0,start);
// Render adapter only: use the already locked dependencies and native design at mobile resolution.
// Retain all geometry, lights, pose, shadow, face and caption logic.
kit=kit.replace('__DURATION__',String(DURATION)).replace('__SPEC__','{}')
.replace('./vendor/three/three.module.js','./node_modules/three/build/three.module.js')
.replace('./vendor/three/addons/','./node_modules/three/examples/jsm/')
.replace('fonts/montserrat-latin-800-normal.woff2','node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff2')
.replace('const W = 1080, H = 1920','const W = 720, H = 1280')
.replace('sunL.shadow.mapSize.set(3072, 3072)','sunL.shadow.mapSize.set(1536, 1536)')
.replace('samples: 4','samples: 2')
.replace('</style>','html,body{width:720px;height:1280px} #root{transform:scale(.6666666666667);transform-origin:0 0}\n</style>');
if(!kit.includes('makeKid')||!kit.includes('POSES')||!kit.includes('hopPath')||kit.includes('The floor is lava'))throw Error('Incomplete or copied example');
const scene=fs.readFileSync('scene.mjs','utf8');
fs.writeFileSync('scene.html',kit+'\n'+scene+'\n</script>\n</div>\n</body></html>\n');
