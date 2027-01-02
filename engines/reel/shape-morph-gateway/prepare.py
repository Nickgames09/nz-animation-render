import json,sys,subprocess,tempfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
ROOT=HERE.parents[2]
sys.path.insert(0,str(ROOT/'scripts'))
from nz_bar_race_fixture import LOCK as BAR_LOCK,verify_pinned_kit,materialize_kit
import nz_shape_morph_fixture as M
STYLE='styles/flat-and-sticker/shape-morph/'
LOCK={k:v for k,v in BAR_LOCK.items() if not k.startswith('styles/')}
LOCK.update({STYLE+'story.js':M.UPSTREAM_SHA,STYLE+'SKILL.md':'b0469400d3b645b98b4f606bd52baa909ea332d8e8c50c9d9eefb4daeaeab7a1'})
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
def main():
 kit=Path('kit');native=verify_pinned_kit(kit,None,LOCK,PIN,STYLE+'story.js')
 up=(kit/(STYLE+'story.js')).read_bytes();src=(HERE/'scene-original.js').read_bytes()
 # No foreign demo scenes, data or media included in compiled output.
 M.require(M.digest(up)==M.UPSTREAM_SHA)
 raw=(HERE/'technical-check.json').read_bytes();x=M.decode(raw)
 M.require(x['operacao']=='check')
 r,f=M.build(x,src,up)
 M.check_bundle(r,f,src,up)
 state=[]
 with tempfile.TemporaryDirectory() as td:
  t=Path(td)
  for trail in M.TRAILS:
   for palette in M.PALETTES:
    p={'motor':M.MOTOR,'tipo':'prova','fps':60,'parametros':{'trilha':trail,'paleta':palette}}
    check={**x,'peca':p,'origem_sha256':M.digest(M.canonical(p))}
    _,ff=M.build(check,src,up)
    for n in ('story.js','brief.json'):(t/n).write_bytes(ff[n])
    q=json.loads(subprocess.check_output(['node',str(HERE/'check.cjs'),str(t/'story.js'),str(t/'brief.json')],text=True,timeout=45))
    M.require(q['frames']==576 and q['reverse']==576 and q['intersections']==0 and q['moving']==575)
    state.append({'trilha':trail,'paleta':palette,**q})
 stage=Path('shape-morph-stage');stage.mkdir()
 for n,b in f.items():(stage/n).write_bytes(b)
 materialize_kit(kit,f['story.js'],f['brief.json'])
 index=kit/'nz/index.html';html=index.read_bytes();a=b'<script src="brief.js"></script>';M.require(html.count(a)==1 and b'context.js' not in html)
 index.write_bytes(html.replace(a,b'<script src="context.js"></script>\n'+a))
 (kit/'nz/context.js').write_bytes(M.CONTEXT_JS)
 out=Path('gateway-out');out.mkdir(exist_ok=True)
 r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256=M.digest(index.read_bytes()),check_nativo_estados={'samples':576,'boundary_cases':len(state),'cases':state,'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado'],'context_sha256':r['context_sha256'],'index_sha256':M.digest(index.read_bytes())})
 (out/'receipt.json').write_bytes(M.canonical(r));print('Shape Morph: 6 combinations × 576 geometry and reverse samples; all PASS')
if __name__=='__main__':main()
