// Captura determinística de frames (roda só no GitHub Actions).
// Sobe um servidor estático mínimo (módulos ES não carregam de file://),
// abre a página no Chromium headless do Playwright e, para cada frame,
// chama window.renderFrame(t) com t = frame / FPS e grava o PNG do canvas.
// Sem relógio, sem requestAnimationFrame: mesmo t => mesmo frame.
//
// Uso: node capture.mjs [outDir]   (padrão: frames/)
// Env: SMOKE_SECONDS=2 limita a captura (smoke test do workflow).

import { createServer } from "node:http";
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.argv[2] || join(root, "frames");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".css": "text/css",
  ".png": "image/png",
};

const server = createServer(async (req, res) => {
  try {
    const urlPath = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    const rel = normalize(urlPath === "/" ? "index.html" : urlPath.slice(1));
    if (rel.startsWith("..")) throw new Error("fora da raiz");
    const data = await readFile(join(root, rel));
    res.writeHead(200, { "content-type": MIME[extname(rel)] || "application/octet-stream" });
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end("not found");
  }
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const port = server.address().port;

const browser = await chromium.launch({
  args: ["--no-sandbox", "--disable-dev-shm-usage"],
});
try {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on("console", (msg) => console.log(`[browser] ${msg.type()}: ${msg.text()}`));
  page.on("pageerror", (err) => {
    console.error(`[browser] pageerror: ${err.message}`);
    process.exitCode = 1;
  });
  await page.goto(`http://127.0.0.1:${port}/index.html`);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 30000 });

  const { dur, fps } = await page.evaluate(() => ({ dur: window.DUR, fps: window.FPS }));
  const smoke = Number(process.env.SMOKE_SECONDS || 0);
  const seconds = smoke > 0 ? Math.min(smoke, dur) : dur;
  const total = Math.round(seconds * fps);
  console.log(`captura: ${seconds}s a ${fps}fps = ${total} frames -> ${outDir}`);

  await mkdir(outDir, { recursive: true });
  const started = Date.now();
  for (let frame = 0; frame < total; frame++) {
    const t = frame / fps;
    const dataUrl = await page.evaluate((time) => {
      window.renderFrame(time);
      return document.getElementById("scene").toDataURL("image/png");
    }, t);
    const png = Buffer.from(dataUrl.split(",", 2)[1], "base64");
    await writeFile(join(outDir, `f${String(frame).padStart(4, "0")}.png`), png);
    if (frame % 60 === 0 || frame === total - 1) {
      const elapsed = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`frame ${frame + 1}/${total} (${elapsed}s)`);
    }
  }
  const elapsed = ((Date.now() - started) / 1000).toFixed(1);
  console.log(`captura pronta: ${total} frames em ${elapsed}s`);
} finally {
  await browser.close();
  server.close();
}
