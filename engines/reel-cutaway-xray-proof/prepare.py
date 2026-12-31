"""Local build from audited pinned Reel code and existing Three kit; no external media."""
import pathlib,hashlib,shutil
d=pathlib.Path(__file__).resolve().parent
checks={'story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71','r3-helpers.js':'2e4c44cce492f923a3289873bf4a2b23fc844cd11318054833c772b40d93f169','scene.js':'f9f1afb673b3659169ef77394141e11b964f61761f8547230c01497e6c191c80','plan.js':'c272149dcfc3ea08dfa472e0eccb6c7f52ec214152de3e13a0ce7e0ec7dc81f5'}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x, f
v=d/'vendor';v.mkdir(exist_ok=True)
for p in (d/'node_modules'/'three'/'build').glob('*.js'):shutil.copy2(p,v/p.name)
assert (v/'three.module.js').is_file()
prefix="import * as THREE from './vendor/three.module.js'; globalThis.THREE=THREE;\n"
(d/'render-scene.mjs').write_text(prefix+'\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','r3-helpers.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b verified; native cutaway lathe/labels/environment, original NZ schematic')
