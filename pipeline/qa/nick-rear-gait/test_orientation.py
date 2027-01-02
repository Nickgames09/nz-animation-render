import unittest
from orientation import validate_orientation as v
A={'id':'nick','orientacao':'costas','pose':'down','x':0}
P={'frames':60,'atores':[A]}
class Contract(unittest.TestCase):
 def test_default(self): self.assertRaises(ValueError,v,A,P)
 def test_legacy_and_enum(self):
  v({'id':'nick'},P)
  for k in ('frente','3-4-direita','3-4-esquerda','perfil-direita','perfil-esquerda'): v({**A,'orientacao':k},P)
 def test_unsupported(self):
  for mut in ({'turn':0},{'id':'mira'},{'objeto':'alavanca'},{'reduzir':None},{'pose':None},{'pose':'wave'},{'atuacao':None},{'gaze':[0,0]},{'opcoes':{'fake':1}},{'orientacao':'costas!'},{'x':None},{'atuacao':[[0,'andar',40,2]]},{'orientacao':'costas-3-4-direita','atuacao':[[0,'andar',-40,2]]},{'orientacao':'costas-3-4-direita','atuacao':[[0,'correr',40,2]]}): self.assertRaises(ValueError,v,{**A,**mut},P,True)
  for mut in ({'fala':'nick'},{'atores':[A,A]},{'alavanca':'puxar'}): self.assertRaises(ValueError,v,A,{**P,**mut},True)
 def test_gait(self):
  v(A,P,True)
  for k,x in [('direita',30),('esquerda',-30)]:v({**A,'orientacao':'costas-3-4-'+k,'atuacao':[[0,'andar',x,2]]},P,True)
 def test_nominal(self):
  for x,d,scale in [(0,2,1),(29,2,1),(31,2,1),(30,1.9,1),(30,2.1,1),(30,2,1.01)]:
   self.assertRaises(ValueError,v,{**A,'orientacao':'costas-3-4-direita','escala':scale,'atuacao':[[0,'andar',x,d]]},P,True)
if __name__=='__main__':unittest.main()
