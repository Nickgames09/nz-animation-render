import React from "react";
import { Composition } from "remotion";
import { NzCartoonGelo } from "./Scene";
import { DURATION_FRAMES, FPS, HEIGHT, WIDTH } from "./story";

export const Root: React.FC = () => (
  <Composition
    id="NzCartoonGelo"
    component={NzCartoonGelo}
    durationInFrames={DURATION_FRAMES}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
  />
);
