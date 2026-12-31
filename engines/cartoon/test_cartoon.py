"""Contrato da avaliação técnica, sem Remotion no teste unitário."""
import copy,json,tempfile,unittest
from pathlib import Path
from preparar import validate,validate_request,validate_evaluation,validate_lock,load_json,adapt_renderer,HERE

P={'schema':1,'motor':'cartoon-3d-short','tipo':'prova','perfil':'dormem-impossivel','janela':[0,30],'escala':0.5,'licenca':'avaliacao'}
R={'schema':1,'id':'geo-cartoon-dormem-avaliacao-01','motor':'cartoon-3d-short','peca':'dormem-regressao','modo':'prova'}

class TesteCartoon(unittest.TestCase):
 def test_pedido(self):
  self.assertEqual(validate(P),P)
  self.assertEqual(validate_request(R),R)
  validate_evaluation(R,P)
  with self.assertRaises(ValueError):validate_evaluation({**R,'id':'outra-prova'},P)
  with self.assertRaises(ValueError):validate_evaluation(R,{**P,'janela':[100,130]})
 def test_rejeicoes(self):
  for edit in ({'tipo':'episodio'},{'perfil':'novo'},{'escala':1},{'licenca':'comercial'},{'janela':[0,61]},
               {'janela':[0,14]},{'janela':[1060,1080]},{'janela':[False,30]},
               {'arquivo':'../Scene.tsx'},{'codigo':'alert(1)'},{'audio':'privado.wav'},{'url':'https://example.invalid'}):
   with self.subTest(edit=edit),self.assertRaises(ValueError):validate({**P,**edit})
  for name in ('../x','x.js','/etc/passwd','A','x;echo'):
   with self.subTest(name=name),self.assertRaises(ValueError):validate_request({**R,'peca':name})
 def test_lock(self):
  base=load_json(HERE.parent.parent/'2026-12-30/17h-dormem-impossivel/piece/package.json')
  lock=load_json(HERE/'package-lock.json',max_bytes=256*1024)
  validate_lock(lock,base)
  bad=copy.deepcopy(lock);bad['packages']['node_modules/remotion']['resolved']='https://example.invalid/x'
  with self.assertRaises(ValueError):validate_lock(bad,base)
  bad=copy.deepcopy(lock);bad['packages']['node_modules/remotion']['version']='5.0.0'
  with self.assertRaises(ValueError):validate_lock(bad,base)
 def test_renderer_requer_browser_local(self):
  source=(HERE.parent.parent/'2026-12-30/17h-dormem-impossivel/piece/scripts/render.mjs').read_text()
  out=adapt_renderer(source)
  self.assertIn('browserExecutable, concurrency, muted: true, colorSpace: "bt709"',out)
  self.assertIn('browserExecutable, timeoutInMilliseconds:',out)
  with self.assertRaises(ValueError):adapt_renderer('outro')
 def test_json_duplicado_e_symlink(self):
  with tempfile.TemporaryDirectory() as d:
   f=Path(d)/'p';f.write_text('{"schema":1,"schema":2}')
   with self.assertRaises(ValueError):load_json(f)
   f.write_text('{}')
   link=Path(d)/'l';link.symlink_to(f)
   with self.assertRaises(ValueError):load_json(link)

if __name__=='__main__':unittest.main()
