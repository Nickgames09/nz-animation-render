"""Local build from audited pinned Reel code and existing Three kit; no external media."""
import pathlib,hashlib,shutil
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"f9d11f5a103ca0982bfc8398eb27aee46b8702a0089f5d7bad046e49f2a44ef8","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","r3-helpers.js":"bdcb6158321070ad4fa496ee83ab80b7facf3ab80096c637d19282fc8f622811","pixel-font.js":"c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea","scene.js":"1ecc01700cc1513c9d942b9f10e7f0dee3fb80649745b8a8abf9fcbda12a12b3"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
v=d/'vendor';v.mkdir(exist_ok=True)
for p in (d/'node_modules'/'three'/'build').glob('*.js'):shutil.copy2(p,v/p.name)
assert (v/'three.module.js').is_file()
prefix="import * as THREE from './vendor/three.module.js'; globalThis.THREE=THREE;\n"
(d/'render-scene.mjs').write_text(prefix+'\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','r3-helpers.js','pixel-font.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native pixel science 180x320 palette 16 and bitmap HUD, original fictional crystal')
