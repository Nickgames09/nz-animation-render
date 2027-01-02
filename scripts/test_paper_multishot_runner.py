"""Source-only unit/closed integration tests, no Git writes, browser, runner or FFmpeg."""
import copy,json,tempfile,unittest,subprocess,shutil
from pathlib import Path
from unittest.mock import patch
import nz_paper_multishot_fixture as f
import nz_paper_multishot_runner as rr
import nz_paper_multishot_media_qa as mq
import nz_geo_gateway as gw
import nz_geo_unified as u
from nz_geo_edicao import write_edit_kit
ROOT=f.REPO; E=f.ROOT
class Test(unittest.TestCase):
 def test_two_profiles_and_vm(self):
  proofs=[]
  for k in ('a','b'):
   x=f.sample(k);r,b=f.prepare(x);proofs.append(r)
   q=rr.expected_state(r,b);self.assertEqual(q['samples'],3600);self.assertEqual(q['analytic_pose_unique'],1800);self.assertFalse(q['pixel_qa']);self.assertLess(q['max_error'],1e-8)
   self.assertFalse(r['can_export']);self.assertFalse(r['render_executado']);self.assertEqual(r['source_sha256'],'ed752ae72babcae86e7ad3f345f7425542f297494b7249e9f02da086b66fda8a')
   with self.assertRaises(ValueError):f.authorize_render_from_source_only(r)
  self.assertNotEqual(proofs[0]['motion_sha256'],proofs[1]['motion_sha256'])
 def test_decode_closed_and_legacy(self):
  self.assertNotIn(f.MOTOR,u.ROUTES);self.assertNotIn(f.MOTOR,gw.REEL_DATA)
  for k in ('a','b'):
   for op in ('validar','check','render'):
    x=f.sample(k,op);self.assertEqual(gw.decode(f.canonical(x)),x)
  for fn in (lambda x:x.update(operacao='piloto'),lambda x:x.update(plano_id=1),lambda x:x['peca'].update(perfil='other'),lambda x:x['peca'].update(audio='x.wav'),lambda x:x['peca']['planos'][0].update(frames=151),lambda x:x['peca']['atores'][0].update(kind='human'),lambda x:x['peca']['planos'][0].update(fundo='url')):
   x=f.sample('a');fn(x);x['origem_sha256']=f.digest(f.canonical(x['peca']))
   with self.assertRaises((ValueError,KeyError,TypeError,ImportError)):gw.decode(f.canonical(x))
  p={'motor':f.MOTOR,'tipo':'episodio-autonomia','titulo':'Neutral','tema':'Neutral','fps':30,'total_frames':1800,'duracao_segundos':60,'planos':[{'id':i+1,'frames':300,'acao':'Mover forma','fundo':'Mesa','camera':'Fixa','texto':'Forma','destaque':'Forma','elementos':['Forma']} for i in range(6)]}
  x={'schema':2,'destino':'github-public-review','operacao':'render','pedido':{'schema':1,'id':'legacy-neutral-test','motor':f.MOTOR,'peca':'legacy-neutral-test','modo':'episodio-autonomia'},'peca':p,'origem_sha256':f.digest(f.canonical(p))}
  self.assertEqual(gw.decode(f.canonical(x)),x);self.assertEqual(gw.receipt(x)['estado'],'blocked_adapter')
 def test_history_and_follow_up(self):
  x=f.sample('a','validar');y=f.sample('a','render');self.assertEqual(gw.history_gate(y,[x]),y['origem_sha256'])
  short={'schema':3,'destino':'github-public-review','id':'new-render','base':x['pedido']['id'],'operacao':'render'}
  q=gw.resolve_request(f.canonical(short),[x]);self.assertEqual(q['peca'],x['peca']);self.assertEqual(q['pedido']['id'],'new-render')
  y['pedido']['peca']='renamed'
  with self.assertRaises(ValueError):gw.history_gate(y,[x])
  y=f.sample('a','render');y['peca']['planos'][0]['fundo']='noite';y['pedido']['peca']='relabel';y['origem_sha256']=f.digest(f.canonical(y['peca']))
  with self.assertRaises(ValueError):gw.history_gate(y,[x])
 def test_exact_stage_and_edit_hashes(self):
  # structural-only: temporary isolated source stage, mock official runner identity only.
  with tempfile.TemporaryDirectory() as td:
   root=Path(td);engine=root/f.REL;engine.parent.mkdir(parents=True);shutil.copytree(E,engine)
   out=root/'gateway-out';out.mkdir();q=rr.approved_request();r=gw.stage(gw.decode(f.canonical(q)),root,out);ident={'git_commit':'a'*40}
   raw=f.canonical(q);inbox=root/'geo/gateway/inbox';inbox.mkdir(parents=True);(inbox/(rr.ID+'.json')).write_bytes(raw);r.update(git_commit=ident['git_commit'],request_sha256=f.digest(raw),history_entries=0,invalid_history_entries=0);write_edit_kit(out,q,r)
   self.assertEqual(set(r['edicao']),{'peca.json','montagem.json','parecer.json'});self.assertEqual(json.loads((out/'edicao/montagem.json').read_text())['quadros'],1800)
   with patch.multiple(rr,ROOT=root,ENGINE=engine,OUT=out,STAGE=root/'paper-multishot-stage'),patch.object(rr,'identity',return_value=ident):
    self.assertEqual(rr.stage_receipt(r)[1]['frames'],1800);p=root/'paper-multishot-stage/manifest.json';m=json.loads(p.read_text());m['strict_gates']['freeze_d']=.8;p.write_bytes(f.canonical(m))
    with self.assertRaises(ValueError):rr.stage_receipt(r)
   with self.assertRaises(ValueError):rr.verify_native(r)
 def test_media_contract_negatives(self):
  v={'codec_type':'video','codec_name':'h264','width':720,'height':1280,'r_frame_rate':'30/1','avg_frame_rate':'30/1','pix_fmt':'yuv420p','nb_frames':'1800','color_range':'tv','color_space':'bt709','color_primaries':'bt709','color_transfer':'bt709'};p={'streams':[v],'format':{'duration':'60'}};pts=[{'best_effort_timestamp_time':f'{i/30:.6f}'} for i in range(1800)]
  self.assertLess(mq.probe_contract(p,pts),1e-6)
  for k,v in [('color_range','pc'),('r_frame_rate','60/1'),('nb_frames','1799'),('color_space','bt470bg')]:
   z=copy.deepcopy(p);z['streams'][0][k]=v
   with self.assertRaises(ValueError):mq.probe_contract(z,pts)
  with self.assertRaises(ValueError):mq.probe_contract(p,pts[:-1]+[pts[-2]])
  for s in ('','frame=1800 freeze_start: 2','frame=1800 black_start: 2'):
   with self.assertRaises(ValueError):mq.gate(s)
  with self.assertRaises(ValueError):mq.md5_contract('\n'.join('0, 0, 0, 0, 0, '+'0'*32 for _ in range(1800)))
  a=bytes([35,80,150,210])*(720*1280//4);b=bytes(round(16+219*v/255) for v in a);self.assertLess(mq.range_metrics(a,a,3)['single'],.001)
  with self.assertRaises(ValueError):mq.range_metrics(a,b,3)
if __name__=='__main__':unittest.main()
