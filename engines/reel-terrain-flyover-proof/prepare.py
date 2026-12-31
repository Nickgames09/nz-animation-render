"""Prepare exact native RS 2D compositor and original procedural valley. No external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','scene.js':'9344da306ece3bc443416cdf3a2aa88e9d12f6b58b683771146f335480408ef9','plan.js':'72956dd394513a1d11f1f4a87afe9684a6ad0168a4575239515ffccf3fe3cf48'}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native layered ridge/sky/fog, original NZ perspective valley')
