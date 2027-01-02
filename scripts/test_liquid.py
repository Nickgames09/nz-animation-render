"""Closed native Liquid Motion contract, synthetic export metrics only."""
import unittest,pathlib,tempfile,subprocess,json
import nz_liquid_motion_fixture as f
ROOT=pathlib.Path(__file__).resolve().parent
PIN=ROOT/'proof' if (ROOT/'proof').is_dir() else ROOT.parent/f.REL/'pinned'
CHECK=ROOT/'check.cjs' if (ROOT/'check.cjs').is_file() else ROOT.parent/f.REL/'check.cjs'
def req(preset='fita-arqueada',op='check'):
 p={'motor':f.MOTOR,'tipo':'prova','fps':60,'parametros':{'sequencia':preset}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'liquid-check','motor':f.MOTOR,'peca':'liquid-check','modo':'prova'},'peca':p,'origem_sha256':f.digest(f.canonical(p))}
def src():return {n:(PIN/n).read_bytes() for n in ('scene.js','timeline.cjs','warmup.js','upstream-story.js','seek.js')}
class Candidate(unittest.TestCase):
 def test_closed(self):
  for p in f.PRESETS:
   for op in ('validar','check','render'):
    x=req(p,op);self.assertEqual(f.decode(f.canonical(x)),x)
 def test_rejects(self):
  for x in (req('historico'),req(True),req(op='publish')):
   with self.assertRaises(ValueError):f.decode(f.canonical(x))
  x=req();x['peca']['parametros']['script']='bad';x['origem_sha256']=f.digest(f.canonical(x['peca']))
  with self.assertRaises(ValueError):f.decode(f.canonical(x))
  with self.assertRaises(ValueError):f.decode(b'{"schema":2,"schema":2}')
  x=req();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):f.decode(f.canonical(x))
 def test_build_tamper(self):
  for op in ('validar','check','render'):
   x=req(op=op);r,files=f.build(x,src());self.assertEqual(r['frames'],540);self.assertEqual(sum(q['frames'] for q in r['planos']),540);self.assertFalse(r['publicacao'])
   self.assertEqual(f.check_bundle(r,files,src()),x)
   for n in files:
    with self.assertRaises(ValueError):f.check_bundle(r,{**files,n:files[n]+b'x'},src())
   with self.assertRaises(ValueError):f.check_bundle({**r,'frames':576},files,src())
  with self.assertRaises(ValueError):f.extract_shader(src()['upstream-story.js']+b'x')
  with self.assertRaises(ValueError):f.compile_timeline(src()['timeline.cjs']+b'x',req()['peca']['parametros'])
 def test_native_profiles(self):
  reports=[]
  with tempfile.TemporaryDirectory(dir=ROOT) as td:
   d=pathlib.Path(td)
   for p in f.PRESETS:
    r,files=f.build(req(p),src())
    for n in ('story.js','timeline.cjs'):(d/n).write_bytes(files[n])
    subprocess.run(['node','--check',str(d/'story.js')],check=True)
    q=json.loads(subprocess.check_output(['node',str(CHECK),str(d/'timeline.cjs')],text=True,timeout=60))
    self.assertEqual(q['unique'],540);self.assertEqual(q['reverse'],540);self.assertEqual(q['contacts'],[5,1,1,5]);reports.append(q)
  self.assertEqual(len({q['geometry_sha256'] for q in reports}),2);self.assertEqual(len({q['state_sha256'] for q in reports}),2)
  print('2 profiles:',sum(q['frames'] for q in reports),'forward and independent reverse geometry each; max volume error',max(q['maxErr'] for q in reports),'world step',max(q['maxStep'] for q in reports))
 def test_warmup_and_perceptual(self):
  subprocess.run(['node',str(PIN/'test_warmup.cjs')],check=True)
  from nz_liquid_motion_export import metrics
  n=180*320
  with self.assertRaises(ValueError):metrics(bytes(540*n))
  a,b=metrics(b''.join(bytes([i%250])*n for i in range(540)));self.assertEqual(a['pairs'],539);self.assertEqual(b['pairs'],269);self.assertGreaterEqual(b['tail_1s_median'],.3)
if __name__=='__main__':unittest.main()
