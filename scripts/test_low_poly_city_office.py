import copy,json,os,subprocess,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_low_poly_city_fixture as C
import nz_low_poly_city_office_qa as Q
ROOT=Path(__file__).resolve().parents[1]
def req(preset='solo',op='check'):
 p=dict(motor=C.MOTOR,tipo='prova',fps=60,tema='inspecao-geometrica',preset=preset)
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-city',peca='unit-city',motor=C.MOTOR,modo='prova'),peca=p,origem_sha256=G.digest(G.canonical(p)))
def phys():
 return dict(frames=540,reverse=540,maxContactError=0,maxTreadGap=.0005,maxRollError=0,pathDistance=11,minCorridor=2,minCameraGap=5,maxCameraStep=.02,minDepth=8,maxPixelStep=.02,minActorHeight=300,minParallax30=40,maxSupportError=0,maxSupportGroundError=0,occludedFrames=0)
class City(unittest.TestCase):
 def test_registry(self):
  self.assertEqual(len(U.ROUTES),38);self.assertEqual(set(U.ROUTES),set(G.REEL_DATA))
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text());self.assertEqual(set(s['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit'}.intersection(U.ROUTES))
 def test_decode_stage_edit_dispatch(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);out=root/'gateway-out';out.mkdir();x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out);d=U.dispatch(r)
    self.assertEqual((r['frames'],r['fps'],d['NZ_MOTOR'],r['audio']),(540,60,C.MOTOR,'mudo'))
    self.assertEqual(d['NZ_CHECK_SCRIPT'],'scripts/nz_low_poly_city_office_check.sh');self.assertEqual(d['NZ_RENDER_SCRIPT'],'scripts/nz_low_poly_city_office_render.sh')
    self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    if op!='validar':self.assertEqual(C.verify_stage(root/C.STAGE,r),x)
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0);E.write_edit_kit(out,x,r)
    self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    with self.assertRaises((KeyError,ValueError)):U.require_render(r)
 def test_closed_history(self):
  for val in ('__proto__','unknown',True):
   with self.assertRaises(ValueError):C.decode(G.canonical(req(val)))
  a=G.decode(G.canonical(req(op='validar')));b=copy.deepcopy(a);b['pedido'].update(id='unit-replay',peca='unit-replay')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  b=req('elevado');b['pedido'].update(id='unit-elevated',peca='unit-elevated');G.history_gate(G.decode(G.canonical(b)),[a])
 def test_real_native_receipt_contract(self):
  r,_=C.build(req(op='render'),C.originals(ROOT));r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64,runtime_renderer_sha256='3'*64)
  binds={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_brief_sha256','runtime_renderer_sha256','warmup_sha256','seek_sha256')}
  cases=[dict(profile=p,source_only=True,three_revision='160',three_sha256=C.THREE_SHA,**phys()) for p in C.PRESETS]
  # Synthetic validation fixture only; never claims Chrome ran.
  r['check_nativo_estados']=dict(samples=540,revision='160',cases=cases,**binds)
  r['check_nativo_browser']=dict(poses=540,fps=60,unique_seeks=8,deterministic=True,exact_rounds=2,warmup_frames=16,physical=phys(),revision='160',unique=540,actual_state_checks=540,state_sha256='4'*64,source_frame_list_sha256='5'*64,**binds)
  U.require_render(U.browser_checked(r))
  for k,v in [('unique_seeks',7),('warmup_frames',15),('exact_rounds',1),('actual_state_checks',539),('revision','169')]:
   bad=copy.deepcopy(r);bad['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):U.browser_checked(bad)
  for k,v in [('maxContactError',.00001),('maxTreadGap',.0007),('maxRollError',.00001),('maxSupportError',.00001),('occludedFrames',1),('minParallax30',3.99)]:
   bad=copy.deepcopy(r);bad['check_nativo_browser']['physical'][k]=v
   with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_finish_receipt_shape_and_fail_closed(self):
  # Numeric synthetic state receipt only, not actual browser evidence.
  with tempfile.TemporaryDirectory() as t:
   from unittest.mock import patch
   root=Path(t);out=root/'gateway-out';out.mkdir();r=C.stage(req(),ROOT,out);st=root/C.STAGE;kit=root/'kit'
   dest=kit/'nz';dest.mkdir(parents=True);(kit/'scripts').mkdir()
   for name,key in [('index.html','index_sha256'),('brief.js','runtime_brief_sha256')]:
    (dest/name).write_text('numeric test');r[key]=C.digest((dest/name).read_bytes())
   for n in ('story.js','warmup.js'):(dest/n).write_bytes((st/n).read_bytes())
   generated=kit/'scripts/nz-city-native.mjs';generated.write_text('synthetic check fixture');r['runtime_renderer_sha256']=C.digest(generated.read_bytes())
   receipt=out/'receipt.json';receipt.write_bytes(C.canonical(r));o=root/'city-native-out';o.mkdir()
   cases=[dict(profile=p,source_only=True,three_revision='160',three_sha256=C.THREE_SHA,**phys()) for p in C.PRESETS];(o/'preflight.json').write_text(json.dumps(cases))
   seek=dict(poses=540,fps=60,unique_seeks=8,deterministic=True,exact_rounds=2,warmup_frames=16,physical=phys())
   data=dict(op='check',revision='160',seek=seek,hashes=[C.digest(str(i).encode()) for i in range(540)],unique=540,actual_state_checks=540,state_sha256='a'*64)
   # Only replace Path("city-native-out") in the fixture; all validation real.
   old=C.Path
   def fake_path(p):return o if p=='city-native-out' else old(p)
   with patch.object(C,'Path',fake_path):
    data['seek']['warmup_frames']=15;(o/'native.json').write_text(json.dumps(data))
    with self.assertRaises(ValueError):C.runner_finish(kit,st,receipt)
    data['seek']['warmup_frames']=16;(o/'native.json').write_text(json.dumps(data));C.runner_finish(kit,st,receipt)
   self.assertEqual(U.browser_checked(json.loads(receipt.read_bytes()))['estado'],'checked')
 def test_historical_perceptual_thresholds(self):
  Q.motion_gate({'median_luma_delta':.25,'near_fraction_lt_0_25':.70})
  for p in (dict(median_luma_delta=.249999,near_fraction_lt_0_25=.7),dict(median_luma_delta=.25,near_fraction_lt_0_25=.700001)):
   with self.assertRaises(ValueError):Q.motion_gate(p)
 def test_local_exact_r160_optional(self):
  path=os.getenv('NZ_CITY_LOCAL_R160')
  if not path:self.skipTest('local exact vendored r160 numeric only; actual runner/browser pending')
  self.assertEqual(C.blob(Path(path).read_bytes()),C.BLOBS['kit/vendor/three.min.js'])
  for p in C.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    f=Path(t)/'request.json';f.write_bytes(C.canonical(C.cfg(p)))
    q=json.loads(subprocess.check_output(['node',str(ROOT/C.REL/'preflight.mjs'),str(f),path],text=True))
    self.assertEqual((q['profile'],q['three_revision'],q['three_sha256']),(p,'160',C.THREE_SHA));C.physical_gate(q)
 def test_exact_renderer_optional(self):
  path=os.getenv('NZ_CITY_RENDERER_PIN')
  if not path:self.skipTest('exact pinned upstream source checked again by runner prepare')
  s=C.renderer(Path(path).read_bytes())
  for q in (b"toDataURL('image/${fmt}', 0.95)",b'await frame(i/fps)',b'actual state mismatch',b'new Set(hashes).size!==540'):self.assertIn(q,s)
  with tempfile.TemporaryDirectory() as t:
   f=Path(t)/'render.mjs';f.write_bytes(s);subprocess.run(['node','--check',str(f)],check=True)
if __name__=='__main__':unittest.main()

