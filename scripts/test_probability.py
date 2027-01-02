"""No browser, network or media; closed native fixture tests."""
import hashlib,json,pathlib,subprocess,tempfile,unittest
import nz_probability_physics_fixture as f
ROOT=pathlib.Path(__file__).resolve().parent
ENG=ROOT/'engine' if (ROOT/'engine').is_dir() else ROOT.parent/f.REL
def req(preset='fluxo-a',op='check'):
 p={'motor':f.MOTOR,'tipo':'prova','fps':60,'parametros':{'trajeto':preset}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'prob-test','motor':f.MOTOR,'peca':'prob-test','modo':'prova'},'peca':p,'origem_sha256':f.digest(f.canonical(p))}
class Candidate(unittest.TestCase):
 def test_contract(self):
  for preset in f.PRESETS:
   for op in ('validar','check','render'):
    x=req(preset,op);self.assertEqual(f.decode(f.canonical(x)),x)
 def test_rejects(self):
  for bad in (req('2741'),req(True),req(op='publish')):
   with self.assertRaises(ValueError):f.decode(f.canonical(bad))
  x=req();x['peca']['parametros']['probabilidade']=0.5;x['origem_sha256']=f.digest(f.canonical(x['peca']))
  with self.assertRaises(ValueError):f.decode(f.canonical(x))
  with self.assertRaises(ValueError):f.decode(b'{"schema":2,"schema":2}')
  x=req();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):f.decode(f.canonical(x))
 def test_compiler_stage_tamper(self):
  src=(ENG/'scene-original.js').read_bytes();helpers=(ENG/'helpers.js').read_bytes()
  for op in ('validar','check','render'):
   x=req(op=op);r,files=f.build(x,src,helpers)
   self.assertEqual(r['frames'],570);self.assertEqual(sum(i['frames'] for i in r['planos']),570);self.assertFalse(r['publicacao'])
   self.assertEqual(f.check_bundle(r,files,src,helpers),x)
   for n in files:
    with self.assertRaises(ValueError):f.check_bundle(r,{**files,n:files[n]+b'x'},src,helpers)
   with self.assertRaises(ValueError):f.check_bundle({**r,'frames':576},files,src,helpers)
  with self.assertRaises(ValueError):f.compile_source(src+b'x',helpers,req()['peca']['parametros'])
 def test_all_native_presets(self):
  src=(ENG/'scene-original.js').read_bytes();helpers=(ENG/'helpers.js').read_bytes();allstates=[]
  with tempfile.TemporaryDirectory(dir=ROOT) as d:
   for preset in f.PRESETS:
    r,files=f.build(req(preset),src,helpers);ds=pathlib.Path(d)
    for n in ('story.js','brief.json'):(ds/n).write_bytes(files[n])
    subprocess.run(['node','--check',str(ds/'story.js')],check=True)
    q=json.loads(subprocess.check_output(['node',str(ENG/'check.cjs'),str(ds/'story.js'),str(ds/'brief.json')]))
    self.assertEqual(q['contacts'],140);self.assertEqual(q['reverse'],570);self.assertGreaterEqual(q['minPeg'],17.95);self.assertGreaterEqual(q['minPair'],21.9)
    allstates.append(q)
  self.assertEqual(len(set(x['trajectory_sha256'] for x in allstates)),3);self.assertEqual(len(set(x['state_sha256'] for x in allstates)),3);self.assertEqual(len({tuple(x['counts']) for x in allstates}),3)
  print('3 native presets:',sum(q['frames'] for q in allstates),'states;',sum(q['subframes'] for q in allstates),'120Hz subframes;',sum(q['contacts'] for q in allstates),'contacts;',sum(q['checks'] for q in allstates),'collision checks')
 def test_decoded_roi_gate(self):
  from nz_probability_roi import board_roi
  # Synthetic bytes only, not a video; whole-frame static always fails.
  n=180*320
  with self.assertRaises(ValueError):board_roi(bytes(n*570))
  # Deterministic test signal passes only for actual board changes on each frame.
  data=b''.join(bytes([i%250])*n for i in range(570))
  v=board_roi(data);self.assertEqual(v['moving_pairs'],569);self.assertEqual(v['max_static_frames'],0)
  with self.assertRaises(ValueError):board_roi(data[:-n])
if __name__=='__main__':unittest.main()
