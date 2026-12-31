"""Contrato da direção Estação e isolamento do pack genérico de blocos."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))
PLAN=json.loads((HERE/'estacao.json').read_text())
BASE='\n'.join('  const '+k+' = () => {};' for k in ['pl','stud','brick','add'])
STYLE='reel-skills-lego-brick'

class Estacao(unittest.TestCase):
    def test_duracao(self):
        b=API['brief'](PLAN)
        self.assertEqual(b['fps'],30)
        self.assertAlmostEqual(sum(x['seconds'] for x in b['beats']),13.5)
        self.assertEqual(len(b['beats']),6)
        self.assertEqual(sum(p['frames'] for p in PLAN['planos']),405)

    def test_direcao_isolada(self):
        code=API['adapt'](BASE+'\n  const rocket = () => {};',STYLE,'estacao')
        self.assertIn('initEstacao',code)
        self.assertIn('step:30',code)
        self.assertNotIn('rocket',code)
        self.assertEqual(code.count('RS.define('),1)
        farol=API['adapt'](BASE,STYLE)
        self.assertIn('initFarol',farol)
        self.assertNotIn('initEstacao',farol)

    def test_rejeita_direcao(self):
        for direction in ('../farol','papel','desconhecida'):
            with self.assertRaises(ValueError):
                API['adapt'](BASE,STYLE,direction)
        with self.assertRaises(ValueError):
            API['adapt'](BASE,'reel-skills-cut-paper','estacao')

if __name__=='__main__':
    unittest.main()
