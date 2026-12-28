import React from "react";
import { Composition } from "remotion";
import { NzSemPiscar } from "./Scene";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./story";

export const Root: React.FC = () => (
  <Composition
    id="NzSemPiscar"
    component={NzSemPiscar}
    durationInFrames={DURATION_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
