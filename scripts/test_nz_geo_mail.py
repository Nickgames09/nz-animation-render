import json,tempfile,unittest
from pathlib import Path
from nz_geo_mail import decode_envelope,stage_mail
ROOT=Path(__file__).resolve().parents[1]
plan=json.loads((ROOT/'engines/toon-pov/nz/torre.json').read_text())
def example():
 return {'schema':1,'destino':'github-public-review','pedido':{'schema':1,'id':'envio-teste-01','motor':'toon-pov','peca':'ensaio-teste-01','modo':'prova'},'peca':plan}
class MailTest(unittest.TestCase):
 def test_declared_public_route(self):
  x=decode_envelope(json.dumps(example()).encode())
  self.assertEqual(x['pedido']['peca'],'ensaio-teste-01')
 def test_duplicate_keys_rejected(self):
  with self.assertRaises(ValueError):decode_envelope(b'{"schema":1,"schema":2}')
 def test_private_or_executable_rejected(self):
  x=example();x['destino']='privado'
  with self.assertRaises(ValueError):decode_envelope(json.dumps(x).encode())
  x=example();x['peca']={**plan,'audio_privado':'segredo'}
  with self.assertRaises(ValueError):decode_envelope(json.dumps(x).encode())
 def test_originality_blocks_relabelled_piece(self):
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'mail.json';p.write_text(json.dumps(example()))
   with self.assertRaises(ValueError):stage_mail(p,Path(d)/'out',ROOT)
   self.assertFalse((Path(d)/'out').exists())
if __name__=='__main__':unittest.main()
