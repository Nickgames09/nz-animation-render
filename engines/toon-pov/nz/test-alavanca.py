import copy, json, runpy, tempfile, unittest
from pathlib import Path
D=Path(__file__).resolve().parent
M=runpy.run_path(str(D/'preparar.py'))
P=json.loads((D/'geo-alavanca-prova.json').read_text())
class AlavancaTest(unittest.TestCase):
 def test_quatro_planos_exatos(self):
  self.assertEqual(M['validate'](P),300)
  self.assertEqual([p['alavanca'] for p in P['planos']],['aproximar','hesitar','puxar','abrir'])
 def test_nao_afrouxa_legado(self):
  p=copy.deepcopy(P);p.pop('perfil')
  with self.assertRaises(ValueError):M['validate'](p)
 def test_nao_pode_pular_acao_nem_falsificar_ep(self):
  for field,value in [('alavanca','abrir'),('frames',0),('fundo','nuvens')]:
   p=copy.deepcopy(P);p['planos'][1][field]=value
   with self.assertRaises(ValueError):M['validate'](p)
  p=copy.deepcopy(P);p['tipo']='episodio'
  with self.assertRaises(ValueError):M['validate'](p)
 def test_originalidade_e_preparo(self):
  with tempfile.TemporaryDirectory() as d:
   dest=Path(d)/'out';M['prepare'](P,dest,M['historico'](D/'geo-alavanca-prova.json'))
   self.assertEqual(json.loads((dest/'voice.json').read_text())['duration'],10)
   self.assertTrue((dest/'lever.mjs').is_file())
if __name__=='__main__':unittest.main()
