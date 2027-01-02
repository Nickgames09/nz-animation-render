"""Candidate-only numerical/source QA tests. Never renders pixels or launches FFmpeg."""
import copy,json,os,tempfile,unittest
from pathlib import Path
from unittest.mock import patch
import nz_reel_tool_host_standalone as D
import nz_reel_tool_host_standalone_qa as Q
def req(profile='curso-longo'):
 p=dict(style=D.MOTOR,kind='neutral-host-contact',profile=profile,fps=60,frames=540)
 return dict(schema=1,id=D.ID,data=p,data_sha256=D.sha(D.canonical(p)),publication=False)
class ToolHost(unittest.TestCase):
 def test_closed_and_exact_request(self):
  x=req();raw=D.canonical(x);self.assertEqual(D.decode(raw),x);self.assertEqual(D.sha(raw),D.REQUEST_SHA)
  for bad in (True,None,'free text','https://example.invalid'):
   with self.assertRaises(ValueError):D.decode(D.canonical(req(bad)))
  for k,v in [('publication',True),('schema',True),('id','other-id')]:
   z=copy.deepcopy(x);z[k]=v
   with self.assertRaises(ValueError):D.decode(D.canonical(z))
  z=copy.deepcopy(x);z['data']['audio']='no';z['data_sha256']=D.sha(D.canonical(z['data']))
  with self.assertRaises(ValueError):D.decode(D.canonical(z))
 def test_exact_source_and_no_old_art(self):
  src=D.originals();s=D.compile_story(src);self.assertEqual(D.sha(src['helpers.js']),D.HELPERS_SHA)
  self.assertIn(b'scene(g,{...k,t:0})',s);self.assertEqual(s.count(b'RS.define('),1)
  for marker in (b'const host = ',b'const message',b'BORRACHA',b'MARCADOR',b'LINHA RETA',b'R3.make('):self.assertNotIn(marker,s)
  with tempfile.TemporaryDirectory() as td:
   p=Path(td)/'compiled.js';p.write_bytes(s);D.run(['node','--check',str(p)])
 def test_original_physical_gates_and_profiles(self):
  rows=D.check_cases();self.assertEqual([q['gripped_frames'] for q in rows],[375,375]);self.assertEqual([q['supported_frames'] for q in rows],[165,165]);self.assertEqual(len({q['trajectory_sha256'] for q in rows}),2)
  for q in rows:
   for k,v in [('min_knee_deg',134.9),('min_com_margin',11.99),('max_grip_gap',1e-7),('max_fk_error',1e-7),('max_foot_drift',.01),('max_tray_support_gap',.01),('min_card_clearance',11.9),('min_caption_clearance',49.9),('object_motion_by_card',[146,145,146]),('camera_error',.01)]:
    bad=copy.deepcopy(q);bad[k]=v
    with self.assertRaises(ValueError):D.physical_gate(bad)
 def test_exact_pinned_archive(self):
  a=os.getenv('NZ_TOOL_HOST_PINNED_ARCHIVE')
  if not a:self.skipTest('Exact public upstream archive optional locally; actual runner uses Git pin')
  src=D.originals();raw=D.check_upstream(src,archive=Path(a));self.assertEqual(len(raw),11);self.assertEqual(D.extract(raw[D.STYLE+'story.js']),src['helpers.js'])
  with patch.dict(D.UPSTREAM,{D.STYLE+'SKILL.md':'0'*64}):
   with self.assertRaises(ValueError):D.check_upstream(src,archive=Path(a))
 def test_native_evidence_tamper(self):
  rows=D.check_cases();selected=rows[1]
  r=dict(id=D.ID,motor=D.MOTOR,estado='checked',frames=540,fps=60,operacao='render',qa_artistico='PENDENTE',source_pin=D.PIN,proof_only=True,gateway_ready=False,publicacao=False,master=False,render_executado=False,audio='mudo',historical_commit=D.HISTORICAL,source_hashes=D.SRC_HASHES,cases=rows,selected=selected,origin_sha256='a'*64,request_sha256='b'*64,git_commit='c'*40,story_sha256='d'*64,index_sha256='e'*64,runtime_brief_sha256='f'*64,warmup_sha256='a'*64)
  n=dict(frames=540,unique=540,seek_pass=16,reverse_png=16,native_1to1_rgba_seek_exact=16,scaled_roi_rgba_seek_exact=16,warmup_frames=16,physical=selected,host_roi_motion=[dict(median=1.,near_fraction=0.,pairs=45)]*3,source_frame_list_sha256='b'*64,host_roi_frame_list_sha256='c'*64,physical_samples_sha256='d'*64,state_sha256=selected['state_sha256'])
  n.update({k:r[k] for k in ('source_hashes','origin_sha256','request_sha256','git_commit','story_sha256','index_sha256','runtime_brief_sha256','warmup_sha256')});r['native']=n
  D.native_evidence(r)
  for k,v in [('unique',539),('reverse_png',8),('state_sha256','0'*64),('host_roi_motion',[dict(median=.2,near_fraction=.9,pairs=45)]*3)]:
   bad=copy.deepcopy(r);bad['native'][k]=v
   with self.assertRaises(ValueError):D.native_evidence(bad)
 def test_mock_decoded_motion_and_duplicate_gates(self):
  # Synthetic byte arrays, not a real render, source frame or audio.
  global_bytes=b''.join(bytes([i%200])*(180*320) for i in range(540));host_bytes=b''.join(bytes([i%200])*(125*75) for i in range(540))
  self.assertGreaterEqual(Q.global_motion(global_bytes)['tail_1s_median'],.30);self.assertEqual([x['pairs'] for x in Q.host_motion(host_bytes)],[45]*3)
  with self.assertRaises(ValueError):Q.global_motion(bytes(540*180*320))
  with self.assertRaises(ValueError):Q.host_motion(bytes(540*125*75))
  h=[f'0, {i}, {i}, 1, 123, {i:032x}' for i in range(540)];self.assertEqual(len(Q.unique_md5('\n'.join(h))),540)
  with self.assertRaises(ValueError):Q.unique_md5('\n'.join(h[:-1]+[h[0]]))
if __name__=='__main__':unittest.main()
