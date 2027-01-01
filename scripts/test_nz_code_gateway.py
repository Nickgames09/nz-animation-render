"""Code Live Split restricted data integration. No custom source is executed."""
import copy,hashlib,json,unittest,os
import test_nz_bar_gateway as base
import test_nz_line_gateway as line
import test_nz_timeline_gateway as timeline
import test_nz_versus_gateway as versus
from nz_geo_gateway import canonical,history_gate
from nz_code_live_fixture import MOTOR,LOCK
from nz_bar_race_fixture import materialize_kit
def req(n=1,op='check'):
 p=dict(motor=MOTOR,tipo='prova',fps=60,tema='desenho-restrito',parametros=[5,144] if n==1 else [6,156],paleta='sky' if n==1 else 'rose')
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id=f'code-generic-{n}-{op}',motor=MOTOR,peca=f'code-generic-{n}',modo='prova'),origem_sha256=hashlib.sha256(canonical(p)).hexdigest(),peca=p)
def rehash(x):x['origem_sha256']=hashlib.sha256(canonical(x['peca'])).hexdigest();return x
class CodeIntegration(unittest.TestCase):
 def setUp(self):
  self.b=base.Integration();self.b.route_motor=MOTOR;self.b.stage_name='code-live-stage';self.b.fixture_script='scripts/nz_code_live_fixture.py';self.b.check_script='engines/reel/code-live-split-gateway/check.cjs';self.b.setUp()
 def tearDown(self):self.b.tearDown()
 def test_two_real_datasets(self):
  a=req();o,s,r=self.b.entry(a);c=self.b.check(o,s);self.assertEqual(c['final']['dots'],5);self.assertEqual([q['r'] for q in c['final']['rings']],[84,144,204]);self.assertEqual(c['palette'],'sky');self.assertEqual(c['deletion_tests'],3)
  b=req(2);o,s,r2=self.b.entry(b);c2=self.b.check(o,s);self.assertEqual(c2['final']['dots'],6);self.assertEqual([q['r'] for q in c2['final']['rings']],[96,156,216]);self.assertEqual(c2['palette'],'rose');self.assertNotEqual(r['sha256_peca_canonica'],r2['sha256_peca_canonica']);self.assertEqual(r['sha256_fonte_adaptada'],r2['sha256_fonte_adaptada'])
  a=req(1,'render');o,s,r=self.b.entry(a);self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None});self.assertFalse(r['render_executado']);self.assertEqual(self.b.check(o,s)['samples'],576)
 def test_cross_motor_and_replay(self):
  for j,a in enumerate((base.req(),line.req(),timeline.req(),versus.req())):
   a['pedido']['peca']='code-generic-'+str(j+1)
   f=self.b.inbox/(a['pedido']['id']+'.json');f.write_bytes(canonical(a));self.b.git('add',str(f.relative_to(self.b.root)));self.b.git('commit','-qm','synthetic cross-motor history')
  self.b.entry(req(),False);self.b.entry(req(2),False)
  x=req();x['pedido']['id']='code-new';x['pedido']['peca']='code-new';x['peca']['parametros']=[6,150];x['peca']['paleta']='mint';rehash(x);self.b.entry(x)
  x['pedido']['id']='code-dup';self.b.entry(x,False)
  x['pedido']['id']='code-reslug';x['pedido']['peca']='code-reslug';self.b.entry(x,False)
 def test_reject_user_code_injection(self):
  cases=[]
  for v in ([True,144],[5,100],[5,'144'],[5,144,3],['dots(5);',144],[6.0,150],{'dots':5},'dots(5);'):
   a=req();a['peca']['parametros']=v;cases.append(rehash(a))
  for k,v in [('paleta','constructor'),('paleta','mint");evil()'),('paleta','https://bad.example'),('tema','anythingElse();'),('dsl','dots(5);'),('code','eval("bad")'),('ops',['join()']),('url','https://bad.example'),('path','../../file'),('texto','arbitrary text')]:
   a=req();a['peca'][k]=v;cases.append(rehash(a))
  for i,a in enumerate(cases):
   a['pedido']['id']='code-bad-'+str(i);a['pedido']['peca']='code-bad-'+str(i);self.b.entry(a,False)
  self.b.entry(req(2),False,attempt='2')
 def test_real_copy(self):
  import zipfile
  o,s,r=self.b.entry(req());self.b.check(o,s)
  k=self.b.root/'kit-code-copy';k.mkdir();archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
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
