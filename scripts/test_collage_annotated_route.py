import copy,tempfile,unittest
from pathlib import Path
import nz_collage_annotated_fixture as m
from nz_collage_annotated_roi import collage_roi
def envelope(op='render',p='inclinado-acelera'):
 piece=dict(motor=m.MOTOR,tipo='prova',fps=60,parametros={'perfil':p})
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='collage-test',motor=m.MOTOR,peca='collage-test',modo='prova'),peca=piece,origem_sha256=m.digest(m.canonical(piece)))
class Collage(unittest.TestCase):
 def test_closed_contract(self):
  for p in m.PRESETS:self.assertEqual(m.signature(envelope(p=p)),(p,))
  for p in ['bogus',None,1]:
   with self.assertRaises(ValueError):m.decode(m.canonical(envelope(p=p)))
  x=envelope();x['peca']['parametros']['raw']='invalid';x['origem_sha256']=m.digest(m.canonical(x['peca']))
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_origin_hash(self):
  x=envelope();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_stage_two_physics_and_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(envelope(),m.ROOT,d/'receipt.json');q=m.local_check(d/m.STAGE,r,m.ROOT)
   self.assertEqual({c['samples'] for c in q},{576});self.assertEqual({c['contacts'] for c in q},{1152})
   self.assertEqual({c['reverse_seeks'] for c in q},{576});self.assertEqual({c['state_unique'] for c in q},{576})
   self.assertEqual(len({c['state_sha256'] for c in q}),2)
   (d/m.STAGE/'story.js').write_bytes(b'bad')
   with self.assertRaises(ValueError):m.local_check(d/m.STAGE,r,m.ROOT)
 def test_validate_only(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(envelope('validar'),m.ROOT,d/'receipt.json');self.assertEqual(r['estado'],'validated');self.assertFalse((d/m.STAGE).exists())
 def test_decoded_static_blocked(self):
  with self.assertRaises(ValueError):collage_roi(bytes(576*180*320),576)
 def test_synthetic_native_evidence_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   d=Path(t);r=m.stage(envelope(),m.ROOT,d/'receipt.json');cases=m.local_check(d/m.STAGE,r,m.ROOT);selected=next(c for c in cases if c['perfil']==m.PRESETS[0])
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='a'*64,runtime_brief_sha256='b'*64)
  keys={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('origin_sha256','origem_sha256_declarado'),('context_sha256','context_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  r['check_nativo_estados']={**keys,'samples':576,'boundary_cases':2,'cases':cases}
  r['check_nativo_browser']={**keys,'samples':576,'unique':576,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'canvas_readback_context':True,'physical_lag_samples':546,'physical_samples':575,'geometry_changed':575,'physical_lag_min':.5,'minStep':selected['minStep'],'maxStep':selected['maxStep'],'contacts':1152,'minSeparation':selected['minSeparation'],'minMargin':selected['minDetectorMargin'],'annotation_checks':576,'minBright':.1,'minDark':.8,'source_frame_list_sha256':'c'*64,'chrome_backend':'swiftshader','chrome_product':'synthetic-test'}
  m.native_evidence(r) # synthetic only; not proof.
  for k,v in [('unique',575),('seek_pass',9),('physical_lag_min',.05),('geometry_changed',549),('source_sha256','d'*64),('contacts',1151),('maxStep',1.5),('minMargin',8),('annotation_checks',575),('minBright',.01),('minDark',.5)]:
   y=copy.deepcopy(r);y['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(y)
if __name__=='__main__':unittest.main()
