"""Renderer-neutral NZ objective motion QA. Standard library, opt-in physics, no visual approval."""
import argparse, json, math
from pathlib import Path


def finite_vector(v, n=None):
    return (isinstance(v,(tuple,list)) and bool(v) and (n is None or len(v)==n)
            and all(type(x) in (int,float) and math.isfinite(x) for x in v))


def delta(a,b):
    return [x-y for x,y in zip(a,b)]


def norm(v):
    return math.hypot(*v)


def in_window(t,s):
    return s.get('start',-math.inf)<=t<=s.get('end',math.inf)


def overlap(a,b):
    n=len(a)//2
    return [min(a[i+n],b[i+n])-max(a[i],b[i]) for i in range(n)]


def valid_box(b, dims):
    return finite_vector(b,dims*2) and all(b[i+dims]>=b[i] for i in range(dims))


ACTOR_KEYS={'max_speed','max_accel','max_braking','ground_y','contact_tolerance','plant_speed','contact_required','max_pose_rate','pose_required','ballistic','squash'}
PROFILE_KEYS={'fps','dimensions','actors','pairs','expected_frame_count','require_frame_index','first_frame'}
PAIR_KEYS={'a','b','start','end','world','screen','world_overlap_tolerance','contact_distance','max_occluded'}
def finite_number(v):
    return type(v) in (int,float) and math.isfinite(v)
def nonnegative(v):
    return finite_number(v) and v>=0
def check_window(s,required,optional=()):
    if not isinstance(s,dict) or not set(required)<=set(s) or set(s)-set(required)-set(optional)-{'start','end'}:raise ValueError('invalid check window fields')
    if any(k in s and not finite_number(s[k]) for k in ('start','end')) or s.get('start',-math.inf)>s.get('end',math.inf):raise ValueError('invalid check interval')
def validate_profile(p):
    if not isinstance(p,dict) or set(p)-PROFILE_KEYS:raise ValueError('unknown profile field')
    fps=p.get('fps');dims=p.get('dimensions',2);actors=p.get('actors',{});pairs=p.get('pairs',[])
    if not finite_number(fps) or fps<=0 or type(dims) is not int or dims not in (2,3):raise ValueError('invalid fps/dimensions')
    if 'require_frame_index' in p and type(p['require_frame_index']) is not bool:raise ValueError('require_frame_index must be boolean')
    for k,lo in [('expected_frame_count',1),('first_frame',0)]:
        if k in p and (type(p[k]) is not int or p[k]<lo):raise ValueError('invalid '+k)
    if not isinstance(actors,dict) or not isinstance(pairs,list) or not (actors or pairs):raise ValueError('at least one actor or pair required')
    for name,c in actors.items():
        if not isinstance(name,str) or not name or not isinstance(c,dict) or set(c)-ACTOR_KEYS:raise ValueError('unknown actor/contract field')
        for k in ('max_speed','max_accel','max_braking','contact_tolerance','plant_speed','max_pose_rate'):
            if k in c and not nonnegative(c[k]):raise ValueError('invalid numeric actor limit')
        if 'ground_y' in c and not finite_number(c['ground_y']):raise ValueError('invalid ground height')
        if any(k in c for k in ('contact_tolerance','plant_speed','contact_required')) and 'ground_y' not in c:raise ValueError('contact check needs ground_y')
        if 'contact_required' in c:check_window(c['contact_required'],())
        if 'pose_required' in c:
            v=c['pose_required'];check_window(v,('min_change','hold_max'),('camera_min_movement',))
            if not all(nonnegative(v[k]) for k in ('min_change','hold_max')) or v['min_change']<=0 or ('camera_min_movement' in v and not nonnegative(v['camera_min_movement'])):raise ValueError('invalid pose limit')
        if 'ballistic' in c:
            v=c['ballistic'];check_window(v,('gravity','tolerance','horizontal_accel'))
            if not all(nonnegative(v[k]) for k in ('gravity','tolerance','horizontal_accel')):raise ValueError('invalid gravity limits')
        if 'squash' in c:
            v=c['squash'];check_window(v,('dimensions','baseline','tolerance'))
            if type(v['dimensions']) is not int or v['dimensions'] not in (2,3) or not finite_number(v['baseline']) or v['baseline']<=0 or not nonnegative(v['tolerance']):raise ValueError('invalid squash limits')
    for q in pairs:
        if not isinstance(q,dict) or set(q)-PAIR_KEYS:raise ValueError('unknown pair field')
        check_window(q,('a','b'),tuple(PAIR_KEYS-{'a','b','start','end'}))
        if not all(isinstance(q[k],str) and q[k] for k in ('a','b')) or q['a']==q['b']:raise ValueError('invalid pair names')
        if q.get('world','allow') not in ('allow','separate','intentional_contact') or q.get('screen','allow') not in ('allow','forbid'):raise ValueError('invalid collision/occlusion policy')
        if any(k in q and not nonnegative(q[k]) for k in ('world_overlap_tolerance','contact_distance','max_occluded')) or q.get('max_occluded',0)>1:raise ValueError('invalid pair tolerance')
    return p


