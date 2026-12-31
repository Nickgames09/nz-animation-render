"""Contrato declarativo RPG; sem engines novos, sem dependências externas."""
from copy import deepcopy
import json
from pathlib import Path
from preparar import validate
HERE = Path(__file__).resolve().parent
plan = json.loads((HERE/'geo-nick-ep1.json').read_text())
assert validate(plan)==2370

def candidate(ui):
    p=deepcopy(plan)
    shot=p['planos'][0]
    shot['rpg_ui']=ui
    return p

valid=[
 {'tipo':'ficha','classes':['guerreiro','mago','arqueiro','oculta'],'bloqueadas':['oculta'],'selecionar':'oculta'},
 {'tipo':'xp','nivel':2,'atual':80,'ganho':40,'meta':100},
 {'tipo':'item','item':'chave_roxa','quantidade':1},
 {'tipo':'inventario','slots':[{'item':'mapa','quantidade':1},None,{'item':'pocao','quantidade':2}],'selecionar':0},
 {'tipo':'custo','item':'chave_roxa','recurso':'nivel','valor':1},
 {'tipo':'missao','evento':'area','titulo':'Ponte desbloqueada','atual':1,'meta':3},
]
for u in valid: assert validate(candidate(u))==2370
invalid=[
 {'tipo':'zoom'},
 {'tipo':'ficha','classes':['guerreiro','guerreiro'],'bloqueadas':[], 'selecionar':'guerreiro'},
 {'tipo':'ficha','classes':['guerreiro','mago'],'bloqueadas':['ladino'],'selecionar':'mago'},
 {'tipo':'ficha','classes':['guerreiro','mago'],'selecionar':'oculta'},
 {'tipo':'ficha','classes':['guerreiro','oculta'],'selecionar':'oculta'},
 {'tipo':'xp','nivel':1,'atual':100,'ganho':3,'meta':100},
 {'tipo':'xp','nivel':True,'atual':2,'ganho':1,'meta':100},
 {'tipo':'xp','nivel':1,'atual':90,'ganho':200,'meta':100},
 {'tipo':'item','item':'externo'},
 {'tipo':'item','item':'mapa','quantidade':0},
 {'tipo':'item','item':'mapa','arquivo':'privado'},
 {'tipo':'item','item':'mapa','entrada':0,'saida':.3},
 {'tipo':'item','item':'mapa','entrada':0,'saida':100},
 {'tipo':'inventario','slots':[None],'selecionar':0},
 {'tipo':'inventario','slots':[None]*5},
 {'tipo':'custo','item':'mapa','recurso':'externo','valor':1},
 {'tipo':'missao','evento':'outra','titulo':'A ponte'},
 {'tipo':'missao','evento':'etapa','titulo':'A ponte','atual':4,'meta':3},
 {'tipo':'missao','evento':'etapa','titulo':'A ponte','atual':1},
 {'tipo':'missao','evento':'area','titulo':'https://example.com'},
]
for u in invalid:
    try: validate(candidate(u))
    except ValueError: pass
    else: raise AssertionError(f'UI inválida aceita: {u}')
p=deepcopy(plan);p['planos'][-1]['rpg_ui']=valid[2]
try:validate(p)
except ValueError:pass
else:raise AssertionError('UI concorrente com voto final')
print('contrato RPG: 6 tipos, entradas inválidas e compatibilidade OK')
