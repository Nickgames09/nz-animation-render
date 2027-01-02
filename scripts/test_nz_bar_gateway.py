"""Integration: actual CLI in temporary Git checkout; no network, no execution of data."""
import copy,json,os,shutil,subprocess,sys,tempfile,unittest,hashlib
from pathlib import Path
from nz_geo_gateway import decode,canonical,history_gate,normalize_proposal
from nz_bar_race_fixture import MOTOR, LOCK, materialize_kit
ROOT=Path(__file__).resolve().parents[1]
def req(n=1,op='check'):
 p={'motor':MOTOR,'tipo':'prova','fps':60,'tema':'sementes' if n==1 else 'pecas','series':[{'id':i,'valores':v} for i,v in zip(['manga','ceu','lilas','menta','coral'],[[200,500,850,1250,1680,2100,2550] if n==1 else [650,850,1200,1600,2100,2550,3200],[420,710,1040,1380,1720,2210,2650],[300,630,970,1450,1850,2300,2850],[530,780,1140,1480,1920,2400,2950],[180,440,790,1300,1800,2350,3100]])]}
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id=f'bar-generic-{n}-{op}',motor=MOTOR,peca=f'bar-generic-{n}',modo='prova'),origem_sha256=hashlib.sha256(canonical(p)).hexdigest(),peca=p)
class Integration(unittest.TestCase):
 route_motor=MOTOR
 stage_name='bar-race-stage'
 fixture_script='scripts/nz_bar_race_fixture.py'
 check_script='engines/reel/bar-race-gateway/check.cjs'
 def setUp(self):
  self.t=tempfile.TemporaryDirectory();self.root=Path(self.t.name)
  for f in ['scripts/nz_geo_gateway.py','scripts/nz_geo_unified.py','scripts/nz_geo_edicao.py','scripts/nz_geo_mail.py','scripts/nz_geo_request.py','scripts/nz_bar_race_fixture.py','scripts/nz_line_graph_fixture.py','scripts/nz_timeline_rail_fixture.py','scripts/nz_versus_fixture.py','scripts/nz_code_live_fixture.py','scripts/nz_kinetic_black_fixture.py','scripts/nz_kinetic_data.py','scripts/nz_map_route_fixture.py','scripts/nz_logo_reveal_fixture.py','scripts/nz_math_manim_fixture.py','scripts/nz_shape_morph_fixture.py','scripts/nz_stat_reveal_fixture.py','scripts/nz_kinetic_quote_fixture.py','scripts/nz_ascii_fixture.py','scripts/nz_flat_fish_fixture.py','scripts/nz_dot_matrix_fixture.py','scripts/nz_cyber_hud_fixture.py','scripts/nz_probability_physics_fixture.py','scripts/nz_ui_launch_fixture.py','scripts/nz_glitch_cut_fixture.py','scripts/nz_sticker_fixture.py','scripts/nz_isometric_fixture.py','scripts/nz_liquid_motion_fixture.py','scripts/nz_pixel16_fixture.py','scripts/nz_single_line_fixture.py','scripts/nz_cartoon_explainer_fixture.py','scripts/nz_aurora_glass_fixture.py','scripts/nz_glow_particles_fixture.py','scripts/nz_blueprint_fixture.py','scripts/nz_boil_line_fixture.py','scripts/nz_stickman_fixture.py','scripts/nz_audio_viz_fixture.py','scripts/nz_chalkboard_fixture.py','scripts/nz_collage_annotated_fixture.py','engines/reel/collage-annotated-gateway/collider.cjs','engines/reel/collage-annotated-gateway/helpers.js','engines/reel/collage-annotated-gateway/geometry-native.js','engines/reel/collage-annotated-gateway/provenance.json','engines/reel/collage-annotated-gateway/check.cjs','engines/reel/collage-annotated-gateway/LICENSE-upstream.txt','scripts/nz_variety_captions_fixture.py','scripts/nz_low_poly_city_fixture.py','scripts/nz_data3d_fixture.py','scripts/nz_lego_brick_fixture.py','scripts/nz_billboard_fixture.py','scripts/nz_pixel_diorama_fixture.py','scripts/nz_miniature_room_fixture.py','scripts/nz_liminal_fixture.py','scripts/nz_liminal_neutral.py','scripts/nz_cutaway_xray_fixture.py','scripts/nz_pixel_science_3d_fixture.py','scripts/nz_glossy_fixture.py','scripts/nz_hero_object_fixture.py','scripts/nz_landing_replay_fixture.py','engines/reel/chalkboard-gateway/chalkboard.cjs','engines/reel/chalkboard-gateway/helpers.js','engines/reel/chalkboard-gateway/camera-frame.js','engines/reel/chalkboard-gateway/provenance.json','engines/reel/chalkboard-gateway/check.cjs','engines/reel/chalkboard-gateway/LICENSE-upstream.txt','engines/reel/code-live-split-gateway/scene-original.js','engines/reel/code-live-split-gateway/check.cjs','engines/reel/versus-gateway/scene-original.js','engines/reel/versus-gateway/check.cjs','engines/reel/timeline-rail-gateway/scene-original.js','engines/reel/timeline-rail-gateway/check.cjs','engines/reel/line-graph-gateway/scene-original.js','engines/reel/line-graph-gateway/check.cjs','engines/reel/bar-race-gateway/scene-original.js','engines/reel/bar-race-gateway/check.cjs','engines/reel/shape-morph-gateway/scene-original.js','engines/reel/shape-morph-gateway/helpers.js','engines/reel/shape-morph-gateway/check.cjs']:
   dst=self.root/f;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/f,dst)
  self.inbox=self.root/'geo/gateway/inbox';self.inbox.mkdir(parents=True)
  self.git('init','-q');self.git('config','user.name','NZ Local Test');self.git('config','user.email','nz-test@example.invalid');self.git('add','.');self.git('commit','-qm','generic base')
 def tearDown(self):self.t.cleanup()
 def git(self,*args):return subprocess.check_output(['git',*args],cwd=self.root,text=True).strip()
 def entry(self,x,success=True,filename=None,edit=False,attempt='1',raw=None):
  before=self.git('rev-parse','HEAD');f=self.inbox/(filename or x['pedido']['id']+'.json')
  f.write_bytes(canonical(x) if raw is None else raw)
  self.git('add',str(f.relative_to(self.root)));self.git('commit','-qm','generic request')
  out=self.root/'gateway-out';stage=self.root/self.stage_name
  if out.exists():shutil.rmtree(out)
  if stage.exists():shutil.rmtree(stage)
  env=os.environ.copy();env['GITHUB_RUN_ATTEMPT']=attempt;env['PYTHONDONTWRITEBYTECODE']='1'
  r=subprocess.run([sys.executable,'scripts/nz_geo_gateway.py','--before',before,'--out',str(out),'--only-motor',self.route_motor],cwd=self.root,env=env,capture_output=True,text=True)
  self.assertEqual(r.returncode==0,success,r.stdout+r.stderr)
  receipt=json.loads((out/'receipt.json').read_text());self.assertFalse(receipt['publicacao'])
  self.assertEqual(receipt['qa_artistico'],'PENDENTE')
  if not success:self.assertEqual(receipt['estado'],'failed_validation');self.assertFalse(stage.exists())
  return out,stage,receipt
 def check(self,o,s):
  # Actual state check used in CI, same trusted scene, input produced by entrypoint.
  archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
  if archive:
   r=subprocess.run([sys.executable,self.fixture_script,'--archive',archive,'--stage',str(s),'--receipt',str(o/'receipt.json')],cwd=self.root,capture_output=True,text=True)
   self.assertEqual(r.returncode,0,r.stdout+r.stderr);rec=json.loads((o/'receipt.json').read_text());self.assertEqual(rec['estado'],'state_checked');self.assertEqual(rec['kit_lock'],'PASS');return rec['check_nativo_estados']
  r=subprocess.run(['node',self.check_script,str(s/'story.js'),str(s/'brief.json')],cwd=self.root,capture_output=True,text=True)
  self.assertEqual(r.returncode,0,r.stdout+r.stderr);return json.loads(r.stdout)
 def test_two_datasets_check_entrypoint_then_explicit_render(self):
  a=req();o,s,r=self.entry(a);self.assertEqual(r['estado'],'bar_ready')
  ca=self.check(o,s);self.assertEqual(ca['final'],[2550,2650,2850,2950,3100]);self.assertEqual(ca['rank_checks'],2880);self.assertEqual(ca['changed'],575)
  b=req(2);o,s,r2=self.entry(b);cb=self.check(o,s);self.assertEqual(cb['final'][0],3200);self.assertNotEqual(r['sha256_peca_canonica'],r2['sha256_peca_canonica']);self.assertEqual(r['sha256_fonte_adaptada'],r2['sha256_fonte_adaptada'])
  a=req(1,'render');o,s,r=self.entry(a);self.assertEqual(r['render_interval'],{'start_frame':0,'frames':576,'shot_id':None});self.assertFalse(r['render_executado']);self.assertEqual(self.check(o,s)['samples'],576)
 def test_fresh_explicit_render_and_replay(self):
  a=req(1,'render');self.entry(a)
  b=copy.deepcopy(a);b['pedido']['id']='bar-new-duplicate';self.entry(b,False)
 def test_cross_motor_history(self):
  p={'titulo':'Generic diagram','tema':'Generic diagram','motor':'reel-recorte-papel','tipo':'episodio-autonomia','fps':30,'duracao_segundos':60,'total_frames':1800,'planos':[dict(id=i+1,frames=300,acao='Generic action',fundo='Generic',camera='Static',texto='Generic caption',destaque='Generic',elementos=['circle']) for i in range(6)]}
  x=normalize_proposal(json.dumps(p).encode(),'paper-generic-id','bar-generic-1')
  self.git('status','--short');f=self.inbox/'paper-generic-id.json';f.write_bytes(canonical(x));self.git('add',str(f.relative_to(self.root)));self.git('commit','-qm','synthetic cross-motor history fixture')
  self.entry(req(),False)
  self.assertRaises(ValueError,history_gate,dict(req(2),pedido={**req(2)['pedido'],'id':'paper-generic-id'}),[x])
 def test_changed_request_and_retry(self):
  a=req(1,'validar');self.entry(a,True)
  a['operacao']='check';self.entry(a,False,edit=True)
  self.entry(req(2),False,attempt='2')
 def test_invalid_contract(self):
  a=req();a['peca']['series'][0]['valores'][1]=True;a['origem_sha256']=hashlib.sha256(canonical(a['peca'])).hexdigest();self.entry(a,False)
  a=req(2);a['operacao']='publicar';self.entry(a,False)
 def test_materializes_verified_kit_copy_paths(self):
  import zipfile
  a=req();o,s,r=self.entry(a);self.check(o,s)
  k=self.root/'kit-materialization-test';k.mkdir()
  archive=os.environ.get('NZ_BAR_TEST_ARCHIVE')
  if archive:
   # Exact archived runtime files; verify every lock before testing the real copy helper.
   with zipfile.ZipFile(archive) as z:
    for path,h in LOCK.items():
     b=z.read('source/reel-skills/'+path);self.assertEqual(hashlib.sha256(b).hexdigest(),h)
     f=k/path;f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(b)
  else:
   # CI runs this preflight before fetching the real locked kit.
   # Test copy helper with deterministic non-executable stand-ins; actual job then checks all hashes.
   (k/'template').mkdir();(k/'template/index.html').write_text('synthetic inert template')
   (k/'LICENSE').write_text('synthetic inert license')
  src=(s/'story.js').read_bytes();brief=(s/'brief.json').read_bytes()
  materialize_kit(k,src,brief)
  d=k/'nz';self.assertEqual({f.name for f in d.iterdir()},{'index.html','LICENSE','story.js','brief.js'})
  self.assertEqual((d/'index.html').read_bytes(),(k/'template/index.html').read_bytes())
  self.assertEqual((d/'LICENSE').read_bytes(),(k/'LICENSE').read_bytes())
  self.assertEqual((d/'story.js').read_bytes(),src)
  self.assertEqual((d/'brief.js').read_text(),'globalThis.STORY = '+json.dumps(json.loads(brief),ensure_ascii=False)+';\n')
  with self.assertRaises(FileExistsError):materialize_kit(k,src,brief)
 def test_invalid_history_reserves_id(self):
  # Duplicate stem different suffix is not a regular JSON; same filename would be edit.
  a=req(1);f=self.inbox/(a['pedido']['id']+'.json');f.write_text('bad json');self.git('add',str(f.relative_to(self.root)));self.git('commit','-qm','invalid fixture')
  self.entry(a,False)
if __name__=='__main__':unittest.main()
