"""Synthetic PAPER profile: real append-only gateway entrypoint regression."""
import copy,json,unittest
import test_nz_bar_gateway as base
from paper_object_planner import *
from nz_geo_gateway import history_gate
def candidate(n):
 # Two different hypothetical compositions; 10 shots, 60s at original source30.
 kind='mail' if n==1 else 'bird'
 actors=[{'id':'a','kind':kind,'size':40},{'id':'b','kind':'star','size':48}]
 ay=[330,850,430,825,370,835,400,810,340,840,390];by=[840,290,800,310,850,320,810,300,820,290,850]
 a=[];b=[]
 for i,(ya,yb) in enumerate(zip(ay,by)):
  a.append([220+(i%2)*20,ya,0 if i%2==0 else 30,(50 if i%3==2 else 0) if kind=='mail' else 0])
  b.append([520-(i%2)*20,yb,-30 if i%2 else 20,0])
 if n==2:
  # Different trajectory as well as actor kind.
  a[2]=[235,390,-30,0];a[3]=[220,810,20,0];b[2]=[510,825,35,0];b[3]=[525,330,-25,0]
 shots=[{'id':i+1,'frames':180,'fundo':'mesa' if i<5 else 'noite','poses':[{'id':'a','de':a[i],'para':a[i+1]},{'id':'b','de':b[i],'para':b[i+1]}]} for i in range(10)]
 p={'motor':MOTOR,'tipo':'episodio-autonomia','perfil':PROFILE,'tema':'composicao-ficticia','fps':30,'total_frames':1800,'atores':actors,'planos':shots}
 x={'schema':2,'destino':'github-public-review','operacao':'validar','origem_sha256':digest(canonical(p)),'pedido':{'schema':1,'id':f'dot-paper-object-fixture-{n:02d}','modo':'episodio-autonomia','motor':MOTOR,'peca':f'dot-paper-object-synthetic-{n:02d}'},'peca':p}
 y=copy.deepcopy(x);y['pedido']['id']=f'dot-paper-object-pilot-{n:02d}';y['operacao']='piloto';y['plano_id']=2 if n==1 else 3
 return x,y

def revised(n):
 x,y=candidate(n);sel=y['plano_id'];p=x['peca'];p['planos'][sel-1]['frames']=132;p['planos'][8]['frames']+=24;p['planos'][9]['frames']+=24
 x['pedido']['id']=f'dot-paper-object-fixture-{n:02d}-timing2';x['pedido']['peca']=f'dot-paper-object-synthetic-{n:02d}-timing2';x['origem_sha256']=digest(canonical(p))
 y=copy.deepcopy(x);y['pedido']['id']=f'dot-paper-object-pilot-{n:02d}-timing2';y['operacao']='piloto';y['plano_id']=sel
 return x,y
class PaperIntegration(unittest.TestCase):
 def setUp(self):
  self.b=base.Integration();self.b.route_motor=MOTOR;self.b.only_profile=PROFILE;self.b.stage_name='paper-object-stage';self.b.setUp()
 def tearDown(self):self.b.tearDown()
 def test_two_real_validate_pilot_sequences(self):
  for n in [1,2]:
   x,y=revised(n);o,s,r=self.b.entry(x);self.assertEqual(r['estado'],'validated');self.assertFalse(s.exists());self.assertEqual(r['frames_peca'],1800)
   o,s,r2=self.b.entry(y);self.assertEqual(r2['estado'],'paper_object_ready');self.assertEqual(r2['sha256_peca_canonica'],r['sha256_peca_canonica']);self.assertEqual(r2['render_interval'],{'start_frame':180 if n==1 else 360,'frames':132,'shot_id':2 if n==1 else 3})
   self.assertFalse(r2['render_executado']);self.assertEqual(json.loads((s/'brief.json').read_bytes())['data']['total_frames'],1800)
 def test_first_pilot_denied(self):
  x,y=revised(1);self.b.entry(y,False)
 def test_bad_profile_code_and_replay(self):
  x,y=revised(1);self.b.entry(x);self.b.entry(y)
  z=copy.deepcopy(y);z['pedido']['id']='dot-paper-duplicate';self.b.entry(z,False)
  w,_=revised(2);w['peca']['codigo']='eval("bad")';w['origem_sha256']=digest(canonical(w['peca']));self.b.entry(w,False)
 def test_actual_assembly_and_copy_from_verified_archive(self):
  import os,zipfile
  from pathlib import Path
  from nz_paper_object_fixture import assemble,check_full_state,NATIVE
  from nz_bar_race_fixture import verify_pinned_kit,materialize_kit,PIN,ROOT
  archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('actual runtime checked in native pilot job')
  x,y=revised(1);self.b.entry(x);o,s,r=self.b.entry(y)
  e=ROOT/'engines/reel/paper-object-gateway';lock=json.loads((e/'runtime-lock.json').read_bytes())
  native=verify_pinned_kit(None,Path(archive),lock['files'],PIN,NATIVE);src=assemble(native,e)
  self.assertEqual(digest(src.encode()),'c9e702c7b565e59de446d52b502182f52ddfda12bbe5e4f0c13a601e5570a898')
  (s/'story.js').write_text(src)
  self.assertEqual(check_full_state(s,x['peca'],schedule(x['peca'])[y['plano_id']-1],e),3600)
  kit=self.b.root/'kit-copy';kit.mkdir()
  with zipfile.ZipFile(archive) as z:
   for path,h in lock['files'].items():
    raw=z.read('source/reel-skills/'+path);self.assertEqual(digest(raw),h);f=kit/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(raw)
  materialize_kit(kit,src.encode(),(s/'brief.json').read_bytes())
  self.assertEqual((kit/'nz'/'story.js').read_text(),src)
  self.assertEqual((kit/'nz'/'index.html').read_bytes(),(kit/'template'/'index.html').read_bytes())
 def test_cross_motor_global(self):
  old=base.req();old['pedido']['peca']=revised(1)[0]['pedido']['peca']
  f=self.b.inbox/(old['pedido']['id']+'.json');f.write_bytes(canonical(old));self.b.git('add',str(f.relative_to(self.b.root)));self.b.git('commit','-qm','synthetic cross-motor history')
  self.b.entry(revised(1)[0],False)
if __name__=='__main__':unittest.main()
