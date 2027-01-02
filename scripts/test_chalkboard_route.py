import copy,json,tempfile,unittest
from pathlib import Path
import nz_chalkboard_fixture as m
from nz_chalkboard_roi import chalkboard_roi
def envelope(op='render',p='mosaico'):
 piece=dict(motor=m.MOTOR,tipo='prova',fps=60,parametros={'esquema':p})
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='chalk-test',motor=m.MOTOR,peca='chalk-test',modo='prova'),peca=piece,origem_sha256=m.digest(m.canonical(piece)))
class TestRoute(unittest.TestCase):
 def test_closed(self):
  for p in ['mosaico','trilha']:self.assertEqual(m.signature(envelope(p=p)),(p,))
  for p in ['bogus',None,1]:
   with self.assertRaises(ValueError):m.decode(m.canonical(envelope(p=p)))
  x=envelope();x['peca']['parametros']['raw']='no';x['origem_sha256']=m.digest(m.canonical(x['peca']))
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":2}')
 def test_invalid_hash(self):
  x=envelope();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_stage_and_state(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(envelope(),m.ROOT,d/'receipt.json');q=m.local_check(d/m.STAGE,r,m.ROOT)
   self.assertEqual({c['samples'] for c in q},{540})
   self.assertEqual({c['reverse_seeks'] for c in q},{540})
   self.assertEqual({c['state_unique'] for c in q},{540})
   self.assertEqual(len({c['state_sha256'] for c in q}),2)
   (d/m.STAGE/'story.js').write_bytes(b'bad')
   with self.assertRaises(ValueError):m.local_check(d/m.STAGE,r,m.ROOT)
 def test_validate_only(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(envelope('validar'),m.ROOT,d/'receipt.json');self.assertEqual(r['estado'],'validated');self.assertFalse((d/m.STAGE).exists())
 def test_roi_reject_static(self):
  with self.assertRaises(ValueError):chalkboard_roi(bytes(540*180*320),540)
 def test_native_evidence_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(envelope(),m.ROOT,d/'receipt.json');cases=m.local_check(d/m.STAGE,r,m.ROOT);selected=next(c for c in cases if c['esquema']=='mosaico')
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='a'*64,runtime_brief_sha256='b'*64)
  keys={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  r['check_nativo_estados']={**keys,'samples':540,'boundary_cases':2,'cases':cases}
  r['check_nativo_browser']={**keys,'samples':540,'unique':540,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'canvas_readback_context':True,'physical_lag_samples':510,'physical_samples':539,'geometry_changed':500,'physical_lag_min':.5,'minInkStep':selected['minInkStep'],'maxCam':selected['maxCam'],'source_frame_list_sha256':'c'*64,'chrome_backend':'swiftshader','chrome_product':'synthetic-test'}
  m.native_evidence(r) # synthetic acceptance only; not browser proof
  for k,v in [('unique',539),('seek_pass',9),('physical_lag_min',.05),('geometry_changed',449),('source_sha256','d'*64),('maxCam',2)]:
   y=copy.deepcopy(r);y['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(y)
if __name__=='__main__':unittest.main()
