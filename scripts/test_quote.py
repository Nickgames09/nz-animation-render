import copy,json,tempfile,unittest
from pathlib import Path
import nz_kinetic_quote_fixture as m
PIN=Path(__file__).resolve().parent.parent/'engines/reel/kinetic-quote-gateway/pinned'
def envelope(op='validar',preset='linha'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'tipografia-autoral','preset':preset}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-quote-a','motor':m.MOTOR,'peca':'unit-quote','modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Quote(unittest.TestCase):
 def test_canonical(self):
  self.assertEqual(m.canonical({'b':1,'a':2}),b'{"a":2,"b":1}\n')
 def test_closed(self):
  a=envelope()
  self.assertEqual(m.decode(m.canonical(a)),a)
  for key,value in [('texto','private'),('music','bad'),('preset','unknown'),('fps',60.0),('tipo','episodio'),('theme','bad')]:
   b=copy.deepcopy(a);b['peca'][key]=value;b['origem_sha256']=m.digest(m.canonical(b['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(b))
  for mutation in [{'origem_sha256':'0'*64},{'operacao':'publicar'},{'schema':True}]:
   with self.assertRaises(ValueError):m.decode(m.canonical(a|mutation))
  with self.assertRaises(ValueError):m.decode(b'{"schema":1,"schema":2}')
 def test_all_presets_stage(self):
  for preset in m.PRESETS:
   with tempfile.TemporaryDirectory() as tmp:
    root=Path(tmp);out=root/'gateway-out'
    a=envelope('check',preset);r=m.stage(a,PIN,out)
    self.assertEqual((r['frames'],r['fps'],r['layout']), (576,60,[720,1280]))
    self.assertFalse(r['render_executado'])
    check=m.check_local(root/m.STAGE,r,PIN)
    self.assertEqual(check['check_nativo_estados']['samples'],576)
    self.assertFalse(check['check_nativo'])
    self.assertEqual(check['estado'],'state_checked_local')
 def test_immutable_stage(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp);a=envelope('render');r=m.stage(a,PIN,root/'gateway-out')
   with self.assertRaises(ValueError):m.stage(a,PIN,root/'gateway-out')
   st=root/m.STAGE;src=st/'scene.js';src.write_bytes(src.read_bytes()+b'\n')
   with self.assertRaises(ValueError):m.verify_stage(st,r,PIN)
 def test_exact_receipt_and_pin(self):
  import shutil
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp);pins=root/'pins';shutil.copytree(PIN,pins)
   r=m.stage(envelope('check'),pins,root/'out');st=root/m.STAGE
   for k,v in [('publicacao',True),('can_export',True),('frames',576.0),('git_commit','bad'),('history_entries',True)]:
    with self.assertRaises(ValueError):m.verify_stage(st,r|{k:v},pins)
   (pins/'scene.js').write_bytes(b'tampered')
   with self.assertRaises(ValueError):m.verify_stage(st,r,pins)
 def test_validate_only(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp);r=m.stage(envelope(),PIN,root/'out')
   self.assertFalse((root/m.STAGE).exists());self.assertEqual(r['estado'],'validated')
if __name__=='__main__':unittest.main()
