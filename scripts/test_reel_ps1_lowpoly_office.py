import copy,json,os,subprocess,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_reel_ps1_lowpoly_fixture as C,nz_reel_ps1_lowpoly_office_qa as Q
ROOT=Path(__file__).resolve().parents[1]
def req(preset='bloco',op='check',id='unit-ps1'):
 p=dict(motor=C.MOTOR,tipo='prova',fps=60,tema='calibracao-roletes',preset=preset)
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id=id,peca=id,motor=C.MOTOR,modo='prova'),peca=p,origem_sha256=G.digest(G.canonical(p)))
def physical(profile='bloco'):
 return dict(profile=profile,frames=540,reverse=540,occluded=0,maxContact=1e-9,maxCargo=1e-9,maxRoll=1e-12,maxTread=.00068,minClear=.76,minCOM=.72,minSpeed=1.7,travel=20.94,bridge=204,minWidth=455,minSweep=116,minCrop=17)
class PS1(unittest.TestCase):
 def test_registry(self):
  self.assertEqual(len(U.ROUTES),42);self.assertEqual(set(U.ROUTES),set(G.REEL_DATA));self.assertIn('low-poly-ps1',G.PROPOSALS);self.assertNotIn('low-poly-ps1',U.ROUTES)
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text());self.assertEqual(set(s['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
 def test_stage_and_gate(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as t:
    root=Path(t);out=root/'gateway-out';out.mkdir();x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out);d=U.dispatch(r)
    self.assertEqual((r['frames'],r['fps'],d['NZ_MOTOR'],r['audio']),(540,60,C.MOTOR,'mudo'));self.assertEqual(r['config'],C.cfg('bloco'));self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    if op!='validar':self.assertEqual(C.verify_stage(root/C.STAGE,r),x);self.assertIn(b'gl_Position.xy = floor', (root/C.STAGE/'story.js').read_bytes())
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0);E.write_edit_kit(out,x,r)
    with self.assertRaises((KeyError,ValueError)):U.require_render(r)
 def test_closed_history(self):
  for val in ('__proto__','unknown',True):
   with self.assertRaises(ValueError):C.decode(G.canonical(req(val)))
  a=G.decode(G.canonical(req(op='validar')));b=copy.deepcopy(a);b['pedido'].update(id='unit-replay',peca='unit-replay')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  b=req('cilindro',id='unit-second');G.history_gate(G.decode(G.canonical(b)),[a])
  bad=req();bad['peca']['path']='elsewhere'
  with self.assertRaises(ValueError):C.decode(G.canonical(bad))
 def test_native_evidence(self):
  r,_=C.build(req(op='render'),C.originals(ROOT));r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_brief_sha256='2'*64,runtime_renderer_sha256='3'*64)
  bind={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_brief_sha256','runtime_renderer_sha256','warmup_sha256','seek_sha256')}
  cases=[dict(source_only=True,three_revision='160',three_sha256=C.THREE_SHA,**physical(p)) for p in C.PRESETS]
  r['check_nativo_estados']=dict(samples=540,revision='160',cases=cases,**bind)
  r['check_nativo_browser']=dict(poses=540,fps=60,unique_seeks=8,deterministic=True,exact_rounds=2,warmup_frames=16,source_raster=[360,640],physical=physical(),revision='160',unique=540,actual_state_checks=540,state_sha256='4'*64,source_frame_list_sha256='5'*64,**bind)
  U.require_render(U.browser_checked(r))
  for k,v in [('maxContact',.001),('maxCargo',.001),('maxRoll',.001),('maxTread',.001),('minWidth',449.9),('minCrop',-.01),('bridge',149),('minSweep',3),('occluded',1),('profile','cilindro')]:
   bad=copy.deepcopy(r);bad['check_nativo_browser']['physical'][k]=v
   with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_historical_motion(self):
  p=dict(median_luma_delta=.25,near_fraction_lt_0_25=.7,tail_1s_median=.30,tail_1s_near_fraction=.7);Q.motion_gate(p)
  for key,x in [('median_luma_delta',.249),('near_fraction_lt_0_25',.701),('tail_1s_median',.299),('tail_1s_near_fraction',.701)]:
   with self.assertRaises(ValueError):Q.motion_gate(dict(p,**{key:x}))
 def test_native_source_optional(self):
  path=os.getenv('NZ_PS_LOCAL_R160')
  if not path:self.skipTest('No local pinned Three provided; runner native proof still required.')
  for p in C.PRESETS:
   with tempfile.TemporaryDirectory() as t:
    f=Path(t)/'request.json';f.write_bytes(C.canonical(C.cfg(p)));q=json.loads(subprocess.check_output(['node',str(ROOT/C.REL/'preflight.mjs'),str(f),path],text=True));self.assertEqual(q['profile'],p);C.physical_gate(q)
if __name__=='__main__':unittest.main()
