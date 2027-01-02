import pathlib,tempfile,unittest
import nz_sticker_fixture as a
P=pathlib.Path(__file__).resolve().parents[1]
S=P/'engines/reel/sticker-explainer-gateway'
def env(profile='escola',**changes):
 p=dict(motor=a.MOTOR,tipo='prova',fps=60,perfil=profile);p.update(changes)
 return dict(schema=2,destino='github-public-review',operacao='check',pedido=dict(schema=1,id='adesivos-prova',motor=a.MOTOR,peca='adesivos-prova',modo='prova'),peca=p,origem_sha256=a.digest(a.canonical(p)))
class Sticker(unittest.TestCase):
 def test_valid(self):
  for x in ('escola','lanche','atelie'):self.assertEqual(a.decode(a.canonical(env(x))),env(x))
 def test_closed(self):
  for q in [dict(perfil='original'),dict(perfil=[]),dict(fps=True),dict(fps=60.0),dict(audio='x'),dict(codigo='x'),dict(texto='x')]:
   with self.subTest(q=q),self.assertRaises(ValueError):a.decode(a.canonical(env(**q)))
 def test_duplicate(self):
  with self.assertRaises(ValueError):a.decode(b'{"schema":2,"schema":2}')
 def test_hash(self):
  x=env();x['origem_sha256']='a'*64
  with self.assertRaises(ValueError):a.decode(a.canonical(x))
 def test_pin(self):
  with self.assertRaises(ValueError):a.compile_source(b'bad',(S/'helpers.js').read_bytes(),env()['peca'])
 def test_distinct(self):
  dig=[];sig=[]
  for x in ('escola','lanche','atelie'):
   r,f=a.build(env(x),*a.originals(P));dig.append(r['sha256_fonte_adaptada']);sig.append(a.signature(env(x)));self.assertEqual(r['frames'],576)
  self.assertEqual(len(set(dig)),3);self.assertEqual(len(set(sig)),3)
 def test_tamper(self):
  r,f=a.build(env(),*a.originals(P));f['story.js']+=b'x'
  with self.assertRaises(ValueError):a.check_bundle(r,f,*a.originals(P))
 def test_local_all(self):
  import subprocess,json
  for x in ('escola','lanche','atelie'):
   with tempfile.TemporaryDirectory() as d:
    q=pathlib.Path(d);r,f=a.build(env(x),*a.originals(P))
    for n,b in f.items():(q/n).write_bytes(b)
    z=json.loads(subprocess.check_output(['node',str(S/'check.cjs'),str(q/'story.js'),str(q/'brief.json')],text=True,timeout=30))
    self.assertEqual(z['frames'],576);self.assertEqual(z['stored'],3);self.assertEqual(z['reverse'],576)
if __name__=='__main__':unittest.main()
