import React from 'react';
import {Composition,registerRoot} from 'remotion';
import {BridgeShort,BRIDGE_FRAMES} from './videos/nz/Bridge';
const Root:React.FC=()=> <Composition id="NzCartoon" component={BridgeShort} durationInFrames={BRIDGE_FRAMES} fps={60} width={720} height={1280}/>;
registerRoot(Root);
