"""Contrato do pack de blocos; sem executar a amostra do upstream."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))
PLAN=json.loads((HERE/'farol.json').read_text())
STYLE='reel-skills-lego-brick'
BASE='\n'.join('  const '+k+' = () => {};' for k in ['pl','stud','brick','add'])

class Farol(unittest.TestCase):
    def test_brief(self):
        brief=API['brief'](PLAN)
        self.assertEqual(brief['fps'],30)
        self.assertEqual(len(brief['beats']),6)
        self.assertAlmostEqual(sum(x['seconds'] for x in brief['beats']),11.2)
        self.assertEqual(sum(x['frames'] for x in PLAN['planos']),336)

    def test_isolamento(self):
        code=API['adapt'](BASE+'\n  const rocket = () => {};',STYLE)
        self.assertEqual(code.count('RS.define('),1)
        self.assertNotIn('rocket',code)
        self.assertIn('step:30',code)
        self.assertIn('initFarol',code)
        self.assertIn('sea',code)

    def test_contrato(self):
        for src in ['',BASE+'\n'+BASE,BASE.replace('const add','const removido')]:
            with self.assertRaises(ValueError):
                API['adapt'](src,STYLE)

if __name__=='__main__':
    unittest.main()
