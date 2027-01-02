import copy,json,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import nz_geo_gateway as G
import nz_geo_unified as U
import nz_geo_edicao as E
import nz_variety_captions_fixture as V
import nz_bar_race_qa as Q
from test_variety_captions_technical import req
ROOT=Path(__file__).resolve().parents[1]
EXPECTED={'escada-aberta':'53fb0c109bf3299b7d9fcd695290478d46e88738231f3c8bb31232c4b70c4825','contorno-fechado':'79ce18b97b2365a82538cf2d01efcb4ca8224601f5dd0910fc1d0e8ad0118994'}
class VarietyOffice(unittest.TestCase):
 def test_registry_closed(self):
  self.assertEqual(len(U.ROUTES),36);self.assertEqual(set(U.ROUTES),set(G.REEL_DATA))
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
    d=U.dispatch(r);self.assertEqual((r['frames'],r['fps'],d['NZ_MOTOR'],r['audio']),(576,60,V.MOTOR,'mudo'))
    self.assertEqual(r['mode'],'rs-manual-direct-caption');self.assertEqual(d['NZ_NATIVE'],'0' if op=='validar' else '1')
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None} if op=='render' else None)
    self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r)
    self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],576)
    if op!='validar':self.assertEqual(V.verify_stage(root/V.STAGE,r,ROOT),x)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_history_and_closed(self):
  x=G.decode(G.canonical(req(op='validar')))
  y=req('contorno-fechado',op='validar');y['pedido'].update(id='unit-caption-new',peca='unit-caption-new');G.history_gate(G.decode(G.canonical(y)),[x])
  y=copy.deepcopy(x);y['pedido'].update(id='unit-caption-same',peca='unit-caption-same')
  with self.assertRaises(ValueError):G.history_gate(G.decode(G.canonical(y)),[x])
  y['peca']['arte']='arbitrary';y['origem_sha256']=G.digest(G.canonical(y['peca']))
  with self.assertRaises(ValueError):G.decode(G.canonical(y))
 def test_cross_vm_exact_state_and_native_gate(self):
  src=V.originals(ROOT);r,_=V.build(req(op='render'),src);cases=[]
  for p,h in EXPECTED.items():
   _,f=V.build(req(p),src);q=V.physical(f,ROOT)
   self.assertEqual(q['state_sha256'],h)
   self.assertEqual((q['states'],q['unique'],q['reverse'],q['contacts'],q['captionChecks']),(576,576,576,482,576))
   cases.append(dict(preset=p,**q))
  r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_script_sha256='2'*64)
  bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'manual_sha256':r['manual_sha256'],'context_sha256':r['context_sha256'],'index_sha256':r['index_sha256'],'runtime_script_sha256':r['runtime_script_sha256']}
  r['check_nativo_estados']=dict(samples=576,boundary_cases=2,cases=cases,selected=cases[0],**bind)
  # Synthetic receipt only exercises the exact validator; never claims Chrome ran.
  r['check_nativo_browser']=dict(samples=576,unique=576,native_seek_exact=10,native_rgba_seek_exact=10,canvas_readback_context=True,canvas_srgb=True,canvas_probe_pixel=[17,31,47,255],rgba_seek_list_sha256='4'*64,caption_bounds_checks=576,contact_checks=482,roi_lag_samples=546,roi_lag_min=1.3,manual_t_to_k=True,source_frame_list_sha256='3'*64,state_sha256=cases[0]['state_sha256'],luma=[dict(f=f,mean=35,min=0,max=150,bright=.17) for f in (0,71,95,96,192,288,384,480,552,575)],**bind)
  U.require_render(U.browser_checked(r))
  for key,val in [('caption_bounds_checks',575),('contact_checks',481),('roi_lag_min',.99),('native_seek_exact',9),('native_rgba_seek_exact',9),('canvas_readback_context',False),('canvas_srgb',False),('canvas_probe_pixel',[17,31,46,255]),('context_sha256','0'*64),('manual_t_to_k',False),('state_sha256','0'*64)]:
   bad=copy.deepcopy(r);bad['check_nativo_browser'][key]=val
   with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_generic_qa_delegates_before_media(self):
  import sys
  with patch.object(sys,'argv',['qa','--motor',V.MOTOR,'--candidate','candidate.mp4','--out','out']),patch('nz_variety_captions_office_qa.main') as dedicated:
   Q.main();dedicated.assert_called_once_with(Path('candidate.mp4'),Path('out'))
if __name__=='__main__':unittest.main()

