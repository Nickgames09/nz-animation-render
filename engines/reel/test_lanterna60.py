"""Valida alteração opt-in da cadência; 30fps continua contrato padrão."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))
A=json.loads((HERE/'lanterna.json').read_text())
B=json.loads((HERE/'lanterna60.json').read_text())

class Lanterna60(unittest.TestCase):
    def test_ab_roteiro(self):
        a,b=API['brief'](A),API['brief'](B)
        self.assertEqual(a['fps'],30);self.assertEqual(b['fps'],60)
        self.assertEqual(a['beats'],b['beats'])
        self.assertEqual(sum(p['frames'] for p in A['planos']),330)
        self.assertEqual(sum(p['frames'] for p in B['planos']),660)
        self.assertEqual(sum(p['seconds'] for p in b['beats']),11)
        self.assertEqual(A['tema'],B['tema'])
    def test_rejeita_fps_fora_do_piloto(self):
        for p in (dict(B,fps=120),dict(B,fps=59.94),dict(B,estilo='reel-skills-cut-paper'),dict(B,direcao='outro')):
            with self.assertRaises(ValueError): API['brief'](p)

if __name__=='__main__':
    unittest.main()
