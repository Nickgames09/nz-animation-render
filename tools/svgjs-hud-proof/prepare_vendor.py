"""Read a preapproved official tarball; no install, no download, no scripts or untar."""
from pathlib import Path
import base64,hashlib,io,json,tarfile,sys
VERSION='3.2.13'
URL='https://registry.npmjs.org/@svgdotjs/svg.js/-/svg.js-3.2.13.tgz'
SRI='sha512-1psXg2UpfEWIU2+MJubXVuhyNSNJK3rNVyMksweBtFN28HXt3Ag4wTBwSf3hacXhBpfvDI1xXaouyEr504Dyhg=='
TARBALL_SHA256='0263c34587a4b8b58034a493c12ef59c994cfca372226f3017698ce395ea7f21'
TARBALL_SHA1='c7eab79aa4993e5db9d1699c174b04d508180591'
ASSETS={'package/dist/svg.esm.js':('svg.esm.js','ac7bb3930e30d4464920ab882923750432d4a086894a8106a3d2f7ba931925c2'),
        'package/LICENSE.txt':('LICENSE.txt','455113977c98c54dad8598e092b99aad6be0ed8c5c4a0722154acf4b21df4730')}
NAMES=set('package/'+p for p in ['dist/svg.node.cjs','dist/polyfillsIE.js','dist/svg.esm.js','dist/svg.js','dist/svg.min.js','package.json','dist/svg.esm.js.map','dist/svg.js.map','dist/svg.min.js.map','dist/svg.node.cjs.map','CHANGELOG.md','README.md','svg.js.d.ts','LICENSE.txt'])
def need(ok,msg='Official SVG.js package rejected'):
 if not ok:raise ValueError(msg)
def validate(raw):
 need(type(raw)is bytes and len(raw)==548871)
 need(hashlib.sha256(raw).hexdigest()==TARBALL_SHA256 and hashlib.sha1(raw).hexdigest()==TARBALL_SHA1)
 need('sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==SRI)
 with tarfile.open(fileobj=io.BytesIO(raw),mode='r:gz') as t:
  members=t.getmembers();need(len(members)==len(NAMES) and {m.name for m in members}==NAMES and all(m.isfile() for m in members))
  p=json.load(t.extractfile('package/package.json'))
  need(p['name']=='@svgdotjs/svg.js' and p['version']==VERSION and p['license']=='MIT' and p['browser']=='dist/svg.esm.js')
  need(not any(p.get(k) for k in ('dependencies','optionalDependencies','peerDependencies','bundledDependencies','bundleDependencies','bin')))
  need(not set(p.get('scripts',{}))&{'preinstall','install','postinstall','prepare','preprepare','postprepare','prepublish'})
  out={}
  for path,(name,h) in ASSETS.items():
   b=t.extractfile(path).read();need(hashlib.sha256(b).hexdigest()==h);out[name]=b
 return out
def prepare(raw,dest):
 files=validate(raw); dest=Path(dest);need(not dest.exists() and not dest.is_symlink(),'Destination must not exist')
 dest.mkdir()
 for name,b in files.items():(dest/name).write_bytes(b)
 return {name:hashlib.sha256(b).hexdigest() for name,b in files.items()}
if __name__=='__main__':
 need(len(sys.argv)==2,'Pass exactly one local tarball path')
 p=Path(sys.argv[1]);need(p.is_file() and not p.is_symlink() and p.stat().st_size==548871)
 print(json.dumps(prepare(p.read_bytes(),Path(__file__).resolve().parent/'vendor')))
