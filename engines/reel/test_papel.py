"""Contrato local do adaptador. A prova visual continua exclusivamente no Actions."""
from copy import deepcopy
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))
PLAN=json.loads((HERE/'correio.json').read_text())
BASE='\n'.join('  const '+k+' = () => {};' for k in ['sheet','cut','hill','cloud'])


class Papel(unittest.TestCase):
    def test_duracao_e_palavras(self):
        script=API['brief'](PLAN)
        self.assertEqual(script['fps'],30)
        t=0
        for b in script['beats']:
            self.assertAlmostEqual(b['words'][0]['start'],t)
            self.assertEqual(sum(bool(w['key']) for w in b['words']),1)
            t+=b['seconds']
            self.assertLessEqual(b['words'][-1]['end'],t)
        self.assertAlmostEqual(t,8.4)

    def test_exemplo_isolado(self):
        code=API['adapt'](BASE+'\n  const rocket = () => {};',PLAN['estilo'])
        self.assertNotIn('rocket',code)
        self.assertEqual(code.count('RS.define('),1)
        self.assertNotIn('space:.26',code)

    def test_entrada_errada(self):
        for src,style in [(BASE,'outro'),(BASE+'\n'+BASE,PLAN['estilo']),('',PLAN['estilo'])]:
            with self.assertRaises(ValueError):
                API['adapt'](src,style)

    def test_legenda(self):
        for change in [dict(destaque=9),dict(frames=0),dict(texto='uma'),dict(id='asas')]:
            p=deepcopy(PLAN)
            p['planos'][0].update(change)
            with self.assertRaises(ValueError):
                API['brief'](p)


if __name__=='__main__':
    unittest.main()
