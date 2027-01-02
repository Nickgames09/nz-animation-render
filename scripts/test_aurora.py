import unittest,pathlib,tempfile,subprocess,json
import nz_aurora_glass_fixture as f
ROOT=pathlib.Path(__file__).resolve().parent
PIN=ROOT/'proof' if (ROOT/'proof').is_dir() else ROOT.parent/'engines/reel/aurora-glass-gateway/pinned'
def req(preset='cadencia-longa',op='check'):
 p={'motor':f.MOTOR,'tipo':'prova','fps':60,'tema':'transferencia-decorativa','parametros':{'sequencia':preset}}
 return {'schema':2,'destino':'github-public-review','operacao':op,'pedido':{'schema':1,'id':'aurora-check','motor':f.MOTOR,'peca':'aurora-check','modo':'prova'},'peca':p,'origem_sha256':f.digest(f.canonical(p))}
class Candidate(unittest.TestCase):
 def test_closed(self):
  for p in f.PRESETS:
   for op in ('validar','check','render'):
    x=req(p,op);self.assertEqual(f.decode(f.canonical(x)),x)
 def test_rejects(self):
  for x in (req('2741'),req(True),req(op='publish')):
   with self.assertRaises(ValueError):f.decode(f.canonical(x))
  x=req();x['peca']['parametros']['arquivo']='bad';x['origem_sha256']=f.digest(f.canonical(x['peca']))
  with self.assertRaises(ValueError):f.decode(f.canonical(x))
  with self.assertRaises(ValueError):f.decode(b'{"schema":2,"schema":2}')
  x=req();x['origem_sha256']='0'*64
  with self.assertRaises(ValueError):f.decode(f.canonical(x))
 def test_all_presets(self):
  reports=[]
  for p in f.PRESETS:
   with tempfile.TemporaryDirectory(dir=ROOT) as td:
    root=pathlib.Path(td);out=root/'gateway-out';out.mkdir()
    x=req(p);r=f.stage(x,PIN,out);d=root/f.STAGE
    for n in ('render-scene.mjs','render.mjs','plan.js'):subprocess.run(['node','--check',str(d/n)],check=True)
    q=f.check_local(d,r,PIN);reports.append(q);self.assertEqual(q['frames'],540);self.assertEqual(q['state_unique'],540);self.assertEqual(q['contacts'],1620)
  self.assertEqual(len(set(q['physical_sha256'] for q in reports)),3);self.assertEqual(len(set(q['state_sha256'] for q in reports)),3)
  print('3 presets:',sum(q['frames'] for q in reports),'physical states;',sum(q['contacts'] for q in reports),'anchors;',sum(q['drop_checks'] for q in reports),'drops;',sum(q['path_checks'] for q in reports),'path checks; max volume error',max(q['max_volume_error'] for q in reports),'max surface step',max(q['max_surface_step'] for q in reports))
 def test_stage_tamper(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory(dir=ROOT) as td:
    root=pathlib.Path(td);out=root/'gateway-out';out.mkdir();r=f.stage(req(op=op),PIN,out);d=root/f.STAGE
    self.assertFalse(r['publicacao']);self.assertEqual(r['frames'],540)
    if op=='validar':self.assertFalse(d.exists());continue
    f.verify_stage(d,r,PIN)
    with self.assertRaises(ValueError):f.verify_stage(d,{**r,'frames':576},PIN)
    orig=(d/'plan.js').read_bytes();(d/'plan.js').write_bytes(orig+b'x')
    with self.assertRaises(ValueError):f.verify_stage(d,r,PIN)
if __name__=='__main__':unittest.main()
