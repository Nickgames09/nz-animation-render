import { Config } from "@remotion/cli/config";

// 1080x1920 nativo (sem upscale: swangle sem GPU no Actions).
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// GL: scripts/render.mjs usa chromiumOptions.gl = REMOTION_GL (padrao swangle).
