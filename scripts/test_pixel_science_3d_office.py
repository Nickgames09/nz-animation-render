import copy,json,os,subprocess,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_pixel_science_3d_fixture as D
ROOT=Path(__file__).resolve().parents[1]
def req(profile='duas-formas',op='validar'):
 p=dict(motor=D.MOTOR,tipo='prova',fps=60,tema='calibracao-rotor',perfil=profile)
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-pixel-science-3d',peca='unit-pixel-science-3d',motor=D.MOTOR,modo='prova'),peca=p,origem_sha256=G.digest(G.canonical(p)))
class PixelScience3D(unittest.TestCase):
 def test_registry(self):
  self.assertEqual(len(U.ROUTES),44);self.assertEqual(set(G.REEL_DATA),set(U.ROUTES));self.assertEqual(len(G.NATIVE|G.PROPOSALS),6)
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text());self.assertEqual(set(s['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES));self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit','reel-skills-case-file-moody','reel-skills-crt-scanline'}&set(U.ROUTES))
 def test_stage_follow_hash(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out)
    self.assertEqual(U.dispatch(r)['NZ_MOTOR'],D.MOTOR);self.assertEqual(r['frames'],540);self.assertFalse(r['publicacao'])
    if op!='validar':
     st=Path(td)/D.STAGE;self.assertEqual(D.verify_stage(st,r),x);b=(st/'candidate.js').read_bytes();(st/'candidate.js').write_bytes(b+b'\\n')
     with self.assertRaises(ValueError):D.verify_stage(st,r)
     (st/'candidate.js').write_bytes(b)
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r);self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
  a=G.decode(G.canonical(req()));b=G.resolve_request(G.canonical(dict(schema=3,id='unit-pixel-science-3d-render',base=a['pedido']['id'],destino=a['destino'],operacao='render')),[a]);G.history_gate(b,[a]);self.assertEqual(a['peca'],b['peca'])
 def test_closed_history(self):
  for k,v in [('perfil','__proto__'),('fps',30),('tema','private'),('command','x'),('medical','x'),('audio','x')]:
   x=req();x['peca'][k]=v;x['origem_sha256']=G.digest(G.canonical(x['peca']))
   with self.assertRaises(ValueError):G.decode(G.canonical(x))
  a=G.decode(G.canonical(req()));b=copy.deepcopy(a);b['pedido'].update(id='duplicate',peca='duplicate')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  b=req('tres-formas');b['pedido'].update(id='new-profile',peca='new-profile');G.history_gate(G.decode(G.canonical(b)),[a])
 def test_original_renderer_and_pixel_roi(self):
  _,f=D.build(req(),D.originals(ROOT));s=f['render.mjs'].decode();self.assertIn('a.qa.mean<20||a.qa.max-a.qa.min<60||a.qa.bright<.15',s);self.assertIn('actual rendered state or silent contract mismatch',s);self.assertIn('for(const row of [...qa].reverse())',s);self.assertIn('pixel ROI palette/nearest',s)
  with tempfile.TemporaryDirectory() as td:
   p=Path(td)/'render.mjs';p.write_bytes(f['render.mjs']);subprocess.run(['node','--check',str(p)],check=True)
 def test_local_geometry(self):
  three=os.getenv('NZ_PIXEL_SCIENCE_LOCAL_R160')
  if not three:self.skipTest('local numeric source only; real browser r169 pending')
  self.assertEqual(D.digest(Path(three).read_bytes()),'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa')
  js="""const fs=require('fs'),vm=require('vm');const T=require(process.argv[1]);const c={THREE:T,RS:{TAU:Math.PI*2}};c.window=c;vm.createContext(c);for(const n of ['r3-helpers.js','candidate.js'])vm.runInContext(fs.readFileSync(process.argv[2]+'/'+n,'utf8'),c);const a=JSON.parse(process.argv[3]);console.log(JSON.stringify(a.map(q=>{const p=c.NZ_PIXEL3D_LIB.compile(q);return {config:q,...c.NZ_PIXEL3D_LIB.check(p,c.NZ_PIXEL3D_LIB.build(p))}})));"""
  configs=[dict(version=1,profile=p,fps=60,duration=9) for p in D.EXAMPLES];rows=json.loads(subprocess.check_output(['node','-e',js,three,str(ROOT/D.REL),json.dumps(configs)],text=True))
  for q,r in zip(configs,rows):D.physical_gate(r,q)
 def test_source_roi_fail_closed(self):
  rows=[dict(f=f,sampleCount=31208,paletteMismatch=0,uniformMismatch=None,adjacent=.4 if f else None,lag30=1.2 if f>=30 else None) for f in range(540)]
  self.assertEqual(D.roi_gate(rows)['adjacent_moved'],539)
  for f,k,v in [(10,'paletteMismatch',1),(5,'adjacent',0),(30,'lag30',.1),(0,'uniformMismatch',0),(1,'f',3)]:
   bad=copy.deepcopy(rows);bad[f][k]=v
   with self.assertRaises(ValueError):D.roi_gate(bad)
  row={'f':0,'pixelROI':{'f':0,'sampleCount':31208,'paletteMismatch':0,'uniformMismatch':0}};D.seek_pixel_gate(row)
  row['pixelROI']['uniformMismatch']=1
  with self.assertRaises(ValueError):D.seek_pixel_gate(row)
 def test_receipt_rejects_reverse_motion_and_roi_tamper(self):
  from hashlib import sha256
  with tempfile.TemporaryDirectory() as td:
   out=Path(td)/'gateway-out';out.mkdir();r=D.stage(req(op='check'),ROOT,out);st=Path(td)/D.STAGE
   for n,k in [('index.html','index_sha256'),('render-scene.mjs','runtime_script_sha256')]:
    (st/n).write_text('synthetic receipt evidence only');r[k]=D.digest((st/n).read_bytes())
   r['runtime_renderer_sha256']=D.digest((st/'render.mjs').read_bytes())
   cases=[dict(config=dict(version=1,profile=p,fps=60,duration=9),frames=540,reverse=540,markers=n,rayContacts=540*n,occludedFrames=0,maxSupportError=0,minGap=.9,minRadialGap=.2,minCrop=16,minDepth=11,maxTurnStep=.0255,maxCamStep=.002,minMotion30=200,minActorHeight=150) for p,n in zip(D.EXAMPLES,(2,3))];cases.append(cases[0])
   e=st/'out';e.mkdir();(e/'physical.json').write_text(json.dumps(dict(revision='169',cases=cases)))
   (e/'frames.json').write_text(json.dumps(dict(native=540,unique=540,adjacentDuplicates=0,fps=60,duration=9,hashes=[sha256(str(i).encode()).hexdigest() for i in range(540)])))
   (e/'roi.json').write_text(json.dumps([dict(f=f,sampleCount=31208,paletteMismatch=0,uniformMismatch=None,adjacent=.4 if f else None,lag30=1.2 if f>=30 else None) for f in range(540)]))
   q=[dict(f=f,same=True,stateEqual=True,reverseExact=True,hash='a'*64,luma=dict(mean=60,min=0,max=120,bright=.7),pixelROI=dict(f=f,sampleCount=31208,paletteMismatch=0,uniformMismatch=0)) for f in D.KEYS]
   receipt=out/'receipt.json';receipt.write_bytes(D.canonical(r));q[0]['reverseExact']=False;(e/'qa.json').write_text(json.dumps(q))
   with self.assertRaises(ValueError):D.runner_finish(st,receipt)
   q[0]['reverseExact']=True;(e/'qa.json').write_text(json.dumps(q));D.runner_finish(st,receipt)
   verified=json.loads(receipt.read_bytes());self.assertEqual(U.browser_checked(verified)['estado'],'checked')
   with self.assertRaises(ValueError):U.require_render(U.browser_checked(verified))
   for k,v in [('maxSupportError',.01),('occludedFrames',1),('minMotion30',5),('rayContacts',1079)]:
    x=copy.deepcopy(verified);x['check_nativo_estados']['cases'][2][k]=v;x['check_nativo_estados']['selected'][k]=v
    with self.assertRaises(ValueError):U.browser_checked(x)
   for k,v in [('native_seek_exact',9),('actual_state_checks',539),('revision','160'),('seek_pixel_exact',9)]:
    x=copy.deepcopy(verified);x['check_nativo_browser'][k]=v
    with self.assertRaises(ValueError):U.browser_checked(x)
   x=copy.deepcopy(verified);x['check_nativo_browser']['source_roi']['min_lag30']=0
   with self.assertRaises(ValueError):U.browser_checked(x)
if __name__=='__main__':unittest.main()
