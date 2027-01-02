"""Reserved follow proof compiler/independent receipt checks; no pixel render."""
import copy,json,pathlib,runpy,sys,tempfile
root=pathlib.Path(sys.argv[1]);q=root/'pipeline/qa/nick-orientation-integration';n=root/'engines/toon-pov/nz'
v=runpy.run_path(str(n/'preparar.py'));validate=v['validate']
legacy=json.loads((n/'geo-alavanca-prova.json').read_text());old=json.loads((q/'orientation-smoke.json').read_text());anchor=json.loads((q/'caption-anchor-smoke.json').read_text());motion=json.loads((q/'camera-motion-smoke.json').read_text());follow=json.loads((q/'camera-follow-smoke.json').read_text())
assert validate(legacy)==300 and validate(old,True)==225 and validate(anchor,True,True)==225 and validate(motion,True,True,True)==225 and validate(follow,True,True,True,True)==225
x=copy.deepcopy(follow);x['planos'][2]['camera'].pop('seguir');assert x==motion
neg=[]
def rejected(x,*flags):
 try:validate(x,*flags)
 except (ValueError,KeyError,TypeError):neg.append(True)
 else:raise AssertionError('unexpected acceptance')
for flags in [(False,False,False,False),(True,False,False,False),(True,True,False,False),(True,True,True,False),(False,True,True,True),(True,False,True,True),(True,True,False,True)]:rejected(follow,*flags)
for x in (legacy,old,anchor,motion):rejected(x,True,True,True,True)
for index,key,value in [(0,'seguir',True),(1,'seguir',True),(2,'seguir',False),(2,'seguir',1),(2,'plano','ms'),(2,'forca',.08),(2,'move','out')]:
 x=copy.deepcopy(follow);x['planos'][index]['camera'][key]=value;rejected(x,True,True,True,True)
for idx,val in [(2,99),(3,1.8)]:
 x=copy.deepcopy(follow);x['planos'][2]['atores'][0]['atuacao'][0][idx]=val;rejected(x,True,True,True,True)
assert len(neg)==20
# Exact independent receipt pin code before decoding.
source=(q/'orientation-qa.py').read_text();prefix=source[:source.index('def call(args):')];oldargv=sys.argv
cases=[(old,[]),(anchor,['--caption-anchor-smoke']),(motion,['--camera-motion-smoke']),(follow,['--camera-follow-smoke'])];good=bad=0
with tempfile.TemporaryDirectory() as t:
 d=pathlib.Path(t);p=d/'plan.json';c=n/'preparar.py'
 for i,(x,_) in enumerate(cases):
  p.write_text(json.dumps(x,ensure_ascii=False))
  for j,(_,flag) in enumerate(cases):
   sys.argv=['orientation-qa.py',str(d),str(d),str(c),*flag];ns={};exec(compile(prefix,'orientation-qa-prefix','exec'),ns)
   try:ns['verify_piece'](p,c)
   except ValueError:
    assert i!=j;bad+=1
   else:assert i==j;good+=1
 sys.argv=oldargv
assert (good,bad)==(4,12)
print('follow: five legal modes/20 rejected, independent receipt four legal/12 crossed rejected; no pixels')
