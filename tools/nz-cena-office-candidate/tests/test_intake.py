import unittest,json,copy,pathlib,tempfile
from intake import decode,history,changed_request,canonical,digest,Error
P={'motor':'nz-cena-roblox-piloto','tipo':'prova','fps':60,'parametros':{'cenario':'galeria-bairro','duracao_s':4,'atores':[{'personagem':'moletom-azul','lugar':'esquerda','gesto':'reacao'},{'personagem':'bob-verde','lugar':'direita','gesto':'apontar'}],'props':[{'modelo':'mesa-globo','lugar':'fundo-centro'}]}}
E={'schema':2,'destino':'github-public-review','operacao':'render','pedido':{'schema':1,'id':'nz-cena-piloto-001','motor':'nz-cena-roblox-piloto','peca':'nz-cena-piloto-resposta','modo':'prova'},'peca':P,'origem_sha256':digest(canonical(P))}
class T(unittest.TestCase):
 def accept(self,e=E):return decode(canonical(e))
 def reject(self,fn):
  p=copy.deepcopy(E);fn(p);self.assertRaises((Error,ValueError),self.accept,p)
 def test_valid(self):self.assertEqual(self.accept()['pedido']['id'],E['pedido']['id'])
 def test_wrong_sha(self):self.reject(lambda e:e.update(origem_sha256='0'*64))
 def test_wrong_route(self):self.reject(lambda e:e['pedido'].update(motor='roblox-nativo'))
 def test_old_pilot(self):self.reject(lambda e:e.update(operacao='piloto'))
 def test_no_path(self):self.reject(lambda e:e['peca']['parametros'].update(path='/etc/passwd'))
 def test_no_code(self):self.reject(lambda e:e['peca']['parametros']['atores'][0].update(gesto='eval()'))
 def test_no_text(self):self.reject(lambda e:e['peca'].update(texto='hello'))
 def test_60s(self):self.reject(lambda e:e['peca']['parametros'].update(duracao_s=60))
 def test_no_override(self):self.reject(lambda e:e.update(autorizado=True))
 def test_id_slash(self):self.reject(lambda e:e['pedido'].update(id='../a'))
 def test_batch(self):self.assertRaises(Error,changed_request,'A\ttools/nz-cena-office-candidate/requests/a.json\nA\ttools/nz-cena-office-candidate/requests/b.json')
 def test_edit(self):self.assertRaises(Error,changed_request,'M\ttools/nz-cena-office-candidate/requests/nz-cena-piloto-001.json')
 def test_other_path(self):self.assertRaises(Error,changed_request,'A\tgeo/gateway/inbox/nz-cena-piloto-001.json')
 def test_added(self):self.assertEqual(changed_request('A\ttools/nz-cena-office-candidate/requests/nz-cena-piloto-001.json'), 'tools/nz-cena-office-candidate/requests/nz-cena-piloto-001.json')
 def test_replay(self):self.assertRaises(Error,history,E,[E],[])
 def test_replay_same_piece_new_id(self):
  p=copy.deepcopy(E);p['pedido']['id']='nz-cena-piloto-002';self.assertRaises(Error,history,p,[E],[])
 def test_old_office_id(self):self.assertRaises(Error,history,E,[],[{'pedido':{'id':E['pedido']['id'],'peca':'other'}}])

 def test_rehashed_bad_param(self):
  p=copy.deepcopy(E);p['peca']['parametros']['atores'][0]['gesto']='exec';p['origem_sha256']=digest(canonical(p['peca']));self.assertRaises(Error,self.accept,p)
 def test_duplicate_json(self):self.assertRaises((Error,ValueError),decode,b'{"schema":2,"schema":2}')
 def test_unauthorized_local_workflow(self):
  from intake import workflow
  self.assertRaises(Error,workflow,pathlib.Path('.'),'0'*40,pathlib.Path('never'))
 def test_historical_guard_protected(self):
  from intake import historical_guard
  with tempfile.TemporaryDirectory() as d:
   p=pathlib.Path(d);from intake import engine_piece
   (p/'example.json').write_bytes(canonical(engine_piece(E)))
   self.assertRaises(Error,historical_guard,E,p)
