"""Dry-run physics contract on same functions consumed by the native draw routine. No pixels rendered."""
import json,sys,os
from pathlib import Path
sys.path.insert(0,str(Path(os.environ.get('NZ_PHYSICS_DIR','../nz-physics-qa-combined/flat')).resolve()))
from physics_gate import review
trace_source=sys.argv[1] if len(sys.argv)>1 else 'planned_trace.json';frames=json.loads(Path(trace_source).read_text());base={'fps':60,'dimensions':3,'require_frame_index':True}
jobs=[
 ('truck',frames,{'truck':{'max_speed':4,'max_accel':6,'max_braking':6}},[]),
 ('walking',[f for f in frames if 'passenger' in f['actors']],{
 'passenger':{'max_speed':1.3,'max_accel':2,'max_braking':2,'ground_y':.11,'contact_tolerance':1e-7,'plant_speed':.001,'contact_required':{'start':4.3,'end':8.98},'pose_required':{'start':6.25,'end':7.083,'min_change':.001,'hold_max':.25}},
 'gardener':{'max_speed':.6,'max_accel':1,'max_braking':1,'ground_y':.11,'contact_tolerance':1e-7,'plant_speed':.001,'contact_required':{'start':4.3,'end':8.98}}
 },[{'a':'passenger','b':'gardener','world':'separate','world_overlap_tolerance':.001,'screen':'allow'}]),
 ('bus_and_pedestrians',[f for f in frames if 'bus' in f['actors']],{
 'bus':{'max_speed':3,'max_accel':6.5,'max_braking':6.5,'ground_y':.012,'contact_tolerance':1e-7,'contact_required':{}}
 },[{'a':'bus','b':'truck','world':'separate','world_overlap_tolerance':.001,'screen':'allow'},{'a':'bus','b':'passenger','world':'separate','world_overlap_tolerance':.001,'screen':'allow'},{'a':'bus','b':'gardener','world':'separate','world_overlap_tolerance':.001,'screen':'allow'}])
]
out=[]
for name,trace,a,pairs in jobs:
    r=review(trace,base|{'expected_frame_count':len(trace),'first_frame':trace[0]['frame'],'actors':a,'pairs':pairs})
    r['name']=name;r['evidence']='stateAt/traceFrame replay, no browser render' if trace_source=='planned_trace.json' else 'caller-supplied native draw trace, must be verified with rendered artifact and receipts';out.append(r)
    print(name,r['status'],r['metrics'],r['issues'])
Path(sys.argv[2] if len(sys.argv)>2 else 'dry_run_receipt.json').write_text(json.dumps({'artistic_QA':'pending','render_QA':'not_run','reports':out},indent=2)+'\n')
raise SystemExit(any(r['issues'] for r in out))
