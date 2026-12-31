"""Exact upstream Minecraft skill prepare() defaults, no setup.sh or assets other than bundled OFL font."""
import pathlib, json, hashlib, base64, shutil
d=pathlib.Path(__file__).resolve().parent
s=(d/'template.html').read_bytes()
assert hashlib.sha256(s).hexdigest()=='3bfde1afadf41af8f4fab3add8a2dd4f3e97e390aa6abc55d654c8618f4a6d3b', 'upstream template changed'
spec={'lines':['block by block','home.']}
# Same substitutions as upstream kit/anim.py:prepare
(d/'scene.html').write_text(s.decode().replace('__SPEC__',json.dumps(spec,ensure_ascii=False)).replace('__DURATION__','4.000'),encoding='utf8')
font=base64.b64decode((d/'PixelifySans-700-normal.woff2.b64').read_text())
assert hashlib.sha256(font).hexdigest()=='0f2216c1b7bf13b775e7b825c15e1c8414f3899cbd4120f275cdc96001a053a0'
(d/'fonts').mkdir(exist_ok=True)
(d/'fonts'/'PixelifySans-700-normal.woff2').write_bytes(font)
# Same three.js module path as upstream, with already-audited project dependency.
src=d/'node_modules'/'three'/'build'
assert (src/'three.module.js').is_file()
v=d/'vendor'/'three';v.mkdir(parents=True,exist_ok=True)
for p in src.glob('*.js'):shutil.copy2(p,v/p.name)
print('template and bundled font hashes verified; default build parameters:',spec)
