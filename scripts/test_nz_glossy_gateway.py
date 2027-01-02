import unittest,tempfile,os,json,copy
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def mod():import nz_glossy_fixture as m;return m
def request(v='deriva-paralela',op='check'):
 m=mod();p={'motor':m.MOTOR,'tipo':'prova','fps':60,'parametros':{'deriva':v}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'unit-glossy-a','peca':'unit-glossy','motor':m.MOTOR,'modo':'prova'},'peca':p,'origem_sha256':m.digest(m.canonical(p))}
class Glossy(unittest.TestCase):
 def test_exists(self):self.assertTrue((ROOT/'scripts/nz_glossy_fixture.py').is_file(),'Closed route missing')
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
   self.assertEqual(c['unique'],540);self.assertEqual(c['reverse'],540);self.assertEqual(c['collision_checks'],3240);self.assertGreater(c['min_clearance'],.1);self.assertLess(c['max_step'],.08)
 def test_decoded_control_tamper(self):
  from nz_glossy_decoded_qa import verify_controls
  frames=2;raw=bytearray(frames*180*320*3);hashes=['a'*64,'b'*64];rows=[]
  for j,(front,back) in enumerate(((1,0),(0,2))):
   x,y=360,640;rgb=(110,150,190);before=list(rgb+(255,))*25;hidden=[180,70,60,255]*25;i=j
   at=((i*320+y//4)*180+x//4)*3;raw[at:at+3]=bytes(rgb)
   rows.append(dict(i=i,x=x,y=y,front=front,back=back,meshFront=front,meshBack=back,margin=.3,baselineHash=hashes[i],restoredHash=hashes[i],before=before,hidden=hidden,after=before,pixels=25,peak=130,mean=list(rgb)))
  self.assertEqual(verify_controls(bytes(raw),rows,hashes,frames,1)['decoded_control_checks'],2)
  rows[0]['restoredHash']='z'*64
  with self.assertRaises(ValueError):verify_controls(bytes(raw),rows,hashes,frames,1)
 def test_silent_receipt_and_native_gate(self):
  m=mod();x=request();r,f=m.build(x,m.originals(ROOT))
  r.update(git_commit='a'*40,request_sha256='b'*64,history_entries=0,invalid_history_entries=0,edicao={k:'c'*64 for k in ('peca.json','montagem.json','parecer.json')})
  self.assertEqual(m.check_bundle(r,f,m.originals(ROOT)),x)
  with self.assertRaises(ValueError):m.native_evidence(r)
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='b'*64,runtime_brief_sha256='c'*64)
  cases=m.check_boundaries(m.originals(ROOT))
  binds={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('ray_sha256','ray_sha256'),('helpers_sha256','helpers_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  r['check_nativo_estados']={'samples':540,'boundary_cases':2,'cases':cases,'selected':cases[0],'geometry':{'native_materials':4,'projection_checks':34560,'opaque_ray_checks':1184,'groups':[490,694],'max_screen':.92},'motion_projection':[{'key':v,'projected_center_30':{'min':34},'projected_kinetic_area_30':{'min':1369},'adjacent_center':{'min':1.16}} for v in m.PRESETS],**binds}
  # Synthetic receipt exercises contract only; not actual native browser proof.
  r['check_nativo_browser']={'samples':540,'unique':540,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'projection_checks':2160,'opaque_ray_checks':580,'controls':16,'restored_exact':16,'control_groups':[8,8],'min_control_pixels':12,'min_control_delta':8,'geometry_changed':539,'max_static_frames':0,'state_sha256':cases[0]['state_sha256'],'source_frame_list_sha256':'d'*64,'control_sha256':'e'*64,**binds}
  m.native_evidence(r)
  for k,v in [('unique',539),('native_1to1_rgba_seek_exact',True),('controls',15),('restored_exact',None),('min_control_pixels',11),('geometry_changed',529)]:
   q=copy.deepcopy(r);q['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):m.native_evidence(q)
 def test_dedicated_export_scope(self):
  from nz_glossy_office_qa import validate_scope
  self.assertRaises(ValueError,validate_scope,{'motor':'reel-skills-unknown'})
  self.assertRaises(ValueError,validate_scope,{'motor':'reel-skills-glossy-space','estado':'checked','operacao':'render','frames':539})
  self.assertRaises(ValueError,validate_scope,{'motor':'reel-skills-glossy-space','estado':'validated','operacao':'render','frames':540})
  r={'motor':'reel-skills-glossy-space','estado':'checked','operacao':'render','frames':540,'fps':60,'id':'unit-glossy-space-native-v3-20270102','peca':'unit-glossy-space-native-v3-20270102','parametros_normalizados':{'deriva':'deriva-paralela'},'publicacao':False,'qa_artistico':'PENDENTE'}
  validate_scope(r)
  for k,v in [('frames',539),('fps',60.0),('publicacao',True),('id','other-request'),('parametros_normalizados',{'deriva':'deriva-obliqua'})]:
   with self.assertRaises(ValueError):validate_scope({**r,k:v})

 def test_archive_geometry(self):
  m=mod();archive=os.getenv('NZ_BAR_TEST_ARCHIVE')
  if not archive:self.skipTest('Optional archived native kit; CI exact checkout mandatory')
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);out=p/'gateway-out';out.mkdir();x=request();r=m.stage(x,ROOT,out);rec=out/'receipt.json';rec.write_bytes(m.canonical(r));q=m.check_kit(None,Path(archive),p/'glossy-space-stage',rec)
   self.assertEqual(q['geometry']['projection_checks'],34560);self.assertEqual(len(q['motion_projection']),2);self.assertTrue(all(v['projected_center_30']['min']>=30 and v['projected_kinetic_area_30']['min']>=1200 and v['adjacent_center']['min']>=1 for v in q['motion_projection']));self.assertFalse(json.loads(rec.read_text())['kit_checkout'])
if __name__=='__main__':unittest.main()
