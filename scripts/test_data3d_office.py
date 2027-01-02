import copy,json,os,subprocess,tempfile,unittest
from pathlib import Path
import nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
import nz_data3d_fixture as D
ROOT=Path(__file__).resolve().parents[1]
def req(profile='prismas',op='check',values=None):
 p=dict(motor=D.MOTOR,tipo='prova',fps=60,tema='empilhamento-sintetico',perfil=profile,valores=values if values is not None else D.EXAMPLES[profile])
 return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-data3d',peca='unit-data3d',motor=D.MOTOR,modo='prova'),peca=p,origem_sha256=G.digest(G.canonical(p)))
class Data3D(unittest.TestCase):
 def test_exact_registry(self):
  self.assertEqual(len(U.ROUTES),38);self.assertEqual(set(G.REEL_DATA),set(U.ROUTES))
  s=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text());self.assertEqual(set(s['properties']['pedido']['properties']['motor']['enum']),set(U.ROUTES))
  self.assertFalse({'reel-skills-isometric-2-5d','reel-skills-pixel-16bit'}.intersection(U.ROUTES))
 def test_schema_sum_exact(self):
  import itertools
  schema=json.loads((ROOT/'geo/gateway/envelope.schema.json').read_text())
  x=next(q for q in schema['properties']['peca']['oneOf'] if q['properties']['motor']['const']==D.MOTOR)
  for i,n in enumerate((3,4)):
   bad={tuple(v) for v in x['allOf'][i]['then']['properties']['valores']['not']['enum']}
   self.assertEqual(bad,{a for a in itertools.product(range(1,6),repeat=n) if not 8<=sum(a)<=16})
 def test_stage_edit_dispatch(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    root=Path(td);out=root/'gateway-out';out.mkdir();x=G.decode(G.canonical(req(op=op)));r=G.stage(x,ROOT,out)
    self.assertEqual(U.dispatch(r)['NZ_MOTOR'],D.MOTOR);self.assertEqual(r['frames'],540);self.assertFalse(r['publicacao'])
    if op!='validar':self.assertEqual(D.verify_stage(root/D.STAGE,r),x)
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0)
    E.write_edit_kit(out,x,r);self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],540)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_closed_and_originality(self):
  for values in ([1,1,1],[5,5,5,5],[True,3,5],[3,1,5,2],[1,2,99]):
   with self.assertRaises(ValueError):D.decode(G.canonical(req(values=values)))
  a=G.decode(G.canonical(req(op='validar')));b=copy.deepcopy(a);b['pedido'].update(id='unit-duplicate',peca='unit-duplicate')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  b=req('discos');b['pedido'].update(id='unit-disks',peca='unit-disks');G.history_gate(G.decode(G.canonical(b)),[a])
 def test_actual_state_gate_receipt(self):
  x=req(op='render');r,f=D.build(x,D.originals(ROOT));cases=[]
  for p,v in D.EXAMPLES.items():
   c=dict(version=1,profile=p,fps=60,duration=9,values=v)
   cases.append(dict(config=c,frames=540,reverseEqual=540,finalCount=sum(v),minGap=.3,minScreenGap=3,maxGroundError=0,minDepth=15,maxCamStep=.02,maxStep=.03,minMotion=.8,maxDropStep=.05,minDropTravel=.86,visibleSamples=100))
  cases.append(cases[0]);r.update(estado='state_checked',kit_lock='PASS',kit_checkout=True,index_sha256='1'*64,runtime_script_sha256='2'*64,runtime_renderer_sha256='3'*64)
  binds={k:r[k] for k in ('config_sha256','origem_sha256_declarado','sha256_fonte_adaptada','sha256_brief_canonica','index_sha256','runtime_script_sha256','runtime_renderer_sha256')}
  r['check_nativo_estados']=dict(samples=540,revision='169',cases=cases,selected=cases[2],**binds)
  r['check_nativo_browser']=dict(samples=540,unique=540,native_seek_exact=10,actual_state_checks=540,revision='169',source_frame_list_sha256='4'*64,luma=[dict(f=f,mean=60,min=0,max=120,bright=.7) for f in D.KEYS],**binds)
  U.require_render(U.browser_checked(r))
  for key,val in [('revision','160'),('actual_state_checks',539),('native_seek_exact',9)]:
   bad=copy.deepcopy(r);bad['check_nativo_browser'][key]=val
   with self.assertRaises(ValueError):U.browser_checked(bad)
  bad=copy.deepcopy(r);bad['check_nativo_estados']['cases'][2]['minScreenGap']=.9
  with self.assertRaises(ValueError):U.browser_checked(bad)
 def test_runner_finish_requires_real_reverse_shape(self):
  # Synthetic numeric receipt fixture only; no renderer, no audio, no video.
  from hashlib import sha256
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);out=root/'gateway-out';out.mkdir();r=D.stage(req(),ROOT,out);st=root/D.STAGE
   for n,k in [('index.html','index_sha256'),('render-scene.mjs','runtime_script_sha256')]:
    (st/n).write_text('synthetic test fixture');r[k]=D.digest((st/n).read_bytes())
   r['runtime_renderer_sha256']=D.digest((st/'render.mjs').read_bytes())
   cases=[]
   for p,v in D.EXAMPLES.items():
    c=dict(version=1,profile=p,fps=60,duration=9,values=v)
    cases.append(dict(config=c,frames=540,reverseEqual=540,finalCount=sum(v),minGap=.3,minScreenGap=3,maxGroundError=0,minDepth=15,maxCamStep=.02,maxStep=.03,minMotion=.8,maxDropStep=.05,minDropTravel=.86,visibleSamples=100))
   cases.append(cases[0]);native=st/'out';native.mkdir()
   (native/'physical.json').write_text(json.dumps(dict(revision='169',cases=cases)))
   (native/'frames.json').write_text(json.dumps(dict(native=540,unique=540,adjacentDuplicates=0,fps=60,duration=9,hashes=[sha256(str(i).encode()).hexdigest() for i in range(540)])))
   rows=[dict(f=f,same=True,stateEqual=True,reverseExact=True,hash='a'*64,luma=dict(mean=60,min=0,max=120,bright=.7)) for f in D.KEYS]
   receipt=out/'receipt.json';receipt.write_bytes(D.canonical(r));rows[0]['reverseExact']=False
   (native/'qa.json').write_text(json.dumps(rows))
   with self.assertRaises(ValueError):D.runner_finish(st,receipt)
   rows[0]['reverseExact']=True;(native/'qa.json').write_text(json.dumps(rows));D.runner_finish(st,receipt)
   verified=json.loads(receipt.read_bytes());self.assertEqual(U.browser_checked(verified)['estado'],'checked')
 def test_original_renderer_anchors_and_luma(self):
  _,f=D.build(req(),D.originals(ROOT));s=f['render.mjs'].decode()
  self.assertIn('a.qa.mean<40||a.qa.max-a.qa.min<60||a.qa.bright<.4',s);self.assertIn('stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state)',s);self.assertIn('THREE.REVISION',s);self.assertIn('JSON.stringify(s)!==JSON.stringify(expected)',s);self.assertIn('for(const row of [...qa].reverse())',s)
  with tempfile.TemporaryDirectory() as td:
   p=Path(td)/'render.mjs';p.write_bytes(f['render.mjs']);subprocess.run(['node','--check',str(p)],check=True)
 def test_local_geometry_r160_optional(self):
  three=os.getenv('NZ_DATA3D_LOCAL_R160')
  if not three:self.skipTest('local r160 numeric evidence only; actual runner tests r169')
  self.assertEqual(D.digest(Path(three).read_bytes()),'170c6789f43217c96b3170f4b42fafe135de7f7cd48497a4218f9757ee1d49fa')
  js="""const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');const T=require(process.argv[1]);assert.equal(T.REVISION,'160');const c={THREE:T,RS:{TAU:Math.PI*2}};c.window=c;vm.createContext(c);for(const n of ['candidate.js','r3-helpers.js'])vm.runInContext(fs.readFileSync(process.argv[2]+'/'+n,'utf8'),c);const a=JSON.parse(process.argv[3]);console.log(JSON.stringify(a.map(q=>{const p=c.NZ_DATA.compile(q);return {config:q,...c.NZ_DATA.check(p,c.NZ_DATA.geometry(p))}})));"""
  configs=[dict(version=1,profile=p,fps=60,duration=9,values=v) for p,v in D.EXAMPLES.items()]
  rows=json.loads(subprocess.check_output(['node','-e',js,three,str(ROOT/D.REL),json.dumps(configs)],text=True))
  for c,q in zip(configs,rows):D.physical_gate(q,c)
if __name__=='__main__':unittest.main()

