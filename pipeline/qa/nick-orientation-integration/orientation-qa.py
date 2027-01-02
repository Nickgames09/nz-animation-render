#!/usr/bin/env python3
"""Strict decoded QA for the isolated 7.5s native Toon orientation proof. No image generation or interpolation."""
import ast,hashlib,json,pathlib,re,subprocess,sys
out=pathlib.Path(sys.argv[1])
expected=225
if len(sys.argv) not in (4,5) or (len(sys.argv)==5 and sys.argv[4] not in ('--caption-anchor-smoke','--camera-motion-smoke','--camera-follow-smoke')):raise ValueError('trusted receipt mode invalid')
CAMERA_FOLLOW_MODE=len(sys.argv)==5 and sys.argv[4]=='--camera-follow-smoke'
CAMERA_MOTION_MODE=len(sys.argv)==5 and sys.argv[4] in ('--camera-motion-smoke','--camera-follow-smoke')
CAPTION_ANCHOR_MODE=len(sys.argv)==5
PIN_NAME='CAMERA_FOLLOW_PIN' if CAMERA_FOLLOW_MODE else 'CAMERA_MOTION_PIN' if CAMERA_MOTION_MODE else 'CAPTION_ANCHOR_PIN' if CAPTION_ANCHOR_MODE else 'ORIENTATION_PIN'
EXPECTED_PIECE_PIN='8015e79e8335e2e60ffd137cca3671c839cd2de70ba82a8dda6fc0d79e3ee106' if CAMERA_FOLLOW_MODE else 'bea254ee63717fc8bb0e191ed839d092905233a3f0f2528f45f06fab57ed6ce6' if CAMERA_MOTION_MODE else 'e6fa8e616e611e74c02b24a41c0d2e8c27bb8158c9a1eb982f460a8b0599b0b2' if CAPTION_ANCHOR_MODE else '3eb310432b840f3a3716adf428b6922c973c60a80bdaa487cdef452053ce2921'
receipt={'kind':'native_orientation_compiler_proof','approval':False,'publication':False,'audio':False,'visual_QA':'PENDING_ARTISTIC','native_fps':30,'expected_frames':expected,'duration':7.5,'checks':{},'failures':[]}
receipt['source_piece_expected_sha256']=EXPECTED_PIECE_PIN
if CAPTION_ANCHOR_MODE:receipt['source_compiler_pin_name']=PIN_NAME
receipt['source_piece_canonical_sha256']=None
receipt['source_piece_file_sha256']=None
receipt['source_camera_modes']=None
receipt['source_compiler_pin_sha256']=None
receipt['source_compiler_file_sha256']=None
def verify_piece(plan_path,compiler_path):
    raw=plan_path.read_bytes()
    receipt['source_piece_file_sha256']=hashlib.sha256(raw).hexdigest()
    plan=json.loads(raw.decode('utf8'))
    canonical=json.dumps(plan,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
    actual=hashlib.sha256(canonical).hexdigest()
    receipt['source_piece_canonical_sha256']=actual
    src=compiler_path.read_bytes()
    receipt['source_compiler_file_sha256']=hashlib.sha256(src).hexdigest()
    tree=ast.parse(src.decode('utf8'))
    pins=[n.value.value for n in tree.body if isinstance(n,ast.Assign) and any(isinstance(t,ast.Name) and t.id==PIN_NAME for t in n.targets) and isinstance(n.value,ast.Constant) and isinstance(n.value.value,str)]
    if len(pins)!=1 or not re.fullmatch('[0-9a-f]{64}',pins[0]):raise ValueError('trusted compiler orientation pin missing or ambiguous')
    receipt['source_compiler_pin_sha256']=pins[0]
    if pins[0]!=EXPECTED_PIECE_PIN or actual!=pins[0]:
        raise ValueError('prepared roteiro.json / compiler '+PIN_NAME+' / independent QA pin mismatch')
    if CAPTION_ANCHOR_MODE:
        receipt['source_caption_anchors']=[p['legenda_ancora'] for p in plan['planos']]
        if receipt['source_caption_anchors']!=['inferior','superior','inferior']:raise ValueError('caption anchor proof modes mismatch')
    receipt['source_camera_modes']=[{'id':p['id'],'plano':p['camera']['plano'],'move':p['camera']['move'],'forca':p['camera']['forca'],'fill':p['camera']['fill']} for p in plan['planos']]
    if CAMERA_MOTION_MODE and [(c['plano'],c['move'],c['forca']) for c in receipt['source_camera_modes']]!=[('ws','in',.08),('ms','in',0),('fs','in',0)]:raise ValueError('camera motion proof modes mismatch')
    if CAMERA_FOLLOW_MODE:
        follows=[p['camera'].get('seguir') for p in plan['planos']]
        if any(x is not None for x in follows[:2]) or follows[2] is not True:raise ValueError('camera follow proof modes mismatch')
        receipt['source_camera_follow']=follows
        receipt['requested_root_follow_gain']=.5
def call(args):
    return subprocess.check_output(args,text=True,stderr=subprocess.STDOUT)
def fail(msg):receipt['failures'].append(msg)
def hashes(path,crop=None):
    cmd=['ffmpeg','-v','error','-i',str(path),'-map','0:v:0']
    if crop:cmd+=['-vf',crop]
    cmd+=['-f','framemd5','-']
    return [l.rsplit(',',1)[-1].strip() for l in call(cmd).splitlines() if l and not l.startswith('#')]
def verify(name,w,h,bt709):
    path=out/name
    d=json.loads(call(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(path)]))
    streams=d['streams'];s=next((x for x in streams if x.get('codec_type')=='video'),{})
    pts=[float(x['best_effort_timestamp_time']) for x in json.loads(call(['ffprobe','-v','error','-select_streams','v:0','-show_entries','frame=best_effort_timestamp_time','-show_frames','-of','json',str(path)]))['frames']]
    steps=[b-a for a,b in zip(pts,pts[1:])]
    hsh=hashes(path)
    m={'dimensions':[s.get('width'),s.get('height')],'frames':len(pts),'decoded_unique':len(set(hsh)),'adjacent_equal':sum(a==b for a,b in zip(hsh,hsh[1:])),'duration':float(d['format']['duration']),'r_frame_rate':s.get('r_frame_rate'),'avg_frame_rate':s.get('avg_frame_rate'),'pts_min':min(steps,default=0),'pts_max':max(steps,default=0),'color':[s.get(k) for k in ['color_space','color_primaries','color_transfer','color_range']],'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'streams':len(streams)}
    receipt['checks'][name]=m
    if len(streams)!=1 or m['dimensions']!=[w,h] or len(pts)!=expected or len(hsh)!=expected or abs(m['duration']-7.5)>.002 or m['r_frame_rate']!='30/1' or m['avg_frame_rate']!='30/1' or abs(pts[0])>.000002 or any(abs(x-1/30)>.000002 for x in steps):fail(name+' decoded dimensions/cadence/duration/audio')
    if m['decoded_unique']!=expected:fail(name+' repeated decoded frames')
    if bt709 and m['color']!=['bt709','bt709','bt709','tv']:fail(name+' BT709 metadata')
def freeze(path,crop=None,label='global'):
    prefix=(crop+',') if crop else ''
    proc=subprocess.run(['ffmpeg','-hide_banner','-i',str(path),'-vf',prefix+'freezedetect=n=-50dB:d=0.5,blackdetect=d=0.15:pix_th=0.10:pic_th=0.98','-an','-f','null','-'],stdout=subprocess.DEVNULL,stderr=subprocess.PIPE,text=True)
    (out/(label+'-freeze.log')).write_text(proc.stderr,encoding='utf8')
    if proc.returncode:fail('decode freeze gate error')
    return {'freeze_starts':len(re.findall(r'freeze_start:',proc.stderr)),'black_starts':len(re.findall(r'black_start:',proc.stderr))}
try:
    # Original renderer's independent native JPEG samples retained only on ephemeral runner.
    # Both source file hashes and decoded native raster hashes must be unique; no interpolation.
    fr=pathlib.Path(sys.argv[2])
    verify_piece(fr.parent/'roteiro.json',pathlib.Path(sys.argv[3]))
    expected_names=[f'f{i:05d}.jpg' for i in range(expected)]
    if [p.name for p in sorted(fr.glob('f*.jpg'))]!=expected_names:raise ValueError('native source sequence mismatched')
    source_sha=[hashlib.sha256((fr/name).read_bytes()).hexdigest() for name in expected_names]
    raw=call(['ffmpeg','-v','error','-framerate','30','-i',str(fr/'f%05d.jpg'),'-f','framemd5','-'])
    pixels=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')]
    receipt['checks']['native_raster']={'count':len(source_sha),'file_unique':len(set(source_sha)),'decoded_unique':len(set(pixels)),'sha256_ordered_hash_list':hashlib.sha256(('\n'.join(source_sha)+'\n').encode()).hexdigest()}
    if len(set(source_sha))!=expected or len(pixels)!=expected or len(set(pixels))!=expected:fail('native source raster duplicates')
    verify('source.mp4',1080,1920,False)
    verify('master.mp4',1080,1920,True)
    verify('NZ-Nick-Orientacao-Integrada-30fps.mp4',720,1280,True)
    preview=out/'NZ-Nick-Orientacao-Integrada-30fps.mp4'
    roi='crop=560:1000:55:100'
    for name,crop in [('global',None),('subject_roi',roi)]:
        m=freeze(preview,crop,name);receipt['checks'][name]=m
        if m['freeze_starts'] or m['black_starts']:fail(name+' black/freeze')
    receipt['diagnostic_source_global']=freeze(out/'source.mp4',None,'source-global')
    receipt['diagnostic_master_global']=freeze(out/'master.mp4',None,'master-global')
    rh=hashes(preview,roi);receipt['checks']['subject_roi']['decoded_unique']=len(set(rh))
    if len(rh)!=expected or len(set(rh))!=expected:fail('subject ROI decoded repeated frames')
except Exception as e:fail('QA error '+str(e)[:350])
# Native check is an independent prerequisite; receipt does not claim visual/artistic approval.
receipt['native_pin']='2cd881e91c67aa8e9ecacf529e33a2cb36778ba9'
receipt['original_story_unchanged']=False
receipt['neutral_test_only']=True
receipt['office_route_active']=False
receipt['camera']='requested WS zoom-in 8%, MS fixed, FS native root follow gain 0.5; visual QA pending' if CAMERA_FOLLOW_MODE else 'requested native WS zoom-in 8%, MS / FS fixed; visual QA pending' if CAMERA_MOTION_MODE else 'requested native WS / MS / FS, fixed per shot; visual QA pending'
receipt['status']='technical_pass' if not receipt['failures'] else 'blocked'
(out/'qa-receipt.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt))
sys.exit(bool(receipt['failures']))
