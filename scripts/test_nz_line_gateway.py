"""Line Graph integration tests at the shared real Git entrypoint (synthetic only)."""
import copy,hashlib,json,unittest,os
from pathlib import Path
import test_nz_bar_gateway as base
from nz_geo_gateway import canonical,history_gate
from nz_line_graph_fixture import MOTOR,LOCK
from nz_bar_race_fixture import materialize_kit
def req(n=1,op='check'):
 a=[15,14,13,18,29,34,30,24,19] if n==1 else [27,25,22,24,26,30,29,25,24]
 b=[23,21,20,24,25,27,25,22,21] if n==1 else [18,17,16,21,29,36,30,22,17]
 p=dict(motor=MOTOR,tipo='prova',fps=60,tema='temperaturas-ficticias',curvas={'A':a,'B':b})
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id=f'line-generic-{n}-{op}',motor=MOTOR,peca=f'line-generic-{n}',modo='prova'),origem_sha256=hashlib.sha256(canonical(p)).hexdigest(),peca=p)
def rehash(x):x['origem_sha256']=hashlib.sha256(canonical(x['peca'])).hexdigest();return x
class LineIntegration(unittest.TestCase):
 def setUp(self):
  self.b=base.Integration()
  self.b.route_motor=MOTOR;self.b.stage_name='line-graph-stage'
  self.b.fixture_script='scripts/nz_line_graph_fixture.py';self.b.check_script='engines/reel/line-graph-gateway/check.cjs'
  self.b.setUp()
 def tearDown(self):self.b.tearDown()
 def test_two_datasets_at_entrypoint(self):
  a=req();o,s,r=self.b.entry(a);c=self.b.check(o,s);self.assertEqual(c['final'],[19,21]);self.assertEqual(c['verified_values'],1152);self.assertEqual(c['changed'],575);self.assertEqual(c['knots'],18)
  b=req(2);o,s,r2=self.b.entry(b);c2=self.b.check(o,s);self.assertEqual(c2['final'],[24,17]);self.assertNotEqual(r['sha256_peca_canonica'],r2['sha256_peca_canonica']);self.assertEqual(r['sha256_fonte_adaptada'],r2['sha256_fonte_adaptada'])
  a=req(1,'render');o,s,r=self.b.entry(a);self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None});self.assertFalse(r['render_executado']);self.assertEqual(self.b.check(o,s)['samples'],576)
 def test_cross_motor_history_and_replay(self):
  a=base.req();a['pedido']['peca']='line-generic-1'
  f=self.b.inbox/(a['pedido']['id']+'.json');f.write_bytes(canonical(a));self.b.git('add',str(f.relative_to(self.b.root)));self.b.git('commit','-qm','synthetic bar history')
  self.b.entry(req(),False)
  x=req(2);self.assertRaises(ValueError,history_gate,dict(x,pedido={**x['pedido'],'id':a['pedido']['id']}),[a])
  self.b.entry(x)
  y=copy.deepcopy(x);y['pedido']['id']='line-generic-duplicate';self.b.entry(y,False)
  y['pedido']['id']='line-generic-reslug';y['pedido']['peca']='line-generic-reslug';self.b.entry(y,False)
 def test_invalid_and_replay_attempt(self):
  cases=[]
  a=req();a['peca']['curvas']['A'][0]=True;cases.append(rehash(a))
  a=req(2);a['peca']['curvas']['B'].append(20);cases.append(rehash(a))
  a=req();a['peca']['tema']='https://bad.example';cases.append(rehash(a))
  a=req(2);a['peca']['url']='https://bad.example';cases.append(rehash(a))
  a=req();a['peca']['curvas']['A'][0]=41;cases.append(rehash(a))
  for i,a in enumerate(cases):
   a['pedido']['id']='line-bad-'+str(i);a['pedido']['peca']='line-bad-'+str(i);self.b.entry(a,False)
  self.b.entry(req(2),False,attempt='2')
 def test_real_copy_paths(self):
  import zipfile
  o,s,r=self.b.entry(req());self.b.check(o,s)
  k=self.b.root/'kit-line-copy';k.mkdir();archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
  if archive:
   with zipfile.ZipFile(archive) as z:
    for path,h in LOCK.items():
     b=z.read('source/reel-skills/'+path);self.assertEqual(hashlib.sha256(b).hexdigest(),h)
     f=k/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
  else:
   (k/'template').mkdir();(k/'template/index.html').write_text('synthetic inert template');(k/'LICENSE').write_text('synthetic inert license')
  src=(s/'story.js').read_bytes();brief=(s/'brief.json').read_bytes();materialize_kit(k,src,brief);d=k/'nz'
  self.assertEqual({f.name for f in d.iterdir()},{'index.html','LICENSE','story.js','brief.js'})
  self.assertEqual((d/'index.html').read_bytes(),(k/'template/index.html').read_bytes());self.assertEqual((d/'LICENSE').read_bytes(),(k/'LICENSE').read_bytes());self.assertEqual((d/'story.js').read_bytes(),src)
  self.assertEqual((d/'brief.js').read_text(),'globalThis.STORY = '+json.dumps(json.loads(brief),ensure_ascii=False)+';\n')
if __name__=='__main__':unittest.main()
