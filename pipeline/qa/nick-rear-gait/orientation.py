import math
FRONT={'frente':0,'3-4-direita':.5,'3-4-esquerda':-.5,'perfil-direita':1,'perfil-esquerda':-1}
REAR={'costas':0,'costas-3-4-direita':1,'costas-3-4-esquerda':-1}
def number(x):return type(x) in (int,float) and math.isfinite(x)
def require(ok):
    if not ok:raise ValueError('NZ orientação não suportada / aguarda QA')
def validate_orientation(a,p,allow_rear=False):
    if 'orientacao' not in a:return
    k=a['orientacao'];events=a.get('atuacao',[])
    require(type(k) is str and 'turn' not in a and not p.get('alavanca') and isinstance(events,list))
    if k in FRONT:
        require(all(isinstance(e,list) and len(e)>=3 and (e[1]!='virar' or number(e[2]) and abs(e[2])<=1) for e in events))
        return
    opts=a.get('opcoes',{})
    require(allow_rear is True and k in REAR and a.get('id')=='nick' and len(p.get('atores',[]))==1 and not p.get('fala') and not a.get('objeto') and 'reduzir' not in a and 'gaze' not in a and isinstance(opts,dict) and not opts and a.get('pose','down')=='down' and number(a.get('x',0)) and type(p.get('frames')) is int and p['frames']>0)
    require(len(events)<=1)
    for e in events:
        require(isinstance(e,list) and len(e)==4 and e[1]=='andar' and REAR[k]!=0 and all(number(e[i]) for i in (0,2,3)) and e[0]>=0 and abs(e[3]-2)<=1e-9 and abs(abs(e[2]-a.get('x',0))-30)<=1e-9 and number(a.get('escala',1)) and abs(a.get('escala',1)-1)<=1e-9 and e[0]+e[3]<=p['frames']/30+1e-6 and (1 if e[2]-a.get('x',0)>0 else -1 if e[2]-a.get('x',0)<0 else 0)==REAR[k])
