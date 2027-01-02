import unittest,tempfile,os,json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def mod():import nz_lego_brick_fixture as m;return m
def request(v='ponte-estreita',op='check'):
 m=mod();p={'motor':m.MOTOR,'tipo':'prova','fps':60,'parametros':{'montagem':v}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-brick-a','peca':'unit-brick','motor':m.MOTOR,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Brick(unittest.TestCase):
 def test_exists(self):
  self.assertTrue((ROOT/'scripts/nz_lego_brick_fixture.py').is_file(),'Closed route missing')
 def test_contract_tamper(self):
  m=mod()
  for op in ('validar','check','render'):
   x=request(op=op);self.assertEqual(m.decode(m.canonical(x)),x)
   r,f=m.build(x,m.originals(ROOT));self.assertEqual(r['frames'],540);self.assertFalse(r['publicacao']);self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
   self.assertRaises(ValueError,m.check_bundle,r,{**f,'brief.json':f['brief.json']+b' '},m.originals(ROOT))
  for v in (True,None,'http://example.invalid','rocket','free-text'):
   self.assertRaises(ValueError,m.decode,m.canonical(request(v)))
  x=request();x['peca']['parametros']['extra']='no';x['origem_sha256']=m.digest(m.canonical(x['peca']));self.assertRaises(ValueError,m.decode,m.canonical(x))
 def test_silent_receipt_has_no_caption_files(self):
  m=mod();x=request();r,f=m.build(x,m.originals(ROOT))
  r.update(git_commit='a'*40,request_sha256='b'*64,history_entries=0,invalid_history_entries=0,edicao={k:'c'*64 for k in ('peca.json','montagem.json','parecer.json')})
  self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
  r['edicao']['guia.srt']='d'*64
  with self.assertRaises(ValueError):m.check_bundle(r,f,m.originals(ROOT))
 def test_states(self):
  m=mod();cases=m.check_boundaries(m.originals(ROOT))
  self.assertEqual(len(cases),2);self.assertEqual(len(set(c['trajectory_sha256'] for c in cases)),2)
  for c in cases:
   self.assertEqual(c['unique'],540);self.assertEqual(c['reverse'],540);self.assertEqual(c['landings'],9);self.assertEqual(c['body_overlap'],0);self.assertGreater(c['support_checks'],1000);self.assertLess(c['max_step'],.45)
 def test_native_gate_rejects_missing_and_bool(self):
  m=mod();r,_=m.build(request(),m.originals(ROOT))
  with self.assertRaises(ValueError):m.native_evidence(r)
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='b'*64,runtime_brief_sha256='c'*64)
  cases=m.check_boundaries(m.originals(ROOT))
  binds={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  # Synthetic browser receipt tests contract only, not native visual proof.
  r['check_nativo_estados']={'samples':540,'boundary_cases':2,'cases':cases,'selected':cases[0],'geometry':{'brick_types':4,'projections':47296,'maxScreen':.78,'entry_checks':18,'min_entry_y':1.37},**binds}
  r['check_nativo_browser']={'samples':540,'unique':540,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'projection_checks':540,'geometry_changed':539,'max_static_frames':0,'state_sha256':cases[0]['state_sha256'],'source_frame_list_sha256':'d'*64,'projection_sha256':'e'*64,**binds}
  m.native_evidence(r)
  import copy
  for k,v in [('unique',539),('native_1to1_rgba_seek_exact',True),('scaled_roi_rgba_seek_exact',9),('projection_checks',None),('geometry_changed',529),('max_static_frames',13)]:
   q=copy.deepcopy(r);q['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(q)
 def test_actual_pinned_geometry(self):
  m=mod();archive=os.getenv('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('Local archive optional; runner uses exact checkout')
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);out=p/'gateway-out';out.mkdir();x=request();r=m.stage(x,ROOT,out);rec=out/'receipt.json';rec.write_bytes(m.canonical(r))
   q=m.check_kit(None,Path(archive),p/'lego-brick-stage',rec);self.assertEqual(q['geometry']['brick_types'],4);self.assertFalse(json.loads(rec.read_text())['kit_checkout'])
if __name__=='__main__':unittest.main()
