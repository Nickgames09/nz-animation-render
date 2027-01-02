import copy,json,tempfile,unittest
from pathlib import Path
import nz_hero_object_fixture as D,nz_geo_gateway as G,nz_geo_unified as U,nz_geo_edicao as E
ROOT=Path(__file__).resolve().parents[1]
def request(profile='avance-curto',op='check'):
 p=dict(motor=D.MOTOR,tipo='prova',fps=60,parametros=dict(ciclo=profile));return dict(schema=2,destino='github-public-review',operacao=op,pedido=dict(schema=1,id='unit-hero-neutral',peca='unit-hero-neutral',motor=D.MOTOR,modo='prova'),peca=p,origem_sha256=G.digest(G.canonical(p)))
class Hero(unittest.TestCase):
 def test_contract_stage_and_edit_grid(self):
  for op in ('validar','check','render'):
   with tempfile.TemporaryDirectory() as td:
    out=Path(td)/'gateway-out';out.mkdir();x=G.decode(G.canonical(request(op=op)));r=G.stage(x,ROOT,out)
    self.assertEqual(U.dispatch(r)['NZ_MOTOR'],D.MOTOR);self.assertEqual(r['frames'],480);self.assertFalse(r['publicacao']);self.assertFalse(r['render_executado'])
    if op!='validar':
     stage=Path(td)/'hero-object-stage';f={p.name:p.read_bytes() for p in stage.iterdir()};self.assertEqual(D.check_bundle(r,f,D.originals(ROOT)),x)
     with self.assertRaises(ValueError):D.check_bundle(r,{**f,'brief.json':f['brief.json']+b' '},D.originals(ROOT))
    r.update(git_commit='1'*40,request_sha256=G.digest(G.canonical(x)),history_entries=0,invalid_history_entries=0);E.write_edit_kit(out,x,r)
    self.assertEqual({p.name for p in (out/'edicao').iterdir()},{'peca.json','montagem.json','parecer.json'});self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],480)
    with self.assertRaises((ValueError,KeyError)):U.require_render(r)
 def test_invalid_and_history(self):
  for v in (True,None,'free text','https://example.invalid'):
   with self.assertRaises(ValueError):G.decode(G.canonical(request(v)))
  a=G.decode(G.canonical(request(op='validar')));b=copy.deepcopy(a);b['pedido'].update(id='duplicate',peca='duplicate')
  with self.assertRaises(ValueError):G.history_gate(b,[a])
  b=request('recuo-longo',op='validar');b['pedido'].update(id='new-profile',peca='new-profile');G.history_gate(G.decode(G.canonical(b)),[a])
 def test_states(self):
  q=D.check_boundaries(D.originals(ROOT));self.assertEqual([x['contacts'] for x in q],[21,25]);self.assertEqual([x['firstMark'] for x in q],[220,250]);self.assertEqual(len({x['trajectory_sha256'] for x in q}),2)
 def test_native_evidence_rejects_missing_tampered(self):
  r,_=D.build(request(),D.originals(ROOT))
  with self.assertRaises(ValueError):D.native_evidence(r)
  r.update(kit_lock='PASS',kit_checkout=True,index_sha256='b'*64,runtime_brief_sha256='c'*64)
  cases=D.check_boundaries(D.originals(ROOT));bind={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('warmup_sha256','warmup_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
  r['check_nativo_estados']=dict(samples=480,boundary_cases=2,cases=cases,selected=cases[0],geometry=[dict(ciclo=x['ciclo'],poses=480,maxShaft=0,maxSupport=0,minGap=0,maxBounds=[60,340,670,941],bboxLag30Min=17000,bboxLag30Median=32000,contacts=x['contacts']) for x in cases],**bind)
  r['check_nativo_browser']=dict(samples=480,unique=480,seek_pass=16,native_1to1_rgba_seek_exact=16,scaled_roi_rgba_seek_exact=16,warmup_frames=16,projection_checks=480,contacts=21,firstMark=220,minGap=0,minShaft=.3,maxShaftGap=0,maxSupportGap=0,geometry_changed=479,max_static_frames=0,state_sha256=cases[0]['state_sha256'],source_frame_list_sha256='d'*64,projection_sha256='e'*64,**bind)
  D.native_evidence(r)
  for k,v in [('unique',479),('seek_pass',8),('contacts',20),('firstMark',219),('maxSupportGap',.001),('warmup_frames',True),('state_sha256','0'*64)]:
   q=copy.deepcopy(r);q['check_nativo_browser'][k]=v
   with self.assertRaises(ValueError):D.native_evidence(q)
class FinalProof(unittest.TestCase):
 @staticmethod
 def source_fixture(o):
  # Mock-only output bytes, not source pixels or actual FFmpeg logs.
  rows=''.join(f'0, {i}, {i}, 1, 123, {i:032x}\n' for i in range(480))
  (o/'hero-source-decoded.md5').write_text(rows)
  for label in ('full','scaled'):(o/f'hero-source-{label}.log').write_text('mock gate log with no violations\n')
 def test_source_gates_reject_duplicate_or_freeze(self):
  import nz_hero_object_decoded_qa as Q
  with tempfile.TemporaryDirectory() as td:
   o=Path(td);self.source_fixture(o);self.assertEqual(Q.verify_source_gates(o)['source_decoded_unique'],480)
   p=o/'hero-source-decoded.md5';rows=p.read_text().splitlines();p.write_text('\n'.join(rows[:-1]+[rows[0]])+'\n')
   with self.assertRaises(ValueError):Q.verify_source_gates(o)
   self.source_fixture(o);(o/'hero-source-full.log').write_text('freeze_start: 0.1')
   with self.assertRaises(ValueError):Q.verify_source_gates(o)
   self.source_fixture(o);(o/'hero-source-scaled.log').write_text('black_start: 0.1')
   with self.assertRaises(ValueError):Q.verify_source_gates(o)
 def test_exact_proof_identity_and_source_bytes(self):
  from unittest.mock import patch
  import hashlib,os
  import nz_hero_object_decoded_qa as Q
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);o=root/'gateway-out';o.mkdir();src=root/'hero-object-frames';src.mkdir()
   x=request(op='render');x['pedido'].update(id=Q.PROOF_ID,peca=Q.PROOF_ID);p=root/'geo/gateway/inbox'/f'{Q.PROOF_ID}.json';p.parent.mkdir(parents=True);p.write_bytes(G.canonical(x))
   self.assertEqual(Q.sha(p.read_bytes()),Q.RAW_SHA)
   r,_=D.build(x,D.originals(ROOT));head='a'*40;r.update(git_commit=head,request_sha256=Q.RAW_SHA)
   hs=[]
   for i in range(480):
    # Inert test bytes only: not a rendered frame, JPEG, media, or pixel claim.
    q=src/f'f{i:04d}.jpg';q.write_bytes(str(i).encode());hs.append(Q.sha(q.read_bytes()))
   (o/'native-hashes.txt').write_text('\n'.join(hs)+'\n');r['check_nativo_browser']={'source_frame_list_sha256':Q.sha('\n'.join(hs).encode())}
   with patch.dict(os.environ,{'GITHUB_REF':Q.PROOF_REF,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':head}),patch.object(Q.subprocess,'check_output',return_value=head+'\n'):
    self.assertEqual(Q.verify_proof(r,o,root),head)
    p.write_bytes(p.read_bytes()+b' ')
    with self.assertRaises(ValueError):Q.verify_proof(r,o,root)
    p.write_bytes(G.canonical(x));(src/'f0010.jpg').write_bytes(b'tampered')
    with self.assertRaises(ValueError):Q.verify_proof(r,o,root)
 def test_final_receipt_not_promoted_until_sheet_and_video_bind(self):
  import nz_hero_object_decoded_qa as Q
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);v=root/'candidate.mp4';v.write_bytes(b'inert unit test token');out=root/'gateway-out';out.mkdir()
   self.source_fixture(out);result={'sha256':Q.sha(v.read_bytes()),'qa_tecnico':'PASS','source_gates':Q.verify_source_gates(out)};r={'estado':'checked','config_sha256':'a'*64,'sha256_fonte_adaptada':'b'*64,'check_nativo_browser':{'source_frame_list_sha256':'c'*64}}
   receipt=out/'receipt.json';receipt.write_text(json.dumps(r));before=receipt.read_bytes()
   def bad(*args):raise RuntimeError('mock sheet failure')
   with self.assertRaises(RuntimeError):Q.finish(v,out,r,result,'d'*40,bad)
   self.assertEqual(receipt.read_bytes(),before);self.assertTrue(v.is_file());self.assertFalse((out/'review.mp4').exists())
   # Mock generation: fake marker bytes test only the transition and hash binding.
   def mock_sheet(*args):Path(args[-1]).write_bytes(b'\xff\xd8'+b'x'*1100+b'\xff\xd9')
   Q.finish(v,out,r,result,'d'*40,mock_sheet)
   final=json.loads(receipt.read_bytes());self.assertEqual(final['estado'],'rendered');self.assertEqual(final['qa_tecnico'],'PASS');self.assertFalse(final['publicacao']);self.assertTrue(final['render_executado'])
   self.assertEqual(final['review_mp4_sha256'],Q.sha((out/'review.mp4').read_bytes()));self.assertEqual(final['review_sheet_sha256'],Q.sha((out/'folha.jpg').read_bytes()));self.assertEqual(final['qa_sha256'],Q.sha((out/'qa.json').read_bytes()))
 def test_main_full_dry_pipeline_mocked_subprocess_only(self):
  # Real main and all validators; every external tool is mocked with inert synthetic bytes.
  import os,subprocess
  from unittest.mock import patch
  import nz_hero_object_decoded_qa as Q
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);o=root/'gateway-out';o.mkdir();src=root/'hero-object-frames';src.mkdir();v=root/'candidate.mp4';v.write_bytes(b'inert mock candidate')
   x=request(op='render');x['pedido'].update(id=Q.PROOF_ID,peca=Q.PROOF_ID);p=root/'geo/gateway/inbox'/f'{Q.PROOF_ID}.json';p.parent.mkdir(parents=True);p.write_bytes(G.canonical(x))
   r,_=D.build(x,D.originals(ROOT));head='a'*40;r.update(git_commit=head,request_sha256=Q.RAW_SHA,kit_lock='PASS',kit_checkout=True,index_sha256='b'*64,runtime_brief_sha256='c'*64,estado='state_checked')
   cases=D.check_boundaries(D.originals(ROOT));bind={k:r[f] for k,f in [('config_sha256','config_sha256'),('source_sha256','sha256_fonte_adaptada'),('origin_sha256','origem_sha256_declarado'),('timeline_sha256','timeline_sha256'),('helpers_sha256','helpers_sha256'),('warmup_sha256','warmup_sha256'),('index_sha256','index_sha256'),('runtime_brief_sha256','runtime_brief_sha256')]}
   r['check_nativo_estados']=dict(samples=480,boundary_cases=2,cases=cases,selected=cases[0],geometry=[dict(ciclo=q['ciclo'],poses=480,maxShaft=0,maxSupport=0,minGap=0,maxBounds=[60,340,670,941],bboxLag30Min=17000,bboxLag30Median=32000,contacts=q['contacts']) for q in cases],**bind)
   hs=[]
   for i in range(480):
    p=src/f'f{i:04d}.jpg';p.write_bytes(str(i).encode());hs.append(Q.sha(p.read_bytes()))
   (o/'native-hashes.txt').write_text('\n'.join(hs)+'\n');projection=o/'hero-native-projection.json';projection.write_text('mock projection evidence')
   r['check_nativo_browser']=dict(samples=480,unique=480,seek_pass=16,native_1to1_rgba_seek_exact=16,scaled_roi_rgba_seek_exact=16,warmup_frames=16,projection_checks=480,contacts=21,firstMark=220,minGap=0,minShaft=.3,maxShaftGap=0,maxSupportGap=0,geometry_changed=479,max_static_frames=0,state_sha256=cases[0]['state_sha256'],source_frame_list_sha256=Q.sha('\n'.join(hs).encode()),projection_sha256=Q.sha(projection.read_bytes()),**bind)
   r=U.browser_checked(r);receipt=o/'receipt.json';receipt.write_text(json.dumps(r));self.source_fixture(o)
   calls=[]
   def check_output(args,**kw):
    calls.append(tuple(args))
    if args[0]=='git':return head+'\n'
    if args[0]=='ffprobe':
     if '-show_streams' in args:return json.dumps(dict(streams=[dict(codec_type='video',width=720,height=1280,r_frame_rate='60/1',avg_frame_rate='60/1',nb_frames='480',color_range='tv',color_space='bt709',color_transfer='bt709',color_primaries='bt709')],format=dict(duration='8'))).encode()
     return json.dumps(dict(frames=[dict(best_effort_timestamp_time=f'{i/60:.6f}') for i in range(480)])).encode()
    if 'framemd5' in args:return (o/'hero-source-decoded.md5').read_bytes()
    if 'rawvideo' in args:return b''.join(bytes([i%200])*(180*320) for i in range(480))
    if 'tile=4x4' in args[args.index('-vf')+1]:Path(args[-1]).write_bytes(b'\xff\xd8'+b'mock'*300+b'\xff\xd9');return b''
    raise AssertionError(args)
   def run(args,**kw):
    calls.append(tuple(args));return subprocess.CompletedProcess(args,0,'','mock passing decoded gate log')
   env={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':Q.PROOF_REF,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':head}
   with patch.dict(os.environ,env),patch.object(Q.Path,'cwd',return_value=root),patch.object(Q.subprocess,'check_output',side_effect=check_output),patch.object(Q.subprocess,'run',side_effect=run):
    Q.main(v,o)
   final=json.loads(receipt.read_bytes());qa=json.loads((o/'qa.json').read_bytes())
   self.assertEqual(final['estado'],'rendered');self.assertEqual(final['qa_tecnico'],'PASS');self.assertFalse(final['publicacao']);self.assertEqual(qa['source_gates'],final['source_gates']);self.assertEqual(qa['source_gates']['source_decoded_unique'],480);self.assertEqual(qa['decoded_unique'],480)
   self.assertEqual(len([a for a in calls if 'freezedetect' in ' '.join(a)]),3)
class PinnedHeroRegression(unittest.TestCase):
 def test_exact_hero_manifest_lock_and_safe_phase(self):
  self.assertEqual(D.LOCK[D.STYLE+'SKILL.md'],'5078f9c94291ffd72a0d6f535fcb95b3754a3069a176d0acb5407bb45569d54a')
  with self.assertRaisesRegex(D.CheckPhaseError,'^GATEWAY_METADATA_AND_EDIT_KIT$'):
   with D.phase('GATEWAY_METADATA_AND_EDIT_KIT'):raise ValueError('synthetic sensitive string not emitted')
 def test_actual_pinned_archive_red_green(self):
  import os
  from unittest.mock import patch
  a=os.getenv('NZ_HERO_PINNED_AUDIT_ARCHIVE')
  if not a:self.skipTest('Exact public pinned archive local optional; runner uses actual Git pin')
  archive=Path(a)
  old='3d059010f99ffd5286aeb138e7074bb4b4c12263c5e3f21489fef9a98b2aad3b'
  with patch.dict(D.LOCK,{D.STYLE+'SKILL.md':old}):
   with self.assertRaisesRegex(D.CheckPhaseError,'^PINNED_KIT_HERO_MANIFEST_HASH$'):D.checked_pinned_kit(None,archive)
  with tempfile.TemporaryDirectory() as td:
   o=Path(td)/'gateway-out';o.mkdir();r=D.stage(request(op='render'),D.ROOT,o);rp=o/'receipt.json';rp.write_bytes(D.canonical(r))
   q=D.check_kit(None,archive,o.parent/'hero-object-stage',rp);rr=json.loads(rp.read_bytes())
   self.assertEqual(rr['estado'],'state_checked');self.assertEqual(rr['kit_lock'],'PASS');self.assertFalse(rr['kit_checkout'])
   self.assertEqual([g['contacts'] for g in q['geometry']],[21,25])
   self.assertTrue(all(g['bboxLag30Min']>=15000 for g in q['geometry']))
   bad=copy.deepcopy(q['geometry']);bad[0]['bboxLag30Min']=5807
   with self.assertRaises(ValueError):D.geometry_gate(bad,q['cases'])
if __name__=='__main__':unittest.main()
