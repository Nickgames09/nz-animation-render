import unittest,copy,json,pathlib,tempfile
from intake import decode,canonical,digest,history,changed_request,Error,MOTOR
P=pathlib.Path(__file__).resolve().parents[1]
PARAM={k:v for k,v in json.loads((P/'example.json').read_text()).items() if k not in ('versao','motor','fps')}
PIECE={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':PARAM}
E={'schema':2,'destino':'github-public-review','operacao':'render','pedido':{'schema':1,'id':'nz-cena-sequencia-001','motor':MOTOR,'peca':'nz-cena-sequencia-cafe','modo':'prova'},'peca':PIECE,'origem_sha256':digest(canonical(PIECE))}
class T(unittest.TestCase):
 def test_good(self):self.assertEqual(decode(canonical(E)),E)
 def test_rehash_inject(self):
  e=copy.deepcopy(E);e['peca']['parametros']['planos'][0]['camera']='eval';e['origem_sha256']=digest(canonical(e['peca']));self.assertRaises(ValueError,decode,canonical(e))
 def test_hash(self):
  e=copy.deepcopy(E);e['origem_sha256']='0'*64;self.assertRaises(Error,decode,canonical(e))
 def test_old_route(self):
  e=copy.deepcopy(E);e['pedido']['motor']='nz-cena-roblox-piloto';self.assertRaises(Error,decode,canonical(e))
 def test_batch(self):self.assertRaises(Error,changed_request,'A\ttools/nz-cena-sequence-candidate/requests/nz-cena-a.json\nA\ttools/nz-cena-sequence-candidate/requests/nz-cena-b.json')
 def test_office(self):self.assertRaises(Error,changed_request,'A\tgeo/gateway/inbox/nz-cena-a.json')
 def test_identity_replay(self):self.assertRaises(Error,history,E,[E],[])
 def test_existing_pilot_identity(self):self.assertRaises(Error,history,E,[],[{'pedido':{'id':E['pedido']['id']}}])
