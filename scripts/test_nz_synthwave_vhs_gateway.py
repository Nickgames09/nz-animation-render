import unittest,tempfile,os,json,copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def mod():import nz_synthwave_vhs_fixture as m;return m
def request(v='direita',op='check'):
 m=mod();p={'motor':m.MOTOR,'tipo':'prova','fps':60,'parametros':{'perfil':v}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-vhs-a','peca':'unit-replay','motor':m.MOTOR,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Replay(unittest.TestCase):
 def test_exists(self):self.assertTrue((ROOT/'scripts/nz_synthwave_vhs_fixture.py').is_file(),'Closed route missing')
 def test_contract(self):
  m=mod()
  for op in ('validar','check','render'):
   x=request(op=op);r,f=m.build(x,m.originals(ROOT));self.assertEqual(m.decode(m.canonical(x)),x);self.assertFalse(r['publicacao']);self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
   self.assertRaises(ValueError,m.check_bundle,r,{**f,'brief.json':f['brief.json']+b' '},m.originals(ROOT))
  for v in (True,None,'free-text','https://example.invalid'):
   self.assertRaises(ValueError,m.decode,m.canonical(request(v)))
 def test_states(self):
  m=mod();a=m.check_boundaries(m.originals(ROOT));self.assertEqual(len(a),2)
  for c in a:
   self.assertEqual(c['unique'],540);self.assertEqual(c['reverse'],540);self.assertEqual(c['contacts'],1080);self.assertLess(c['maxGap'],1e-8);self.assertGreaterEqual(c['minClear'],20);self.assertLess(c['maxStep'],1)
 def test_decoded_controls_and_scope(self):
  from nz_synthwave_vhs_decoded_qa import verify_controls
  from nz_synthwave_vhs_office_qa import validate_scope
  self.assertRaises(ValueError,validate_scope,{'motor':'reel-skills-unknown'})
  raw=bytearray(180*320*3);x,y=360,640;rgb=(110,150,190);before=list(rgb+(255,))*25;hidden=[180,70,60,255]*25;at=(y//4*180+x//4)*3;raw[at:at+3]=bytes(rgb)
  row=dict(i=0,x=x,y=y,baselineHash='a'*64,restoredHash='a'*64,before=before,hidden=hidden,after=before,pixels=25,peak=130,mean=list(rgb))
  self.assertEqual(verify_controls(bytes(raw),[row],['a'*64],1,1)['decoded_control_checks'],1)
  row['restoredHash']='z'*64
  with self.assertRaises(ValueError):verify_controls(bytes(raw),[row],['a'*64],1,1)
 def test_native_gate_and_silent_receipt(self):
  m=mod();x=request();r,f=m.build(x,m.originals(ROOT))
  r.update(git_commit='a'*40,request_sha256='b'*64,history_entries=0,invalid_history_entries=0,edicao={k:'c'*64 for k in ('peca.json','montagem.json','parecer.json')})
  self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
  with self.assertRaises(ValueError):m.native_evidence(r)
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='b'*64,runtime_brief_sha256='c'*64);cases=m.check_boundaries(m.originals(ROOT))
  binds={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  r['check_nativo_estados']={'samples':540,'boundary_cases':2,'cases':cases,'selected':cases[0],**binds}
  # Synthetic receipt verifies the gate only; not a visual proof.
  r['check_nativo_browser']={'samples':540,'unique':540,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'exact_rounds':2,'actual_contacts':1080,'physical_unique':540,'historical_luma_samples':[{'i':i,'mean':20,'span':85,'bright':.15} for i in (0,66,134,168,230,300,372,430,480,539)],'physical_frame_list_sha256':'a'*64,'physical_changed':539,'physical_lag30_min':.26,'controls':10,'restored_exact':10,'max_contact_gap':0,'min_width':188,'min_control_pixels':12,'min_control_delta':8,'geometry_changed':539,'max_static_frames':0,'state_sha256':cases[0]['state_sha256'],'source_frame_list_sha256':'d'*64,'control_sha256':'e'*64,'centers_sha256':'f'*64,**binds}
  m.native_evidence(r)
  for k,v in [('unique',539),('actual_contacts',539),('max_contact_gap',.001),('physical_unique',539),('exact_rounds',1),('min_control_pixels',11),('geometry_changed',529)]:
   q=copy.deepcopy(r);q['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(q)
 def test_exact_request_identity(self):
  from unittest.mock import patch
  import nz_synthwave_vhs_office_qa as qa
  m=mod();p={'motor':m.MOTOR,'tipo':'prova','fps':60,'parametros':{'perfil':'direita'}}
  x={'schema':2,'destino':'github-public-review','operacao':'render','pedido':{'schema':1,'id':qa.REQUEST,'peca':qa.REQUEST,'motor':m.MOTOR,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
  raw=m.canonical(x)+b'\n';self.assertEqual(m.digest(raw),qa.REQUEST_SHA)
  r,_=m.build(x,m.originals(ROOT));r.update(estado='checked',git_commit='a'*40,request_sha256=qa.REQUEST_SHA)
  with patch.object(qa,'regular',return_value=raw),patch.object(qa,'runner_scope'),patch.dict(os.environ,{'GITHUB_SHA':'a'*40}),patch.object(qa,'run',side_effect=lambda args:((qa.REQUEST_BLOB if 'HEAD:' in args[-1] else 'a'*40)+'\n').encode()):
   qa.validate_identity(r)
   for k,v in [('git_commit','b'*40),('request_sha256','c'*64),('origem_sha256_declarado','d'*64),('master',True),('render_executado',True)]:
    with self.assertRaises(ValueError):qa.validate_identity({**r,k:v})
 def test_source_evidence_and_main(self):
  from unittest.mock import patch
  import nz_synthwave_vhs_office_qa as qa
  from types import SimpleNamespace
  import sys,hashlib
  with tempfile.TemporaryDirectory() as t:
   o=Path(t);v=o/'candidate.mp4';v.write_bytes(b'candidate')
   r={'check_nativo_browser':{'source_frame_list_sha256':qa.sha(('a'*64+'\n'+'b'*64).encode()),'control_sha256':qa.sha(b'[]'),'centers_sha256':qa.sha(b'[]'),'geometry_changed':1,'physical_frame_list_sha256':qa.sha(('a'*64+'\n'+'b'*64).encode())},'request_sha256':'a'*64,'git_commit':'b'*40,'origem_sha256_declarado':'c'*64,'config_sha256':'d'*64,'sha256_fonte_adaptada':'e'*64}
   for name in ('vhs-source-full-gate.log','vhs-source-gate.log'):(o/name).write_text('frame=   2 fps=60\n')
   md5='0,0,0,1,1,'+'a'*32+'\n0,1,1,1,1,'+'b'*32+'\n'
   (o/'vhs-source-decoded.md5').write_text(md5)
   (o/'vhs-controls.json').write_text('[]');(o/'vhs-centers.json').write_text('[]');(o/'native-hashes.txt').write_text('a'*64+'\n'+'b'*64+'\n');(o/'vhs-physical-hashes.txt').write_text('a'*64+'\n'+'b'*64+'\n')
   with patch.object(qa,'FRAMES',2):
    r['source_evidence']=qa.source_evidence(o,r)
    (o/'receipt.json').write_text(json.dumps(r))
    (o/'vhs-source-gate.log').write_text('frame=   2 fps=60\nfreeze_start: 0\n')
    with self.assertRaises(ValueError):qa.source_evidence(o,r)
    (o/'vhs-source-gate.log').write_text('frame=   2 fps=60\n')
    def fake_run(args):
     if args[0]=='ffprobe':
      if '-show_streams' in args:return json.dumps({'streams':[{'codec_type':'video','width':720,'height':1280,'r_frame_rate':'60/1','avg_frame_rate':'60/1','nb_frames':'2','color_range':'tv','color_space':'bt709','color_primaries':'bt709','color_transfer':'bt709'}]}).encode()
      return json.dumps({'frames':[{'best_effort_timestamp_time':'0'},{'best_effort_timestamp_time':'0.016667'}]}).encode()
     if 'framemd5' in args:return md5.encode()
     if 'rawvideo' in args:return b'\0'*(2*180*320*(3 if 'scale=180:320:flags=neighbor,format=rgb24' in args else 1))
     raise AssertionError(args)
    with patch.object(qa,'runner_scope'),patch.object(qa,'validate_identity'),patch('nz_geo_unified.require_render'),patch.object(qa,'run',side_effect=fake_run),patch.object(qa.subprocess,'run',return_value=SimpleNamespace(stderr='ok',returncode=0)),patch.object(qa,'verify_controls',return_value={}),patch.object(qa,'verify_roi',return_value={}),patch.object(qa,'perceptual',return_value={'median_luma_delta':1,'near_fraction_lt_0_25':0}),patch.object(sys,'argv',['qa','--candidate',str(v),'--out',str(o)]):
     qa.main()
    final=json.loads((o/'receipt.json').read_text());self.assertTrue(final['proof_only']);self.assertFalse(final['gateway_ready']);self.assertFalse(final['publicacao']);self.assertEqual(final['source_evidence'],r['source_evidence']);self.assertTrue((o/'review.mp4').is_file())
 def test_archive_geometry(self):
  m=mod();archive=os.getenv('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('Optional archived native kit; CI exact checkout mandatory')
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);out=p/'gateway-out';out.mkdir();x=request();r=m.stage(x,ROOT,out);rec=out/'receipt.json';rec.write_bytes(m.canonical(r));q=m.check_kit(None,Path(archive),p/'synthwave-vhs-stage',rec)
   self.assertEqual(q['selected']['contacts'],1080);self.assertFalse(json.loads(rec.read_text())['kit_checkout'])
if __name__=='__main__':unittest.main()
