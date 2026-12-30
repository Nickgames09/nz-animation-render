"""Testa o plano da encenação 3D sem importar o motor gráfico."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))


class Palco(unittest.TestCase):
    def setUp(self):
        self.plan=json.loads((HERE/'palco.json').read_text())
        self.cast=json.loads((HERE/'elenco.json').read_text())

    def test_ordem(self):
        self.assertEqual(API['validate'](self.plan,self.cast),([0,1,2,3,4,5],180))

    def test_integridade_da_base(self):
        with self.assertRaises(ValueError):
            API['compile_scene']('fonte desconhecida',self.plan,self.cast)

    def test_gesto_tardio(self):
        self.plan['planos'][1]['atores'][1]['atraso']=1.0
        with self.assertRaises(ValueError):
            API['validate'](self.plan,self.cast)

    def test_solo_vazio(self):
        self.plan['planos'][2]['camera']['x']=3
        with self.assertRaises(ValueError):
            API['validate'](self.plan,self.cast)

    def test_encenacao(self):
        for fields in [dict(frames=0),dict(atores=[]),dict(id='final'),dict(destaque=8)]:
            self.setUp()
            self.plan['planos'][0].update(fields)
            with self.assertRaises(ValueError):
                API['validate'](self.plan,self.cast)


if __name__=='__main__':
    unittest.main()
