"""Narrow, trusted Kinetic Black parameter adapter. No client code/paths."""
import hashlib,json,math
STYLE='reel-skills-kinetic-black'
SOURCE_SHA='783bc9c55192d504b0bbf28e58168c66e83bafb23fbde703d5844af06c5f37eb'
ORIGINAL='const pivot={x:360,y:348},length=400,omega=3.05,damping=.105,angle0=.52;'
def sha(b): return hashlib.sha256(b).hexdigest()
def unique(pairs):
 out={}
 for k,v in pairs:
  if k in out: raise ValueError('duplicate JSON key')
  out[k]=v
 return out
def invalid_constant(_): raise ValueError('nonfinite JSON')
def parse(raw):
 if type(raw) is not bytes or not 1<=len(raw)<=1024: raise ValueError('bounded JSON bytes required')
 d=json.loads(raw.decode('utf-8'),object_pairs_hook=unique,parse_constant=invalid_constant)
 if type(d) is not dict or set(d)!={'schema','style','params'} or type(d['schema']) is not int or d['schema']!=1 or d['style']!=STYLE:
  raise ValueError('unapproved request contract')
 p=d['params']
 if type(p) is not dict or set(p)!={'angle0','damping','length'}: raise ValueError('unapproved params')
 for name,lo,hi in [('angle0',.48,.54),('damping',.10,.12),('length',390,410)]:
  v=p[name]
  if type(v) not in (int,float) or not lo<=v<=hi or not math.isfinite(v): raise ValueError('invalid '+name)
 if type(p['length']) is not int: raise ValueError('length must be integer')
 p={'angle0':float(p['angle0']),'damping':float(p['damping']),'length':p['length']}
 return {'schema':1,'style':STYLE,'params':p}
def materialize(raw,original):
 if type(original) is not bytes or sha(original)!=SOURCE_SHA: raise ValueError('source pin mismatch')
 d=parse(raw);p=d['params'];canonical=json.dumps(d,sort_keys=True,separators=(',',':'),ensure_ascii=True,allow_nan=False).encode()
 s=original.decode('utf-8')
 if s.count(ORIGINAL)!=1: raise ValueError('source literal must occur once')
 new=f"const pivot={{x:360,y:348}},length={p['length']},omega=3.05,damping={p['damping']!r},angle0={p['angle0']!r};"
 generated=s.replace(ORIGINAL,new).encode()
 receipt={'config_sha256':sha(canonical),'request_sha256':sha(raw),'original_scene_sha256':SOURCE_SHA,'scene_sha256':sha(generated),'schema':1,'style':STYLE,'frames':540,'fps':60,'width':720,'height':1280,'gateway_ready':False,'publication':False}
 return canonical,generated,receipt
