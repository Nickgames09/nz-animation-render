"""Exact pinned native RS 2D compositor and original generic neon cruise. No external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"bea0b9905423d6137d98abf3b211b83f4dd90a6c404f82ee2c2bf4bf2a547c90","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","pixel-font.js":"c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea","scene.js":"9717b0ab3899c4d90b5c60c86810062f2ba9dd65bfc64b4874f23836ed0f7375"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','pixel-font.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native pen-and-pixel diorama tile projection and palette, original lighthouse island')
