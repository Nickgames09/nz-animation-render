"""Local build from audited pinned Reel clay code and existing Three kit; no external media."""
import pathlib,hashlib,shutil
d=pathlib.Path(__file__).resolve().parent
checks={'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','r3-helpers.js':'27f680aab9531fe23d3314b2716c8fe4de8c84960251315e997489bf732f3945','scene.js':'9f788075f896b4d82b60ace94e54f1de343c45a84039a3544b0b785c57b02fb3','plan.js':'3fc4b48714deac883da83d87981a03cdbae490823d01a5e89a9389837e767704'}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
v=d/'vendor';v.mkdir(exist_ok=True)
for p in (d/'node_modules'/'three'/'build').glob('*.js'):shutil.copy2(p,v/p.name)
assert (v/'three.module.js').is_file()
prefix="import * as THREE from './vendor/three.module.js'; globalThis.THREE=THREE;\n"
(d/'render-scene.mjs').write_text(prefix+'\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','r3-helpers.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; original clay print/deformation helpers and RS compositor, original NZ miniature')
