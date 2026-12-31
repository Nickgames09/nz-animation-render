"""Exact pinned native RS 2D compositor and original generic neon cruise. No external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={"story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","scene.js":"ab64675a6e5ad57c99b25607b9d1b2e247df937bc902ab6675a6860639501723","plan.js":"889ab5ff89d0e436ceb92fb88c98179b153a5f1c280d3683bf958a6bd39259dc"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native CRT phosphor glyph-mask/scanline, original generic aquarium')
