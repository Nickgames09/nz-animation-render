import hashlib,json,pathlib,tempfile,unittest,itertools
import nz_ascii_fixture as a
P=pathlib.Path(__file__).parent.parent/'engines/reel/ascii-art-gateway/pinned'
def env(**changes):
 p=dict(motor=a.MOTOR,tipo='prova',fps=60,tema='ave-vale-ficticio',inicio_x=175,fim_x=545,altura_voo=250);p.update(changes)
 return dict(schema=2,destino='github-public-review',operacao='check',pedido=dict(schema=1,id='ave-teste',motor=a.MOTOR,peca='ave-teste',modo='prova'),peca=p,origem_sha256=a.digest(a.canonical(p)))
class Test(unittest.TestCase):
 def test_valid(self): self.assertEqual(a.decode(a.canonical(env())),env())
 def test_orig_tuple(self):
  with self.assertRaises(ValueError):a.decode(a.canonical(env(inicio_x=165,fim_x=555,altura_voo=260)))
 def test_ranges(self):
  for changes in [dict(inicio_x=164),dict(inicio_x=181),dict(fim_x=539),dict(fim_x=556),dict(altura_voo=234),dict(altura_voo=261),dict(fps=True),dict(inicio_x=True),dict(altura_voo=250.0),dict(tema='livre'),dict(audio='x'),dict(codigo='x')]:
   with self.subTest(changes=changes),self.assertRaises(ValueError):a.decode(a.canonical(env(**changes)))
 def test_duplicate(self):
  with self.assertRaises(ValueError):a.decode(b'{"schema":2,"schema":2}')
 def test_invalid_json(self):
  for raw in [b'',b'NaN',b'['*5000,b'a'*8193]:
   with self.subTest(raw=raw[:10]),self.assertRaises(ValueError):a.decode(raw)
 def test_hash(self):
  x=env();x['origem_sha256']='a'*64
  with self.assertRaises(ValueError):a.decode(a.canonical(x))
 def test_dest(self):
  x=env();x['destino']='publicacao'
  with self.assertRaises(ValueError):a.decode(a.canonical(x))
 def test_path(self):
  x=env();x['pedido']['id']='../www'
  with self.assertRaises(ValueError):a.decode(a.canonical(x))
 def test_source(self):
  with self.assertRaises(ValueError):a.compile_source(b'exploit',env()['peca'])
 def test_derive(self):
  r,f=a.derive(env(),P);self.assertFalse(r['can_export']);self.assertFalse(r['render_executado']);self.assertEqual(r['frames'],540);self.assertIn(b'175+370*travel',f['work/'+a.MOTOR+'/scene.js'])
 def test_verify_tamper(self):
  with tempfile.TemporaryDirectory() as d:
   r=a.stage(env(),P,pathlib.Path(d)/'receipt.json');p=pathlib.Path(d)/a.STAGE
   a.verify_stage(p,r,P)
   (p/'work'/a.MOTOR/'scene.js').write_text('tamper')
   with self.assertRaises(ValueError):a.verify_stage(p,r,P)
 def test_verify_extra(self):
  with tempfile.TemporaryDirectory() as d:
   r=a.stage(env(),P,pathlib.Path(d)/'receipt.json');p=pathlib.Path(d)/a.STAGE;(p/'surprise').write_text('no')
   with self.assertRaises(ValueError):a.verify_stage(p,r,P)
 def test_validate_no_stage(self):
  with tempfile.TemporaryDirectory() as d:
   x=env();x['operacao']='validar';a.stage(x,P,pathlib.Path(d)/'receipt.json');self.assertFalse((pathlib.Path(d)/a.STAGE).exists())
 def test_geometry(self):
  for s,e,h in itertools.product([165,180],[540,555],[235,260]):
   if (s,e,h)==(165,555,260):continue
   with tempfile.TemporaryDirectory() as d:
    r=a.stage(env(inicio_x=s,fim_x=e,altura_voo=h),P,pathlib.Path(d)/'receipt.json')
    got=a.check_local(pathlib.Path(d)/a.STAGE,r,P);self.assertEqual(got['check_nativo_estados']['samples'],540);self.assertFalse(got['check_nativo']);self.assertFalse(got['can_export'])
if __name__=='__main__':unittest.main()
