import json,sys,subprocess,tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent;ROOT=HERE.parents[2];sys.path.insert(0,str(ROOT/'scripts'))
from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
import nz_flat_fish_fixture as F
STYLE='styles/flat-and-sticker/flat-vector/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':F.UPSTREAM_SHA,STYLE+'SKILL.md':'cf5be2c5e3340abae02c48722c9989d494659d60219328fb425e167ec01806d6'})
CONTEXT=b'''(function preferReadback(){
 const native=HTMLCanvasElement.prototype.getContext;
 const seen=new WeakSet();window.__fishReadbackContexts=0;
 HTMLCanvasElement.prototype.getContext=function(type,options){
  const result=native.call(this,type,type==='2d'?{...(options||{}),willReadFrequently:true}:options);
  if(type==='2d'&&!result)throw Error('Native 2D context unavailable: '+(this.id||'offscreen')+' '+JSON.stringify(options||{}));
  if(type==='2d'&&result&&!seen.has(result)){seen.add(result);window.__fishReadbackContexts++;}
  return result;
 };
})();\n'''
def main():
 kit=Path('kit');verify_pinned_kit(kit,None,LOCK,F.PIN,STYLE+'story.js')
 up=(kit/(STYLE+'story.js')).read_bytes();src=(HERE/'scene-original.js').read_bytes()
 x=F.decode((HERE/'technical-render.json').read_bytes());F.require(x['operacao']=='render')
 receipt,files=F.build(x,src,up);F.check_bundle(receipt,files,src,up)
 results=[]
 with tempfile.TemporaryDirectory() as td:
  d=Path(td)
  for t in F.TRACKS:
   p={**x['peca'],'parametros':{**x['peca']['parametros'],'trajeto':t}}
   case={**x,'peca':p,'origem_sha256':F.digest(F.canonical(p))}
   _,f=F.build(case,src,up)
   for n in ('story.js','brief.json'):(d/n).write_bytes(f[n])
   q=json.loads(subprocess.check_output(['node',str(HERE/'check.cjs'),str(d/'story.js'),str(d/'brief.json')],text=True,timeout=30))
   F.require(q['states']==576 and q['reverse']==576)
   results.append({'trajeto':t,**q})
 stage=Path('flat-fish-stage');stage.mkdir()
 for n,b in files.items():(stage/n).write_bytes(b)
 materialize_kit(kit,files['story.js'],files['brief.json'])
 index=kit/'nz/index.html';html=index.read_bytes();a=b'<script src="brief.js"></script>';F.require(html.count(a)==1 and b'context.js' not in html)
 index.write_bytes(html.replace(a,b'<script src="context.js"></script>\n'+a))
 (kit/'nz/context.js').write_bytes(CONTEXT)
 receipt.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256=F.digest(index.read_bytes()),context_sha256=F.digest(CONTEXT),check_nativo_estados={'cases':results,'samples':576})
 out=Path('gateway-out');out.mkdir(exist_ok=True);(out/'receipt.json').write_bytes(F.canonical(receipt))
 print('Three trajectories * 576 exact states, underwater bounds and reverse PASS')
if __name__=='__main__':main()
