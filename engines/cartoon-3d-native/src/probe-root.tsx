import React from 'react';
import {Composition,Freeze,registerRoot,useCurrentFrame} from 'remotion';
import {BridgeShort} from './videos/nz/Bridge';
import {usePavingProof} from './paving-proof';
import {probe} from '../probe-map.mjs';
const Probe:React.FC=()=>{
 usePavingProof();
 const outer=useCurrentFrame(),row=probe[outer];
 if(!row)throw Error('Probe must restrict frameRange to 0..34');
 return <Freeze frame={row.target}><BridgeShort probeOuter={outer}/></Freeze>;
};
// Duration 540 keeps every mapped original frame in the native ThreeCanvas Sequence range.
// Only outer frames 0..34 are captured. This composition is not an episode.
const Root:React.FC=()=> <Composition id="NzCartoonSeekProbe" component={Probe} durationInFrames={540} fps={60} width={720} height={1280}/>;
registerRoot(Root);
