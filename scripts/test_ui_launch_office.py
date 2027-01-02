import copy,tempfile,unittest,hashlib,subprocess,json
from pathlib import Path
import nz_ui_launch_fixture as k
import nz_ui_launch_office_qa as q
from test_ui_launch import envelope,PIN
class Office(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);root=Path(self.tmp.name)
  self.r=k.stage(envelope(),PIN,root/'out');d=root/k.STAGE;self.s=k.check_local(d,self.r,PIN)['check_nativo_estados'];self.r['check_nativo_estados']=self.s
  self.native=dict(schema='nz-ui-launch-native-check/1',mode='check-only',samples=10,seek_exact=True,indices=q.SAMPLES,sha256=[hashlib.sha256(str(i).encode()).hexdigest() for i in q.SAMPLES],lag=[dict(f=i,mad=1.2) for i in range(30,540,15)],min=1.2,render_executado=False,compiled_sha256=self.r['sha256_scene_compilada'],publicacao=False,**{key:self.r[field] for key,field in q.BIND.items()})
  js="""const fs=require('fs'),vm=require('vm');const c={document:{readyState:'loading'},addEventListener:()=>{},Path2D:class{constructor(){return new Proxy({},{get:()=>()=>{}})}}};c.window=c;vm.createContext(c);for(const f of ['plan.js','story-kit.js','scene.js'])vm.runInContext(fs.readFileSync(f,'utf8'),c);console.log(JSON.stringify(JSON.parse(process.argv[1]).map(f=>c.nzStateAt(f/60))))"""
  states=json.loads(subprocess.check_output(['node','-e',js,json.dumps(q.SAMPLES)],cwd=d,text=True))
  self.seek=[dict(f=i,same=True,stateEqual=True,luma=dict(mean=60,min=10,max=250,bright=.3),state=st) for i,st in zip(q.SAMPLES,states)]
 def test_native_progress(self):
  q.state_evidence(self.r,self.s);b=q.browser_evidence(self.r,self.native,self.seek)
  self.assertEqual((b['samples'],b['seek_pass'],b['physical_samples'],b['physics_min']),(10,10,34,1.2))
 def test_state_tamper(self):
  for field,v in [('sequence','wrong'),('reverse',True),('samples',539),('history_physics',False),('maxPointerStep',48),('pixel_qa',True),('dragContacts',0),('source_sha256','a'*64)]:
   with self.assertRaises(ValueError,msg=field):q.state_evidence(self.r,self.s|{field:v})
 def test_browser_tamper(self):
  for field,v in [('indices',[0]*10),('sha256',['a'*64]*10),('min',.9),('origin_sha256','a'*64),('publicacao',True),('compiled_sha256','b'*64)]:
   with self.assertRaises(ValueError,msg=field):q.browser_evidence(self.r,self.native|{field:v},self.seek)
 def test_seek_contact_tamper(self):
  j=next(i for i,s in enumerate(self.seek) if s['state']['action']=='drag')
  for field,v in [('same',False),('stateEqual',False),('f',1)]:
   a=copy.deepcopy(self.seek);a[j][field]=v
   with self.assertRaises(ValueError,msg=field):q.browser_evidence(self.r,self.native,a)
  a=copy.deepcopy(self.seek);a[j]['state']['x']+=30
  with self.assertRaises(ValueError):q.browser_evidence(self.r,self.native,a)
  a=copy.deepcopy(self.seek);a[j]['state']['dropped']=True
  with self.assertRaises(ValueError):q.browser_evidence(self.r,self.native,a)
if __name__=='__main__':unittest.main()
