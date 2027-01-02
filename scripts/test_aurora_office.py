"""Synthetic evidence only, no Chrome/FFmpeg/media."""
import unittest,tempfile,pathlib,os,sys,shutil,types
from unittest.mock import patch
import nz_aurora_glass_fixture as f
import nz_aurora_office_qa as o
import nz_geo_edicao as edit
from test_aurora import req,PIN,ROOT
def w(p,x):p.write_bytes(f.canonical(x))
class Office(unittest.TestCase):
 def test_guard(self):
  with patch.dict(os.environ,{},clear=True),self.assertRaises(ValueError):o.runner_guard()
 def test_bound_metadata(self):
  x=f.decode(f.canonical(req(op='render')));b=f.canonical(x)
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   root=pathlib.Path(td);out=root/'gateway-out';out.mkdir();pin=root/o.PIN_REL;pin.parent.mkdir(parents=True);shutil.copytree(PIN,pin)
   receipt=f.stage(x,pin,out);inbox=root/'geo/gateway/inbox';inbox.mkdir(parents=True);p=inbox/'aurora-check.json';p.write_bytes(b)
   receipt.update(git_commit='1'*40,request_sha256=f.digest(b),history_entries=0,invalid_history_entries=0);edit.write_edit_kit(out,x,receipt)
   fake=types.SimpleNamespace(parse_history=lambda rows:([],0),resolve_request=lambda raw,prev:f.decode(raw),history_gate=lambda x,prev:f.digest(f.canonical(x['peca'])))
   with patch.dict(sys.modules,{'nz_geo_gateway':fake}),patch.dict(os.environ,{'GITHUB_SHA':'1'*40}),patch.object(o.subprocess,'check_output',return_value='1'*40+'\n'):
    o.bind_stage(root,receipt,'state')
    for k,v in [('request_sha256','0'*64),('git_commit','2'*40),('history_entries',True),('invalid_history_entries',1),('frames',576),('estado','checked'),('qa_artistico','PASS')]:
     with self.subTest(key=k),self.assertRaises(ValueError):o.bind_stage(root,{**receipt,k:v},'state')
    for path in (root/f.STAGE/'plan.js',out/'edicao/legendas.json',p,pin/'package.json'):
     old=path.read_bytes();path.write_bytes(old+b'x')
     with self.assertRaises(ValueError):o.bind_stage(root,receipt,'state')
     path.write_bytes(old)
 def test_browser_tamper(self):
  x=req();r,files=f.derive(x,PIN)
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   d=pathlib.Path(td);qa=[]
   for i in o.EXPECTED:
    b=b'\xff\xd8'+str(i).encode() # synthetic header only, no generated image
    (d/f'still-{i:03d}.jpg').write_bytes(b);qa.append({'f':i,'same':True,'stateEqual':True,'rgbaExact':True,'roiExact':True,'stillSha':f.digest(b),'luma':{'mean':40,'min':0,'max':95,'bright':.3},'state':{}})
   hs=[f.digest(str(i).encode()) for i in range(540)];n={'native':540,'fps':60,'duration':9,'unique':540,'adjacentDuplicates':0,'seconds':1,'hashes':hs}
   r['check_nativo_estados']={'state_sha256':'a'*64}
   ph={'samples':540,'unique':540,'roiMoved':530,'maxStatic':3,'lagRatios':[.1]*29,'minRatio':.1,'stateSha':'a'*64,'sourceFrameListSha':f.digest('\n'.join(hs).encode()),'planSha':r['sha256_plan_adaptado'],'sceneSha':r['sha256_fonte_adaptada'],'rendererSha':r['sha256_renderer_adaptado'],'checkOnly':True,'render_executado':False}
   for name,v in [('qa.json',qa),('physical.json',ph),('frames.json',n)]:w(d/name,v)
   e=o.browser_evidence(r,x,d);self.assertEqual(e['seek_pass'],10);self.assertEqual(e['samples'],540)
   for k,v in [('samples',True),('unique',539),('roiMoved',449),('maxStatic',30),('stateSha','0'*64),('rendererSha','0'*64),('render_executado',True),('minRatio',0.)]:
    w(d/'physical.json',{**ph,k:v})
    with self.subTest(key=k),self.assertRaises(ValueError):o.browser_evidence(r,x,d)
    w(d/'physical.json',ph)
   old=(d/'still-000.jpg').read_bytes();(d/'still-000.jpg').write_bytes(old+b'x')
   with self.assertRaises(ValueError):o.browser_evidence(r,x,d)
   (d/'still-000.jpg').write_bytes(old);w(d/'qa.json',qa[:-1])
   with self.assertRaises(ValueError):o.browser_evidence(r,x,d)
 def test_decoded_roi(self):
  from nz_aurora_roi import gate
  n=180*320
  with self.assertRaises(ValueError):gate(bytes(540*n))
  data=b''.join(bytes([i%250])*n for i in range(540));v=gate(data);self.assertEqual(v['moving_pairs'],539);self.assertEqual(v['max_static_frames'],0)
  with self.assertRaises(ValueError):gate(data[:-n])
 def test_decoded_timing(self):
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   p=pathlib.Path(td)/'decoded.md5';header='#tb 0: 1/60\n#dimensions 0: 720x1280\n';rows=[f'0, {i}, {i}, 1, 1382400, {i:032x}\n' for i in range(540)]
   p.write_text(header+''.join(rows));self.assertEqual(o.decoded(p),540)
   p.write_text(header+''.join(rows[:-1]+[rows[-2]]))
   with self.assertRaises(ValueError):o.decoded(p)
if __name__=='__main__':unittest.main()
