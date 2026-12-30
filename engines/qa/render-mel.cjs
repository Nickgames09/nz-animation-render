// Preview the existing NZ CSS timeline offline, without a HyperFrames service or CLI.
// node engines/qa/render-mel.cjs output.mp4 [previous-index.html]
const {chromium} = require('playwright');
const {spawn} = require('node:child_process');
const {readFileSync, existsSync, mkdtempSync, rmSync, copyFileSync, constants} = require('node:fs');
const {dirname, join, resolve} = require('node:path');
const {once} = require('node:events');

// Allow old frames with known glitches only for an explicit baseline.
async function render(out, baseline) {
  const src = baseline || join(__dirname, '../hyperframes/index.html');
  if (!out || !out.endsWith('.mp4') || existsSync(out)) throw Error('Informe um novo caminho .mp4');
  const html = readFileSync(src, 'utf8');
  const tmp = mkdtempSync(join(dirname(resolve(out)), '.nz-mel-'));
  const video = join(tmp, 'preview.mp4');
  let browser, encoder;
  try {
    browser = await chromium.launch({headless:true});
    const page = await browser.newPage({viewport:{width:1080,height:1920}, offline:true});
    await page.route('**/*', route => route.abort());
    if (!html.includes('<head>')) throw Error('HTML inesperado');
    await page.setContent(html.replace('<head>', '<head><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'">'));
    const frames = await page.evaluate(async () => {
      await document.fonts.ready;
      const stage = document.querySelector('[data-composition-id="nz-mel"]');
      if (!stage || stage.dataset.width !== '1080' || stage.dataset.height !== '1920' ||
          stage.dataset.duration !== '18' || stage.querySelectorAll(':scope > .scene').length !== 6)
        throw Error('Composição de mel inesperada');
      const animations = document.getAnimations();
      if (!animations.length) throw Error('Não há animações CSS');
      for (const a of animations) a.pause();
      await Promise.all(animations.map(a => a.ready));
      const scenes = Array.from(stage.querySelectorAll(':scope > .scene'));
      function inFrame(rect, frame) {
        if (!rect.width || rect.left < 60 || rect.right > 1020 ||
            rect.top < 0.14 * 1920 || rect.bottom > 0.8 * 1920)
          throw Error('Fora da área segura no quadro ' + frame);
      }
      window.seekNZ = ([frame, check]) => {
        for (const a of animations) a.currentTime = 1000 * frame / 30;
        if (!check) return;
        const index = Math.floor(frame / 90);
        const scene = scenes[index];
        if (scenes.some((s, i) => Number(getComputedStyle(s).opacity) !== Number(i === index)))
          throw Error('Corte inválido no quadro ' + frame);
        const heads = scene.querySelectorAll('.bee > circle[cy="132"]');
        if (heads.length !== [1, 1, 1, 2, 3, 3][index]) throw Error('Falta abelha na cena ' + (index+1));
        for (const head of heads) {
          const rect = head.getBoundingClientRect();
          if (rect.width < 70) throw Error('Abelha achatada no quadro ' + frame);
          inFrame(rect, frame);
        }
        const drop = scene.querySelector('.drop')?.getBoundingClientRect();
        for (const el of scene.querySelectorAll('.cap span, .follow, .bigfrac')) {
          if (Number(getComputedStyle(el).opacity) < 0.05) continue;
          const r = document.createRange();
          r.selectNodeContents(el);
          for (const rect of r.getClientRects()) {
            if (!rect.width) continue;
            inFrame(rect, frame);
            if (drop && el.matches('.bigfrac') && rect.bottom > drop.top)
              throw Error('Gota sobre a fração no quadro ' + frame);
          }
        }
      };
      return Number(stage.dataset.duration) * 30;
    });
    const cdp = await page.context().newCDPSession(page);
    encoder = spawn('ffmpeg', ['-nostdin','-v','error','-f','image2pipe','-framerate','30','-i','pipe:0',
      '-vf','scale=in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709',
      '-c:v','libx264','-crf','16','-preset','fast','-threads','4','-movflags','+faststart',video],
      {stdio:['pipe','ignore','inherit']});
    const exit = once(encoder,'close');
    exit.catch(() => {});
    let pipeError;
    encoder.stdin.on('error', e => {pipeError = e;});
    for (let i = 0; i < frames; i++) {
      await page.evaluate(t => window.seekNZ(t), [i, !baseline]);
      const {data} = await cdp.send('Page.captureScreenshot', {format:'jpeg', quality:97, optimizeForSpeed:true});
      if (pipeError || encoder.stdin.destroyed) throw pipeError || Error('FFmpeg encerrou durante a captura');
      if (!encoder.stdin.write(Buffer.from(data, 'base64'))) await once(encoder.stdin, 'drain');
    }
    encoder.stdin.end();
    const [code] = await exit;
    if (code !== 0 || pipeError) throw pipeError || Error('FFmpeg falhou: ' + code);
    copyFileSync(video, out, constants.COPYFILE_EXCL);
    console.log(out, frames, 'frames, 30 fps');
  } finally {
    if (encoder && encoder.exitCode === null) {
      encoder.stdin.destroy();
      encoder.kill("SIGKILL");
    }
    if (browser) await browser.close();
    rmSync(tmp, {recursive:true, force:true});
  }
}
render(...process.argv.slice(2)).catch(err => {console.error(err);process.exitCode=1;});
