import copy,json,subprocess,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_pixel_diorama_fixture as D
ROOT=Path(__file__).resolve().parents[1]
def req(profile='quadrados',op='validar'):
 p=dict(motor=D.MOTOR,tipo='prova',fps=60,tema='montagem-modular-sintetica',perfil=profile)
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-pixel-diorama',peca='unit-pixel-diorama',motor=D.MOTOR,modo='prova'),peca=p,origem_sha256=G.digest(G.canonical(p)))
class PixelDiorama(unittest.TestCase):
 def test_registry(self):
  self.assertEqual(len(U.ROUTES),35);self.assertEqual(set(G.REEL_DATA),set(U.ROUTES));self.assertEqual(len(G.NATIVE|G.PROPOSALS),6)
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  self.assertEqual(set(schema['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertEqual({m['properties']['motor']['const'] for m in schema['properties']['peca']['oneOf']},set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit','reel-skills-case-file-moody','reel-skills-crt-scanline'} & set(U.ROUTES))
 def test_stage_closed_and_follow(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out)
    self.assertEqual(U.dispatch(r)['NZ_MOTOR'],D.MOTOR);self.assertEqual(r['frames'],540)
    self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    if op!='validar':self.assertEqual(D.verify_stage(Path(td)/D.STAGE,r),x)
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r);self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
  x=G.decode(G.canonical(req()));f=dict(schema=3,id='unit-pixel-diorama-render',base=x['pedido']['id'],destino=x['destino'],operacao='render')
  y=G.resolve_request(G.canonical(f),[x]);G.history_gate(y,[x]);self.assertEqual(y['peca'],x['peca'])
 def test_closed_and_history(self):
  for k,v in [('perfil','__proto__'),('fps',30),('tema','private'),('comando','echo x'),('audio','x')]:
   x=req();x['peca'][k]=v;x['origem_sha256']=G.digest(G.canonical(x['peca']))
   with self.assertRaises(ValueError):G.decode(G.canonical(x))
  a=G.decode(G.canonical(req()));b=copy.deepcopy(a);b['pedido'].update(id='duplicate',peca='duplicate')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  c=req('retangulos');c['pedido'].update(id='new-profile',peca='new-profile');G.history_gate(G.decode(G.canonical(c)),[a])
 def test_original_renderer_and_source_raster(self):
  _,f=D.build(req(),D.originals(ROOT));s=f['render.mjs'].decode()
  self.assertIn('a.qa.mean<40||a.qa.max-a.qa.min<60||a.qa.bright<.4',s);self.assertIn('actual rendered state or silent contract mismatch',s);self.assertIn('for(const row of [...qa].reverse())',s)
  with tempfile.TemporaryDirectory() as td:
   p=Path(td)/'render.mjs';p.write_bytes(f['render.mjs']);subprocess.run(['node','--check',str(p)],check=True)
  rows=[json.loads(l) for l in subprocess.check_output(['node','raster-test.mjs'],cwd=ROOT/D.REL,text=True).splitlines()]
  for p,row in zip(D.EXAMPLES,rows):D.raster_gate(row,p)
 def test_stage_hash_and_evidence_reject_tamper(self):
  from hashlib import sha256
  with tempfile.TemporaryDirectory() as td:
   out=Path(td)/'gateway-out';out.mkdir();r=D.stage(req(op='check'),ROOT,out);st=Path(td)/D.STAGE
   old=(st/'plan.js').read_bytes();(st/'plan.js').write_bytes(old+b'\n')
   with self.assertRaises(ValueError):D.verify_stage(st,r)
   (st/'plan.js').write_bytes(old);self.assertEqual(D.verify_stage(st,r),req(op='check'))
   for n,k in [('index.html','index_sha256'),('render-scene.mjs','runtime_script_sha256')]:
    (st/n).write_text('synthetic numeric test only');r[k]=D.digest((st/n).read_bytes())
   r['runtime_renderer_sha256']=D.digest((st/'render.mjs').read_bytes())
   cases=[dict(config=dict(version=1,profile=p,fps=60,duration=9),frames=540,reverseEqual=540,finalPlaced=v,movingFrames=535,introducedFrames=4,minSeparation=20,maxStep=1,contacts={'quadrados':108375,'retangulos':104040}[p],minCrop=23) for p,v in D.EXAMPLES.items()];cases.append(cases[0])
   rr=[dict(profile=p,logicalRasterUnique=540,adjacentDuplicates=0,minLag30=2,medianLag30=4,maxBelowProxyFrames=6,minLuma=216,minRange=170,minBright=1,sourceOnly=True) for p in D.EXAMPLES]
   raster=out/'pixel-diorama-source-raster.jsonl';raster.write_text(''.join(json.dumps(q)+'\n' for q in rr))
   evidence=st/'out';evidence.mkdir()
   (evidence/'physical.json').write_text(json.dumps(dict(runtime='rs2d-pixel',cases=cases)))
   (evidence/'frames.json').write_text(json.dumps(dict(native=540,unique=540,adjacentDuplicates=0,fps=60,duration=9,hashes=[sha256(str(i).encode()).hexdigest() for i in range(540)])))
   rows=[dict(f=f,same=True,stateEqual=True,reverseExact=True,hash='a'*64,luma=dict(mean=60,min=0,max=120,bright=.7)) for f in D.KEYS]
   receipt=out/'receipt.json';receipt.write_bytes(D.canonical(r));rows[0]['reverseExact']=False
   (evidence/'qa.json').write_text(json.dumps(rows))
   with self.assertRaises(ValueError):D.runner_finish(st,receipt)
   rows[0]['reverseExact']=True;(evidence/'qa.json').write_text(json.dumps(rows))
   bad=copy.deepcopy(rr);bad[0]['maxBelowProxyFrames']=30;raster.write_text(''.join(json.dumps(q)+'\n' for q in bad))
   with self.assertRaises(ValueError):D.runner_finish(st,receipt)
   raster.write_text(''.join(json.dumps(q)+'\n' for q in rr));D.runner_finish(st,receipt)
   verified=json.loads(receipt.read_bytes());checked=U.browser_checked(verified);self.assertEqual(checked['estado'],'checked')
   with self.assertRaises(ValueError):U.require_render(checked)
   for k,v in [('native_seek_exact',9),('actual_state_checks',539),('runtime','other'),('source_raster_sha256','0'*64)]:
    z=copy.deepcopy(verified);z['check_nativo_browser'][k]=v
    with self.assertRaises(ValueError):U.browser_checked(z)
if __name__=='__main__':unittest.main()
