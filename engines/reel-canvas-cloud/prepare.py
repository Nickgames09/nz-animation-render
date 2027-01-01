import hashlib,json,pathlib,re,shutil,sys
ROOT=pathlib.Path(__file__).resolve().parent
def select(manifest,style):
 if not re.fullmatch(r'reel-skills-[a-z0-9-]+',style): raise ValueError('invalid style id')
 if manifest['schema']!=1 or style not in manifest['fixtures']: raise ValueError('unapproved fixture')
 c=manifest['fixtures'][style]
 if (c['width'],c['height'],c['fps'])!=(720,1280,60) or not 60<=c['frames']<=1800: raise ValueError('unsupported proof contract')
 manual=c.get('manual')
 if style=='reel-skills-variety-captions':
  if c['mode']!='rs-manual-direct-caption' or c['frames']!=576 or c['state_hook']!='nzStateAt' or manual!={'beat_frames':96,'beat_count':6,'caption':'def-direct','adapter_sha256':'5ed4187a8708ccca7b84e29148012f7278f943ce9bb6d95ac068b32b18498448','painter_context':'variety-absolute-cap-join'}: raise ValueError('approved manual contract required')
 elif c['mode']!='rs-native' or manual is not None: raise ValueError('unapproved manual route')
 if c['state_hook'] not in ('nzState','nzStateAt'): raise ValueError('unknown state hook')
 expected={'plan.js','scene.js','plan.test.mjs'}|({'piece.json'} if style=='reel-skills-variety-captions' else set())
 if set(c['hashes'])!=expected: raise ValueError('fixture file set mismatch')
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
 elif style=='reel-skills-variety-captions':
  if cutseek!=[0,71,95,96,192,288,384,480,552,575] or effect is not None: raise ValueError('approved manual seeks required')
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
 if c['mode']=='rs-manual-direct-caption':
  adapter=verify(ROOT/'manual-variety.js',c['manual']['adapter_sha256']).decode('utf8')
  plan=(d/'plan.js').read_text();kit=(d/'story-kit.js').read_text();scene=(d/'scene.js').read_text()
  script=plan+'\nif(document.readyState!=="loading")throw Error("manual load expected");\n(()=>{const addEventListener=(name,fn)=>{if(name!=="load")throw Error("unexpected native setup");};\n'+kit+'\n})();\nwindow.RS.define=d=>window.nzDef=d;window.NZ_CAPTIONS_TEST=true;\n'+scene+'\n'+adapter
  (d/'render-scene.js').write_text(script,encoding='utf8')
  (d/'index.html').write_text('<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style><canvas id="c" width="720" height="1280"></canvas><script src="render-scene.js"></script></html>')
 else:
  (d/'render-scene.mjs').write_text('\n'.join((d/f).read_text() for f in ('plan.js','story-kit.js','scene.js')),encoding='utf8')
  (d/'index.html').write_text('<!doctype html><html><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>')
 print(style,c['frames'],c['fps'],c['source_blob'])
if __name__=='__main__': prepare(sys.argv[1])
