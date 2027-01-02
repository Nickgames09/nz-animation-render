import json,runpy,sys,pathlib,hashlib
root=pathlib.Path(sys.argv[1])
c=runpy.run_path(str(root/'engines/toon-pov/nz/preparar.py'));v,p=c['validate'],c['prepare']
smoke=json.loads((root/'pipeline/qa/nick-orientation-integration/orientation-smoke.json').read_text());old=json.loads((root/'engines/toon-pov/nz/geo-alavanca-prova.json').read_text())
assert v(old)==300 and v(smoke,True)==225
for label,x,flag in [('smoke default',smoke,False),('old flag',old,True),('untrusted flag',smoke|{'ALLOW_REAR':True},True),('changed title',smoke|{'titulo':'alterado'},True)]:
 try:v(x,flag)
 except (ValueError,KeyError): print('rejected',label)
 else:raise AssertionError(label)
try:p(smoke,root/'must-not-exist',[smoke],True)
except ValueError:print('rejected duplicate originality')
else:raise AssertionError('duplicate passed')
assert not(root/'must-not-exist').exists()
