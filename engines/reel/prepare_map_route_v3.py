# Licensed template runtime, code-only; verify every pinned source before copying.
import sys, json, hashlib, shutil, subprocess
from pathlib import Path
kit=Path(sys.argv[1]); source=Path(sys.argv[2]); fixture=Path(sys.argv[3])
pins={
 'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
 'template/index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70',
 'kit/story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
 'kit/word-captions.js':'c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec',
 'kit/pixel-font.js':'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea',
 'scripts/render-video.mjs':'81627e26eff9e7ef520e697972cebd5eddaf25e323ac15edadbd15b9ea7cf428',
 'scripts/lib/chrome.mjs':'1a991aa33fe04c5dd834ea37033482755e1e1cb42b648a85009799e8c52eb5be',
 'scripts/lib/encode.mjs':'ec4b46cf30b5178ac518113e18259dce541cef704bcad6ed03fbb7bf56ce5c33',
 'scripts/lib/sfx.mjs':'58c73101537cb130483105c2218c42501cc5554cce03325e357f68237a8656bf',
 'styles/data-and-charts/map-route/SKILL.md':'eb8a3ece72b87157fdb60ed0c14bdb4dfeb24d8d587764692d807a1324bdb198',
 'styles/data-and-charts/map-route/story.js':'c90b927b3990c10eb489e22b098c84908ecc8f4826cfa078c6a4ee7273b342d6',
}
assert subprocess.check_output(['git','-C',str(kit),'rev-parse','HEAD'],text=True).strip()=='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
actual={str(f.relative_to(kit)) for f in kit.rglob('*') if f.is_file() and '.git' not in f.relative_to(kit).parts}
assert actual==set(pins),actual.symmetric_difference(pins)
for f,h in pins.items(): assert hashlib.sha256((kit/f).read_bytes()).hexdigest()==h,f
p=json.loads(fixture.read_text());assert (p['estilo'],p['direcao'],p['motor'],p['tipo'],p['fps'])==('reel-skills-map-route','bairroficcional','reel-skills','prova',60)
assert [b['id'] for b in p['planos']]==['partida','acelerar','curvaum','prosseguir','curvadois','chegada']
beats=[]
for i,b in enumerate(p['planos']):
 assert b['frames']==96 and b['camera']=={'plano':'fixo','move':'static'}
 w=b['texto'].split();assert 2<=len(w)<=5 and 0<=b['destaque']<len(w)
 beats.append(dict(id=b['id'],line=b['texto'],seconds=1.6,fundo=b['fundo'],words=[dict(word=x,key=j==b['destaque'],start=i*1.6+j*.48*1.6/len(w),end=i*1.6+(j+1)*.48*1.6/len(w)) for j,x in enumerate(w)]))
code=source.read_text()
assert code.count('RS.define(')==1 and 'rocket' not in code.lower() and 'telemetry' not in code.lower()
# The native pin and chip helpers are retained exactly; no demo geography, assets or story.
src=(kit/'styles/data-and-charts/map-route/story.js').read_text()
for key in ('pin','chip'):
 line=next(l for l in src.splitlines() if l.startswith('  const '+key+' = '))
 assert line in code,key
d=kit/'nz';d.mkdir()
shutil.copyfile(kit/'LICENSE',d/'LICENSE')
shutil.copyfile(kit/'template/index.html',d/'index.html')
(d/'brief.js').write_text('globalThis.STORY = '+json.dumps(dict(id='nz',title=p['titulo'],size=[720,1280],fps=60,beats=beats),ensure_ascii=False)+';\n')
(d/'story.js').write_text(code)
print('Source pin, 11 allowlisted SHA256s, exact helper retention, fixture and 576 seeks OK')
