import {createRequire} from 'node:module';
import {writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {once} from 'node:events';
import {frame} from './nz-duo-view.mjs';
const {loadImage,createCanvas}=createRequire(import.meta.url)('@napi-rs/canvas');
const dir=process.argv[2], A={};
for (const id of ['head','upper','forearm','hand','pelvis','boot','sword','torso','background'])
 A[id]=await loadImage(join(dir,id==='background'?'background.svg':'assets/'+id+'.png'));
const canvas=createCanvas(1080,1920),c=canvas.getContext('2d');
function shot(t){frame(c,A,t);return canvas.toBuffer('image/jpeg',96)}
if(process.argv.includes('--amostra')) [1.3,3.5,4.85,6.6].forEach((t,i)=>writeFileSync(join(dir,i+'.jpg'),shot(t)));
else for(let i=0;i<240;i++)if(!process.stdout.write(shot(i/30)))await once(process.stdout,'drain');
