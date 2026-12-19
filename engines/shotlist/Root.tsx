// NZ: Root substituto (só no clone do CI) registrando apenas a composição do teste.
// O Root original do shotlist registra os 34 shots; aqui isolamos o NzMel 1080x1920/30fps/18s.
import React from 'react';
import {Composition} from 'remotion';
import {NzMel} from './shots/NzMel';
export const Root: React.FC = () => (
  <Composition id="NzMel" component={NzMel} durationInFrames={540} fps={30} width={1080} height={1920} />
);
