"""Source-only tests for Kinetic; actual native Chrome/MP4 check is separate."""
import copy,unittest
from pathlib import Path
import nz_geo_gateway as gw
import nz_geo_unified as uni
import nz_kinetic_black_fixture as k
ROOT=Path(__file__).resolve().parents[1]
def piece(a,d,l):return {'motor':k.MOTOR,'tipo':'prova','fps':60,'parametros':{'angle0':a,'damping':d,'length':l}}
def env(p,op='render',id='kinetic-a-render',slug='kinetic-a'):
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id,'peca':slug,'motor':k.MOTOR,'modo':'prova'},'peca':p,'origem_sha256':gw.digest(gw.canonical(p))}
def decode(x):return uni.admit(gw.decode(gw.canonical(x)))
class Kinetic(unittest.TestCase):
 def setUp(self):
  self.src=k.original(ROOT);self.a=decode(env(piece(.48,.11,390)));self.b=decode(env(piece(.54,.10,410),id='kinetic-b-render',slug='kinetic-b'))
  self.ra,self.fa=k.build(self.a,self.src);self.rb,self.fb=k.build(self.b,self.src)
 def test_two_configs(self):
  self.assertEqual(self.ra['frames'],540);self.assertEqual(self.rb['frames'],540);self.assertEqual(self.fa['brief.json'],self.fb['brief.json']);self.assertNotEqual(self.fa['story.js'],self.fb['story.js'])
  self.assertEqual(self.ra['config_sha256'],'9c14907b4851f7e1fbdd9add993f636c897b7df5f01fa752eb2e25a02c90bab8')
  self.assertEqual(self.rb['config_sha256'],'ad6cd656e5cda09c3609ce38c86a71d6be084ea7ccee98af9e6770f7cdedb540')
  self.assertEqual(self.ra['sha256_fonte_adaptada'],'4041603e78239bd7d5dfadfcf4e0f76f7479892c1e0091bcbcfff5ff1340fecb')
  self.assertEqual(self.rb['sha256_fonte_adaptada'],'42cbd790e5180f62ae27d1077e1208632c2dcf7471d039ea53a511907bfcb965')
  self.assertEqual(uni.dispatch(self.ra)['NZ_STAGE'],'kinetic-black-stage')
 def test_closed_schema(self):
  for p in (piece(.47,.11,390),piece(.55,.11,390),piece(.48,.09,390),piece(.48,.13,390),piece(.48,.11,389),piece(.48,.11,411),piece(.48,.11,390.),piece(True,.11,390),piece('0.48',.11,390),{**piece(.48,.11,390),'extra':'bad'},{**piece(.48,.11,390),'parametros':{'angle0':.48,'damping':.11,'length':390,'__proto__':{}}}):
   with self.assertRaises((ValueError,TypeError)):decode(env(p))
  for x in ({**self.a,'schema':1},{**self.a,'schema':True},{**self.a,'origem_sha256':'0'*64},{**self.a,'operacao':'publish'},{**self.a,'pedido':{**self.a['pedido'],'motor':'reel-skills-line-graph'}}):
   with self.assertRaises((ValueError,TypeError)):decode(x)
  for bad in (gw.canonical(self.a).replace(b'"fps":60',b'"fps":60,"fps":60'),gw.canonical(self.a).replace(b'"damping":0.11',b'"damping":NaN')):
   with self.assertRaises(ValueError):gw.decode(bad)
 def test_tamper_and_history(self):
  self.assertEqual(k.check_bundle(self.ra,self.fa,self.src)[0],self.a);self.assertEqual(k.check_bundle(self.rb,self.fb,self.src)[0],self.b)
  for name in self.fa:
   if self.fa[name]!=self.fb[name]:
    with self.assertRaises(ValueError):k.check_bundle(self.ra,{**self.fa,name:self.fb[name]},self.src)
  for bad in (self.fb,{**self.fa,'extra':b'x'},{k:v for k,v in self.fa.items() if k!='story.js'}):
   with self.assertRaises(ValueError):k.check_bundle(self.ra,bad,self.src)
  with self.assertRaises(ValueError):k.check_bundle(self.ra,self.fa,self.src+b' ')
  self.assertEqual(gw.history_gate(self.b,[self.a]),self.b['origem_sha256'])
  for p in ({**self.b,'pedido':{**self.b['pedido'],'id':self.a['pedido']['id']}},{**self.b,'pedido':{**self.b['pedido'],'peca':self.a['pedido']['peca']}}):
   with self.assertRaises(ValueError):gw.history_gate(decode(p),[self.a])
 def test_receipt_gate_unit_only(self):
  bind={'config_sha256':self.ra['config_sha256'],'source_sha256':self.ra['sha256_fonte_adaptada'],'origin_sha256':self.ra['origem_sha256_declarado']}
  state={**bind,'samples':540};browser={**bind,'samples':540,'unique':540,'seek_pass':10,'physical_roi_min':14.8,'full_roi_min':5.18}
  rr={**self.ra,'estado':'state_checked','kit_lock':'PASS','kit_checkout':True,'check_nativo_estados':state,'check_nativo_browser':browser}
  uni.require_render(uni.browser_checked(rr))
  for y in ({**rr,'frames':576},{**rr,'check_nativo_browser':{**browser,'samples':576}},{**rr,'check_nativo_browser':{**browser,'physical_roi_min':7.99}},{**rr,'check_nativo_browser':{**browser,'config_sha256':self.rb['config_sha256']}},{**rr,'check_nativo_estados':{**state,'source_sha256':self.rb['sha256_fonte_adaptada']}},{**rr,'kit_checkout':False},{**rr,'check_nativo_browser':{**browser,'physical_roi_min':float('inf')}}):
   with self.assertRaises(ValueError):uni.browser_checked(y)
  for op in ('check','validar'):
   r,_=k.build(decode(env(piece(.48,.11,390),op,id='kinetic-a-'+op)),self.src)
   self.assertEqual(uni.dispatch(r)['NZ_NATIVE'],'0' if op=='validar' else '1')
   with self.assertRaises(ValueError):uni.require_render(r)
if __name__=='__main__':unittest.main()
