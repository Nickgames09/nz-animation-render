"""Trusted local renderer-trace adapter; no code execution and no media reads."""
from physics_gate import review, finite_vector
def native_root_trace(samples, position_keys, fps, actor_id='rigid'):
    """Map actual exported positions to y-up world root. 2D/3D, explicit scale via caller."""
    if not isinstance(samples,list) or not samples or not isinstance(position_keys,(tuple,list)) or len(position_keys) not in (2,3):
        raise ValueError('samples and explicit root keys required')
    out=[]
    for i,s in enumerate(samples):
        root=[0 if key is None else s[key] for key in position_keys]
        if not finite_vector(root,len(position_keys)) or not finite_vector([s['t']]):raise ValueError('root/time not finite')
        shot=s.get('shot',s.get('pass'))
        if shot is None:raise ValueError('explicit shot required')
        out.append({'frame':i,'t':s['t'],'shot':str(shot),'actors':{actor_id:{'root':root}}})
    return out
def audit_rigid(samples,position_keys,profile,actor_id='rigid'):
    r=review(native_root_trace(samples,position_keys,profile['fps'],actor_id),profile)
    r.update({'evidence':'renderer-exported root states only; not pixels, joints, contact or collider evidence','visual_qa':'pending'})
    return r
