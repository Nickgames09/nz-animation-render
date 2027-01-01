import copy,hashlib,json,tempfile,unittest,sys
from pathlib import Path
from unittest.mock import patch
import nz_kinetic_quote_fixture as k
import nz_kinetic_quote_office_qa as q
from test_quote import envelope,PIN
sys.path.insert(0,str(Path(__file__).parent/'test_support'))
from nz_geo_edicao import write_edit_kit
def write(path,x):path.write_bytes(k.canonical(x))
def hashes(i):return hashlib.sha256(str(i).encode()).hexdigest()
def fake_browser(r,b):
 return dict(schema='nz-kinetic-quote-native-check/1',boundary=q.EXPECTED,sha256=[hashes(i) for i in q.EXPECTED],reverseSeeking=True,full_render=False,publicacao=False,qa_artistico='PENDENTE',assembled_sha256=r['sha256_assembled'],**{key:r[field] for key,field in q.BIND.items()},metrics=[dict(label=p[i],target=p[i+2],size=75,width=p[i+2],ascent=60,descent=0) for p in b['parts'] for i in range(2)],windows=[dict(start=a,end=z,ratio=.01,yellowDelta=50) for a,z in q.WINDOWS])
class Office(unittest.TestCase):
 def setUp(self):
  self.tmp=tempfile.TemporaryDirectory();self.addCleanup(self.tmp.cleanup);self.root=Path(self.tmp.name)
  self.x=envelope('render');self.r=k.stage(self.x,PIN,self.root/'gateway-out');self.st=self.root/k.STAGE
  self.b=q.read(self.st/'brief.json');self.loc=k.check_local(self.st,self.r,PIN)
  self.r.update(git_commit='1'*40,request_sha256='2'*64,history_entries=0,invalid_history_entries=0)
  self.o=self.root/'gateway-out';self.o.mkdir()
  write_edit_kit(self.o,self.x,self.r)
 def test_progress(self):
  expected,_=k.derive(self.x,PIN)
  q.receipt_bound(self.r,self.x,expected,'state')
  q.state_evidence(self.r,self.loc['check_nativo_estados'])
  self.r.update(estado='state_checked_local',kit_lock='PASS',kit_checkout=False,check_nativo_estados=self.loc['check_nativo_estados'])
  q.receipt_bound(self.r,self.x,expected,'browser')
  raw=fake_browser(self.r,self.b);e=q.browser_evidence(self.r,raw,self.b)
  self.r.update(estado='checked',kit_checkout=True,check_nativo=True,check_nativo_browser=e)
  q.receipt_bound(self.r,self.x,expected,'finish')
  self.assertEqual((e['samples'],e['glyph_metrics'],e['roi_windows']),(9,12,24))
 def test_receipt_tamper(self):
  expected,_=k.derive(self.x,PIN)
  for key,val in [('git_commit','wrong'),('edicao',{'peca.json':'a'*64}),('history_entries',True),('check_nativo',True),('estado','checked'),('sha256_peca_canonica','1'*64),('master',True),('originalidade','approved')]:
   with self.assertRaises(ValueError,msg=key):q.receipt_bound(self.r|{key:val},self.x,expected,'state')
 def test_browser_tamper(self):
  base=fake_browser(self.r,self.b)
  for key,val in [('sha256',['a'*64]*9),('boundary',[0,95]),('source_sha256','3'*64),('full_render',True),('publicacao',True),('assembled_sha256','4'*64)]:
   with self.assertRaises(ValueError,msg=key):q.browser_evidence(self.r,base|{key:val},self.b)
  for key,i,j,value in [('metrics',0,'label','foreign'),('metrics',0,'size',35),('metrics',0,'ascent',float('inf')),('windows',2,'yellowDelta',0),('windows',2,'ratio',.004),('windows',2,'end',False)]:
   a=copy.deepcopy(base);a[key][i][j]=value
   with self.assertRaises(ValueError,msg=j):q.browser_evidence(self.r,a,self.b)
 def test_state_tamper(self):
  e=self.loc['check_nativo_estados']
  for key,val in [('samples',575),('maxStep',3),('maxRotationStep',.004),('pixel_qa',True),('reverse_seeks',False),('origin_sha256','4'*64)]:
   with self.assertRaises(ValueError,msg=key):q.state_evidence(self.r,e|{key:val})
 def evidence(self):
  d=self.st/'out';d.mkdir();frames=d/'frames';frames.mkdir()
  for i in range(576):(frames/f'f{i:04d}.png').write_bytes(str(i).encode())
  hs=[hashes(i) for i in range(576)]
  write(d/'frames.json',{'nativeFrames':576,'nativeUnique':576,'sha256':hs})
  write(d/'determinism.json',{'frames':q.EXPECTED,'sha256':[hs[i] for i in q.EXPECTED],'reverseSeeking':True})
  write(d/'native-check.json',fake_browser(self.r,self.b))
  s=self.loc['check_nativo_estados'];self.r.update(check_nativo_estados=s)
  write(d/'physics.json',{'states':576,'starts':[dict(frame=j*96,beat=j,fill=0) for j in range(6)],'ends':[dict(frame=j*96+95,beat=j,fill=1) for j in range(6)],'maxStep':s['maxStep'],'maxRotationStep':s['maxRotationStep'],'boundary287To288':True,'cameraFixed':True})
  (d/'quality.log').write_text('test synthetic no flags')
  txt='#tb 0: 1/60\n#dimensions 0: 720x1280\n'+''.join(f'0, {i}, {i}, 1, 100, {hashlib.md5(str(i).encode()).hexdigest()}\n' for i in range(576))
  for n in ['decoded.md5','source-decoded.md5']:(d/n).write_text(txt)
  write(d/'ffprobe.json',{'streams':[dict(codec_type='video',width=720,height=1280,r_frame_rate='60/1',avg_frame_rate='60/1',nb_frames='576',color_space='bt709',color_transfer='bt709',color_primaries='bt709',pix_fmt='yuv420p',color_range='tv',duration='9.6')]})
  write(d/'pts.json',{'frames':[dict(best_effort_timestamp_time=f'{i/60:.6f}') for i in range(576)]})
  write(d/'roi.json',dict(roi=[0,56,180,164],windows=[dict(start=a,end=b,ratio=.01,yellowBefore=1,yellowAfter=51,yellowDelta=50) for a,b in q.WINDOWS],minRatio=.01,minYellowDelta=50))
  movie=d/q.MOVIE;movie.write_bytes(b'SYNTHETIC NONVIDEO TEST')
  write(d/'receipt.json',dict(schema='nz-kinetic-quote-cloud/1',source='satyaxbt/reel-skills@'+self.r['source_pin'],recovered_scene_sha256=self.r['sha256_fonte_historica'],native_kit_blob='46bb1c28b030a2e64519baba570974a88b7042e7',native_style_blob='406cacb1033e9ae364793a8c4797ae9b1b8ae8f4',native_frames=576,decoded_unique=576,encoded_fps=60,duration=9.6,manual_t_to_k=True,bt709=True,direct_RS_renderAt=False,audio=False,art_approved=False,publication=False,sha256=q.sha(movie)))
  return d
 def test_finish_synthetic(self):
  d=self.evidence();e=q.render_evidence(self.r,d);self.assertEqual(e['source_decoded_unique'],576)
  self.assertEqual(e['review_mp4_sha256'],q.sha(d/q.MOVIE))
  for name,mutate in [('quality.log',lambda _:b'freeze_start: 0'),('decoded.md5',lambda b:b.replace(b'0, 575, 575',b'0, 574, 574')),('frames/f0100.png',lambda _:b'bad'),(q.MOVIE,lambda _:b'wrong'),('pts.json',lambda b:b.replace(b'9.583333',b'9.500000'))]:
   p=d/name;old=p.read_bytes();p.write_bytes(mutate(old));self.assertNotEqual(p.read_bytes(),old)
   with self.assertRaises(ValueError,msg=name):q.render_evidence(self.r,d)
   p.write_bytes(old)
 def test_render_finish_blocks_malformed_export(self):
  d=self.evidence()
  for name,key,val in [('roi.json','minRatio',.004),('receipt.json','publication',True),('physics.json','boundary287To288',False)]:
   p=d/name;old=p.read_bytes();write(p,q.read(p)|{key:val})
   with self.assertRaises(ValueError,msg=key):q.render_evidence(self.r,d)
   p.write_bytes(old)
if __name__=='__main__':unittest.main()
