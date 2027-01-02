import copy,json,hashlib,tempfile,pathlib,unittest,subprocess
import nz_single_line_fixture as m
ROOT=pathlib.Path(__file__).resolve().parents[1]
ORIG=ROOT/'engines/reel/single-line-gateway'
ARCHIVE=ROOT.parent/'NZ-7-skills-fontes-e-rotas-20261231.zip'
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def digest(b):return hashlib.sha256(b).hexdigest()
def request(preset='mar',op='validar'):
 p={'motor':'reel-skills-single-line-art','tipo':'prova','fps':60,'tema':'traco-continuo','preset':preset}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'sl-test-original','motor':p['motor'],'peca':'sl-demo-privado','modo':'prova'},'peca':p,'origem_sha256':digest(canonical(p))}
class SingleLine(unittest.TestCase):
 def test_closed_original_presets(self):
  x=request();self.assertEqual(m.decode(canonical(x),'sl-test-original'),x)
  self.assertNotEqual(m.signature(x),m.signature(request('atelie')))
  self.assertEqual(m.signature(x),m.signature(request('mar','check')))
 def test_reject_unknown_free_code_and_old_fixture(self):
  for change in [lambda x:x.update(operacao='publicar'),lambda x:x['peca'].update(preset='umtraco'),lambda x:x['peca'].update(preset='../../foo'),lambda x:x['peca'].update(preset=True),lambda x:x['peca'].update(fps=60.0),lambda x:x['peca'].update(texto='livre'),lambda x:x['peca'].update(pontos=[[0,0]]),lambda x:x['peca'].update(svg='<script>'),lambda x:x['peca'].update(audio='x'),lambda x:x['pedido'].update(id='../path'),lambda x:x['pedido'].update(schema=True),lambda x:x['pedido'].update(modo='episodio'),lambda x:x.update(destino='privado')]:
   q=request();change(q);q['origem_sha256']=digest(canonical(q['peca']))
   with self.subTest(q=q),self.assertRaises(ValueError):m.decode(canonical(q))
  for raw in [b'{"schema":2,"schema":2}',b'{"schema":NaN}',canonical(request())+b'x',b'x'*8193]:
   with self.assertRaises(ValueError):m.decode(raw)
  x=request();x['origem_sha256']='f'*64
  with self.assertRaises(ValueError):m.decode(canonical(x))
 def test_brief_six_beats_and_caption_clock(self):
  for preset in ('mar','atelie'):
   b,s=m.plan(request(preset))
   self.assertEqual(b['fps'],60);self.assertEqual(len(b['beats']),6);self.assertEqual([q['start_frame'] for q in s],[0,96,192,288,384,480]);self.assertEqual([q['frames'] for q in s],[96]*6)
   self.assertNotIn('UM LAR',str(b).upper());self.assertEqual(b['beats'][0]['words'][0]['start'],0);self.assertEqual(b['beats'][0]['words'][0]['end'],.85)
 def test_dark_palette_has_margin_above_full_black_gate(self):
  # Conservative source-color model, not a substitute for decoded pixel QA.
  # FFmpeg blackdetect pix_th=.10 in TV range means Y <= 16+219*.10.
  import re
  def y709(rgb):
   srgb=[int(rgb[i:i+2],16)/255 for i in (0,2,4)]
   linear=[v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4 for v in srgb]
   bt=[4.5*v if v<.018 else 1.099*v**.45-.099 for v in linear]
   return 16+219*sum(v*k for v,k in zip(bt,(.2126,.7152,.0722)))
  original,helpers=m.originals(ROOT)
  source=m.compile_source(original,helpers).decode()
  bg=lambda s:re.search(r"g.fillStyle='#([0-9a-f]{6})';g.fillRect\(0,0,720,1280\);",s).group(1)
  self.assertLess(y709(bg(original.decode())),16+219*.10)
  self.assertGreater(y709(bg(source)),16+219*.10+8)
  self.assertLess(y709(bg(source)),64) # retain charcoal appearance
 def test_stage_and_fail_closed(self):
  with tempfile.TemporaryDirectory() as tmp:
   d=pathlib.Path(tmp);r=m.stage(request(),ROOT,d/'gateway-out');self.assertEqual(r['estado'],'validated');self.assertFalse((d/m.STAGE).exists())
  for op in ('check','render'):
   with tempfile.TemporaryDirectory() as tmp:
    d=pathlib.Path(tmp);r=m.stage(request(op=op),ROOT,d/'gateway-out');self.assertEqual(r['estado'],'single_line_ready')
    self.assertEqual(r['frames'],576);self.assertIs(r['publicacao'],False);self.assertIs(r['render_executado'],False)
    self.assertEqual(r['qa_artistico'],'PENDENTE');self.assertEqual(r['qa_tecnico'],'PENDENTE')
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None} if op=='render' else None)
    p=d/m.STAGE;self.assertFalse((p/'review.mp4').exists())
    m.verify_stage(p,r,ROOT)
    with self.assertRaises(ValueError):m.stage(request(op=op),ROOT,d/'gateway-out')
    (p/'story.js').write_bytes((p/'story.js').read_bytes()+b' ')
    with self.assertRaises(ValueError):m.verify_stage(p,r,ROOT)
 def test_real_geometry_both_presets_and_historic_regression(self):
  seq=[]
  for preset in ('mar','atelie'):
   with tempfile.TemporaryDirectory() as tmp:
    d=pathlib.Path(tmp);r=m.stage(request(preset,'check'),ROOT,d/'gateway-out')
    q=m.local_check(d/m.STAGE,r,ROOT);self.assertEqual(q['samples'],576);self.assertEqual(q['reverse_seeks'],576);self.assertEqual(q['state_unique'],576)
    self.assertLess(q['maxStep'],12);self.assertLess(q['maxCamStep'],15);self.assertEqual(q['breaks_count'],6);self.assertIs(q['pixel_qa'],False);seq.append(q['path_sha256'])
  self.assertNotEqual(seq[0],seq[1])
  old=m.historical_check(ROOT)
  self.assertEqual(old['points'],651);self.assertEqual(old['frames'],576)
  self.assertNotIn(old['path_sha256'],seq)
 @unittest.skipUnless(ARCHIVE.is_file(),"Archive only for private offline regression; runner validates actual pinned kit")
 def test_archive_preflight_and_native_gate_fail_closed(self):
  with tempfile.TemporaryDirectory() as tmp:
   d=pathlib.Path(tmp);r=m.stage(request('atelie','render'),ROOT,d/'gateway-out');receipt=d/'receipt.json';receipt.write_bytes(canonical(r))
   c=m.check_kit(None,ROOT.parent/'NZ-7-skills-fontes-e-rotas-20261231.zip',d/m.STAGE,receipt)
   r=json.loads(receipt.read_bytes());self.assertEqual(r['estado'],'state_checked_local');self.assertIs(r['kit_checkout'],False)
   self.assertEqual(len(c['cases']),2);self.assertEqual(c['boundary_cases'],2)
   with self.assertRaises(ValueError):m.native_evidence(r)
   # Isolated synthetic gate exercise, never a real receipt or pixel result.
   r['kit_checkout']=True
   for k in ('index_sha256','runtime_brief_sha256'):r[k]='a'*64;c[k]=r[k]
   r['check_nativo_estados']=c
   b={k:c[k] for k in ('config_sha256','source_sha256','brief_sha256','origin_sha256','context_sha256','index_sha256','runtime_brief_sha256')}
   b.update(samples=576,unique=576,seek_pass=10,native_1to1_rgba_seek_exact=10,scaled_roi_rgba_seek_exact=10,canvas_readback_context=True,physical_lag_samples=546,geometry_changed=575,physical_lag_min=.1,length=c['length'],source_frame_list_sha256='b'*64,chrome_backend='swiftshader',chrome_product='TEST ONLY')
   r['check_nativo_browser']=b;m.native_evidence(r)
   for k,v in [('unique',575),('geometry_changed',549),('physical_lag_min',.05),('source_sha256','x'),('native_1to1_rgba_seek_exact',9)]:
    bad=copy.deepcopy(r);bad['check_nativo_browser'][k]=v
    with self.assertRaises(ValueError):m.native_evidence(bad)
 @unittest.skipUnless(ARCHIVE.is_file(),"Archive only for private offline regression; runner validates actual pinned kit")
 def test_reference_archive(self):
  self.assertEqual(m.verify_kit_archive(ROOT.parent/'NZ-7-skills-fontes-e-rotas-20261231.zip'),'PASS')
if __name__=='__main__':unittest.main()
