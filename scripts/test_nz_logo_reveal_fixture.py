import copy, hashlib, json, pathlib, tempfile, unittest, zipfile
import nz_logo_reveal_fixture as m
HERE=pathlib.Path(__file__).resolve().parent
PINNED=HERE.parent/'engines/reel/logo-reveal-gateway/pinned'
def c(x):
 return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def make(forma='petala',paleta='oceano',numero=17,op='validar'):
 p={'motor':'reel-skills-logo-reveal','tipo':'prova','fps':60,'tema':'emblema-ficticio','forma':forma,'paleta':paleta,'numero':numero}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'probe-logo-local-17','motor':p['motor'],'peca':'emblema-local-17','modo':'prova'},'peca':p,'origem_sha256':hashlib.sha256(c(p)).hexdigest()}
def mutate(x,u):
 x=copy.deepcopy(x);u(x);x['origem_sha256']=hashlib.sha256(c(x['peca'])).hexdigest();return x
class FixtureTests(unittest.TestCase):
 def test_closed_envelope_accepts_new_generic_fixture(self):
  x=make();self.assertEqual(m.decode(c(x),'probe-logo-local-17'),x);self.assertEqual(m.MOTOR,'reel-skills-logo-reveal')
 def test_rejects_unknown_or_private_fields_invalid_types_and_old_stamp(self):
  x=make()
  changes=[
   lambda z:z.update(operacao='publicar'),lambda z:z.update(destino='privado'),lambda z:z['pedido'].update(id='../../x'),
   lambda z:z['pedido'].update(peca='ambas'),lambda z:z['pedido'].update(modo='episodio'),lambda z:z.update(extra='x'),
   lambda z:z['peca'].update(texto='marca privada'),lambda z:z['peca'].update(audio='x'),lambda z:z['peca'].update(url='https://x'),
   lambda z:z['peca'].update(numero=True),lambda z:z['peca'].update(numero=4),lambda z:z['peca'].update(numero=0),lambda z:z['peca'].update(numero=100),
   lambda z:z['peca'].update(numero='17'),lambda z:z['peca'].update(paleta='#ffffff'),lambda z:z['peca'].update(forma='javascript'),
   lambda z:z['peca'].update(fps=30),lambda z:z['peca'].update(fps=60.0),lambda z:z['peca'].update(tema='produto'),
   lambda z:z['pedido'].update(schema=True)]
  for f in changes:
   with self.subTest(f=f),self.assertRaises(ValueError):m.decode(c(mutate(x,f)))
  for bad in [c(x)+b'\x00',b'{"schema":2,"schema":2}',b'{"schema":NaN}',b'x'*8193]:
   with self.subTest(bad=bad[:15]),self.assertRaises(ValueError):m.decode(bad)
  with self.assertRaises(ValueError):m.decode(c(x),'other-id')
  x['origem_sha256']='a'*64
  with self.assertRaises(ValueError):m.decode(c(x))
 def test_plan_exact_clock(self):
  plan,shots=m.plan(make(numero=99))
  self.assertEqual((plan.get('duration'),plan.get('fps'),plan.get('title')),(9,60,'Forma 99'))
  self.assertEqual([(q['start_frame'],q['frames']) for q in shots],[(0,180),(180,180),(360,180)])
  self.assertEqual([q['t'] for q in plan['beats']],[0,3,6])
 def test_pin_source_and_deterministic_compiler(self):
  p=PINNED/'scene.js';x=make();a=m.compile_source(p.read_bytes(),x['peca'])
  self.assertEqual(a,m.compile_source(p.read_bytes(),x['peca']))
  self.assertIn(b'FORMA 17',a);self.assertNotIn(b'FORMA 04',a);self.assertIn(b'window.nzPhysicalAt=',a)
  with self.assertRaises(ValueError):m.compile_source(p.read_bytes()+b' ',x['peca'])
  with self.assertRaises(ValueError):m.compile_source(p.read_bytes(),dict(x['peca'],numero='x'))
 def test_stage_receipt_and_no_render_validar(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);r=m.stage(make(),PINNED,root/'gateway-out')
   self.assertEqual(r['estado'],'validated');self.assertEqual(r['frames'],540);self.assertIs(r['render_executado'],False)
   self.assertIs(r['publicacao'],False);self.assertFalse((root/m.STAGE).exists())
  for op in ('check','render'):
   with tempfile.TemporaryDirectory() as tmp:
    root=pathlib.Path(tmp);r=m.stage(make(op=op),PINNED,root/'gateway-out');d=root/m.STAGE
    self.assertEqual(r['estado'],'logo_ready');self.assertEqual(r['audio'],'mudo');self.assertIs(r['render_executado'],False)
    self.assertEqual(r['qa_artistico'],'PENDENTE');self.assertEqual(r['qa_tecnico'],'PENDENTE')
    self.assertEqual(r['sha256_fonte_adaptada'],hashlib.sha256((d/'scene.js').read_bytes()).hexdigest())
    self.assertEqual(r['sha256_brief_canonica'],hashlib.sha256((d/'brief.json').read_bytes()).hexdigest())
    self.assertFalse((d/'review.mp4').exists())
    self.assertEqual(r['render_interval'],{'start_frame':0,'frames':540,'shot_id':None} if op=='render' else None)
 def test_stage_rejects_forged_dict_and_existing_stage(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);x=make(op='check');x['peca']['numero']=18
   with self.assertRaises(ValueError):m.stage(x,PINNED,root/'gateway-out')
   m.stage(make(op='check'),PINNED,root/'gateway-out')
   with self.assertRaises(ValueError):m.stage(make(op='check'),PINNED,root/'gateway-out')
 def test_all_presets_state_check_only(self):
  for forma in ('petala','compacta'):
   for paleta in ('oceano','aurora','ambar'):
    with self.subTest(forma=forma,paleta=paleta), tempfile.TemporaryDirectory() as tmp:
     root=pathlib.Path(tmp);x=make(forma,paleta,17,'check');r=m.stage(x,PINNED,root/'gateway-out')
     rec=m.check_local(root/m.STAGE,r,PINNED)
     checks=rec['check_nativo_estados'];self.assertEqual(checks['samples'],540);self.assertEqual(checks['state_unique'],540)
     self.assertEqual(checks['reverse_seeks'],540);self.assertGreater(checks['lag_mean_min'],17)
     self.assertEqual(rec['estado'],'state_checked_local');self.assertIs(rec['render_executado'],False)
     self.assertEqual(rec['qa_tecnico'],'PENDENTE');self.assertIs(rec['kit_checkout'],False);self.assertIs(rec['can_export'],False)
 def test_reference_kit_archive_hashes(self):
  archive=HERE.parent/'NZ-7-skills-fontes-e-rotas-20261231.zip'
  if not archive.is_file():self.skipTest('optional historical archive unavailable; exact repository pins exercised separately')
  self.assertEqual(m.verify_reference_archive(archive),'PASS')
  with tempfile.TemporaryDirectory() as tmp:
   bad=pathlib.Path(tmp)/'bad.zip'
   with zipfile.ZipFile(bad,'w') as z:z.writestr('source/reel-skills/kit/story-kit.js','tampered')
   with self.assertRaises(ValueError):m.verify_reference_archive(bad)
 def test_extra_stage_file_and_unsafe_symlink_block(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);r=m.stage(make(op='check'),PINNED,root/'gateway-out');d=root/m.STAGE
   (d/'extra.js').write_text('x')
   with self.assertRaises(ValueError):m.check_local(d,r,PINNED)
   (d/'extra.js').unlink()
   (d/'LICENSE').unlink();(d/'LICENSE').symlink_to(PINNED/'LICENSE')
   with self.assertRaises(ValueError):m.check_local(d,r,PINNED)
 def test_state_check_rejects_tampered_stage_and_receipt(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=pathlib.Path(tmp);r=m.stage(make(op='check'),PINNED,root/'gateway-out');d=root/m.STAGE
   with self.assertRaises(ValueError):m.check_local(d,dict(r,sha256_fonte_adaptada='f'*64),PINNED)
   (d/'scene.js').write_bytes((d/'scene.js').read_bytes()+b' ')
   with self.assertRaises(ValueError):m.check_local(d,r,PINNED)
if __name__=='__main__':unittest.main()
