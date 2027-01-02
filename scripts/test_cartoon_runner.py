"""Source-only regression tests. Synthetic evidence below checks rejection logic only, not Chrome/media PASS."""
import copy,json,hashlib,os,subprocess,tempfile,unittest,sys
from pathlib import Path
import nz_cartoon_explainer_fixture as f
import nz_cartoon_office_qa as qa
ROOT=Path(__file__).resolve().parents[1]
def request(a='guardar',op='check'):
 p={'motor':f.MOTOR,'tipo':'prova','fps':60,'parametros':{'acao':a}};return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'cartoon-offline-test','motor':f.MOTOR,'peca':'cartoon-offline-test','modo':'prova'},'peca':p,'origem_sha256':f.digest(f.canonical(p))}
def digest_text(x):return hashlib.sha256(x.encode()).hexdigest()
class Tests(unittest.TestCase):
 def test_context_forwarding(self):
  harness="const assert=require('node:assert/strict');globalThis.window=globalThis;globalThis.HTMLCanvasElement=class{getContext(type,opts){if(!['2d','webgl'].includes(type))return null;this.calls??=[];this.calls.push([type,opts]);return this.ctx??={};}};"
  checks="const c=new HTMLCanvasElement(),ctx=c.getContext('2d',{alpha:false});assert.ok(ctx);assert.deepEqual(c.calls[0],['2d',{alpha:false,willReadFrequently:true}]);assert.equal(c.getContext('2d'),ctx);assert.equal(__cartoonContexts,1);const w=new HTMLCanvasElement();assert.ok(w.getContext('webgl',{alpha:true}));assert.deepEqual(w.calls[0],['webgl',{alpha:true}]);assert.equal(__cartoonContexts,1);"
  subprocess.run(['node','-e',harness+f.CONTEXT_JS.decode()+checks],check=True)
 @classmethod
 def setUpClass(cls):
  cls.cases=[]
  with tempfile.TemporaryDirectory() as d:
   p=Path(d)
   for a in f.PRESETS:
    r,b=f.build(request(a),ROOT)
    for n in ('story.js','brief.json'):(p/n).write_bytes(b[n])
    x=json.loads(subprocess.check_output(['node',str(ROOT/f.REL/'check.cjs'),str(p/'story.js'),str(p/'brief.json')],text=True));cls.cases.append(f.metric_case(x))
 def test_three_source_cases(self):
  self.assertEqual(len(set(x['state_sha256'] for x in self.cases)),3)
  self.assertEqual([q['state_sha256'] for q in self.cases],['1ee5ce05f881e9a2b256b51e0c6a8befa069466404521df96b168be7cd2b5564','94751f9bda409886b0ad322cd818edda7a1864dac8be7211a919a488c1cc5ada','d5164789eb4c2ea82a42622f3c88457ab35ffeb104780546036c619043ab2a70'])
 def reject(self,fn):
  x=request();fn(x)
  with self.assertRaises((ValueError,TypeError,KeyError)):f.decode(f.canonical(x))
 def test_schema(self):
  for fn in [lambda x:x.update(schema=True),lambda x:x.update(destino='publicar'),lambda x:x.update(operacao='pilot'),lambda x:x.update(origem_sha256='0'*64),lambda x:x['pedido'].update(id='../escape'),lambda x:x['pedido'].update(modo='episodio'),lambda x:x['peca'].update(fps=True),lambda x:x['peca'].update(fps=30),lambda x:x['peca'].update(audio='private.wav'),lambda x:x['peca']['parametros'].update(acao='jardineiro'),lambda x:x['peca']['parametros'].update(acao='script'),lambda x:x['peca']['parametros'].update(acao=['guardar']),lambda x:x['peca']['parametros'].update(url='https://bad'),lambda x:x['peca']['parametros'].update(acao=None),lambda x:x.update(operacao='publicar')]:self.reject(fn)
  with self.assertRaises(ValueError):f.decode(b'{"schema":1,"schema":2}')
  self.assertEqual(f.decode(f.canonical(request(op='render')))['operacao'],'render')
 def test_stage_binding(self):
  with tempfile.TemporaryDirectory() as d:
   t=Path(d);out=t/'gateway-out';out.mkdir();r=f.stage(request(),ROOT,out);stage=t/'cartoon-explainer-stage';self.assertEqual(f.stage_bundle(stage,r,ROOT)[0],request());self.assertFalse(r['can_export']);self.assertFalse(r['render_executado']);b=(stage/'story.js').read_bytes();(stage/'story.js').write_bytes(b+b' ')
   with self.assertRaises(ValueError):f.stage_bundle(stage,r,ROOT)
 def structural_only(self):
  r,b=f.build(request(op='render'),ROOT);r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256=digest_text('synthetic-test-only-index'));binds=f.bindings(r);r['check_nativo_estados']={'samples':576,'boundary_cases':3,'cases':self.cases,'selected':self.cases[0],**binds};r['check_nativo_browser']={'samples':576,'unique':576,'seek_pass':10,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'roi_changed':575,'roi_max_static':0,'canvas_readback_context':True,'canvas_srgb':True,'canvas_contexts':3,'chrome_backend':'swiftshader','chrome_product':'HeadlessChrome/1.0.0','state_sha256':self.cases[0]['state_sha256'],'frame_files_saved':True,**binds,**{k:digest_text('synthetic-fixture-not-proof-'+k) for k in ['state_receipt_sha256','source_frame_list_sha256','roi_frame_list_sha256','native_state_file_sha256','native_seek_file_sha256','chrome_probe_sha256']}};return r
 def test_native_structure_and_failclosed(self):
  r=self.structural_only();self.assertTrue(f.validate_native(r)) # structural only, distinct runner evidence requirement
  for change in [lambda x:x.update(kit_checkout=False),lambda x:x.update(can_export=True),lambda x:x['check_nativo_browser'].update(unique=575),lambda x:x['check_nativo_browser'].update(seek_pass=9),lambda x:x['check_nativo_browser'].update(native_1to1_rgba_seek_exact=9),lambda x:x['check_nativo_browser'].update(scaled_roi_rgba_seek_exact=9),lambda x:x['check_nativo_browser'].update(roi_changed=549),lambda x:x['check_nativo_browser'].update(roi_max_static=30),lambda x:x['check_nativo_browser'].update(chrome_product='NAPI'),lambda x:x['check_nativo_browser'].update(state_sha256='0'*64),lambda x:x['check_nativo_browser'].update(config_sha256='0'*64),lambda x:x['check_nativo_browser'].update(frame_files_saved=False),lambda x:x['check_nativo_browser'].pop('state_receipt_sha256'),lambda x:x['check_nativo_estados']['cases'][0].update(maxFootSlip=1),lambda x:x['check_nativo_estados']['cases'][1]['subframes'].update(minShoeGap=-1),lambda x:x['check_nativo_estados']['cases'][2]['subframes'].update(maxGroundPenetration=1),lambda x:x['check_nativo_estados']['cases'][0].update(maxGrip=1),lambda x:x['check_nativo_estados']['cases'][0]['subframes'].update(shelfContacts=0)]:
   y=copy.deepcopy(r);change(y)
   with self.assertRaises((ValueError,KeyError,TypeError)):f.validate_native(y)
  # No on-disk attestation / actual runner, so even a structurally plausible JSON cannot execute or promote.
  if os.environ.get('GITHUB_ACTIONS')!='true':
   with self.assertRaises(ValueError):f.verify_evidence_files(r,ROOT)
 def test_decode_only_contracts(self):
  s={'codec_type':'video','codec_name':'h264','width':720,'height':1280,'r_frame_rate':'60/1','avg_frame_rate':'60/1','pix_fmt':'yuv420p','nb_frames':'576','color_range':'tv','color_space':'bt709','color_primaries':'bt709','color_transfer':'bt709'};p={'streams':[s],'format':{'duration':'9.600000'}};pts=[{'best_effort_timestamp_time':f'{i/60:.6f}'} for i in range(576)];self.assertLess(qa.probe_contract(p,pts),1e-6)
  for key,value in [('color_range','pc'),('color_space','bt470bg'),('r_frame_rate','30/1'),('nb_frames','575'),('pix_fmt','yuvj420p')]:
   y=copy.deepcopy(p);y['streams'][0][key]=value
   with self.assertRaises(ValueError):qa.probe_contract(y,pts)
  with self.assertRaises(ValueError):qa.probe_contract({**p,'streams':[s,{'codec_type':'audio'}]},pts)
  with self.assertRaises(ValueError):qa.probe_contract(p,pts[:-1]+[pts[-2]])
  for log in ['','frame=576 freeze_start: 2','frame=576 black_start: 2']:
   with self.assertRaises(ValueError):qa.gate_contract(log)
  with self.assertRaises(ValueError):qa.md5_contract('\n'.join('0, 0, 0, 0, 0, '+'0'*32 for _ in range(576)))
  with self.assertRaises(ValueError):qa.roi_contract(bytes(180*320*576))
 def test_single_range_numeric_contract(self):
  # Synthetic numeric arrays only. A twice compressed range must fail the expected-single conversion test.
  a=bytes([35,80,150,210])*(720*1280//4);b=bytes(round(16+219*v/255) for v in a);self.assertLess(qa.range_metrics(a,a,3)['mean_error_expected'],.001)
  with self.assertRaises(ValueError):qa.range_metrics(a,b,3)
  self.assertIn(qa.VIDEO_FILTER,(ROOT/'scripts/nz_cartoon_office_encode.sh').read_text())
 def test_seek_sidecars_structural_only(self):
  # Explicitly fabricated arrays exercise the verifier, not proof of a single browser seek.
  with tempfile.TemporaryDirectory() as td:
   d=Path(td);states=[{'synthetic_only':i} for i in range(576)];jpg=[digest_text('fake-jpeg-'+str(i)) for i in range(576)];roi=[digest_text('fake-roi-'+str(i)) for i in range(576)];indices=[round(575*i/9) for i in range(10)][::-1];seeks=[{'i':i,'rgba_exact':True,'roi_rgba_exact':True,'jpeg_sha256':jpg[i],'roi_sha256':roi[i],'state_sha256':digest_text(json.dumps(states[i],separators=(',',':')))} for i in indices]
   (d/'cartoon-native-hashes.txt').write_text('\n'.join(jpg)+'\n');(d/'cartoon-native-roi-hashes.txt').write_text('\n'.join(roi)+'\n');(d/'cartoon-native-states.json').write_text(json.dumps(states));(d/'cartoon-native-seeks.json').write_text(json.dumps(seeks));cmd=['node',str(ROOT/f.REL/'verify-state-files.cjs'),str(d)];r=json.loads(subprocess.check_output(cmd,stderr=subprocess.PIPE,text=True));self.assertEqual(r['seeks'],10)
   seeks[0]['roi_rgba_exact']=False;(d/'cartoon-native-seeks.json').write_text(json.dumps(seeks));self.assertNotEqual(subprocess.run(cmd,capture_output=True).returncode,0)
 def test_archive_optional(self):
  arc=os.environ.get('NZ_REEL_ARCHIVE')
  if not arc:self.skipTest('Archive source-only regression optional; runner source checks do not need local ZIP')
  with tempfile.TemporaryDirectory() as d:
   p=Path(d);out=p/'gateway-out';out.mkdir();r=f.stage(request(),ROOT,out);receipt=out/'receipt.json';receipt.write_bytes(f.canonical(r));checks=f.check_kit(None,Path(arc),p/'cartoon-explainer-stage',receipt,ROOT);self.assertEqual(checks['samples'],576);state=json.loads(receipt.read_bytes());self.assertFalse(state['kit_checkout']);self.assertFalse(state['render_executado'])
   with self.assertRaises(ValueError):f.validate_native(state)
if __name__=='__main__':unittest.main()
