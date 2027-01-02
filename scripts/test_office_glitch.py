import unittest,tempfile,pathlib,json,copy
from test_glitch import a,env,P
import nz_glitch_cut_office_qa as o
class Office(unittest.TestCase):
 def evidence(self):
  with tempfile.TemporaryDirectory() as d:
   root=pathlib.Path(d);r=a.stage(env(),P,root/'gate');r=a.check_local(root/a.STAGE,r,P)
  q=[dict(f=s['f'],state=copy.deepcopy(s['state']),same=True,stateEqual=True,luma=dict(mean=40,min=0,max=100,bright=.5)) for s in r['check_nativo_estados']['seek_states']]
  x=dict(mode='check-only',seek=q,roi=[dict(f=f,physical_mad=2,final_mad=1.1) for f in list(range(30,526,15))+[539]],flash=[dict(f=f,fraction=.07,mean=8.) for f in a.FLASH],source_sha256=r['sha256_fonte_adaptada'],brief_sha256=r['sha256_brief_canonica'],renderer_sha256=r['sha256_renderer_adaptado'],render_executado=False)
  return r,q,x
 def test_native_summary(self):
  r,q,x=self.evidence();g=o.browser_evidence(r,q,a.canonical(x));self.assertEqual(g['final_min'],1.1);self.assertEqual(g['roi_samples'],35);self.assertEqual(g['flash_samples'],18);self.assertEqual(g['flash_fraction_max'],.07)
 def test_native_reject(self):
  for bad in ('hash','floor','seek','luma','state','bool','frames','fraction','mean','flashorder'):
   r,q,x=self.evidence()
   if bad=='hash':x['source_sha256']='a'*64
   if bad=='floor':x['roi'][0]['final_mad']=.9
   if bad=='seek':q[0]['same']=False
   if bad=='luma':q[0]['luma']['mean']=19
   if bad=='state':q[0]['state']['card']['x']+=5
   if bad=='bool':q[0]['state']['stamp']['contact']=1
   if bad=='frames':x['render_executado']=True
   if bad=='fraction':x['flash'][0]['fraction']=.08001
   if bad=='mean':x['flash'][0]['mean']=10.01
   if bad=='flashorder':x['flash'][0]['f']=164
   with self.subTest(bad=bad),self.assertRaises(ValueError):o.browser_evidence(r,q,a.canonical(x))
 def test_metadata(self):
  with tempfile.TemporaryDirectory() as t:
   root=pathlib.Path(t);out=root/'gateway-out';out.mkdir();(root/'geo/gateway/inbox').mkdir(parents=True);x=env();r=a.stage(x,P,out)
   f=root/'geo/gateway/inbox/postal-prova.json';f.write_bytes(a.canonical(x));r.update(git_commit='a'*40,request_sha256=a.digest(f.read_bytes()),history_entries=0,invalid_history_entries=0,edicao={})
   d=out/'edicao';d.mkdir()
   for n,z in [('peca.json',x['peca']),('montagem.json',{}),('parecer.json',{})]:
    p=d/n;p.write_bytes(a.canonical(z));r['edicao'][n]=a.digest(p.read_bytes())
   self.assertEqual(o.bound(r,root,P,sha_env='a'*40)[0]['estado'],'glitch_ready')
   (root/a.STAGE/'package.json').write_text('tamper')
   with self.assertRaises(ValueError):o.bound(r,root,P,sha_env='a'*40)
 def test_decoded(self):
  m='#tb 0: 1/60\n#dimensions 0: 720x1280\n'+''.join(f'0,{i},{i},1,100,{i:032x}\n' for i in range(540))
  self.assertEqual(o.decoded_text(m),540)
  with self.assertRaises(ValueError):o.decoded_text(m.replace('0,539,539,1','0,539,538,1'))
  with self.assertRaises(ValueError):o.decoded_text(m.replace(f'{539:032x}',f'{538:032x}'))
