import React from 'react';
import {Composition} from 'remotion';
import {NzJar} from './shots/NzJar';
export const Root: React.FC=()=> <Composition id="NzJar" component={NzJar} durationInFrames={270} fps={30} width={1080} height={1920}/>;
