"""Prepare original-template adaptation V2, preserving native Three path and bundled OFL font.
V1 template SHA ccac6ec2c524d29c5dc0e8ceba9c57c5b93cedcb1e083e70b4f1107f2ba02f75.
"""
import pathlib,json,hashlib,base64,shutil
d=pathlib.Path(__file__).resolve().parent
b=(d/'template.html').read_bytes()
assert hashlib.sha256(b).hexdigest()=='e4a23f9f8a81172e73243c311f137f6d4f6e91a854690429ab59a18aa69f44df', 'adapted template changed'
spec={'lines':['Usina no quintal','Quintal transformado']}
(d/'scene.html').write_text(b.decode().replace('__SPEC__',json.dumps(spec,ensure_ascii=False)).replace('__DURATION__','14.000'),encoding='utf8')
font=base64.b64decode((d.parent/'claude-minecraft-original-demo'/'PixelifySans-700-normal.woff2.b64').read_text())
assert hashlib.sha256(font).hexdigest()=='0f2216c1b7bf13b775e7b825c15e1c8414f3899cbd4120f275cdc96001a053a0'
(d/'fonts').mkdir(exist_ok=True);(d/'fonts'/'PixelifySans-700-normal.woff2').write_bytes(font)
src=d/'node_modules'/'three'/'build'
assert (src/'three.module.js').is_file()
v=d/'vendor'/'three';v.mkdir(parents=True,exist_ok=True)
for p in src.glob('*.js'):shutil.copy2(p,v/p.name)
print('adapted template hash verified; original kit font; 14 seconds, native 720x1280/60fps, purely decorative fictional model')
