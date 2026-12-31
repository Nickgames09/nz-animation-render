"""Local build from audited pinned Reel code and existing Three kit; no external media."""
import pathlib,hashlib,shutil
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"823f00516e0a6f5ece369ce2a87b8ca48ef046e5e93082bec93c0bf1af41c714","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","r3-helpers.js":"bdcb6158321070ad4fa496ee83ab80b7facf3ab80096c637d19282fc8f622811","scene.js":"fbe161be72ddd6d1419f14d94dc723a1ea2f8b4b761d47c579eb6497ab8c9b08"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
v=d/'vendor';v.mkdir(exist_ok=True)
for p in (d/'node_modules'/'three'/'build').glob('*.js'):shutil.copy2(p,v/p.name)
assert (v/'three.module.js').is_file()
prefix="import * as THREE from './vendor/three.module.js'; globalThis.THREE=THREE;\n"
(d/'render-scene.mjs').write_text(prefix+'\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','r3-helpers.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native anchored data 3D chart and projected tags, original illustrative garden stage values')
