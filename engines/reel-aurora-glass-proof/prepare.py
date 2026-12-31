"""Exact pinned native RS 2D compositor and original generic neon cruise. No external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"49a2927cc5a7b49cc069775ceaac1e0626c36e14b6fbe4920e51d900681a5207","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","scene.js":"900980926e77c7f284b8d0f7533fa49bd31ebb69f4f6afc103520934c73e16d4"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native aurora field and frosted glass, original fictional conserved color transfer')
