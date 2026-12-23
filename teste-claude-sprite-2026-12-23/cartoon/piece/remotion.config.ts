import { Config } from "@remotion/cli/config";

// Render de teste 1080x1920 (sem o upscale 2K da skill: swangle sem GPU).
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// GL: scripts/render.mjs usa chromiumOptions.gl = REMOTION_GL (padrao swangle);
// na CLI seria: npx remotion render src/index.ts NzCartoonGelo out.mp4 --gl=swangle
