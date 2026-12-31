import unittest
from nz_geo_voice_ref import validate

class RefVoice(unittest.TestCase):
    def setUp(self):
        self.r={'schema':2,'id':'geo-referencia','episodio':'ep1','variantes':{'baixo':.35,'alto':.85},
          'vozes':{'nick':{'descricao':'Voz sintética original masculina jovem','cfg':.5,'referencia':{'fonte':'kokoro_preset','preset':'pm_alex','texto':'Hoje começa uma nova aventura. Vamos descobrir o que está escondido.','velocidade':1.03}},
             'mira':{'descricao':'Voz sintética original feminina jovem','cfg':.5,'referencia':{'fonte':'kokoro_preset','preset':'pf_dora','texto':'Hoje começa uma nova aventura. Vamos descobrir o que está escondido.','velocidade':1.0}}},
          'falas':[{'id':'acorda','personagem':'nick','texto':'Acordei num jogo?!','inicio_frame':0,'fim_frame':120},
                   {'id':'mira','personagem':'mira','texto':'Eu sou Mira.','inicio_frame':120,'fim_frame':240}]}
    def test_distinct_synthetic_voices(self):self.assertEqual(validate(self.r),self.r)
    def test_no_external_reference(self):
        self.r['vozes']['nick']['referencia']['url']='https://example.com/ref.wav'
        with self.assertRaises(ValueError):validate(self.r)
    def test_same_reference_rejected(self):
        self.r['vozes']['mira']['referencia']['preset']='pm_alex'
        with self.assertRaises(ValueError):validate(self.r)
    def test_variants_order(self):
        self.r['variantes']={'baixo':.8,'alto':.2}
        with self.assertRaises(ValueError):validate(self.r)
if __name__=='__main__':unittest.main()
