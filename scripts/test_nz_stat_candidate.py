import json,unittest,pathlib
import nz_stat_reveal_fixture as s
BASE=pathlib.Path(__file__).resolve().parent
PIN=BASE/"proof" if (BASE/"proof").is_dir() else BASE.parent/"engines/reel/stat-reveal-gateway/pinned"
def req(grupos=(3,4,5,6),op="check"):
 p={"motor":s.MOTOR,"tipo":"prova","fps":60,"tema":"agrupamento-ilustrativo","grupos":list(grupos)}
 return {"schema":2,"destino":"github-public-review","operacao":op,"pedido":{"schema":1,"motor":s.MOTOR,"modo":"prova","id":"stat-check","peca":"stat-check"},"peca":p,"origem_sha256":s.digest(s.canonical(p))}
class Candidate(unittest.TestCase):
 def test_closed_decode(self):
  x=req();self.assertEqual(s.decode(s.canonical(x)),x)
 def test_invalid(self):
  for groups in ([6,6,6,6],[2,4,5,6],[3,4,6,5],[3,4,5,7],[True,4,5,6]):
   x=req(groups)
   with self.assertRaises(ValueError):s.decode(s.canonical(x))
  x=req();x["peca"]["audio"]="bad"
  with self.assertRaises(ValueError):s.decode(s.canonical(x))
 def test_compile(self):
  raw=(PIN/"scene.js").read_bytes();out=s.compile_scene(raw,req()["peca"]);self.assertNotEqual(raw,out);self.assertIn(b'[3,4,5,6]',out)
 def test_check_clock_matches_native_at_every_frame(self):
  import subprocess
  src=s.compile_renderer((PIN/'render.mjs').read_bytes()).decode()
  import re
  expr=re.search(r'beat:(Math.min\(5,Math.floor\(.*?\)\)),state:',src).group(1)
  subprocess.run(['node','-e',f"const assert=require('node:assert/strict');for(let i=0;i<576;i++){{const t=i/60;assert.equal({expr},Math.min(5,Math.floor(t/1.6)),String(i));}}"],check=True)
 def test_opening_tray_settles_without_losing_tile_contact(self):
  import subprocess
  scene=s.compile_scene((PIN/'scene.js').read_bytes(),req()['peca']).decode()
  code="""const vm=require('node:vm'),a=require('node:assert/strict'),scene=JSON.parse(process.argv[1]),scope={RS:{clamp:x=>Math.max(0,Math.min(1,x)),lerp:(x,y,t)=>x+(y-x)*t,define:()=>{}},NZ_STAT_TEST:true};vm.createContext(scope);vm.runInContext(scene,scope);const pose=scope.NZ_STAT_TEST.pose;let prev=-Infinity;
  for(let i=0;i<=48;i++){const p=pose(i/60),y=p.groups[0].dy;a.ok(y>=prev);a.ok(p.groups.every(g=>g.dy===y));a.ok(p.items.every(q=>q.y-y>470&&q.y-y<1100));prev=y}
  a.equal(pose(0).groups[0].dy,-60);a.ok(Math.abs(pose(.8).groups[0].dy)<1e-9);a.ok(pose(.4).groups[0].dy>=-30);"""
  subprocess.run(['node','-e',code,json.dumps(scene)],check=True)
 def test_derivation_and_tamper(self):
  import tempfile
  root=PIN
  for op in ('validar','check','render'):
   x=req(op=op); r,files=s.derive(x,root)
   self.assertEqual(r['frames'],576);self.assertEqual(r['fps'],60);self.assertFalse(r['publicacao'])
   self.assertFalse(r['can_export']);self.assertEqual(r['sha256_scene_compilada'],s.digest(files['assembled.js']))
   with tempfile.TemporaryDirectory(dir=pathlib.Path(__file__).parent) as p:
    y=pathlib.Path(p)/'receipt.json'; r=s.stage(x,root,y)
    d=y.parent/s.STAGE
    if op=='validar': self.assertFalse(d.exists());continue
    s.verify_stage(d,r,root)
    import subprocess
    for name in ('assembled.js','render.mjs'):subprocess.run(['node','--check',str(d/name)],check=True)
    q=s.check_local(d,r,root);self.assertEqual(q['samples'],576);self.assertEqual(q['state_unique'],576)
    with self.assertRaises(ValueError):s.verify_stage(d,{**r,'frames':540},root)
    (d/'scene.js').write_bytes(b'bad')
    with self.assertRaises(ValueError):s.verify_stage(d,r,root)
 def test_duplicate_hash_and_op(self):
  for raw in (b'{"schema":2,"schema":2}',s.canonical({**req(),'origem_sha256':'0'*64}),s.canonical(req(op='publish'))):
   with self.assertRaises(ValueError):s.decode(raw)
 def test_exhaustive_native_geometry(self):
  import itertools,subprocess,tempfile
  root=pathlib.Path(__file__).parent
  raw=(PIN/"scene.js").read_bytes()
  c=[dict(caps=list(g),source=s.compile_scene(raw,req(g)['peca']).decode()) for g in itertools.combinations_with_replacement(range(3,7),4) if g!=(6,)*4]
  self.assertEqual(len(c),34)
  with tempfile.NamedTemporaryFile(mode='w',dir=root,suffix='.json') as f:
   json.dump(c,f);f.flush()
   result=json.loads(subprocess.check_output(['node',str(root/'check_stat_geometry.cjs'),f.name]))
  self.assertEqual(len(result),34);self.assertTrue(all(q['unique']==576 and q['reverse_exact'] for q in result))
  print("34 grouping cases:",sum(q['states'] for q in result),"states;",sum(q['pairs'] for q in result),"pairs; minimum separation",min(q['min_axis'] for q in result),"max step",max(q['max_step'] for q in result))
if __name__=="__main__":unittest.main()
