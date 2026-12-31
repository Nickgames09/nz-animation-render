"""Contrato pixel-16bit: roteiro, allowlist de helpers e direção isolada."""
import json
from pathlib import Path
import runpy
import unittest

HERE=Path(__file__).resolve().parent
API=runpy.run_path(str(HERE/'preparar.py'))
PLAN=json.loads((HERE/'lanterna.json').read_text())
STYLE='reel-skills-pixel-16bit'
BASE='\n'.join('  const '+k+' = noop;' for k in ['{ seg, lerp, clamp, hash, fbm }','px','ball','hills'])

class Lanterna(unittest.TestCase):
    def test_duracao(self):
        b=API['brief'](PLAN)
        self.assertEqual(b['fps'],30)
        self.assertAlmostEqual(sum(x['seconds'] for x in b['beats']),11)
        self.assertEqual(sum(x['frames'] for x in PLAN['planos']),330)

    def test_isolamento(self):
        code=API['adapt'](BASE+'\n  const rocket = () => {};',STYLE,'lanterna')
        self.assertIn('res:[144,256]',code)
        self.assertIn('step:POSE_FPS',code)
        self.assertIn('RS.story.fps===60?60:30',code)
        self.assertIn('RS.palettize',code)
        self.assertIn('RS.pixelCaption',code)
        self.assertNotIn('rocket',code.lower())
        self.assertEqual(code.count('RS.define('),1)

    def test_allowlist(self):
        for direction in ('../lanterna','papel','farol',None):
            with self.assertRaises(ValueError):
                API['adapt'](BASE,STYLE,direction)
        for src in (BASE.replace('const hills','const removido'),BASE+'\n'+BASE):
            with self.assertRaises(ValueError):
                API['adapt'](src,STYLE,'lanterna')

if __name__=='__main__':
    unittest.main()
