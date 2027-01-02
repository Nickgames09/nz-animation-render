import unittest,tempfile,os
from pathlib import Path
from test_ascii import a,env,P
import test_nz_ascii_native
import nz_ascii_office_qa as o
class Office(unittest.TestCase):
 def test_native_summary(self):
  r,x=test_nz_ascii_native.NativeEvidence().fixture();q=o.browser_evidence(r,x['seek'],a.canonical(x))
  self.assertEqual(q['roi_samples'],35);self.assertEqual(q['origin_sha256'],r['sha256_peca_canonica'])
 def test_summary_mismatch(self):
  r,x=test_nz_ascii_native.NativeEvidence().fixture();seek=[dict(y) for y in x['seek']];seek[0]['same']=False
  with self.assertRaises(ValueError):o.browser_evidence(r,seek,a.canonical(x))
 def test_browser_state_binding(self):
  r,x=test_nz_ascii_native.NativeEvidence().fixture();r['check_nativo_estados']={'seek_states':[{'f':q['f'],'state':dict(q['state'])} for q in x['seek']]}
  o.browser_evidence(r,x['seek'],a.canonical(x))
  r['check_nativo_estados']['seek_states'][0]['state']['x']=8
  with self.assertRaises(ValueError):o.browser_evidence(r,x['seek'],a.canonical(x))
 def test_receipt_meta(self):
  with tempfile.TemporaryDirectory() as t:
   root=Path(t);out=root/'gateway-out';out.mkdir();(root/'geo/gateway/inbox').mkdir(parents=True)
   x=env();r=a.stage(x,P,out);f=root/'geo/gateway/inbox'/('ave-teste.json');f.write_bytes(a.canonical(x))
   r.update(git_commit='a'*40,request_sha256=a.digest(f.read_bytes()),history_entries=0,invalid_history_entries=0,edicao={})
   d=out/'edicao';d.mkdir()
   for n,data in [('peca.json',x['peca']),('montagem.json',{}),('parecer.json',{})]:
    q=d/n;q.write_bytes(a.canonical(data));r['edicao'][n]=a.digest(q.read_bytes())
   local=o.bound(r,root,P,sha_env='a'*40);self.assertEqual(local[0]['estado'],'ascii_ready')
   f.write_bytes(b'bad')
   with self.assertRaises(ValueError):o.bound(r,root,P,sha_env='a'*40)
 def test_decode_frame_contract(self):
  m='#tb 0: 1/60\n#dimensions 0: 720x1280\n'+''.join(f'0,{i},{i},1,100,{i:032x}\n' for i in range(540))
  self.assertEqual(o.decoded_text(m),540)
  with self.assertRaises(ValueError):o.decoded_text(m.replace('0,539,539,1','0,539,538,1'))
  with self.assertRaises(ValueError):o.decoded_text(m.replace(f'{539:032x}',f'{538:032x}'))
if __name__=='__main__':unittest.main()
