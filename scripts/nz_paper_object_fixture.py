"""Closed synthetic PAPER object profile. Legacy LUA/P2 route is not modified."""
import argparse,hashlib,json,math,re,subprocess,sys,zipfile
from pathlib import Path
from nz_bar_race_fixture import ROOT,PIN,verify_pinned_kit,materialize_kit
import paper_object_planner as p
MOTOR=p.MOTOR
PROFILE=p.PROFILE
PRIMITIVES_SHA='bf563b998876d1f79b340975194da8dbbcd0d336ba52eed140f23c8a1d2d50de'
ADAPTER_SHA='f6cb6b3126e49e7f40b3a393260ac51d87256cad6865eabb933113bba447d76c'
NATIVE='styles/paper-and-print/cut-paper/story.js'
def matches(x):return isinstance(x,dict) and isinstance(x.get('peca'),dict) and x['peca'].get('motor')==MOTOR and x['peca'].get('perfil')==PROFILE
def decode(raw):return p.decode(raw)
def history_gate(x,previous):return p.history_gate(x,previous)
def stage(x,root,out,previous):
 m=p.plan(x,previous);r=x['pedido'];rec={**r,**m,'envelope_schema':2,'operacao':x['operacao']}
 if x['operacao']=='validar':
  rec.update(estado='validated',validation='complete_piece_schema_continuity_clearance',render_executado=False)
  return rec
 if x['operacao']!='piloto':
  rec.update(estado='blocked_adapter',motivo='Perfil experimental: piloto isolado; episódio integral bloqueado')
  return rec
 # The proven local pilot subset: two non-overlapping object lanes, static mesa.
 shot=x['peca']['planos'][x['plano_id']-1];actors=x['peca']['atores'];p.need(len(actors)==2 and shot['fundo']=='mesa')
 for a,v,(x0,x1) in zip(actors,shot['poses'],((80,368),(432,672))):
  rad=p.envelope_radius(a)-10
  for z in (v['de'],v['para']):p.need(x0+rad<=z[0]<=x1-rad and 168+rad<=z[1]<=1000-rad)
 b=p.brief(x,m);b['data'].update(profile=PROFILE,shots=x['peca']['planos'],interval=m['render_interval'],total_frames=x['peca']['total_frames'],piece_sha256=m['sha256_peca_canonica'])
 d=out.parent/'paper-object-stage';d.mkdir(exist_ok=False)
 (d/'envelope.json').write_bytes(p.canonical(x));(d/'brief.json').write_bytes(p.canonical(b))
 rec.update(estado='paper_object_ready',sha256_brief_canonica=p.digest(p.canonical(b)),render_executado=False)
 return rec
def assemble(native,e):
 lines=[]
 for key in ('sheet','cut','hill','cloud'):
  matches=[l for l in native.splitlines() if l.startswith('  const '+key+' = ')]
  p.need(len(matches)==1 and matches[0].endswith(';'));lines.extend(matches)
 primitives=(e/'paper-primitives.js').read_bytes();adapter=(e/'scene-adapter.js').read_bytes()
 p.need(p.digest(primitives)==PRIMITIVES_SHA and p.digest(adapter)==ADAPTER_SHA)
 src='(()=>{\n'+'\n'.join(lines)+'\n'+primitives.decode()+'\n'+adapter.decode()+'\n})();\n'
 p.need(src.count('RS.define(')==1 and not re.search(r'\beval\s*\(|\bnew\s+Function\b|\bFunction\s*\(|\bfetch\s*\(|\bimport\s*\(',src))
 return src

def check_full_state(stage,piece,s,e):
 checked=subprocess.run(['node',str(e/'check-state.cjs'),str(stage/'story.js'),str(stage/'brief.json')],capture_output=True,text=True,timeout=30)
 p.need(checked.returncode==0);actual=json.loads(checked.stdout)
 p.need(len(actual['states'])==piece['total_frames']*2)
 for j,o in enumerate(actual['states']):
  expected=p.state(piece,j/2)
  p.need(o['plan']==expected['plan'] and o['fundo']==expected['fundo'] and len(o['actors'])==len(expected['actors']))
  for a,z in zip(o['actors'],expected['actors']):
   p.need((a['id'],a['kind'],a['size'])==(z['id'],z['kind'],z['size']))
   p.need(all(abs(a[k]-z[k])<=1e-8 for k in ('x','y','rotation_deg','fold','envelope')))
 p.need(actual['clock']==[s['start_frame'],s['start_frame']+s['frames']-1])
 return len(actual['states'])

def prepare(kit,stage,receipt):
 rec=json.loads(receipt.read_bytes());p.need(rec['estado']=='paper_object_ready' and rec['perfil']==PROFILE and rec['operacao']=='piloto')
 x=p.decode((stage/'envelope.json').read_bytes());piece=x['peca'];p.need(p.digest(p.canonical(piece))==rec['sha256_peca_canonica'])
 braw=(stage/'brief.json').read_bytes();p.need(p.digest(braw)==rec['sha256_brief_canonica']);b=json.loads(braw)
 # Verify exact derived interval again rather than trust a staged value.
 s=p.schedule(piece)[x['plano_id']-1]
 p.need(rec['render_interval']=={'start_frame':s['start_frame'],'frames':s['frames'],'shot_id':s['id']} and b['data']['interval']==rec['render_interval'])
 e=ROOT/'engines/reel/paper-object-gateway';lock=json.loads((e/'runtime-lock.json').read_bytes());p.need(lock['pin']==PIN)
 native=verify_pinned_kit(kit,None,lock['files'],PIN,NATIVE)
 src=assemble(native,e)
 (stage/'story.js').write_text(src)
 state_checks=check_full_state(stage,piece,s,e)
 materialize_kit(kit,src.encode(),braw)
 rec.update(estado='state_checked',state_checks=state_checks,sha256_fonte_adaptada=p.digest(src.encode()),kit_checkout=True,kit_lock='PASS',runtime_pin=PIN)
 receipt.write_bytes(p.canonical(rec))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--stage',required=True,type=Path);ap.add_argument('--receipt',required=True,type=Path);a=ap.parse_args()
 try:prepare(a.kit,a.stage,a.receipt)
 except (ValueError,TypeError,KeyError,AttributeError,RecursionError,OSError,subprocess.CalledProcessError,subprocess.TimeoutExpired,StopIteration):
  print('PAPER OBJECT CHECK BLOCKED (no payload)',file=sys.stderr);raise SystemExit(2)
if __name__=='__main__':main()
