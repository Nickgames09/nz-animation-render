import copy,unittest,tempfile,json
from pathlib import Path
import nz_geo_gateway as gw
import nz_geo_unified as uni
MOTOR='reel-skills-map-route'
ROOT=Path(__file__).resolve().parents[1]
def env(start=910,end=420,acc=36,op='render',origin='escola',dest='praca',id='unit-map-a',slug='unit-map'):
 p={'motor':MOTOR,'tipo':'prova','fps':60,'parametros':{'inicio_y':start,'fim_y':end,'rampa_frames':acc,'origem':origin,'destino':dest}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':id,'peca':slug,'motor':MOTOR,'modo':'prova'},'peca':p,'origem_sha256':gw.digest(gw.canonical(p))}
def decode(x):return uni.admit(gw.decode(gw.canonical(x)))
class Map(unittest.TestCase):
 def test_closed_route(self):
  self.assertIn(MOTOR,uni.ROUTES);self.assertIn(MOTOR,gw.REEL_DATA)
  for op in ('validar','check','render'):
   x=decode(env(op=op))
   with tempfile.TemporaryDirectory() as t:
    out=Path(t)/'gateway-out';out.mkdir();r=gw.stage(x,ROOT,out);d=uni.dispatch(r)
    self.assertEqual(r['frames'],576);self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado']);self.assertEqual(d['NZ_NATIVE'],'0' if op=='validar' else '1')
    stage=Path(t)/d['NZ_STAGE']
    self.assertEqual(stage.exists(),op!='validar')
    if stage.exists():
     self.assertEqual(gw.digest((stage/'brief.json').read_bytes()),r['sha256_brief_canonica'])
     self.assertEqual(gw.digest((stage/'story.js').read_bytes()),r['sha256_fonte_adaptada'])
    with self.assertRaises(ValueError):uni.require_render(r)
 def test_rejects_bad_variants(self):
  for x in (env(start=True),env(start=889),env(start=931),env(end=394),env(end=441),env(acc=33),env(acc=41),env(acc=36.),env(origin='a'),env(dest='https://bad'),env(start=930,end=395,acc=36)):
   with self.assertRaises((ValueError,TypeError)):decode(x)
  x=env();x['peca']['parametros']['script']='x';x['origem_sha256']=gw.digest(gw.canonical(x['peca']))
  with self.assertRaises(ValueError):decode(x)
  x=env();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):decode(x)
 def test_history_and_bundle(self):
  from nz_map_route_fixture import build,check_bundle,original
  a=decode(env());b=decode(env(start=920,end=400,acc=40,id='unit-map-b',slug='unit-map-b'))
  ra,fa=build(a,original(ROOT));rb,fb=build(b,original(ROOT))
  self.assertNotEqual(ra['sha256_peca_canonica'],rb['sha256_peca_canonica']);self.assertNotEqual(fa['brief.json'],fb['brief.json'])
  self.assertEqual(gw.history_gate(b,[a]),b['origem_sha256'])
  with self.assertRaises(ValueError):gw.history_gate(decode(env(id='other',slug='other')),[a])
  with self.assertRaises(ValueError):gw.history_gate(decode(env(id='new-label',slug='new-label',origin='mercado')),[a])
  self.assertEqual(check_bundle(ra,fa,original(ROOT))[0],a)
  with self.assertRaises(ValueError):check_bundle(ra,{**fa,'brief.json':fb['brief.json']},original(ROOT))
 def test_browser_evidence_required(self):
  from nz_map_route_fixture import build,original
  r,_=build(decode(env()),original(ROOT))
  bind={'config_sha256':r['config_sha256'],'source_sha256':r['sha256_fonte_adaptada'],'origin_sha256':r['origem_sha256_declarado']}
  rr={**r,'estado':'state_checked','kit_lock':'PASS','kit_checkout':True,'check_nativo_estados':{**bind,'samples':576,'reverseChecks':576,'cornerChecks':2304,'clearanceChecks':5184,'boundary_cases':5,'minClear':62,'maxRoad':49,'minStep':.02}}
  with self.assertRaises(ValueError):uni.browser_checked(rr)
  br={**bind,'samples':576,'unique':576,'seek_pass':10,'map_changed':575,'native_1to1_rgba_seek_exact':10,'scaled_roi_rgba_seek_exact':10,'source_frame_list_sha256':'b'*64}
  good={**rr,'check_nativo_browser':br};checked=uni.browser_checked(good);uni.require_render(checked)
  for field in ('native_1to1_rgba_seek_exact','scaled_roi_rgba_seek_exact'):
   for value in (None,9,True,10.0,'10'):
    bad=dict(br)
    if value is None:bad.pop(field)
    else:bad[field]=value
    with self.subTest(field=field,value=value):
     with self.assertRaises(ValueError):uni.browser_checked({**rr,'check_nativo_browser':bad})
     with self.assertRaises(ValueError):uni.require_render({**checked,'check_nativo_browser':bad})
  bad_state=dict(rr['check_nativo_estados']);bad_state.pop('boundary_cases')
  with self.assertRaises(ValueError):uni.browser_checked({**good,'check_nativo_estados':bad_state})
  for bad in ({**br,'map_changed':574},{**br,'unique':575},{**br,'source_sha256':'a'*64},{**br,'source_frame_list_sha256':'bad'}):
   with self.assertRaises(ValueError):uni.browser_checked({**rr,'check_nativo_browser':bad})
 def test_source_only_boundaries(self):
  import nz_map_route_fixture as m
  self.assertTrue(callable(getattr(m,"check_boundaries",None)))
  checks=m.check_boundaries(m.original(ROOT))
  self.assertEqual(len(checks),5)
  for c in checks:
   self.assertEqual(c["samples"],576);self.assertEqual(c["reverseChecks"],576)
   self.assertGreaterEqual(c["minClear"],55);self.assertLessEqual(c["maxRoad"],55)
 def test_native_archive_boundaries(self):
  import os
  from nz_map_route_fixture import check_kit
  archive_env=os.environ.get('NZ_BAR_TEST_ARCHIVE')
  if not archive_env:self.skipTest('optional local archive unavailable; CI verifies actual pinned checkout after clone')
  archive=Path(archive_env)
  for st,en,a in ((890,395,34),(890,440,40),(930,440,34),(930,395,40),(910,420,36)):
   with self.subTest(st=st,en=en,a=a),tempfile.TemporaryDirectory() as t:
    out=Path(t)/'gateway-out';out.mkdir();r=gw.stage(decode(env(start=st,end=en,acc=a)),ROOT,out)
    rec=out/'receipt.json';rec.write_bytes(gw.canonical(r));checks=check_kit(None,archive,Path(t)/'map-route-stage',rec)
    self.assertEqual(checks['samples'],576);self.assertEqual(checks['reverseChecks'],576)
    self.assertGreaterEqual(checks['minClear'],55);self.assertLessEqual(checks['maxRoad'],55)
    updated=json.loads(rec.read_text());self.assertEqual(updated['estado'],'state_checked')
    self.assertFalse(updated['kit_checkout'])
    with self.assertRaises(ValueError):uni.browser_checked(updated)
 def test_cli_real_local_inbox(self):
  import shutil
  import test_nz_bar_gateway as prior
  b=prior.Integration();b.route_motor=MOTOR;b.stage_name='map-route-stage';b.fixture_script='scripts/nz_map_route_fixture.py';b.check_script='engines/reel/map-route-gateway/check.cjs';b.setUp()
  try:
   for filename in ('scene-original.js','check.cjs'):
    rel=Path('engines/reel/map-route-gateway')/filename;dest=b.root/rel;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(ROOT/rel,dest)
   b.git('add','engines/reel/map-route-gateway');b.git('commit','-qm','local map gateway fixture')
   a=env(op='validar',id='unit-map-validate');o,s,r=b.entry(a);self.assertEqual(r['estado'],'validated')
   check=env(op='check',id='unit-map-check');short={'schema':3,'destino':'github-public-review','operacao':'check','id':'unit-map-check','base':'unit-map-validate'};o,s,r=b.entry(check,raw=gw.canonical(short));self.assertEqual(b.check(o,s)['samples'],576)
   render=env(op='render',id='unit-map-render');short.update(operacao='render',id='unit-map-render');o,s,r=b.entry(render,raw=gw.canonical(short));self.assertEqual(r['estado'],'map_route_ready');self.assertFalse(r['render_executado']);self.assertEqual(r['history_entries'],2)
   bad=env(op='render',id='unit-map-replay',slug='different');b.entry(bad,False)
  finally:b.tearDown()

if __name__=='__main__':unittest.main()

