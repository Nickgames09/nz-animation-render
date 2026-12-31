"""Exact pinned native RS 2D compositor and original generic neon cruise. No external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"4713dcded24f0d180c9dd7feb885b3c21d88832334654522951eefcfd27d6be3","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","scene.js":"6750fbdab80555cd04092cae7c9fa9cacab0fd723927e0bb35ab69c059a3dcd1"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native retro collage print paper tape and stamp, original paper bicycle')
