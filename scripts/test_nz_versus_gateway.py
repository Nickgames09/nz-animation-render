"""Versus integration tests on real Git entrypoint with fictional wheel rigs."""
import copy,hashlib,json,unittest,os
import test_nz_bar_gateway as base
import test_nz_line_gateway as line
import test_nz_timeline_gateway as timeline
from nz_geo_gateway import canonical,history_gate
from nz_versus_fixture import MOTOR,LOCK
from nz_bar_race_fixture import materialize_kit
def req(n=1,op='check'):
 p=dict(motor=MOTOR,tipo='prova',fps=60,tema='rodas-ilustrativas',raios=[72,108] if n==1 else [84,120],voltas_maior=2 if n==1 else 1)
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id=f'versus-generic-{n}-{op}',motor=MOTOR,peca=f'versus-generic-{n}',modo='prova'),origem_sha256=hashlib.sha256(canonical(p)).hexdigest(),peca=p)
def rehash(x):x['origem_sha256']=hashlib.sha256(canonical(x['peca'])).hexdigest();return x
class VersusIntegration(unittest.TestCase):
 def setUp(self):
  self.b=base.Integration();self.b.route_motor=MOTOR;self.b.stage_name='versus-stage';self.b.fixture_script='scripts/nz_versus_fixture.py';self.b.check_script='engines/reel/versus-gateway/check.cjs';self.b.setUp()
 def tearDown(self):self.b.tearDown()
 def test_two_datasets(self):
  a=req();o,s,r=self.b.entry(a);c=self.b.check(o,s);self.assertEqual(c['radii'],[72,108]);self.assertAlmostEqual(c['turns'][0],3);self.assertAlmostEqual(c['turns'][1],2);self.assertEqual(c['contacts'],1152)
  b=req(2);o,s,r2=self.b.entry(b);c2=self.b.check(o,s);self.assertEqual(c2['radii'],[84,120]);self.assertAlmostEqual(c2['turns'][0],120/84);self.assertAlmostEqual(c2['turns'][1],1);self.assertNotEqual(r['sha256_peca_canonica'],r2['sha256_peca_canonica']);self.assertEqual(r['sha256_fonte_adaptada'],r2['sha256_fonte_adaptada'])
  a=req(1,'render');o,s,r=self.b.entry(a);self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None});self.assertFalse(r['render_executado']);self.assertEqual(self.b.check(o,s)['samples'],576)
 def test_cross_motor_and_replay(self):
  for j,a in enumerate((base.req(),line.req(),timeline.req())):
   a['pedido']['peca']='versus-generic-'+str(j+1)
   f=self.b.inbox/(a['pedido']['id']+'.json');f.write_bytes(canonical(a));self.b.git('add',str(f.relative_to(self.b.root)));self.b.git('commit','-qm','synthetic cross-motor history')
  self.b.entry(req(),False);self.b.entry(req(2),False)
  y=req();y['pedido']['id']='versus-new';y['pedido']['peca']='versus-new';y['peca']['raios']=[60,96];rehash(y);self.b.entry(y)
  y['pedido']['id']='versus-dup';self.b.entry(y,False)
  y['pedido']['id']='versus-reslug';y['pedido']['peca']='versus-reslug';self.b.entry(y,False)
 def test_invalid(self):
  cases=[]
  for v in ([True,108],[60,121],[108,60],[60,120,72],[60.0,108]):
   a=req();a['peca']['raios']=v;cases.append(rehash(a))
  for k,v in [('voltas_maior',3),('voltas_maior',True),('tema','https://bad.example'),('texto','https://bad.example')]:
   a=req();a['peca'][k]=v;cases.append(rehash(a))
  for i,a in enumerate(cases):
   a['pedido']['id']='versus-bad-'+str(i);a['pedido']['peca']='versus-bad-'+str(i);self.b.entry(a,False)
  self.b.entry(req(2),False,attempt='2')
 def test_real_copy(self):
  import zipfile
  o,s,r=self.b.entry(req());self.b.check(o,s)
  k=self.b.root/'kit-versus-copy';k.mkdir();archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
  if archive:
   with zipfile.ZipFile(archive) as z:
    for path,h in LOCK.items():
     b=z.read('source/reel-skills/'+path);self.assertEqual(hashlib.sha256(b).hexdigest(),h);f=k/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
  else:
   (k/'template').mkdir();(k/'template/index.html').write_text('synthetic inert template');(k/'LICENSE').write_text('synthetic inert license')
  src=(s/'story.js').read_bytes();brief=(s/'brief.json').read_bytes();materialize_kit(k,src,brief);d=k/'nz'
  self.assertEqual({f.name for f in d.iterdir()},{'index.html','LICENSE','story.js','brief.js'});self.assertEqual((d/'index.html').read_bytes(),(k/'template/index.html').read_bytes());self.assertEqual((d/'LICENSE').read_bytes(),(k/'LICENSE').read_bytes());self.assertEqual((d/'story.js').read_bytes(),src)
  self.assertEqual((d/'brief.js').read_text(),'globalThis.STORY = '+json.dumps(json.loads(brief),ensure_ascii=False)+';\n')
if __name__=='__main__':unittest.main()
