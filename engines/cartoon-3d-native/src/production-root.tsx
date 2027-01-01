import React from 'react';
import {Composition,Freeze,registerRoot,useCurrentFrame} from 'remotion';
import {BridgeShort} from './videos/nz/Bridge';
import {production,needsGpu} from '../production-map.mjs';
import {usePavingProof} from './paving-proof';
const Serial:React.FC=()=>{
 usePavingProof();
 const outer=useCurrentFrame(),row=production[outer];
 if(!row)throw Error('Serial production map index invalid');
 return <Freeze frame={row.target}><BridgeShort probeOuter={outer} probeGPU={needsGpu(row)}/></Freeze>;
};
// Outer timeline is an instrumented seek + original pose sequence; only original 540 targets are encoded.
const Root:React.FC=()=> <Composition id="NzCartoonSerialCandidate" component={Serial} durationInFrames={production.length} fps={60} width={720} height={1280}/>;
registerRoot(Root);
