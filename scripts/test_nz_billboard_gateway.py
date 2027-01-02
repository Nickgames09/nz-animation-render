import unittest,tempfile,os,json,copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def mod():import nz_billboard_fixture as m;return m
def request(v='trilho-curto',op='check'):
 m=mod();p={'motor':m.MOTOR,'tipo':'prova','fps':60,'parametros':{'trilho':v}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-board-a','peca':'unit-board','motor':m.MOTOR,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Board(unittest.TestCase):
 def test_exists(self):self.assertTrue((ROOT/'scripts/nz_billboard_fixture.py').is_file(),'Closed route missing')
 def test_contract(self):
  m=mod()
  for op in ('validar','check','render'):
   x=request(op=op);r,f=m.build(x,m.originals(ROOT));self.assertEqual(m.decode(m.canonical(x)),x);self.assertFalse(r['publicacao']);self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
   self.assertRaises(ValueError,m.check_bundle,r,{**f,'brief.json':f['brief.json']+b' '},m.originals(ROOT))
  for v in (True,None,'free-text','http://example.invalid'):
   self.assertRaises(ValueError,m.decode,m.canonical(request(v)))
 def test_states(self):
  m=mod();a=m.check_boundaries(m.originals(ROOT));self.assertEqual(len(a),2)
  for c in a:
   self.assertEqual(c['unique'],540);self.assertEqual(c['reverse'],540);self.assertEqual(c['ground_contacts'],2160);self.assertGreater(c['occlusion_checks'],540);self.assertGreater(c['aperture_checks'],540);self.assertEqual(c['plane_collisions'],0);self.assertEqual(c['camera_rotations'],0)
 def test_decoded_color_class(self):
  from nz_billboard_decoded_qa import verify_decoded_probes,PALETTE
  raw=bytearray(180*320*3);rows=[]
  for j,(front,kind) in enumerate([(0,'layer'),(1,'layer'),(2,'layer'),(3,'layer'),(0,'occlusion'),(1,'aperture')]):
   x,y=80+j*16,400;rgb=PALETTE[front];i=(y//4*180+x//4)*3;raw[i:i+3]=bytes(rgb)
   rows.append({'px':x,'py':y,'front':front,'kind':kind,'expected':list(rgb),'rgba':list(rgb)+[255],'error':0,'hits':[front,3] if kind=='occlusion' else [front],'holes':[0] if kind=='aperture' else []})
  q=verify_decoded_probes(bytes(raw),[{'i':0,'colors':rows}],1);self.assertEqual(q['decoded_color_checks'],6)
  raw[(400//4*180+80//4)*3:(400//4*180+80//4)*3+3]=bytes(PALETTE[1])
  with self.assertRaises(ValueError):verify_decoded_probes(bytes(raw),[{'i':0,'colors':rows}],1)
 def test_silent_receipt_and_gate_tamper(self):
  m=mod();x=request();r,f=m.build(x,m.originals(ROOT))
  r.update(git_commit='a'*40,request_sha256='b'*64,history_entries=0,invalid_history_entries=0,edicao={k:'c'*64 for k in ('peca.json','montagem.json','parecer.json')})
  self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
  with self.assertRaises(ValueError):m.native_evidence(r)
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='b'*64,runtime_brief_sha256='c'*64)
  cases=m.check_boundaries(m.originals(ROOT))
  binds={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  # Synthetic browser receipt tests gate only; not a browser pass.
  r['check_nativo_estados']={'samples':540,'boundary_cases':2,'cases':cases,'selected':cases[0],'geometry':{'alpha_layers':4,'projection_checks':17280,'actual_contacts':4320,'max_screen':.97,'max_error':1e-12,'texture_2x':True,'painted_contacts':4,'min_texture_ratio':2.05},**binds}
  r['check_nativo_browser']={'samples':540,'unique':540,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'projection_checks':2160,'actual_base_contacts':2160,'actual_alpha_checks':3240,'actual_occlusion_checks':540,'actual_aperture_checks':540,'geometry_changed':539,'max_static_frames':0,'max_rgb_error':0,'state_sha256':cases[0]['state_sha256'],'source_frame_list_sha256':'d'*64,'probe_sha256':'e'*64,**binds}
  m.native_evidence(r)
  for k,v in [('unique',539),('native_1to1_rgba_seek_exact',True),('actual_aperture_checks',539),('actual_alpha_checks',None),('max_rgb_error',7),('geometry_changed',529)]:
   q=copy.deepcopy(r);q['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(q)
 def test_archive_geometry(self):
  m=mod();archive=os.getenv('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('Optional archived native kit; CI pinned checkout mandatory')
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);out=p/'gateway-out';out.mkdir();x=request();r=m.stage(x,ROOT,out);rec=out/'receipt.json';rec.write_bytes(m.canonical(r));q=m.check_kit(None,Path(archive),p/'billboard-stage',rec);self.assertGreaterEqual(q['geometry']['projection_checks'],17280);self.assertFalse(json.loads(rec.read_text())['kit_checkout'])
if __name__=='__main__':unittest.main()
