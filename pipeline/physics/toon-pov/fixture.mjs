// Stand-and-hold fixture: original generic character and token; no private episode, no audio.
import {mockCanvas,MockPath2D,matrix,mul,inverse,point} from './mock-canvas.mjs';
export const FPS=60,FRAME_COUNT=360,WIDTH=720,HEIGHT=1280;
const smooth=x=>{let u=Math.max(0,Math.min(1,x));return u*u*(3-2*u)};
export function cameraAt(t){const z=3.1+.25*smooth(t/6);return [z,0,0,z,360,900]};
const actorOptions=()=>({seed:'neutral-physics-fixture',x:0,y:0,scale:1,height:176,body:'average',outfit:'tee',colors:{shirt:'#447e7c',pants:'#354956'},pose:'hold-one',poseOpts:{dx:12,y:24,bend:0},idle:0,spring:false,turn:0});
function block(A,unsafeBendSwitch){A.pose('hold-one',1.2,1.2,{dx:18,y:18,bend:0});A.pose('hold-one',3.8,1.2,{dx:unsafeBendSwitch?10:18,y:unsafeBendSwitch?31:29,bend:unsafeBendSwitch?1:0})}
function token(A,observe){return A.hold(ctx=>{observe({screen:matrix(ctx.getTransform()),localBox:[-5,-3,5,3],anchor:[0,0]});ctx.fillStyle='#cf9855';ctx.fillRect(-5,-3,10,6)},{hand:'R',grip:'wrap',anchor:[0,0],rotate:false,at:-10,until:10,name:'generic-token'})}
function background(ctx){ctx.fillStyle='#818f87';ctx.fillRect(-120,0,240,2);ctx.fillStyle='#999';ctx.fillRect(65,-58,18,58)}
// Future real runtime entry, uses S.char/S.draw/S.cam only. No split armsDepth. Caller enables capture for actual draw,
// not native layoutAt probe draws. Browser/runtime integration itself still needs validation.
export function installRuntimeFixture(S,{captureActive=()=>false,observe=()=>{},observeProp=()=>{}}={}){
 S.draw(background,{depth:1});const A=S.char(actorOptions());block(A,false);const item=token(A,p=>{if(captureActive())observeProp(p)});
 S.cam.fn(t=>{const z=cameraAt(t)[0];return {x:0,y:-260/z,h:1280/z,rot:0}});S.subject(A);A.physicsObserver=x=>{if(captureActive())observe(x)};return {actor:A,item};
}
export function createFixture(makeChar,{unsafeBendSwitch=false}={}){
 const S={dur:6,tt:(v,d=0)=>typeof v==='number'?v:d},A=makeChar(S,actorOptions());block(A,unsafeBendSwitch);
 let propEvents=[],observations=[];token(A,p=>propEvents.push(p));
 return {actor:A,setObserver(on){A.physicsObserver=on?x=>observations.push(structuredClone(x)):undefined},draw(t){propEvents=[];observations=[];const ctx=mockCanvas(),cam=cameraAt(t);ctx.setTransform(...cam);const obstacle=[65,-58,83,0];background(ctx);const box=A.headBox(t);A.draw(ctx,t,'all');if(ctx.depth()!==0)throw Error('draw stack mismatch');
  const screenToWorld=inverse(cam),props=propEvents.map(p=>({...p,world:mul(screenToWorld,p.screen)}));return {t,camera:cam,observations,props,obstacle,groundY:0,headBox:[box.x0,box.y0,box.x1,box.y1],calls:ctx.counts,transforms:ctx.transforms};}};
}
