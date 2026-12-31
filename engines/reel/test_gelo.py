"""Contrato editorial código-only: montagem genérica, ciência no roteiro e isolamento."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))
PLAN=json.loads((HERE/'gelo.json').read_text())
STYLE='reel-skills-vox-editorial'
BASE='\n'.join('  const '+k+' = noop;' for k in ['{ seg, lerp, clamp, hash, rng, text, E, disc }','COL','art','strip','IN'])
BASE+='\n  const board = (c,l) => { return (g,k) => { let sh = k.shakeAmt * 0.7; }; };\n  const burst = noop;'

class Gelo(unittest.TestCase):
    def test_brief(self):
        b=API['brief'](PLAN)
        self.assertEqual(b['fps'],30)
        self.assertAlmostEqual(sum(x['seconds'] for x in b['beats']),9)
        self.assertEqual(sum(x['frames'] for x in PLAN['planos']),270)
        self.assertTrue(all('%' not in p['texto'] for p in PLAN['planos']))

    def test_board_isolado(self):
        code=API['adapt'](BASE+'\n  const rocket = noop;',STYLE,'gelo')
        self.assertIn('Number.isFinite(k.shakeAmt)',code)
        self.assertIn('step:30',code)
        self.assertIn('floatSpec',code)
        self.assertEqual(code.count('RS.define('),1)
        self.assertNotIn('rocket',code.lower())

    def test_allowlist(self):
        for direction in [None,'../gelo','lanterna']:
            with self.assertRaises(ValueError): API['adapt'](BASE,STYLE,direction)
        for src in [BASE.replace('const board','const removido'),BASE.replace('k.shakeAmt * 0.7','outro()'),BASE+'\n'+BASE]:
            with self.assertRaises(ValueError): API['adapt'](src,STYLE,'gelo')

if __name__=='__main__':
    unittest.main()
