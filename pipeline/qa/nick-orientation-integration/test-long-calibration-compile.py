import runpy,json,copy,pathlib
D=pathlib.Path('pipeline/qa/nick-orientation-integration');M=runpy.run_path('engines/toon-pov/nz/preparar.py');V=M['validate'];L=lambda n:json.loads((D/n).read_text())
x=L('long-calibration-smoke.json');assert V(x,True,True,True,True,True)==1800;M['compare'](x,[])
olds=[('camera-follow-smoke.json',(True,True,True,True)),('camera-motion-smoke.json',(True,True,True)),('caption-anchor-smoke.json',(True,True)),('orientation-smoke.json',(True,))]
for f,flags in olds:assert V(L(f),*flags)==225
n=0
def red(f):
 global n
 try:f()
 except ValueError:n+=1
 else:raise AssertionError('accepted')
for flags in [(),(True,True,True,True),(True,True,True,False,True),(True,True,False,True,True),(True,False,True,True,True),(False,True,True,True,True),(True,True,True,True,1)]:red(lambda:V(x,*flags))
for k,v in [('frames',106),('legenda_ancora','top'),('fundo','portal'),('hud',['TESTE']),('fala','nick')]:
 y=copy.deepcopy(x);y['planos'][0][k]=v;red(lambda:V(y,True,True,True,True,True))
for f,_ in olds:red(lambda:V(L(f),True,True,True,True,True))
assert n==16
print('1800 exact calibration, four prior proofs, 16 rejections PASS')
