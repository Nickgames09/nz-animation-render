import json,tempfile,unittest,wave,array,math
from pathlib import Path
from nz_geo_private import parse_captions, validate_runtime, checked_private, prep_narration, digest
class PrivateTests(unittest.TestCase):
 def test_caption_timing_and_bounds(self):
  p={'planos':[{'id':'a','frames':30},{'id':'b','frames':30}]}
  c=parse_captions(p,[{'inicio':0.1,'fim':.9,'texto':'Uma prova nova','destaque':1},{'inicio':1.1,'fim':1.9,'texto':'Porta de saída','destaque':2}])
  self.assertEqual(c['a'][0]['inicio'],.1)
  self.assertAlmostEqual(c['b'][0]['inicio'],.1)
  with self.assertRaises(ValueError):parse_captions(p,[{'inicio':.9,'fim':1.1,'texto':'Cruza o corte','destaque':1}])
  with self.assertRaises(ValueError):parse_captions(p,[{'inicio':0,'fim':3,'texto':'Além do vídeo','destaque':0}])
 def test_cannot_write_private_in_public_repo(self):
  with self.assertRaises(ValueError):checked_private(Path(__file__))
 def test_unpinned_engine_rejected(self):
  with tempfile.TemporaryDirectory() as d:
   with self.assertRaises(ValueError):validate_runtime(Path(d))
 def test_full_narration_keeps_voice_private_and_only_marks_direct_talk(self):
  root=Path(__file__).resolve().parents[2]
  source=root/'engines/toon-pov/nz/torre.json'
  plan=json.loads(source.read_text())
  n=sum(p['frames'] for p in plan['planos'])*48000//30
  # A diagnostic continuous tone, never an official voice or music output.
  with tempfile.TemporaryDirectory() as d:
   d=Path(d);v=d/'narracao-fixture.wav'
   with wave.open(str(v),'wb') as w:
    w.setparams((1,2,48000,0,'NONE','not compressed'))
    w.writeframes(array.array('h',(round(1400*math.sin(i*2*math.pi*350/48000)) for i in range(n))).tobytes())
   prep_narration(source,v,d/'sync')
   done=json.loads((d/'sync/direcao-sync.json').read_text());receipt=json.loads((d/'sync/recibo-privado.json').read_text())
   self.assertEqual(receipt['sha256_voz_privada'],digest(d/'sync/voz-seca.wav'))
   self.assertEqual(receipt['publicacao'],False)
   self.assertEqual([p['id'] for p in done['planos'] if p.get('fala')],[p['id'] for p in plan['planos'] if p.get('fala')])
if __name__=='__main__':unittest.main()
