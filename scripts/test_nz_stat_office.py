"""Synthetic office evidence and tamper checks; no media, network, FFmpeg or browser."""
import unittest, tempfile, pathlib, json, os, sys, shutil, types, hashlib
from unittest.mock import patch
import nz_stat_reveal_fixture as s
import nz_stat_office_qa as o
import nz_geo_edicao as edit
from test_nz_stat_candidate import req,PIN
ROOT=pathlib.Path(__file__).resolve().parent
def w(p,x):p.write_bytes(s.canonical(x))
class Office(unittest.TestCase):
 def test_runner_guard(self):
  with patch.dict(os.environ,{},clear=True),self.assertRaises(ValueError):o.runner_guard()
 def test_bound_metadata(self):
  x=s.decode(s.canonical(req(op='render'))); b=s.canonical(x)
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   r=pathlib.Path(td);out=r/'gateway-out';out.mkdir()
   pin=r/o.PIN_REL;pin.parent.mkdir(parents=True);shutil.copytree(PIN,pin)
   receipt=s.stage(x,pin,out)
   inbox=r/'geo/gateway/inbox';inbox.mkdir(parents=True);p=inbox/'stat-check.json';p.write_bytes(b)
   receipt.update(git_commit='1'*40,request_sha256=s.digest(b),history_entries=0,invalid_history_entries=0);edit.write_edit_kit(out,x,receipt)
   fake=types.SimpleNamespace(parse_history=lambda rows:([],0),resolve_request=lambda raw,prev:s.decode(raw),history_gate=lambda x,prev:s.digest(s.canonical(x['peca'])))
   with patch.dict(sys.modules,{'nz_geo_gateway':fake}),patch.dict(os.environ,{'GITHUB_SHA':'1'*40}),patch.object(o.subprocess,'check_output',return_value='1'*40+'\n'):
    o.bind_stage(r,receipt,'state')
    for key,value in [('git_commit','2'*40),('request_sha256','0'*64),('history_entries',True),('invalid_history_entries',1),('fps',30),('estado','checked'),('qa_artistico','PASS')]:
     with self.subTest(key=key),self.assertRaises(ValueError):o.bind_stage(r,{**receipt,key:value},'state')
    # Explicit stage, edit kit and input tamper tests.
    for f in (r/s.STAGE/'scene.js',out/'edicao/guia.srt',p,pin/'package.json'):
     original=f.read_bytes();f.write_bytes(original+b' ')
     with self.assertRaises(ValueError):o.bind_stage(r,receipt,'state')
     f.write_bytes(original)
 def test_browser_and_tamper(self):
  x=req();r,files=s.derive(x,PIN)
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   d=pathlib.Path(td);q={'frames':o.EXPECTED,'sha256':[],'reverseSeeking':True}
   for i in o.EXPECTED:
    b=b'\x89PNG\r\n\x1a\n'+str(i).encode() # synthetic signature/hash bytes, not a generated image
    (d/f'still-{i}.png').write_bytes(b);q['sha256'].append(s.digest(b))
   motion=b'[]';(d/'motion.json').write_bytes(motion)
   r['check_nativo_estados']={'pair_checks':200,'state_sha256':s.digest(motion),'min_axis':56.,'max_step':9.2}
   ph={'states':576,'pairChecks':200,'penetrations':0,'minAxisSeparation':56.,'paintedExtent':47,'maxStep':9.2,'countTransitions':list(range(19)),'final':[3,4,5,6],'total':18,'cameraFixed':True}
   c={'mode':'check-only','samples':8,'seek_exact':True,'physical_samples':576,'render_executado':False,'source_sha256':r['sha256_fonte_adaptada'],'brief_sha256':r['sha256_brief_canonica'],'renderer_sha256':r['sha256_renderer_adaptado']}
   for n,v in [('determinism.json',q),('physics.json',ph),('check-only.json',c)]:w(d/n,v)
   ev=o.browser_evidence(r,x,d);self.assertEqual(ev['seek_pass'],8);self.assertEqual(ev['physical_samples'],576)
   for name,base,key,value in [('determinism.json',q,'reverseSeeking',False),('physics.json',ph,'penetrations',1),('physics.json',ph,'final',[4,4,4,6]),('check-only.json',c,'samples',True),('check-only.json',c,'renderer_sha256','0'*64)]:
    w(d/name,{**base,key:value})
    with self.subTest(key=key),self.assertRaises(ValueError):o.browser_evidence(r,x,d)
    w(d/name,base)
   for name in ('motion.json','still-0.png'):
    path=d/name;old=path.read_bytes();path.write_bytes(old+b'x')
    with self.assertRaises(ValueError):o.browser_evidence(r,x,d)
    path.write_bytes(old)
   (d/'unexpected').write_text('x')
   with self.assertRaises(ValueError):o.browser_evidence(r,x,d)
 def test_decoded_grid(self):
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   p=pathlib.Path(td)/'frames.md5';header='#tb 0: 1/60\n#dimensions 0: 720x1280\n'
   rows=[f'0, {i}, {i}, 1, 1382400, {i:032x}\n' for i in range(576)]
   p.write_text(header+''.join(rows));self.assertEqual(o.decoded(p),576)
   for bad in (rows[:-1],rows[:-1]+[rows[-2]],rows[:-1]+[rows[-1].replace('575, 575','574, 575')]):
    p.write_text(header+''.join(bad))
    with self.assertRaises(ValueError):o.decoded(p)
 def test_video_probe(self):
  v={'codec_type':'video','width':720,'height':1280,'r_frame_rate':'60/1','avg_frame_rate':'60/1','nb_frames':'576','color_space':'bt709','color_transfer':'bt709','color_primaries':'bt709','color_range':'tv','pix_fmt':'yuv420p'}
  m={'streams':[v],'format':{'duration':'9.6'}};pts={'frames':[{'best_effort_timestamp_time':f'{i/60:.6f}'} for i in range(576)]}
  o.video_probe(m,pts)
  for k,z in [('pix_fmt','rgb24'),('color_space','bt470bg'),('nb_frames','575'),('r_frame_rate','30/1')]:
   with self.assertRaises(ValueError):o.video_probe({**m,'streams':[{**v,k:z}]},pts)
  with self.assertRaises(ValueError):o.video_probe(m,{'frames':pts['frames'][:-1]})
if __name__=='__main__':unittest.main()
