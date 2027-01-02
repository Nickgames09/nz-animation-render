#!/usr/bin/env python3
"""Strict decoded QA for the neutral 10s integrated native Toon fixture. No image generation or interpolation."""
import hashlib,json,pathlib,re,subprocess,sys
out=pathlib.Path(sys.argv[1])
expected=300
receipt={'kind':'native_integrated_neutral_10s_review_only','approval':False,'publication':False,'audio':False,'visual_QA':'PENDING_ARTISTIC','native_fps':30,'expected_frames':expected,'duration':10,'checks':{},'failures':[]}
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
    if len(streams)!=1 or m['dimensions']!=[w,h] or len(pts)!=expected or len(hsh)!=expected or abs(m['duration']-10)>.002 or m['r_frame_rate']!='30/1' or m['avg_frame_rate']!='30/1' or abs(pts[0])>.000002 or any(abs(x-1/30)>.000002 for x in steps):fail(name+' decoded dimensions/cadence/duration/audio')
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
    expected_names=[f'f{i:05d}.jpg' for i in range(expected)]
    if [p.name for p in sorted(fr.glob('f*.jpg'))]!=expected_names:raise ValueError('native source sequence mismatched')
    source_sha=[hashlib.sha256((fr/name).read_bytes()).hexdigest() for name in expected_names]
    raw=call(['ffmpeg','-v','error','-framerate','30','-i',str(fr/'f%05d.jpg'),'-f','framemd5','-'])
    pixels=[l.rsplit(',',1)[-1].strip() for l in raw.splitlines() if l and not l.startswith('#')]
    receipt['checks']['native_raster']={'count':len(source_sha),'file_unique':len(set(source_sha)),'decoded_unique':len(set(pixels)),'sha256_ordered_hash_list':hashlib.sha256(('\n'.join(source_sha)+'\n').encode()).hexdigest()}
    if len(set(source_sha))!=expected or len(pixels)!=expected or len(set(pixels))!=expected:fail('native source raster duplicates')
    verify('source.mp4',1080,1920,False)
    verify('master.mp4',1080,1920,True)
    verify('NZ-Nick-Integrado-10s-30fps.mp4',720,1280,True)
    preview=out/'NZ-Nick-Integrado-10s-30fps.mp4'
    roi='crop=560:1000:55:100'
    for name,crop in [('global',None),('subject_roi',roi)]:
        m=freeze(preview,crop,name);receipt['checks'][name]=m
        if m['freeze_starts'] or m['black_starts']:fail(name+' black/freeze')
    rh=hashes(preview,roi);receipt['checks']['subject_roi']['decoded_unique']=len(set(rh))
    if len(rh)!=expected or len(set(rh))!=expected:fail('subject ROI decoded repeated frames')
    for filename in ('source.mp4','master.mp4','NZ-Nick-Integrado-10s-30fps.mp4'):
        for suffix,crop in [('full',None),('scaled','scale=180:320:flags=area')]:
            label=filename.split('.')[0]+'-'+suffix
            m=freeze(out/filename,crop,label);receipt['checks'][label]=m
            if m['freeze_starts'] or m['black_starts']:fail(label+' black/freeze')
    actual_roi='crop=560:1000:130:100'
    m=freeze(preview,actual_roi,'subject-right-proof');rh=hashes(preview,actual_roi);m['decoded_unique']=len(set(rh));receipt['checks']['subject_right_proof']=m
    if m['freeze_starts'] or m['black_starts'] or len(rh)!=expected or len(set(rh))!=expected:fail('subject-right proof black/freeze/repeated')
    browser=json.loads((out/'integrated-browser-qa.json').read_text())
    if browser['status']!='technical_browser_witness_pass' or browser['forward']!=300 or browser['reverse']!=300 or browser['source_unique']!=300 or len(browser['actorMotion'])!=240 or browser['plantChecks']<=0 or len(browser['ab'])!=3 or browser['failures']:fail('independent native browser witness')
    if browser['approval'] or browser['publication'] or browser['production'] or browser['encoded'] or browser['audio']:fail('native witness scope')
    state=json.loads((out/'frames-native-state.json').read_text())
    if [s['frame'] for s in state]!=list(range(300)):fail('native layout state coverage')
    receipt['native_witness_sha256']=hashlib.sha256((out/'integrated-browser-qa.json').read_bytes()).hexdigest()
    receipt['native_state_sha256']=hashlib.sha256((out/'frames-native-state.json').read_bytes()).hexdigest()
    for name,sha in browser['pngs'].items():
        if hashlib.sha256((out/name).read_bytes()).hexdigest()!=sha:fail('native PNG evidence '+name)
    if len(browser['pngs'])!=12:fail('native head/grip/full evidence count')
    receipt['native_pngs']=browser['pngs']
    receipt['native_safe_area']={'top_free_percent':12,'bottom_free_percent':20,'proof_left_text_lane':True,'platform_right_overlay_verified':False,'frames':300}
    receipt['sheet_sha256']=hashlib.sha256((out/'contact.jpg').read_bytes()).hexdigest()
except Exception as e:fail('QA error '+str(e)[:350])
# Native check is an independent prerequisite; receipt does not claim visual/artistic approval.
receipt['fixture_sources_sha256']={name:hashlib.sha256((fr.parent/name).read_bytes()).hexdigest() for name in ('story.js','piece.json','voice.json','proof-layout.mjs','orientation.mjs','lever-calibration.mjs','grip-contact-shadow.mjs','elenco.json')}
receipt['native_pin']='2cd881e91c67aa8e9ecacf529e33a2cb36778ba9'
receipt['original_story_unchanged']=False
receipt['neutral_test_only']=True
receipt['office_route_active']=False
receipt['production']=False
receipt['orientation_sheet_separate']=True
receipt['status']='technical_pass' if not receipt['failures'] else 'blocked'
(out/'NZ-Nick-Integrado-10s-Recibo-QA.json').write_text(json.dumps(receipt,indent=2)+'\n')
print(json.dumps(receipt))
sys.exit(bool(receipt['failures']))
