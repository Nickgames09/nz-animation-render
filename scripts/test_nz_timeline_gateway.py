"""Timeline Rail actual entrypoint tests, synthetic process only."""
import copy,hashlib,json,unittest,os
import test_nz_bar_gateway as base
import test_nz_line_gateway as line
from nz_geo_gateway import canonical,history_gate
from nz_timeline_rail_fixture import MOTOR,LOCK
from nz_bar_race_fixture import materialize_kit
def req(n=1,op='check'):
 p=dict(motor=MOTOR,tipo='prova',fps=60,tema='ceramica-ilustrativa',duracoes_frames=[90,102,108,90,90,96] if n==1 else [108,84,96,108,96,84],acabamento='azul' if n==1 else 'verde')
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id=f'timeline-generic-{n}-{op}',motor=MOTOR,peca=f'timeline-generic-{n}',modo='prova'),origem_sha256=hashlib.sha256(canonical(p)).hexdigest(),peca=p)
def rehash(x):x['origem_sha256']=hashlib.sha256(canonical(x['peca'])).hexdigest();return x
class TimelineIntegration(unittest.TestCase):
 def setUp(self):
  self.b=base.Integration();self.b.route_motor=MOTOR;self.b.stage_name='timeline-rail-stage';self.b.fixture_script='scripts/nz_timeline_rail_fixture.py';self.b.check_script='engines/reel/timeline-rail-gateway/check.cjs';self.b.setUp()
 def tearDown(self):self.b.tearDown()
 def test_two_actual_timing_profiles(self):
  a=req();o,s,r=self.b.entry(a);c=self.b.check(o,s);self.assertEqual(c['frames_per_stage'],a['peca']['duracoes_frames']);self.assertEqual(c['finish'],'#6f9cbf')
  b=req(2);o,s,r2=self.b.entry(b);c2=self.b.check(o,s);self.assertEqual(c2['frames_per_stage'],b['peca']['duracoes_frames']);self.assertEqual(c2['finish'],'#6d9f85');self.assertNotEqual(r['sha256_peca_canonica'],r2['sha256_peca_canonica']);self.assertEqual(r['sha256_fonte_adaptada'],r2['sha256_fonte_adaptada'])
  a=req(1,'render');o,s,r=self.b.entry(a);self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None});self.assertFalse(r['render_executado']);self.assertEqual(self.b.check(o,s)['samples'],576)
 def test_cross_motor_history_and_replay(self):
  for a in (base.req(),line.req()):
   a['pedido']['peca']='timeline-generic-1' if a['pedido']['motor']==line.MOTOR else 'timeline-generic-2'
   f=self.b.inbox/(a['pedido']['id']+'.json');f.write_bytes(canonical(a));self.b.git('add',str(f.relative_to(self.b.root)));self.b.git('commit','-qm','synthetic cross-motor history')
  self.b.entry(req(),False);self.b.entry(req(2),False)
  x=req();x['pedido']['id']='timeline-new';x['pedido']['peca']='timeline-new';x['peca']['duracoes_frames']=[96,90,102,96,96,96];x['peca']['acabamento']='terracota';rehash(x);self.b.entry(x)
  y=copy.deepcopy(x);y['pedido']['id']='timeline-duplicate';self.b.entry(y,False)
  y['pedido']['id']='timeline-reslug';y['pedido']['peca']='timeline-reslug';self.b.entry(y,False)
 def test_invalid(self):
  cases=[]
  a=req();a['peca']['duracoes_frames'][0]=True;cases.append(rehash(a))
  a=req();a['peca']['duracoes_frames'][0]=71;cases.append(rehash(a))
  a=req();a['peca']['duracoes_frames'][0]+=1;cases.append(rehash(a))
  a=req();a['peca']['duracoes_frames'].append(96);cases.append(rehash(a))
  a=req();a['peca']['acabamento']='https://bad.example';cases.append(rehash(a))
  a=req();a['peca']['texto']='https://bad.example';cases.append(rehash(a))
  for i,a in enumerate(cases):
   a['pedido']['id']='timeline-bad-'+str(i);a['pedido']['peca']='timeline-bad-'+str(i);self.b.entry(a,False)
  self.b.entry(req(2),False,attempt='2')
 def test_real_copy(self):
  import zipfile
  o,s,r=self.b.entry(req());self.b.check(o,s)
  k=self.b.root/'kit-timeline-copy';k.mkdir();archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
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
