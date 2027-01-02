import unittest,json,copy
from sequence import validate,Error
P={'versao':3,'motor':'roblox-nativo','cenario':'cafe-bairro','duracao_s':4,'fps':60,'atores':[{'personagem':'cacheado-ciano','lugar':'esquerda','gesto':'apontar'},{'personagem':'coques-rosa','lugar':'direita','gesto':'encolher-ombros'}],'props':[{'modelo':'mesa-livros','lugar':'fundo-centro'}],'planos':[{'camera':'geral-frente','inicio':0,'fim':80},{'camera':'obliquo-esq','inicio':80,'fim':160},{'camera':'obliquo-dir','inicio':160,'fim':240}]}
class Test(unittest.TestCase):
 def test_good(self):self.assertEqual(validate(P),P)
 def reject(self,f):
  p=copy.deepcopy(P);f(p);self.assertRaises((ValueError,Error),validate,p)
 def test_unknown(self):self.reject(lambda p:p.update(url='x'))
 def test_60s(self):self.reject(lambda p:p.update(duracao_s=60))
 def test_cut_gap(self):self.reject(lambda p:p['planos'][1].update(inicio=81))
 def test_cut_overlap(self):self.reject(lambda p:p['planos'][1].update(inicio=79))
 def test_duplicate_camera(self):self.reject(lambda p:p['planos'][1].update(camera='geral-frente'))
 def test_unknown_camera(self):self.reject(lambda p:p['planos'][1].update(camera='script'))
 def test_wrong_pose(self):self.reject(lambda p:p['atores'][1].update(gesto='run'))
 def test_other_engine(self):self.reject(lambda p:p.update(motor='toon-pov'))
 def test_prop(self):self.reject(lambda p:p['props'][0].update(modelo='new-asset'))
 def test_wrong_model(self):self.reject(lambda p:p['atores'][0].update(personagem='moletom-azul'))
 def test_animal(self):self.reject(lambda p:p['atores'][0].update(personagem='lobo'))
