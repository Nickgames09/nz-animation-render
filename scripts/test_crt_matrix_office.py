import copy,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import nz_geo_gateway as G
import nz_geo_unified as U
import nz_geo_edicao as E
import nz_crt_matrix_fixture as C
import nz_bar_race_qa as Q
from test_crt_matrix_technical import req
ROOT=Path(__file__).resolve().parents[1]
class CRTOffice(unittest.TestCase):
 def test_registry_closed(self):
  self.assertEqual(len(U.ROUTES),30);self.assertEqual(set(U.ROUTES),set(G.REEL_DATA))
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertEqual(set(schema['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertEqual({x['properties']['motor']['const'] for x in schema['properties']['peca']['oneOf']},set(U.ROUTES))
  self.assertEqual({x['if']['properties']['pedido']['properties']['motor']['const'] for x in schema['allOf']},set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit'}.intersection(U.ROUTES))
 def test_decode_stage_edit_dispatch(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);out=root/'gateway-out';out.mkdir()
    x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out)
    d=U.dispatch(r);self.assertEqual((r['frames'],r['fps'],d['NZ_MOTOR'],r['audio']),(540,60,C.MOTOR,'mudo'))
    self.assertEqual(d['NZ_NATIVE'],'0' if op=='validar' else '1')
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None)
    self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r)
    self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    if op!='validar':self.assertEqual(C.verify_stage(root/C.STAGE,r,ROOT),x)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_history_and_closed(self):
  x=G.decode(G.canonical(req(op='validar')))
  y=req('aneis-moveis',op='validar');y['pedido'].update(id='unit-crt-new',peca='unit-crt-new');G.history_gate(G.decode(G.canonical(y)),[x])
  y=copy.deepcopy(x);y['pedido'].update(id='unit-crt-same',peca='unit-crt-same')
  with self.assertRaises(ValueError):G.history_gate(G.decode(G.canonical(y)),[x])
  y['peca']['arte']='arbitrary';y['origem_sha256']=G.digest(G.canonical(y['peca']))
  with self.assertRaises(ValueError):G.decode(G.canonical(y))
 def test_unified_native_evidence_and_tamper(self):
  src=C.originals(ROOT);r,_=C.build(req(op='render'),src);cases=[]
  for p in C.PRESETS:
   _,f=C.build(req(p),src);cases.append(dict(preset=p,**C.physical(f['plan.cjs'],ROOT)))
  r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64)
  bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'plan_sha256':r['plan_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256']}
  r['check_nativo_estados']=dict(samples=540,boundary_cases=2,cases=cases,selected=cases[0],**bind)
  # Synthetic receipt only tests validation gates; not a renderer execution.
  r['check_nativo_browser']=dict(samples=540,unique=540,native_seek_exact=10,mask_seek_exact=10,mask_unique=540,mask_lag_samples=510,mask_lag_min=.6,source_frame_list_sha256='3'*64,mask_frame_list_sha256='4'*64,state_sha256=cases[0]['state_sha256'],luma=[dict(f=f,mean=35,min=0,max=150,bright=.17) for f in (0,66,134,168,230,300,372,430,480,539)],**bind)
  checked=U.browser_checked(r);U.require_render(checked)
  for key,val in [('mask_unique',539),('mask_lag_min',.05),('mask_seek_exact',9),('source_sha256','0'*64)]:
   bad=copy.deepcopy(r);bad['check_nativo_browser'][key]=val
   with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_generic_qa_delegates_before_media(self):
  import sys
  with patch.object(sys,'argv',['qa','--motor',C.MOTOR,'--candidate','candidate.mp4','--out','out']),patch('nz_crt_matrix_office_qa.main') as dedicated:
   Q.main();dedicated.assert_called_once_with(Path('candidate.mp4'),Path('out'))
if __name__=='__main__':unittest.main()
