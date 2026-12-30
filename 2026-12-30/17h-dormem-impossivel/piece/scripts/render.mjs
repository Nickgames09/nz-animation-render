// Render do NZ 2026-12-30 17h dormem impossivel (original, no espirito do render_final.mjs da
// skill: bundle + selectComposition + renderMedia com o MESMO GL dos stills,
// em vez de depender dos defaults da CLI).
// Uso: node scripts/render.mjs <saida.mp4> [--range a-b] [--scale n] [--concurrency n]
// GL: REMOTION_GL (padrao "swangle" = software, p/ GitHub Actions sem GPU).
import fs from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";

const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const out = path.resolve(args[0] || "out/nz-2026-12-30-17h-bruto.mp4");
const range = opt("--range", null)?.split("-").map(Number) ?? null;
const scale = Number(opt("--scale", "1")); // 1 = 1080x1920 (teste, sem upscale 2K)
const concurrency = Number(opt("--concurrency", "2")); // swangle: CPU/memoria
const gl = process.env.REMOTION_GL || "swangle";

fs.mkdirSync(path.dirname(out), { recursive: true });
const tmp = process.env.REMOTION_TMP || path.resolve(".remotion-tmp");
fs.mkdirSync(tmp, { recursive: true });
process.env.TEMP = process.env.TMP = tmp;

const chromiumOptions = { gl, enableMultiProcessOnLinux: true };
console.log(`[render] gl=${gl} scale=${scale} concurrency=${concurrency} range=${range ?? "full"}`);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
const composition = await selectComposition({
  serveUrl, id: "NzDormemImpossivel", chromiumOptions, timeoutInMilliseconds: 300000,
});
console.log(`[render] ${composition.id} ${composition.width}x${composition.height} ` +
  `${composition.durationInFrames}f @${composition.fps}fps`);
let last = -1;
await renderMedia({
  composition, serveUrl, codec: "h264", crf: 16, scale,
  outputLocation: out, chromiumOptions, concurrency,
  timeoutInMilliseconds: 300000,
  ...(range ? { frameRange: range } : {}),
  onProgress: ({ progress, renderedFrames }) => {
    const p = Math.floor(progress * 20);
    if (p !== last) { last = p; console.log(`render ${Math.round(progress * 100)}% (${renderedFrames} frames)`); }
  },
});
console.log("[render] done:", out);