def review(frames,profile):
    validate_profile(profile)
    if not isinstance(frames,list) or not frames or any(not isinstance(r,dict) or not isinstance(r.get('actors'),dict) or any(not isinstance(a,dict) for a in r['actors'].values()) for r in frames):
        raise ValueError('frames must be nonempty')
    fps=profile.get('fps')
    if not isinstance(fps,(int,float)) or fps<=0 or not math.isfinite(fps):
        raise ValueError('profile fps must be positive finite')
    dims=profile.get('dimensions',2)
    if dims not in (2,3):
        raise ValueError('world dimensions must be 2 or 3')
    actors=profile.get('actors',{})
    issues={}
    maxima={}
    previous={}
    def issue(code,who,t,value=None,limit=None):
        key=(code,who)
        z=issues.setdefault(key,{'code':code,'actor_or_pair':who,'first_t':t,'last_t':t,'count':0})
        z['last_t']=t;z['count']+=1
        if isinstance(value,(int,float)) and math.isfinite(value):
            z['max_observed']=max(z.get('max_observed',-math.inf),value)
        if limit is not None:z['limit']=limit
    def metric(k,v):
        if math.isfinite(v):maxima[k]=max(maxima.get(k,-math.inf),v)
    prior_t=None;previous_shot=None
    windows={}; window_samples={}
    for name,c in actors.items():
        for k in ('contact_required','pose_required','ballistic','squash'):
            if k in c:windows[(name,k)]=c[k]
    for i,q in enumerate(profile.get('pairs',[])):
        if q.get('world','allow')!='allow' or q.get('screen','allow')!='allow':windows[(q['a']+'|'+q['b'],f'pair_{i}')]=q
    if 'expected_frame_count' in profile and len(frames)!=profile['expected_frame_count']:
        issue('FRAME_COUNT','timeline',0,len(frames),profile['expected_frame_count'])
    for index,row in enumerate(frames):
        if profile.get('require_frame_index') and (type(row.get('frame')) is not int or row.get('frame')!=index+profile.get('first_frame',0)):
            issue('FRAME_INDEX','timeline',index/fps)
        t=row.get('t')
        if not finite_vector([t]):
            issue('BAD_TIME','timeline',index/fps);previous.clear();continue
        if profile.get('require_frame_index') and abs(t-(index+profile.get('first_frame',0))/fps)>.0001:issue('FRAME_TIME','timeline',t)
        for key,w in windows.items():
            if in_window(t,w):window_samples[key]=window_samples.get(key,0)+1
        shot=row.get('shot')
        if not isinstance(shot,str) or not shot:issue('MISSING_SHOT','timeline',t)
        if prior_t is not None and (abs(t-prior_t-1/fps)>.0001):
            issue('CADENCE','timeline',t,abs(t-prior_t-1/fps),.0001)
            previous.clear()
        if index and shot!=previous_shot:
            previous.clear()
        dt=(t-prior_t) if prior_t is not None else 1/fps
        if not dt>0:previous.clear();dt=1/fps
        current=row.get('actors',{})
        cam=row.get('camera')
        for name,contract in actors.items():
            actor=current.get(name)
            if actor is None:
                issue('MISSING_ACTOR',name,t);previous.pop(name,None);continue
            root=actor.get('root')
            if not finite_vector(root,dims):
                issue('BAD_ROOT',name,t);previous.pop(name,None);continue
            prior=previous.get(name,{})
            speed=None;velocity=None;acceleration=None
            if prior:
                velocity=[x/dt for x in delta(root,prior['root'])]
                speed=norm(velocity);metric(name+'.speed',speed)
                cap=contract.get('max_speed')
                if cap is not None and speed>cap+1e-6:issue('SPEED_LIMIT',name,t,speed,cap)
                if prior.get('velocity') is not None:
                    acceleration=[x/dt for x in delta(velocity,prior['velocity'])]
                    a=norm(acceleration);brake=max(0,(prior['speed']-speed)/dt)
                    metric(name+'.acceleration',a);metric(name+'.braking',brake)
                    cap=contract.get('max_accel')
                    if cap is not None and a>cap+1e-6:issue('ACCEL_LIMIT',name,t,a,cap)
                    cap=contract.get('max_braking')
                    if cap is not None and brake>cap+1e-6:issue('BRAKE_LIMIT',name,t,brake,cap)
            ball=contract.get('ballistic')
            if ball is not None and acceleration is not None and in_window(t,ball) and in_window(t-2*dt,ball):
                error=abs(acceleration[1]+ball['gravity'])
                horizontal=norm([a for i,a in enumerate(acceleration) if i!=1])
                metric(name+'.ballistic_error',error)
                if error>ball['tolerance']+1e-6 or horizontal>ball['horizontal_accel']+1e-6:
                    issue('BALLISTIC_ACCEL',name,t,max(error,horizontal),max(ball['tolerance'],ball['horizontal_accel']))
            # Canonical Y-up; ground/contact policy comes from action phase, not from body root.
            if 'ground_y' in contract:
                on_ground=actor.get('on_ground')
                anchors=actor.get('anchors')
                if not isinstance(on_ground,list) or any(not isinstance(k,str) or not k for k in on_ground) or len(set(on_ground))!=len(on_ground):
                    issue('MISSING_CONTACT_STATE',name,t);on_ground=[]
                if not isinstance(anchors,dict):anchors={}
                contact_required=contract.get('contact_required')
                if contact_required and in_window(t,contact_required) and not on_ground:issue('CONTACT_REQUIRED',name,t)
                for k in on_ground:
                    a=anchors.get(k)
                    if not finite_vector(a,dims):
                        issue('MISSING_ANCHOR',name+'.'+k,t);continue
                    error=abs(a[1]-contract['ground_y']);metric(name+'.ground_error',error)
                    cap=contract.get('contact_tolerance',.02)
                    if error>cap+1e-6:issue('GROUND_CONTACT',name+'.'+k,t,error,cap)
                    prev_a=prior.get('anchors',{}).get(k) if k in prior.get('on_ground',[]) else None
                    if finite_vector(prev_a,dims) and 'plant_speed' in contract:
                        slip=norm([v/dt for i,v in enumerate(delta(a,prev_a)) if i!=1])
                        metric(name+'.planted_slip_speed',slip)
                        cap=contract['plant_speed']
                        if slip>cap+1e-6:issue('PLANTED_SLIDE',name+'.'+k,t,slip,cap)
            squash=contract.get('squash')
            if squash and in_window(t,squash):
                scale=actor.get('scale')
                if not finite_vector(scale,squash['dimensions']) or any(v<=0 for v in scale):
                    issue('MISSING_SCALE',name,t)
                else:
                    drift=abs(math.prod(scale)/squash['baseline']-1)
                    metric(name+'.shape_measure_relative_error',drift)
                    if drift>squash['tolerance']+1e-6:issue('SQUASH_CONSERVATION',name,t,drift,squash['tolerance'])
            pose=actor.get('pose');required=contract.get('pose_required')
            cap=contract.get('max_pose_rate')
            if cap is not None:
                if not finite_vector(pose):issue('MISSING_POSE',name,t)
                elif finite_vector(prior.get('pose'),len(pose)):
                    rate=norm(delta(pose,prior['pose']))/dt
                    metric(name+'.pose_rate',rate)
                    if rate>cap+1e-6:issue('POSE_RATE',name,t,rate,cap)
                elif prior and prior.get('pose') is not None:issue('POSE_DIMENSIONS',name,t)
            hold=0;cam_motion=0
            if required and in_window(t,required):
                if not finite_vector(pose):
                    issue('MISSING_POSE',name,t)
                elif not finite_vector(cam):
                    issue('MISSING_CAMERA',name,t)
                elif prior and finite_vector(prior.get('pose')) and len(prior['pose'])!=len(pose):issue('POSE_DIMENSIONS',name,t)
                if prior and finite_vector(prior.get('camera')) and finite_vector(cam) and len(prior['camera'])!=len(cam):issue('CAMERA_DIMENSIONS',name,t)
                if finite_vector(pose) and finite_vector(cam) and finite_vector(prior.get('pose'),len(pose)) and finite_vector(prior.get('camera'),len(cam)) and in_window(t-dt,required):
                    metric(name+'.pose_change_samples',1)
                    pd=norm(delta(pose,prior['pose']))
                    if pd<required['min_change']:
                        hold=prior.get('hold',0)+dt
                        oldcam=prior.get('camera')
                        cam_motion=prior.get('cam_motion',0)+(norm(delta(cam,oldcam)) if finite_vector(oldcam,len(cam)) else 0)
                        metric(name+'.stale_pose_seconds',hold)
                        if hold>required['hold_max']+1e-6:
                            issue('CAMERA_MASKS_STALE_POSE' if cam_motion>required.get('camera_min_movement',.001) else 'POSE_STALE',name,t,hold,required['hold_max'])
                    # Pose is in local model space, not screen displacement. Movement of root/camera cannot satisfy the gate.
            previous[name]={'root':root,'velocity':velocity,'speed':speed,'anchors':actor.get('anchors') or {},'on_ground':actor.get('on_ground') or [],'pose':pose,'hold':hold,'camera':cam,'cam_motion':cam_motion}
        # Explicit pair policies only, no global "everything intersects" alert. World AABB is a broad-phase approximation.
        for pair in profile.get('pairs',[]):
            if not in_window(t,pair):continue
            a,b=current.get(pair['a'],{}),current.get(pair['b'],{})
            label=pair['a']+'|'+pair['b']
            policy=pair.get('world','allow')
            if policy in ('separate','intentional_contact'):
                u,v=a.get('world_box'),b.get('world_box')
                if not valid_box(u,dims) or not valid_box(v,dims):issue('MISSING_WORLD_BOX',label,t)
                else:
                    spans=overlap(u,v)
                    penetration=max(0,min(spans))
                    metric(label+'.box_penetration',penetration)
                    cap=pair.get('world_overlap_tolerance',0.02)
                    if penetration>cap+1e-6:issue('WORLD_OVERLAP',label,t,penetration,cap)
                    if policy=='intentional_contact':
                        separation=norm([max(0,-i) for i in spans])
                        cap=pair.get('contact_distance',.03)
                        if separation>cap+1e-6:issue('CONTACT_GAP',label,t,separation,cap)
            if pair.get('screen')=='forbid':
                u,v=a.get('screen_box'),b.get('screen_box')
                if not valid_box(u,2) or not valid_box(v,2) or any(r[2]<=r[0] or r[3]<=r[1] for r in (u,v)):issue('MISSING_SCREEN_BOX',label,t)
                else:
                    spans=overlap(u,v);areas=[(r[2]-r[0])*(r[3]-r[1]) for r in (u,v)]
                    ratio=math.prod(max(0,i) for i in spans)/max(1e-9,min(areas))
                    metric(label+'.bounding_screen_overlap_ratio',ratio)
                    cap=pair.get('max_occluded',.20)
                    if ratio>cap+1e-6:issue('SCREEN_OCCLUSION',label,t,ratio,cap)
        prior_t=t;previous_shot=shot
    end=prior_t if prior_t is not None else 0
    for (label,key),count in ((key,window_samples.get(key,0)) for key in windows):
        if count==0:issue('EMPTY_WINDOW',label+'.'+key,end)
    measured={'max_speed':'speed','max_accel':'acceleration','max_braking':'braking','max_pose_rate':'pose_rate','ballistic':'ballistic_error','squash':'shape_measure_relative_error','pose_required':'pose_change_samples'}
    not_evaluated={}
    for name,c in actors.items():
        for field,metric_name in measured.items():
            if field in c and name+'.'+metric_name not in maxima:issue('INSUFFICIENT_SAMPLES',name+'.'+field,end)
        categories={'root_speed':'max_speed','root_acceleration':'max_accel','root_braking':'max_braking','ground_contact':'ground_y','planted_slide':'plant_speed','ballistic':'ballistic','squash':'squash','local_pose_rate':'max_pose_rate','local_pose_activity':'pose_required'}
        missing=[label for label,field in categories.items() if field not in c]
        if 'ground_y' in c and name+'.ground_error' not in maxima:missing.append('ground_contact_no_active_sample')
        if 'plant_speed' in c and name+'.planted_slip_speed' not in maxima:missing.append('planted_slide_no_consecutive_support')
        not_evaluated[name]=missing
    return {'schema':1,'publication':False,'not_evaluated':not_evaluated,'frame_count':len(frames),'fps':fps,'declared_actor_checks':{k:sorted(v.keys()) for k,v in actors.items()},'declared_pair_policies':profile.get('pairs',[]),'status':'blocked' if issues else 'objective_checks_passed','artistic_QA':'pending','metrics':maxima,'issues':list(issues.values())}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('trace');p.add_argument('profile');p.add_argument('--output',default='physics_receipt.json')
    a=p.parse_args()
    try:r=review(json.loads(Path(a.trace).read_text()),json.loads(Path(a.profile).read_text()))
    except (ValueError,TypeError,KeyError,AttributeError,OverflowError,OSError,RecursionError):
        r={'schema':1,'status':'blocked','frame_count':0,'artistic_QA':'pending','publication':False,'metrics':{},'issues':[{'code':'INVALID_TRACE_OR_PROFILE','actor_or_pair':'input','count':1}]}
    Path(a.output).write_text(json.dumps(r,indent=2,ensure_ascii=False)+'\n')
    print(f"{r['status']}: {r['frame_count']} frames; {len(r['issues'])} distinct issues; artistic QA pending")
    return int(bool(r['issues']))

if __name__=='__main__':raise SystemExit(main())
