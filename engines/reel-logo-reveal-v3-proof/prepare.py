"""Pinned native Reel Canvas kit (MIT) and generic synthetic geometric fixture; no external media."""
import pathlib,hashlib
d=pathlib.Path(__file__).resolve().parent
checks={"plan.js":"1b73924dfc6da12dc6dd30df4ad182acd59612d45243e78f8835952fd07dedf1","scene.js":"0ce03dfe6428fca97ab850bff25d02e237ac2cb5a3f7eefad6ab8d4b20629f5f","story-kit.js":"c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71","LICENSE":"a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79"}
for f,x in checks.items():assert hashlib.sha256((d/f).read_bytes()).hexdigest()==x,f
(d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
(d/'index.html').write_text('<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>',encoding='utf8')
print('Reel pin abb8f8b | original fictional geometric emblem | native Canvas')
