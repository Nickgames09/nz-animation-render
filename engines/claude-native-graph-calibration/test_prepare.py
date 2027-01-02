"""Offline exact-template/closed-data regression. No runtime, browser or network."""
import copy,json,unittest
from pathlib import Path
import prepare as p
class Test(unittest.TestCase):
 def test_original(self):
  self.assertEqual(p.sha(p.template()),p.TEMPLATE_SHA)
  self.assertEqual(p.blob(p.template()),p.TEMPLATE_BLOB)
 def test_request(self):
  self.assertEqual(p.decode(p.canonical(p.APPROVED)),p.APPROVED)
 def test_reject(self):
  for k,v in [('profile','unknown'),('fps',30),('duration',6),('operacao','publicar'),('raw','x'),('origem_sha256','0'*64)]:
   x=copy.deepcopy(p.APPROVED);x[k]=v
   with self.assertRaises(ValueError):p.decode(p.canonical(x))
 def test_duplicate(self):
  with self.assertRaises(ValueError):p.decode(b'{"schema":1,"schema":1}')
 def test_bounds_and_distinct(self):
  q=[p.geometry(k) for k in p.PROFILES];self.assertNotEqual(q[0]['points'],q[1]['points'])
  for r in q:self.assertEqual(r['segments'],4);self.assertTrue(r['monotone_controls'])
 def test_duration_no_hold(self):
  for k in p.PROFILES:
   s=p.compile_html(k);self.assertIn(b'const T0 = 0, TD = 299 / 60',s);self.assertIn(b"ease: 'none'",s);self.assertIn(b'window.nzGraphSeek',s)
   self.assertNotIn(b'const end = P[P.length - 1]',s)
 def test_native_functions(self):
  s=p.compile_html(p.APPROVED['profile']);self.assertIn(b'line.getTotalLength()',s);self.assertIn(b'line.getPointAtLength',s);self.assertIn(b'stroke-dashoffset',s);self.assertIn(b'paused: true',s)
 def test_no_old_values(self):
  s=p.compile_html(p.APPROVED['profile']);self.assertNotIn(b'Templates em',s);self.assertNotIn(b'[0,13,79,80]',s)
 def test_profile_speeds(self):
  q=[p.progress(f) for f in range(300)];self.assertEqual(q[0],0);self.assertEqual(q[-1],1);self.assertEqual(len(set(q)),300)
 def test_proof_flags(self):
  r=p.receipt(p.APPROVED,{});self.assertTrue(r['proof_only']);self.assertFalse(r['gateway_ready']);self.assertFalse(r['publicacao']);self.assertFalse(r['can_export'])
 def test_decoded_unique_gate(self):
  import qa
  b='\n'.join(f'0, {i}, {i}, 1, 100, {i:032x}' for i in range(300)).encode()
  self.assertEqual(len(qa.framehashes(b)),300)
  bad=b.replace(b'0000000000000000000000000000012b',b'00000000000000000000000000000000')
  with self.assertRaises(ValueError):qa.framehashes(bad)
 def test_actual_graph_geometry_tamper(self):
  import qa,math
  g=p.geometry('sintetico-a');P=g['points'];path='M'+','.join(str(x) for x in P[0])+''.join(' C'+','.join(str(x) for x in c[0])+' '+','.join(str(x) for x in c[1])+' '+','.join(str(x) for x in P[i+1]) for i,c in enumerate(g['controls']))
  rows=[]
  # Synthetic receipt only exercises validator, not a native browser claim.
  for i in range(300):
   q=i/299;x=120+820*q;y=1330-560*q;v=220*q
   rows.append(dict(f=i,t=i/60,paused=True,duration=5,p=q,totalLength=1000,dash=1000*(1-q),point=[x,y],tip=[x,y],drop=[x,min(1330,y+22),x,1330],v=v,shown=str(math.floor(v*10+.5)/10),numBounds=[114,382,700,562],axes=[940,940,940],path=path,points=P))
  self.assertEqual(qa.geometry(rows)['samples'],300)
  bad=copy.deepcopy(rows);bad[71]['tip'][0]+=1
  with self.assertRaises(ValueError):qa.geometry(bad)
  bad=copy.deepcopy(rows);bad[71]['dash']+=2
  with self.assertRaises(ValueError):qa.geometry(bad)
  bad=copy.deepcopy(rows);bad[71]['v']=999
  with self.assertRaises(ValueError):qa.geometry(bad)
if __name__=='__main__':unittest.main()
