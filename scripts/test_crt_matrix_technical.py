import copy,tempfile,unittest
from pathlib import Path
import nz_crt_matrix_fixture as m
ROOT=Path(__file__).resolve().parents[1]
def req(preset='barras-moveis',op='check'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'calibracao-crt','preset':preset}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-crt-calibration',motor=m.MOTOR,peca='unit-calibration',modo='prova'),peca=p,origem_sha256=m.digest(m.canonical(p)))
class Test(unittest.TestCase):
 def test_closed(self):self.assertEqual(m.decode(m.canonical(req())),req())
 def test_bad(self):
  for k,v in [('texto','x'),('codigo','x'),('arte','x'),('preset','x'),('fps',60.0),('tema','x'),('tipo','episodio')]:
   x=req();x['peca'][k]=v;x['origem_sha256']=m.digest(m.canonical(x['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_dup(self):
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":2}')
 def test_origin(self):
  x=req();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_physical(self):
  q=[]
  for p in m.PRESETS:
   _,f=m.build(req(p),m.originals(ROOT));q.append(m.physical(f['plan.cjs'],ROOT))
  self.assertNotEqual(q[0]['state_sha256'],q[1]['state_sha256']);self.assertEqual(q[0]['physical'],539);self.assertEqual(q[1]['reverse'],540)
 def test_stage(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(req(),ROOT,d/'out');self.assertEqual(m.verify_stage(d/m.STAGE,r,ROOT),req())
   (d/m.STAGE/'story.js').write_text('x')
   with self.assertRaises(ValueError):m.verify_stage(d/m.STAGE,r,ROOT)
 def test_no_legacy_story(self):
  _,f=m.build(req(),m.originals(ROOT));s=f['story.js'].lower()
  for v in ('aquário','fish','cardume','nadador','peixe de dados'):self.assertNotIn(v.encode(),s)
 def test_validate_render(self):
  for op in ('validar','render'):
   with tempfile.TemporaryDirectory() as t:
    d=Path(t);r=m.stage(req(op=op),ROOT,d/'out');self.assertEqual((d/m.STAGE).exists(),op=='render');self.assertFalse(r['publicacao']);self.assertEqual(r['frames'],540)
 def test_signature(self):self.assertNotEqual(m.signature(req()),m.signature(req('aneis-moveis')))
 def test_native_receipt_tamper(self):
  src=m.originals(ROOT);r,_=m.build(req(op='render'),src);cases=[]
  for p in m.PRESETS:
   _,f=m.build(req(p),src);cases.append(dict(preset=p,**m.physical(f['plan.cjs'],ROOT)))
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64)
  bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'plan_sha256':r['plan_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256']}
  r['check_nativo_estados']=dict(samples=540,boundary_cases=2,cases=cases,selected=cases[0],**bind)
  r['check_nativo_browser']=dict(samples=540,unique=540,native_seek_exact=10,mask_seek_exact=10,mask_unique=540,mask_lag_samples=510,mask_lag_min=.6,source_frame_list_sha256='3'*64,mask_frame_list_sha256='4'*64,state_sha256=cases[0]['state_sha256'],luma=[dict(f=f,mean=35,min=0,max=150,bright=.17) for f in (0,66,134,168,230,300,372,430,480,539)],**bind)
  m.native_evidence(r)
  for k,v in [('mask_unique',539),('mask_lag_min',.05),('mask_seek_exact',9),('source_sha256','0'*64)]:
   x=copy.deepcopy(r);x['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(x)
  x=copy.deepcopy(r);x['check_nativo_browser']['luma'][0]['bright']=.149
  with self.assertRaises(ValueError):m.native_evidence(x)
if __name__=='__main__':unittest.main()
