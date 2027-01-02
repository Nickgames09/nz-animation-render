"""Exact opt-in test; no autonomous production route or export."""
import copy, json, pathlib, runpy, sys, tempfile, hashlib
root=pathlib.Path(sys.argv[1]);q=root/'pipeline/qa/nick-orientation-integration';n=root/'engines/toon-pov/nz'
module=runpy.run_path(str(n/'preparar.py')); validate=module['validate']; prepare=module['prepare']
old=json.loads((q/'orientation-smoke.json').read_text());anchor=json.loads((q/'caption-anchor-smoke.json').read_text());motion=json.loads((q/'camera-motion-smoke.json').read_text());legacy=json.loads((n/'geo-alavanca-prova.json').read_text())
assert validate(legacy)==300 and validate(old,True)==225 and validate(anchor,True,True)==225 and validate(motion,True,True,True)==225
# Exact new fixture differs from the preceding proof only in WS zoom amount.
copy_motion=copy.deepcopy(motion);copy_motion['planos'][0]['camera']['forca']=0; assert copy_motion==anchor
negative=[]
def rejects(plan,*flags):
 try:validate(plan,*flags)
 except (ValueError,TypeError,KeyError):negative.append(True)
 else:raise AssertionError((flags,'unexpected acceptance'))
for flags in [(False,False,False),(True,False,False),(True,True,False),(False,True,True),(True,False,True),(False,False,True)]:rejects(motion,*flags)
for x in (old,anchor,legacy):rejects(x,True,True,True)
for key,val in [('forca',.09),('move','out'),('move','left'),('move','seguir'),('plano','ms')]:
 bad=copy.deepcopy(motion);bad['planos'][0]['camera'][key]=val;rejects(bad,True,True,True)
for i in (1,2):
 bad=copy.deepcopy(motion);bad['planos'][i]['camera']['forca']=.08;rejects(bad,True,True,True)
assert len(negative)==16
# Test independent QA pin parser without invoking ffmpeg/ffprobe.
source=(q/'orientation-qa.py').read_text(); prefix=source[:source.index('def call(args):')];oldargv=sys.argv
mode_cases=[(old,[]),(anchor,['--caption-anchor-smoke']),(motion,['--camera-motion-smoke'])]; good=badcount=0
with tempfile.TemporaryDirectory() as temp:
 d=pathlib.Path(temp);p=d/'plan.json';c=n/'preparar.py'
 for i,(plan,_) in enumerate(mode_cases):
  p.write_text(json.dumps(plan,ensure_ascii=False))
  for j,(_,flags) in enumerate(mode_cases):
   sys.argv=['orientation-qa.py',str(d),str(d),str(c),*flags];ns={};exec(compile(prefix,'orientation-qa-prefix','exec'),ns)
   try:ns['verify_piece'](p,c)
   except ValueError:
    assert i!=j;badcount+=1
   else:
    assert i==j;good+=1
 sys.argv=oldargv
assert (good,badcount)==(3,6)
print('motion contract 4 positive/16 negative, independent receipt 3 positive/6 negative; no decode')
