import React from "react";
import { Composition } from "remotion";
import { NzDormemImpossivel } from "./Scene";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./story";

export const Root: React.FC = () => (
  <Composition
    id="NzDormemImpossivel"
    component={NzDormemImpossivel}
    durationInFrames={DURATION_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
