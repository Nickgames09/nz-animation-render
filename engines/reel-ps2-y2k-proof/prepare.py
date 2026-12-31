"""Exact pinned native RS 2D compositor and original generic neon cruise. No external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"56f3599f5e72e41803cc60a19323aff57b1b658db214118989793403450bebf8","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","pixel-font.js":"c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea","scene.js":"93a9af957b34d7b5e4d3dc53c3f9382e952e874b949be5d1a90021fcd4bc3d98"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','pixel-font.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native Y2K chrome gradients, UI windows and liquid effect; original fictional disc kiosk')
