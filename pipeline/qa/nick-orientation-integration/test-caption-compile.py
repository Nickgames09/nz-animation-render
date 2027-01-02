import copy,json,pathlib,runpy,sys
root=pathlib.Path(sys.argv[1])
p=root/'pipeline/qa/nick-orientation-integration'
compiler=runpy.run_path(str(root/'engines/toon-pov/nz/preparar.py'))
validate=compiler['validate']; check_anchor=compiler['validate_caption_anchor']
old=json.loads((p/'orientation-smoke.json').read_text())
new=json.loads((p/'caption-anchor-smoke.json').read_text())
legacy=json.loads((root/'engines/toon-pov/nz/geo-alavanca-prova.json').read_text())
assert validate(legacy)==300 and validate(old,True)==225 and validate(new,True,True)==225
def reject(func, label):
    try:func()
    except (ValueError,TypeError,KeyError):print('rejected',label)
    else:raise AssertionError(label)
for name,plan,flag1,flag2 in [('default',new,False,False),('orientation only',new,True,False),('caption only',new,False,True),('old on new flag',old,True,True),('legacy on flag',legacy,True,True)]:
    reject(lambda:validate(plan,flag1,flag2),name)
for value in ['top',None,True,4,{},[]]:
    p=copy.deepcopy(new['planos'][1]);p['legenda_ancora']=value
    reject(lambda:check_anchor(new,p,True),'enum')
for key,val in [('hud',[]),('fundo','torre'),('acao','sino_certo')]:
    p=copy.deepcopy(new['planos'][1]);p[key]=val
    reject(lambda:check_anchor(new,p,True),key)
for key,val in [('objeto','luneta'),('orientacao',None),('id','mira')]:
    p=copy.deepcopy(new['planos'][1]);p['atores'][0][key]=val
    if key=='orientacao':p['atores'][0].pop(key)
    reject(lambda:check_anchor(new,p,True),'actor '+key)
for key,val in [('plano','cu'),('move','left'),('forca',.1),('seguir',True)]:
    p=copy.deepcopy(new['planos'][1]);p['camera'][key]=val
    reject(lambda:check_anchor(new,p,True),'camera '+key)
p=copy.deepcopy(new['planos'][1]);reject(lambda:check_anchor(new,p,False),'untrusted anchor')
print('closed reserved caption contract PASS')
