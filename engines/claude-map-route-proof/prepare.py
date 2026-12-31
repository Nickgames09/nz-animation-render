#!/usr/bin/env python3
"""Native map-route template; only presentation layer and playback speed adapted for NZ.
No setup.sh, no maps, no external imagery/font downloads.
"""
from pathlib import Path
import hashlib,json,re,runpy,shutil
HERE=Path(__file__).resolve().parent
UP=HERE/'upstream'
CHECKS={
 'skills/map-route/template.html':'a86f7faa7eeb82e201fb242c89c32822e72b28a8a59de548d20cda70db34bdc7',
 'skills/map-route/build.py':'2de4db4c146cae9a16767ba64cf7498e9fc38339ff88f169a0223469d2c1301a',
 'kit/anim.py':'dc134fa57754fe4c378c6b0ae3c2c6c801b69839cd7a45632860d4889d7df16d',
 'LICENSE':'657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7',
}
LOCK='1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
for name,d in CHECKS.items():assert sha(UP/name)==d,f'upstream mismatch {name}'
base=HERE.parent/'claude-lowpoly-proof'
assert sha(base/'package-lock.json')==LOCK
builder=runpy.run_path(str(UP/'skills/map-route/build.py'))
spec=json.loads((HERE/'spec.json').read_text());builder['check'](spec)
assert spec['destination']=='Biblioteca do Vale' and spec['places'][0]=='Vila da Luz' and spec['minutes']==9 and spec['distance']==2.8
dur=4.0+float(spec['hold']);assert dur==9
html=(UP/'skills/map-route/template.html').read_text()
html=re.sub(r"@font-face\{[^\n]*\}\n","",html).replace("'Inter'","'Arial'")
line="const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true });"
assert html.count(line)==1
html=html.replace(line,line.replace('antialias: true','antialias: true, preserveDrawingBuffer: true'))
marker='// ------------------------------------------------------------ time'
assert html.count(marker)==1
html=html.replace(marker,(HERE/'overlay.mjs').read_text()+'\n'+marker)
# Keep city, road geometry, original path, camera, pin and native rendering. Only
# the final DOM labels/cards are replaced by the equivalent deterministic overlay.
start=html.index('  // DOM: labels, eta, card');end=html.index('\n}',start)
html=html[:start]+'  renderer.getContext().finish();\n  NZ_compose(t,pr,k,py);'+html[end:]
old="window.addEventListener('hf-seek', (e) => renderAt(e.detail.time));\nrenderAt(window.__hfThreeTime || 0);"
assert html.count(old)==1
html=html.replace(old,"window.seek=(t)=>renderAt(clamp(t,0,9)*(4/9));\nwindow.addEventListener('hf-seek',e=>window.seek(e.detail.time));\nwindow.seek(window.__hfThreeTime || 0);")
data=json.dumps(spec,ensure_ascii=False).replace('</','<\\/')
html=html.replace('__SPEC__',data).replace('__DURATION__',f'{dur:.3f}')
work=HERE/'work';work.mkdir(parents=True,exist_ok=True)
(work/'index.html').write_text(html)
dest=work/'vendor/three/three.module.js';dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(base/'node_modules/three/build/three.module.js',dest)
shutil.copyfile(UP/'LICENSE',work/'LICENSE')
print('native route template and builder checked, 9.0s / 270 frames with native motion slowed 4/9; labels are fictional')
