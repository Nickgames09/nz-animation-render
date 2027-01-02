import pathlib,tempfile,unittest
import nz_glitch_cut_fixture as a
P=pathlib.Path(__file__).resolve().parents[1]/'engines/reel/glitch-cut-gateway/pinned'
def env(profile='retorno-esquerda',**changes):
 p=dict(motor=a.MOTOR,tipo='prova',fps=60,tema='postal-ficticio',perfil=profile);p.update(changes)
 return dict(schema=2,destino='github-public-review',operacao='check',pedido=dict(schema=1,id='postal-prova',motor=a.MOTOR,peca='postal-prova',modo='prova'),peca=p,origem_sha256=a.digest(a.canonical(p)))
class Glitch(unittest.TestCase):
 def test_validate(self):
  for v in ('retorno-esquerda','cruzada-esquerda','retorno-direita'):self.assertEqual(a.decode(a.canonical(env(v))),env(v))
 def test_closed(self):
  for changes in [dict(perfil='original'),dict(perfil='x'),dict(tema='qualquer'),dict(fps=True),dict(fps=60.0),dict(codigo='x'),dict(audio='x'),dict(alpha=.8),dict(perfil=[])]:
   with self.subTest(changes=changes),self.assertRaises(ValueError):
    x=env();x['peca'].update(changes);x['origem_sha256']=a.digest(a.canonical(x['peca']));a.decode(a.canonical(x))
 def test_duplicate(self):
  with self.assertRaises(ValueError):a.decode(b'{"schema":2,"schema":2}')
 def test_hash(self):
  x=env();x['origem_sha256']='a'*64
  with self.assertRaises(ValueError):a.decode(a.canonical(x))
 def test_pin(self):
  with self.assertRaises(ValueError):a.compile_source(b'other',env()['peca'])
 def test_derive(self):
  outputs=[]
  for profile in ('retorno-esquerda','cruzada-esquerda','retorno-direita'):
   r,files=a.derive(env(profile),P);outputs.append(r['sha256_scene_compilada']);self.assertEqual([x['frames'] for x in r['planos']],[165,204,171]);self.assertEqual(r['frames'],540);self.assertFalse(r['can_export']);self.assertFalse(r['render_executado'])
  self.assertEqual(len(set(outputs)),3)
 def test_tamper(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);r=a.stage(env(),P,root/'gate');s=root/a.STAGE;a.verify_stage(s,r,P)
   (s/'work'/a.MOTOR/'scene.js').write_text('tamper')
   with self.assertRaises(ValueError):a.verify_stage(s,r,P)
 def test_local_all(self):
  for profile in ('retorno-esquerda','cruzada-esquerda','retorno-direita'):
   with tempfile.TemporaryDirectory() as d:
    root=pathlib.Path(d);r=a.stage(env(profile),P,root/'gate');got=a.check_local(root/a.STAGE,r,P);self.assertEqual(got['check_nativo_estados']['samples'],540);self.assertFalse(got['check_nativo']);self.assertFalse(got['can_export'])
if __name__=='__main__':unittest.main()
