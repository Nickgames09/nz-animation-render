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
// Apply only the generic contact solver to the generated local HTML. Original scene/data remain untouched.
const rawScene=fs.readFileSync('scene.mjs'),sceneBlob=createHash('sha1').update(Buffer.from('blob '+rawScene.length+'\0')).update(rawScene).digest('hex');
if(sceneBlob!=='f1012bb28e50f391b9ddd1ccca4405015350ca7b')throw Error('Scene source pin differs; review solver wiring before rendering');
const sceneSource=rawScene.toString('utf8'),begin='function reachTip(s){',end='function boundsOf(o,relative=null){';
if(sceneSource.split(begin).length!==2||sceneSource.split(end).length!==2||sceneSource.indexOf(begin)>=sceneSource.indexOf(end))throw Error('Contact solver anchors differ');
const wiring=`
import { preparePanelContact } from './panel-contact-resolver-generic.mjs';
let contactResolver;
function reachTip(s){
 contactResolver ??= preparePanelContact({THREE,states:Array.from({length:pilot.FRAME_COUNT},(_,i)=>pilot.stateAtFrame(pilot.START+i)),resetPose:groundNico,arm:n.armR,elbow:n.elbowR,tipLength:TIP,upperLength:.68,desiredTarget:k=>panel.localToWorld(V(0,3.38,k.tipZ)),contactTarget:k=>panel.localToWorld(V(0,3.38,k.buttonFaceZ)),measureHousing:armHousingPenetration});
 return contactResolver.apply(s);
}
`;
let sceneCode=sceneSource.slice(0,sceneSource.indexOf(begin))+wiring+sceneSource.slice(sceneSource.indexOf(end));
const receiptAnchor='housingPenetration:armHousingPenetration(),pause:s.pause};';
if(sceneCode.split(receiptAnchor).length!==2)throw Error('Contact receipt anchor differs');
sceneCode=sceneCode.replace(receiptAnchor,'housingPenetration:armHousingPenetration(),pause:s.pause,panelContactPhysics:contactResolver.receipt};');
const timelineRaw=fs.readFileSync('timeline.mjs'),timelineBlob=createHash('sha1').update(Buffer.from('blob '+timelineRaw.length+'\0')).update(timelineRaw).digest('hex');
if(timelineBlob!=='61cab672825011e6ccd8e0eca2b947553cf93ac9')throw Error('Native timeline pin differs');
const headAnchor="const pilot=createTimeline(visual,'P01'),plan=visual.pilot.plan;";
if(sceneCode.split(headAnchor).length!==2)throw Error('Head anticipation anchor differs');
sceneCode=sceneCode.replace(headAnchor,"import { withHeadAnticipation } from './head-anticipation.mjs';\nconst pilot=withHeadAnticipation(createTimeline(visual,'P01')),plan=visual.pilot.plan;");


function onceScene(a,b){if(sceneCode.split(a).length!==2)throw Error('Review composition scene anchor differs');sceneCode=sceneCode.replace(a,b)}
onceScene("import { withHeadAnticipation } from './head-anticipation.mjs';","import { withHeadAnticipation } from './head-anticipation.mjs';\nimport { applyUpperBodyAnticipation,setReviewCamera,reviewComposition } from './body-anticipation.mjs';");
onceScene('return {leftFoot:l.min.y-floorY,rightFoot:r.min.y-floorY,drift:plantedAnchor?center.distanceTo(plantedAnchor):0,center};','applyUpperBodyAnticipation(n,s);\n return {leftFoot:l.min.y-floorY,rightFoot:r.min.y-floorY,drift:plantedAnchor?center.distanceTo(plantedAnchor):0,center};');
onceScene('const feet=groundNico(s),contact=reachTip(s),c=track(t,[[0,[4.75,5.76,14.25,-1.91,3.15,-4]],[5,[4.13,5.54,13.1,-1.94,3.05,-4]]]); // Widen and center actual geometry; retain gentle push-in.','const feet=groundNico(s),contact=reachTip(s);');
onceScene('camera.position.set(c[0],c[1],c[2]);camera.lookAt(c[3],c[4],c[5]);camera.updateMatrixWorld(true);scene.updateMatrixWorld(true);','setReviewCamera(camera);scene.updateMatrixWorld(true);');
onceScene('housingPenetration:armHousingPenetration(),pause:s.pause,panelContactPhysics:contactResolver.receipt};','housingPenetration:armHousingPenetration(),pause:s.pause,panelContactPhysics:contactResolver.receipt,reviewComposition:reviewComposition({THREE,rig:n,camera,door,button,screenBounds,state:s})};');
fs.writeFileSync('scene.html',kit+'\n'+sceneCode+'\n</script>\n</div>\n</body></html>\n');
