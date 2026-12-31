import copy,hashlib,json,tempfile,unittest,pathlib
from nz_geo_gateway import decode,canonical,digest,stage,receipt,history_gate,changed_request
def fixture():
 p={'motor':'low-poly-ps1','tipo':'prova','fixture':'hinge-grip-v1','fps':30,'total_frames':180,'planos':[{'id':'bench-01','frames':180,'acao':'open-and-hold','fundo':'atelier','camera':'medium-dolly','rig':'mannequin','palette':'indigo-ivory'}]}
 return {'schema':2,'destino':'github-public-review','operacao':'render','origem_sha256':digest(canonical(p)),'pedido':{'schema':1,'id':'ps1-demo-route-01','peca':'ps1-demo-fixture-01','motor':'low-poly-ps1','modo':'prova'},'plano_id':'bench-01','peca':p}
class FixtureTest(unittest.TestCase):
 def test_closed_route_and_source_receipt(self):
  x=fixture();self.assertEqual(decode(canonical(x)),x)
  with tempfile.TemporaryDirectory() as tmp:
   o=pathlib.Path(tmp);r=stage(x,o,o)
   self.assertEqual(r['estado'],'validated');self.assertEqual(r['render_interval'],{'start_frame':0,'frames':180,'shot_id':'bench-01'})
   self.assertEqual(r['native_interval'],{'start_frame':0,'end_exclusive':360,'fps':60});self.assertFalse(r['publicacao']);self.assertFalse(r['rendered'])
   data=(o/'ps1-fixture.json').read_bytes();self.assertEqual(hashlib.sha256(data).hexdigest(),r['manifest_sha256'])
   self.assertEqual(json.loads(data)['palette'],'indigo-ivory');self.assertEqual(r['interval_sha256'],digest(canonical(r['render_interval'])))
 def test_operations_and_hash(self):
  for op in ('validar','check','render'):
   x=fixture();x['operacao']=op
   self.assertEqual(receipt(decode(canonical(x)))['estado'],'validating')
  for patch in ({'operacao':'check-regressao'},{'origem_sha256':'0'*64},{'plano_id':'other'},{'segredo':'bad'},{'plano_id':True}):
   x=fixture();x.update(patch)
   with self.assertRaises(ValueError):decode(canonical(x))
 def test_strict_no_dynamic_code_or_private(self):
  for key,value in [('palette','javascript:alert(1)'),('palette','unknown'),('acao','free prose'),('camera','../file'),('frames',300),('frames',True),('codigo','print(1)'),('narracao','dummy')]:
   x=fixture();x['peca']['planos'][0][key]=value;x['origem_sha256']=digest(canonical(x['peca']))
   with self.assertRaises(ValueError):decode(canonical(x))
  x=fixture();x['peca']['planos'].append(copy.deepcopy(x['peca']['planos'][0]));x['origem_sha256']=digest(canonical(x['peca']))
  with self.assertRaises(ValueError):decode(canonical(x))
 def test_other_ps1_proposals_remain_blocked(self):
  p={'motor':'low-poly-ps1','tipo':'episodio-autonomia','titulo':'Synthetic proposal','tema':'test','fps':30,'total_frames':1800,'duracao_alvo_s':60,'planos':[{'id':i+1,'frames':300,'inicio_s':i*10,'acao':'demo','fundo':'bench','camera':'wide','texto':'demo','destaque':'demo','atores':['dummy']} for i in range(6)]}
  x=fixture();x.pop('plano_id');x['pedido']['modo']='episodio-autonomia';x['peca']=p;x['origem_sha256']=digest(canonical(p))
  self.assertEqual(receipt(decode(canonical(x)))['estado'],'blocked_adapter')
  x['plano_id']='bench-01'
  with self.assertRaises(ValueError):decode(canonical(x))
 def test_append_only_and_history(self):
  x=fixture();self.assertEqual(changed_request('A\tgeo/gateway/inbox/ps1-demo-route-01.json\n'),'geo/gateway/inbox/ps1-demo-route-01.json')
  for diff in ('M\tgeo/gateway/inbox/ps1-demo-route-01.json','A\tgeo/gateway/inbox/ps1-demo-route-01.json\nM\tscripts/nz_geo_gateway.py'):
   with self.assertRaises(ValueError):changed_request(diff)
  y=copy.deepcopy(x);y['pedido']['id']='other-id'
  with self.assertRaises(ValueError):history_gate(y,[x])
  old=copy.deepcopy(x);old['operacao']='validar';old['pedido']['id']='prior-id';history_gate(x,[old])
if __name__=='__main__':unittest.main()
