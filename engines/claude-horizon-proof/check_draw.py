"""Actual draw metadata, only after browser seeks."""
import argparse,json,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('motion');p.add_argument('output');a=p.parse_args();m=json.loads(Path(a.motion).read_text())
assert len(m)==468 and [x['f'] for x in m]==list(range(468))
assert [m[0]['world']]+[x['world'] for i,x in enumerate(m[1:],1) if x['world']!=m[i-1]['world']]==['mars','ice','orbit']
assert m[160]['world']=='ice' and m[300]['world']=='orbit'
assert {tuple(round(v,6) for v in x['curve']) for x in m}=={(1037,960,1037)}
assert all(x['title']==0 for x in m[:300]) and m[-1]['title']==1
assert all(abs(x['t']-i/60)<1e-7 for i,x in enumerate(m))
final=m[300:];assert all(x['station']['visibleFraction']>.9999 for x in final)
for x in final:
 b=x['station']['bbox'];assert b[0]>=25 and b[2]<=1055 and b[1]>=585 and b[3]<=795
assert len({tuple(round(v,6) for v in x['camera'])for x in m})==1
assert m[464]['station']['center'][0]-m[328]['station']['center'][0]>480
arc=[x['station']['arc'] for x in final];speeds=[(z-y)*60 for y,z in zip(arc,arc[1:])];acc=max(abs(z-y)*60 for y,z in zip(speeds,speeds[1:]))
assert min(speeds)>200 and max(speeds)<320 and acc<1e-6
r={'actualDrawState':True,'frames':len(m),'orbit_frames':len(final),'trace_sha256':hashlib.sha256(Path(a.motion).read_bytes()).hexdigest(),'max_arc_speed':max(speeds),'max_arc_acceleration':acc,'old_hold_center_displacement':m[464]['station']['center'][0]-m[328]['station']['center'][0],
 'bbox_envelope':[min(x['station']['bbox'][0] for x in final),min(x['station']['bbox'][1] for x in final),max(x['station']['bbox'][2] for x in final),max(x['station']['bbox'][3] for x in final)],'camera_fixed':True,'limitations':'Projected logical arc and conservative station rectangle, not SI orbital simulation or pixel segmentation','artistic_QA':'pending'}
Path(a.output).write_text(json.dumps(r,indent=2)+'\n');print(r)
