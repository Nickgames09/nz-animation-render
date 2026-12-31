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
 def test_cena_portao_prova_codigo(self):
  p=json.loads((ROOT/'engines/toon-pov/nz/geo-alavanca-prova.json').read_text())
  x=example();x['peca']=p
  self.assertEqual(decode_envelope(json.dumps(x).encode())['peca']['perfil'],'acao-curta-portao')
  for bad in ('outro','../../fora'):
   y={**x,'peca':{**p,'perfil':bad}}
   with self.assertRaises(ValueError):decode_envelope(json.dumps(y).encode())
  y={**x,'peca':{**p,'tipo':'episodio'},'pedido':{**x['pedido'],'modo':'episodio'}}
  with self.assertRaises(ValueError):decode_envelope(json.dumps(y).encode())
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
 def test_corpo_is_bounded_diagnostic_only(self):
  x={'schema':1,'destino':'github-public-review','pedido':{'schema':1,'id':'corpo-local-teste','motor':'corpo-por-dentro','peca':'corpo-local-teste','modo':'prova'},'peca':{'schema':1,'motor':'corpo-por-dentro','tipo':'prova','perfil':'farpa','janela':[0,120]}}
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)/'pedido.json';p.write_text(json.dumps(x))
   rec=stage_mail(p,Path(d)/'out',ROOT)
   self.assertEqual(rec['fps'],60);self.assertEqual(rec['fila'],'geo/queue/corpo.json')
   self.assertFalse(rec['originalidade'])
   x['peca']['janela']=[0,361];p.write_text(json.dumps(x))
   with self.assertRaises(ValueError):stage_mail(p,Path(d)/'bad',ROOT)
 def test_roundfolk_relabel_rejected(self):
  p=json.loads((ROOT/'engines/roundfolk/palco.json').read_text())
  x={'schema':1,'destino':'github-public-review','pedido':{'schema':1,'id':'round-local-teste','motor':'toonshorts-roundfolk','peca':'round-local-teste','modo':'prova'},'peca':p}
  self.assertEqual(decode_envelope(json.dumps(x).encode())['pedido']['motor'],'toonshorts-roundfolk')
  with tempfile.TemporaryDirectory() as d:
   f=Path(d)/'mail.json';f.write_text(json.dumps(x))
   with self.assertRaises(ValueError):stage_mail(f,Path(d)/'out',ROOT)
if __name__=='__main__':unittest.main()
