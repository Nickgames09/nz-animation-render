import React, {useEffect, useState} from 'react';
import {Composition,Freeze,registerRoot,useCurrentFrame,delayRender,continueRender,cancelRender} from 'remotion';
import {BridgeShort} from './videos/nz/Bridge';
import {cobbleHD} from './videos/nz/paint';
import {probe} from '../probe-map.mjs';
const Probe:React.FC=()=>{
 // Record the uncompressed pixels used by the native world, once per mounted page.
 const [handle] = useState(() => delayRender('Paving texture fingerprint'));
 useEffect(() => {
  let active=true;
  const readPaving = async () => {
   const cv = cobbleHD().image as HTMLCanvasElement;
   const canvas=cv.getContext('2d');
   if(!canvas || cv.width!==2048 || cv.height!==2048) throw Error('Missing original floor texture');
   const raw=canvas.getImageData(0,0,cv.width,cv.height).data;
   const hash=await crypto.subtle.digest('SHA-256',raw.buffer);
   if(!active) return;
   const sha256=Array.from(new Uint8Array(hash), x=>x.toString(16).padStart(2,'0')).join('');
   console.info('NZ_PAVING:' + JSON.stringify({sha256,width:cv.width,height:cv.height,
     readback:canvas.getContextAttributes().willReadFrequently}));
   continueRender(handle);
  };
  readPaving().catch(err=>{if(active)cancelRender(err);});
  return () => {active=false;};
 }, [handle]);
 const outer=useCurrentFrame(),row=probe[outer];
 if(!row)throw Error('Probe must restrict frameRange to 0..34');
 return <Freeze frame={row.target}><BridgeShort probeOuter={outer}/></Freeze>;
};
// Duration 540 keeps every mapped original frame in the native ThreeCanvas Sequence range.
// Only outer frames 0..34 are captured. This composition is not an episode.
const Root:React.FC=()=> <Composition id="NzCartoonSeekProbe" component={Probe} durationInFrames={540} fps={60} width={720} height={1280}/>;
registerRoot(Root);
