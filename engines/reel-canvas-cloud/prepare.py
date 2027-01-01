import hashlib,json,pathlib,re,shutil,sys
ROOT=pathlib.Path(__file__).resolve().parent
def select(manifest,style):
 if not re.fullmatch(r'reel-skills-[a-z0-9-]+',style): raise ValueError('invalid style id')
 if manifest['schema']!=1 or style not in manifest['fixtures']: raise ValueError('unapproved fixture')
 c=manifest['fixtures'][style]
 if c['mode']!='rs-native' or (c['width'],c['height'],c['fps'])!=(720,1280,60) or not 60<=c['frames']<=1800: raise ValueError('unsupported proof contract')
 if c['state_hook'] not in ('nzState','nzStateAt'): raise ValueError('unknown state hook')
 if set(c['hashes'])!={'plan.js','scene.js','plan.test.mjs'}: raise ValueError('fixture file set mismatch')
 if any(not re.fullmatch(r'[0-9a-f]{64}',h) for h in c['hashes'].values()): raise ValueError('invalid digest')
 qa=c.get('qa',{});roi=qa.get('roi180',[])
 if len(roi)!=4 or any(type(x) is not int for x in roi) or not 0<=roi[0]<roi[2]<=180 or not 0<=roi[1]<roi[3]<=320 or qa.get('lag_frames')!=30 or qa.get('min_roi_mad',0)<1: raise ValueError('invalid motion QA contract')
 profile=qa.get('luma_profile','standard')
 if profile not in ('standard','black-typography') or (profile=='black-typography' and style!='reel-skills-kinetic-black'): raise ValueError('unapproved luma profile')
 pathqa=qa.get('path_motion')
 if style=='reel-skills-kinetic-black':
  if profile!='black-typography' or pathqa!={'roi180':[0,62,180,225],'min_mad':8}: raise ValueError('Kinetic physical-path gate required')
 elif pathqa is not None: raise ValueError('unapproved physical-path profile')
 cutseek=qa.get('seek_frames');effect=qa.get('glitch_luma')
 if style=='reel-skills-glitch-cut':
  if cutseek!=[0,1,163,165,170,270,367,369,374,539] or effect!={'pixel_delta':50,'max_fraction':.08,'max_mean':10}: raise ValueError('Glitch cut-specific QA required')
 elif cutseek is not None or effect is not None: raise ValueError('unapproved cut-specific QA')
 return c
def verify(path,sha):
 b=path.read_bytes()
 if hashlib.sha256(b).hexdigest()!=sha: raise ValueError(f'pin mismatch: {path.name}')
 return b
def prepare(style):
 m=json.loads((ROOT/'manifest.json').read_text());c=select(m,style)
 d=ROOT/'work'/style; d.mkdir(parents=True,exist_ok=False)
 for name,sha in c['hashes'].items():(d/name).write_bytes(verify(ROOT/'fixtures'/style/name,sha))
 (d/'story-kit.js').write_bytes(verify(ROOT/'story-kit.js',m['kit']['sha256']))
 (d/'LICENSE').write_bytes(verify(ROOT/'LICENSE',m['kit']['license_sha256']))
 (d/'spec.json').write_text(json.dumps({'id':style,**c},sort_keys=True))
 (d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
 (d/'index.html').write_text('<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>')
 print(style,c['frames'],c['fps'],c['source_blob'])
if __name__=='__main__': prepare(sys.argv[1])
