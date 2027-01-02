import copy,tempfile,unittest
from pathlib import Path
import nz_audio_viz_fixture as m
ROOT=Path(__file__).resolve().parents[1]
def req(preset='faixa-ampla',op='check'):
 p={'motor':m.MOTOR,'tipo':'prova','fps':60,'tema':'espectro-calibrado','preset':preset}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-av-calibration',motor=m.MOTOR,peca='unit-calibration',modo='prova'),peca=p,origem_sha256=m.digest(m.canonical(p)))
class Test(unittest.TestCase):
 def test_closed(self):
  x=req();self.assertEqual(m.decode(m.canonical(x)),x)
 def test_reject_arbitrary(self):
  for k,v in [('audio','x'),('url','http://a'),('preset','x'),('fps',60.0),('tema','x'),('codigo','x'),('tipo','episodio')]:
   x=req();x['peca'][k]=v;x['origem_sha256']=m.digest(m.canonical(x['peca']))
   with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_duplicate(self):
  with self.assertRaises(ValueError):m.decode(b'{"schema":2,"schema":2}')
 def test_origin(self):
  x=req();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):m.decode(m.canonical(x))
 def test_historical(self):
  with tempfile.TemporaryDirectory() as t:
   a=m.analyze(m.compile_generator(m.originals(ROOT),None),Path(t),m.HISTORICAL_HASH)
   self.assertEqual(a['unique_bands'],360);self.assertFalse(a['pcm_saved'])
 def test_presets(self):
  reports=[]
  for p in m.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    d=Path(t);a=m.analyze(m.compile_generator(m.originals(ROOT),p),d,m.PRESETS[p][-1])
    self.assertEqual(a['unique_rows'],360);self.assertEqual(a['unique_bands'],360);self.assertEqual(a['wave_samples_verified'],23040)
    self.assertFalse(a['pcm_saved']);self.assertFalse(a['soundtrack']);self.assertEqual({x.name for x in d.iterdir()},{'generator.cjs','analysis.json','spectrum.js'})
    reports.append(a)
  self.assertNotEqual(reports[0]['data_sha256'],reports[1]['data_sha256']);self.assertNotEqual(reports[0]['peak_at_end'],reports[1]['peak_at_end'])
 def test_stage(self):
  with tempfile.TemporaryDirectory() as t:
   q=Path(t);r=m.stage(req(),ROOT,q/'out');d=q/m.STAGE;self.assertEqual(m.verify_stage(d,r,ROOT),req());(d/'story.js').write_text('tamper')
   with self.assertRaises(ValueError):m.verify_stage(d,r,ROOT)
 def test_validate_render(self):
  for op in ('validar','render'):
   with tempfile.TemporaryDirectory() as t:
    q=Path(t);r=m.stage(req(op=op),ROOT,q/'out');self.assertEqual((q/m.STAGE).exists(),op=='render');self.assertEqual(r['render_interval'],{'start_frame':0,'frames':360,'shot_id':None} if op=='render' else None);self.assertFalse(r['publicacao'])
 def test_no_story_or_audio(self):
  r,f=m.build(req(),m.originals(ROOT));self.assertNotIn(b'VARREDURA DE SENSOR',f['story.js']);self.assertNotIn(b'music:',f['story.js']);self.assertNotIn(b'sound:',f['story.js']);self.assertNotIn('spectrum.js',f)
 def test_native_evidence_tamper(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);src=m.originals(ROOT);r,_=m.build(req(op='render'),src);cases=[]
   for p in m.PRESETS:
    d=root/p;d.mkdir();cases.append(dict(preset=p,**m.analyze(m.compile_generator(src,p),d,m.PRESETS[p][-1])))
   h=root/'historical';h.mkdir();old=m.analyze(m.compile_generator(src,None),h,m.HISTORICAL_HASH)
   r.update(kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64,runtime_spectrum_sha256='3'*64)
   bind={'config_sha256':r['config_sha256'],'origin_sha256':r['origem_sha256_declarado'],'source_sha256':r['sha256_fonte_adaptada'],'generator_sha256':r['generator_sha256'],'brief_sha256':r['sha256_brief_canonica'],'index_sha256':r['index_sha256'],'runtime_brief_sha256':r['runtime_brief_sha256'],'warmup_sha256':r['warmup_sha256'],'runtime_spectrum_sha256':r['runtime_spectrum_sha256']}
   r['check_nativo_estados']=dict(samples=360,boundary_cases=2,cases=cases,selected=cases[0],historical=old,**bind)
   p=dict(frames=360,fps=60,duration=6,source_unique=360,band_rows_unique=360,prewarm=16,exact_rounds=2,unique_seeks=8,deterministic=True,silent=True,bar_geometry_checks=25920,wave_point_checks=46080,max_bar_geo_error=0,max_wave_geo_error=0,ring=dict(median=.5,near_fraction_lt_0_25=.2,tail=.4),wave=dict(median=.6,near_fraction_lt_0_25=.3,tail=.4))
   r['check_nativo_browser']=dict(samples=360,unique=360,native_seek_exact=8,physical=p,analysis_sha256=cases[0]['data_sha256'],source_frame_list_sha256='4'*64,**bind)
   m.native_evidence(r)
   for k,v in [('max_bar_geo_error',1e-8),('wave_point_checks',46079),('silent',False),('band_rows_unique',359),('exact_rounds',1)]:
    b=copy.deepcopy(r);b['check_nativo_browser']['physical'][k]=v
    with self.assertRaises(ValueError):m.native_evidence(b)
   b=copy.deepcopy(r);b['check_nativo_browser']['physical']['ring']['median']=.24
   with self.assertRaises(ValueError):m.native_evidence(b)
   b=copy.deepcopy(r);b['check_nativo_estados']['cases'][0]['pcm_saved']=True
   with self.assertRaises(ValueError):m.native_evidence(b)
if __name__=='__main__':unittest.main()
