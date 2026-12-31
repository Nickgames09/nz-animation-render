// Keep the audited native horizon STYLE KIT. Change only story and physical pixel scale.
import fs from 'node:fs';import {createHash} from 'node:crypto';
const raw=fs.readFileSync('upstream-template.html'),sha=createHash('sha1').update(Buffer.from('blob '+raw.length+'\0')).update(raw).digest('hex');
if(sha!=='29717993c8ba765cebaaf074fbe41442e3c04dc4')throw Error('Wrong audited upstream template');
const spec=JSON.parse(fs.readFileSync('spec.json','utf8'));
const text=raw.toString('utf8'),mark=text.indexOf('   SCENE: this story only.'),start=text.lastIndexOf('/*',mark);
if(mark<0||start<0)throw Error('native SCENE marker missing');
let k=text.slice(0,start);
function replaceOne(a,b,count=1){
 const hits=k.split(a).length-1;if(hits!==count)throw Error('physical scale adapter mismatch '+a+' '+hits);
 k=k.split(a).join(b);
}
replaceOne('__DURATION__',String(spec.duration));replaceOne('__SPEC__',JSON.stringify(spec));
replaceOne("@font-face{font-family:'Newsreader';font-weight:500;src:url(fonts/Newsreader-500-normal.woff2) format('woff2')}","");
replaceOne("'Newsreader',serif","'DejaVu Serif',serif");
replaceOne('</style>','html,body{width:720px;height:1280px} #root{transform:scale(.6666666666667);transform-origin:0 0}\n</style>');
replaceOne('<canvas id="c" width="1080" height="1920"></canvas>','<canvas id="c" width="720" height="1280"></canvas>');
replaceOne('const W = 1080, H = 1920;','const W = 1080, H = 1920, PW=720, PH=1280;');
replaceOne('to ? to.w : W, to ? to.h : H','to ? to.w : PW, to ? to.h : PH');
replaceOne('b.still = target(W, H,','b.still = target(PW, PH,');
replaceOne('const frameT = target(W, H);','const frameT = target(PW, PH);');
replaceOne('Math.max(2, W >> i), Math.max(2, H >> i)','Math.max(2, PW >> i), Math.max(2, PH >> i)');
replaceOne('vec2(gl_FragCoord.x, RES.y - gl_FragCoord.y)','vec2(gl_FragCoord.x*1.5, RES.y - gl_FragCoord.y*1.5)',3);
replaceOne('texture(uStill, gl_FragCoord.xy / RES)','texture(uStill, gl_FragCoord.xy * 1.5 / RES)');
replaceOne('vec2 u = gl_FragCoord.xy / RES, p = 1. / RES;','vec2 u = gl_FragCoord.xy * 1.5 / RES, p = vec2(1.5) / RES;');
if(!k.includes('const HZ')||!k.includes('function shoot')||!k.includes('WORLDS.orbit')||k.includes('Keep going'))throw Error('wrong native kit boundary');
fs.writeFileSync('scene.html',k+'\n'+fs.readFileSync('scene.js','utf8')+'\n</script>\n</div>\n</body></html>\n');

 // Diagnostic control: same pinned STYLE KIT and same NZ SCENE, original 1080 shader pixel grid.
 let n=text.slice(0,start);
 n=n.replace('__DURATION__',String(spec.duration)).replace('__SPEC__',JSON.stringify(spec))
 .replace("@font-face{font-family:'Newsreader';font-weight:500;src:url(fonts/Newsreader-500-normal.woff2) format('woff2')}","")
 .replace("'Newsreader',serif","'DejaVu Serif',serif")
 .replace('</style>','html,body{width:720px;height:1280px} #root{transform:scale(.6666666666667);transform-origin:0 0}\n</style>');
 fs.writeFileSync('scene-native.html',n+'\n'+fs.readFileSync('scene.js','utf8')+'\n</script>\n</div>\n</body></html>\n');
