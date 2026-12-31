// Native cafe preparation path: preserve exact audited STYLE KIT; replace only SCENE.
import fs from 'node:fs';import {createHash} from 'node:crypto';import {createTimeline,validateVisual} from './timeline.mjs';
const d=validateVisual(JSON.parse(fs.readFileSync('visual-plan.json','utf8'))),tl=createTimeline(d,'P01');
const canonical=x=>Array.isArray(x)?'['+x.map(canonical).join(',')+']':x&&typeof x==='object'?'{'+Object.keys(x).sort().map(k=>JSON.stringify(k)+':'+canonical(x[k])).join(',')+'}':JSON.stringify(x);
if(createHash('sha256').update(canonical(d.pilot.plan)).digest('hex')!==d.source.plan_sha256)throw Error('visual P01 data modified');
fs.writeFileSync('visual-data.mjs','export default '+JSON.stringify(d)+';\n');
const raw=fs.readFileSync('upstream-template.html'),sha=createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
if(sha!=='b2cc58b0ddff32bf39087e473e6dd9e41be960e4')throw Error('Wrong audited upstream template');
let source=raw.toString('utf8'),markerStart=source.indexOf('// #  SCENE   ');if(markerStart<0)throw Error('Native STYLE KIT marker missing');
let kit=source.slice(0,source.lastIndexOf('// ####',markerStart));
kit=kit.replace('__DURATION__',String(tl.DURATION)).replace('__SPEC__','{}')
.replace('./vendor/three/three.module.js','./node_modules/three/build/three.module.js')
.replace('./vendor/three/addons/','./node_modules/three/examples/jsm/')
.replace('fonts/montserrat-latin-800-normal.woff2','node_modules/@fontsource/montserrat/files/montserrat-latin-800-normal.woff2')
.replace('const W = 1080, H = 1920','const W = 720, H = 1280')
.replace('sunL.shadow.mapSize.set(3072, 3072)','sunL.shadow.mapSize.set(1536, 1536)')
.replace('samples: 4','samples: 2')
.replace('</style>','html,body{width:720px;height:1280px} #root{transform:scale(.6666666666667);transform-origin:0 0}\n</style>');
if(!kit.includes('makeKid')||!kit.includes('POSES')||!kit.includes('hopPath')||kit.includes('The floor is lava'))throw Error('Incomplete or copied example');
fs.writeFileSync('scene.html',kit+'\n'+fs.readFileSync('scene.mjs','utf8')+'\n</script>\n</div>\n</body></html>\n');
