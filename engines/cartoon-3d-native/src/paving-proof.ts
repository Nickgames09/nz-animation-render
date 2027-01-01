import {useEffect, useState} from 'react';
import {delayRender, continueRender, cancelRender} from 'remotion';
import {cobbleHD} from './videos/nz/paint';

export function usePavingProof() {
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
}
