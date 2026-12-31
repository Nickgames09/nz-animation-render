#!/usr/bin/env python3
"""Use the audited native Sims template and builder spec. Replace only SCENE.
No upstream setup or HyperFrames download; use the existing locked Three.js renderer.
"""
from pathlib import Path
import hashlib,json,re,runpy,shutil,sys
HERE=Path(__file__).resolve().parent
UP=HERE/'upstream'
CHECKS={
 'skills/sims/template.html':'b30a1bac1753f22e8b3393d197475cba625d6ca1ca5aef7d5c53b9f47aeef5bc',
 'skills/sims/build.py':'dd0f23c4b1ee6c464ee1ddb9fc0c7f95c96f79f53c2ca95a665b7fa25559ff68',
 'kit/anim.py':'dc134fa57754fe4c378c6b0ae3c2c6c801b69839cd7a45632860d4889d7df16d',
 'LICENSE':'657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7',
}
LOCK='1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'
MARK='// #################################### end of the STYLE KIT ####################################'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for name,digest in CHECKS.items():
 assert sha(UP/name)==digest, f'Upstream hash mismatch: {name}'
base=HERE.parent/'claude-lowpoly-proof'
assert sha(base/'package-lock.json')==LOCK
builder=runpy.run_path(str(UP/'skills/sims/build.py'))
spec=json.loads((HERE/'spec.json').read_text())
builder['check'](spec)
dur=4.4+float(spec['hold'])
assert abs(dur-9.0)<1e-9
template=(UP/'skills/sims/template.html').read_text()
assert template.count(MARK)==1
head=template.split(MARK)[0]+MARK+'\n'
# Substitute no external font; system Arial available, no network font requests.
head=re.sub(r"@font-face\{[^\n]*\}\n","",head).replace("'Poppins'","'Arial'")
style=(HERE/'nz.css').read_text()
head=head.replace('</style>',style+'\n</style>')
data=json.dumps(spec,ensure_ascii=False).replace('</','<\\/')
head=head.replace('__SPEC__',data).replace('__DURATION__',f'{dur:.3f}')
scene=(HERE/'scene.mjs').read_text()
closing='\n</script>\n</div>\n</body></html>\n'
baseline=head.replace('<script type="module">','<script>window.__NZ_RESET=false;</script>\n<script type="module">')+scene+closing
renderer_line='const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById(\'c\'), antialias: true });'
assert head.count(renderer_line)==1
head=head.replace(renderer_line,renderer_line.replace('antialias: true','antialias: true, preserveDrawingBuffer: true'))
final=head+scene+closing
assert 'My Sim tries to make toast' not in final and 'const TE = 2.3' not in final
work=HERE/'work'
work.mkdir(parents=True,exist_ok=True)
(work/'index.html').write_text(final)
(work/'baseline.html').write_text(baseline)
three=base/'node_modules/three'
files={'build/three.module.js':'vendor/three/three.module.js'}
for rel in ['environments/RoomEnvironment.js','geometries/RoundedBoxGeometry.js','utils/BufferGeometryUtils.js']:
 files['examples/jsm/'+rel]='vendor/three/addons/'+rel
for src,dst in files.items():
 dest=work/dst;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(three/src,dest)
shutil.copyfile(UP/'LICENSE',work/'LICENSE')
print('native kit verified; upstream scene removed; duration',dur,'frames',round(dur*30))
