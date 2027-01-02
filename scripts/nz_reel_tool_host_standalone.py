"""Exact standalone native Reel Tool Host technical proof; no office route or activation."""
from pathlib import Path
import argparse,json,hashlib,os,subprocess,re,zipfile,math,shutil
ROOT=Path(__file__).resolve().parents[1]
MOTOR='reel-skills-tool-reel-host';FRAMES=540;FPS=60;PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079'
BRANCH='refs/heads/test/dot-reel-tool-host-standalone-v2-20270102';ID='unit-reel-tool-host-v2-20270102'
REQUEST=Path('geo/proofs/standalone')/(ID+'.json')
REQUEST_SHA='02a7fed5038c87e2661a7c9a5ae5be79e929ac19c9118e429995593fba807d01';REQUEST_BLOB='278f393d84706d493464448a1d58aec36c11c518'
HISTORICAL='01bbe6d35bc81c9c2e585afd720e2f4a1129612c';RUN=53030646776;ARTIFACT=18356787241
REL=Path('engines/standalone/reel-tool-host-calibration');PROFILES=('curso-curto','curso-longo')
STYLE='styles/flat-and-sticker/tool-reel-host/'
UPSTREAM={
 'LICENSE':'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79',
 'template/index.html':'30cf2d3b5296e4b50f625f50b415def3bedf83381b5dede7e386040a29614b70',
 'kit/story-kit.js':'c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71',
 'kit/word-captions.js':'c335fd6175b3236d1d0129b56a8f9c88aaf7df2b3de37cbdfb71140ae4e05bec',
 'kit/pixel-font.js':'c99b85e8fcd6e001b01c8a22a8d79c33778536956c619cbfb37986b293010eea',
 'scripts/render-video.mjs':'81627e26eff9e7ef520e697972cebd5eddaf25e323ac15edadbd15b9ea7cf428',
 'scripts/lib/chrome.mjs':'1a991aa33fe04c5dd834ea37033482755e1e1cb42b648a85009799e8c52eb5be',
 'scripts/lib/encode.mjs':'ec4b46cf30b5178ac518113e18259dce541cef704bcad6ed03fbb7bf56ce5c33',
 'scripts/lib/sfx.mjs':'58c73101537cb130483105c2218c42501cc5554cce03325e357f68237a8656bf',
 STYLE+'story.js':'bcab730247cb99d4d2c1c4f383962c813a73e49affa1dee29bafb1d61ecd3895',
 STYLE+'SKILL.md':'36d443ad36a3fa5704a5fd9458ac990f7e30f2c97f0a6bebce34bbebdfb7f933'}
HELPERS_SHA='bdb1f299cd11484c401b739204fcaeee9a9f04b1e996c7f9d4c0fb8b6f68a312'
GUARDS={
 '.github/workflows/nz-geo-gateway.yml':'b24176c89a43c64621921eafa812b759e58770de',
 '.github/workflows/nz-geo-gateway-unified.yml':'244f2e8dda49a37f223d3e3cb62bdb70580e47f9',
 'scripts/nz_bar_race_qa.py':'27fb65195d8df4e086df4e0ad310155deeb2dc83',
 'scripts/nz_geo_gateway.py':'e479995b3bb4e60bc9c077d7f49f3925543b3092',
 'scripts/nz_geo_unified.py':'722cd252acff19b56eadadb915844c2a81685dd6',
 'geo/gateway/envelope.schema.json':'72800c3328bf26ba7841df123bfa54c69c6ba202'}
SRC_HASHES={'warmup.js': '265e4677127f5bd2b7629f55ea69f286810f85fa5ff45c43f621cec885f02a1a', 'helpers.js': 'bdb1f299cd11484c401b739204fcaeee9a9f04b1e996c7f9d4c0fb8b6f68a312', 'measure.cjs': '1ab3264854bfaeec6fe318c7433218a5bd7ae100453678d6c3bb89b83c69df43', 'scene.js': '310d5379f1c77d71765c5b100cd564fd7e56d1923e91a497bbc8968ee35a2bb1', 'check.cjs': '4f6ddc2145775b44a71b56e0759a4730c60b911ccd690c1886888aeaf9afcf94', 'LICENSE-MIT.txt': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'browser-check.mjs': 'dd51a008a65ea19403f0acd5abc6abc8a1d43e7778d2abce5566137b8db2cfd5', 'timeline.cjs': '4b165ff7734f2603066f1ca251b083152c5127e085c7c7eed88b455d0f742722'}
def require(ok):
 if not ok:raise ValueError('Standalone native Tool Host rejected')
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,ensure_ascii=False,separators=(',',':'),allow_nan=False)+'\n').encode()
def unique(pairs):
 d={}
 for k,v in pairs:require(k not in d);d[k]=v
 return d
def regular(p):
 require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute());return p.read_bytes()
def run(args):return subprocess.check_output(args)
def decode(raw):
 require(type(raw) is bytes and 0<len(raw)<4096);x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 require(type(x) is dict and set(x)=={'schema','id','data','data_sha256','publication'} and type(x['schema']) is int and x['schema']==1 and x['id']==ID and x['publication'] is False)
 p=x['data'];require(type(p) is dict and set(p)=={'style','kind','profile','fps','frames'} and p['style']==MOTOR and p['kind']=='neutral-host-contact' and type(p['profile']) is str and p['profile'] in PROFILES and type(p['fps']) is int and p['fps']==FPS and type(p['frames']) is int and p['frames']==FRAMES and x['data_sha256']==sha(canonical(p)));return x
def runner_scope():
 require(os.getenv('GITHUB_ACTIONS')=='true' and os.getenv('RUNNER_ENVIRONMENT')=='github-hosted' and os.getenv('RUNNER_OS')=='Linux' and os.getenv('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.getenv('GITHUB_REF')==BRANCH and os.getenv('GITHUB_RUN_ATTEMPT')=='1')
def identity():
 runner_scope();raw=regular(REQUEST.absolute());x=decode(raw);head=run(['git','rev-parse','HEAD']).decode().strip();require(re.fullmatch('[a-f0-9]{40}',head) and head==os.getenv('GITHUB_SHA') and sha(raw)==REQUEST_SHA and x['data']['profile']=='curso-longo')
 require(run(['git','rev-parse','HEAD:'+str(REQUEST)]).decode().strip()==REQUEST_BLOB);prev=run(['git','rev-parse','HEAD^']).decode().strip();require(prev==os.getenv('PREVIOUS') and run(['git','diff','--name-status','--no-renames',prev,head]).decode().strip()=='A\t'+str(REQUEST))
 for n,h in GUARDS.items():require(run(['git','hash-object',n]).decode().strip()==h)
 return x,head
def originals(root=ROOT):
 out={}
 for n,h in SRC_HASHES.items():
  b=regular(root/REL/n);require(sha(b)==h);out[n]=b
 return out
def extract(native):
 require(type(native) is bytes and sha(native)==UPSTREAM[STYLE+'story.js']);native=native.decode();kept=[]
 for p in ('  const ink = ','  const chip = '):
  lines=[l for l in native.splitlines() if l.startswith(p)];require(len(lines)==1 and lines[0].endswith(';'));kept+=lines
 for a,b in (('  const bg = ','  // the persistent layer:'),('  const arm = ','  const host = ')):
  require(native.count(a)==1 and native.count(b)==1);kept.append(native[native.index(a):native.index(b)])
 bar=[l for l in native.splitlines() if l.startswith('  const bar = ')];require(len(bar)==1 and bar[0].endswith(';'))
 kept+=[bar[0].replace("'TOOL '","'ITEM '").replace(" + ' / 6'"," + ' / '+TOOL.length").replace('i < 6','i < TOOL.length').replace('i * 60','i * 117').replace('54, 18','106, 18').replace('54 * f','106 * f')]
 out='\n'.join(kept).encode();require(sha(out)==HELPERS_SHA);return out
def check_upstream(src,kit=None,archive=None):
 require(bool(kit)!=bool(archive));raw={}
 if kit:
  require(run(['git','-C',str(kit),'rev-parse','HEAD']).decode().strip()==PIN and {str(p.relative_to(kit)) for p in kit.rglob('*') if p.is_file() and '.git' not in p.relative_to(kit).parts}==set(UPSTREAM))
  raw={n:regular((kit/n).absolute()) for n in UPSTREAM}
 else:
  with zipfile.ZipFile(archive) as z:raw={n:z.read('source/reel-skills/'+n) for n in UPSTREAM}
 require(all(sha(raw[n])==h for n,h in UPSTREAM.items()) and src['LICENSE-MIT.txt']==raw['LICENSE'] and extract(raw[STYLE+'story.js'])==src['helpers.js']);return raw
def compile_story(src):
 t,s=src['timeline.cjs'],src['scene.js'];require(t.count(b'module.exports={state,SCALE,FLOOR};')==1 and s.count(b'// NATIVE_TOOL_HELPERS')==1)
 out=b'RS.cues=()=>[];\nconst NZTool=(()=>{\n'+t.replace(b'module.exports={state,SCALE,FLOOR};',b'return {state,SCALE,FLOOR};')+b'\n})();\n(()=>{\n'+s.replace(b'// NATIVE_TOOL_HELPERS',src['helpers.js'])+b'\n})();\n'
 require(out.count(b'RS.define(')==1 and all(q not in out.lower() for q in (b'rocket',b'r3.make(',b'regua',b'marcador',b'borracha',b'const host = ',b'const message')));return out
def physical_gate(q):
 def num(k):require(type(q.get(k)) in (int,float) and math.isfinite(q[k]));return q[k]
 def integer(k):require(type(q.get(k)) is int);return q[k]
 require(integer('poses')==540 and integer('gripped_frames')>=330 and integer('supported_frames')>=150 and integer('gripped_frames')+integer('supported_frames')==540)
 require(num('min_knee_deg')>=135 and num('min_com_margin')>=12 and 0<=num('max_grip_gap')<=1e-8 and 0<=num('max_fk_error')<=1e-8 and 0<=num('max_foot_drift')<=1e-8 and 0<=num('max_tray_support_gap')<=1e-8 and num('min_card_clearance')>=12 and num('min_caption_clearance')>=50 and num('camera_error')==0)
 mot=q.get('object_motion_by_card');require(type(mot) is list and len(mot)==3 and all(type(d) in (int,float) and math.isfinite(d) and d>145 for d in mot))
 bb=q.get('screen_bounds');require(type(bb) is list and len(bb)==4 and all(type(v) in (int,float) and math.isfinite(v) for v in bb) and 20<=bb[0]<bb[2]<=700 and 700<=bb[1]<bb[3]<=1050)
def cases_gate(cases):
 require(type(cases) is list and len(cases)==2 and {q['profile'] for q in cases}==set(PROFILES))
 for q in cases:
  physical_gate(q);require(type(q['unique']) is int and q['unique']==540 and type(q['reverse']) is int and q['reverse']==540 and all(type(q[k]) is str and re.fullmatch('[a-f0-9]{64}',q[k]) for k in ('trajectory_sha256','state_sha256')))
 require(len({q['trajectory_sha256'] for q in cases})==2)
def check_cases():
 rows=json.loads(run(['node',str(ROOT/REL/'check.cjs')]));cases_gate(rows);return rows
def prepare(kit,out):
 x,head=identity();src=originals();up=check_upstream(src,kit=kit);cases=check_cases();out.mkdir(exist_ok=False)
 selected=next(c for c in cases if c['profile']==x['data']['profile']);dest=kit/'nz';dest.mkdir(exist_ok=False)
 marker=b'<script src="../kit/story-kit.js"></script>';html=up['template/index.html'];require(html.count(marker)==1);(dest/'index.html').write_bytes(html.replace(marker,b'<script src="warmup.js"></script>\n'+marker));(dest/'LICENSE').write_bytes(src['LICENSE-MIT.txt']);(dest/'warmup.js').write_bytes(src['warmup.js']);story=compile_story(src);(dest/'story.js').write_bytes(story)
 brief=dict(id='nz-neutral-host',title='Calibracao',size=[720,1280],duration=9,fps=60,beats=[dict(id=k,line='',seconds=3,words=[]) for k in ('a','b','c')],calibration={'profile':selected['profile']});briefjs=b'globalThis.STORY='+canonical(brief).rstrip()+b';\n';(dest/'brief.js').write_bytes(briefjs)
 r=dict(schema=1,id=ID,motor=MOTOR,operacao='render',estado='state_checked',frames=FRAMES,fps=FPS,params=x['data'],origin_sha256=x['data_sha256'],request_sha256=REQUEST_SHA,git_commit=head,proof_only=True,gateway_ready=False,publicacao=False,qa_artistico='PENDENTE',audio='mudo',master=False,render_executado=False,source_pin=PIN,historical_commit=HISTORICAL,historical_run=RUN,historical_artifact=ARTIFACT,source_hashes=SRC_HASHES,cases=cases,selected=selected,story_sha256=sha(story),index_sha256=sha(regular((dest/'index.html').absolute())),runtime_brief_sha256=sha(briefjs),warmup_sha256=sha(src['warmup.js']))
 (out/'receipt.json').write_bytes(canonical(r));return r
def roi_gate(rows):
 require(type(rows) is list and len(rows)==3)
 for q in rows:require(type(q.get('pairs')) is int and q['pairs']==45 and type(q.get('median')) in (int,float) and math.isfinite(q['median']) and q['median']>=.25 and type(q.get('near_fraction')) in (int,float) and math.isfinite(q['near_fraction']) and 0<=q['near_fraction']<=.70)
def native_evidence(r):
 require(type(r.get('frames')) is int and r['frames']==FRAMES and type(r.get('fps')) is int and r['fps']==FPS and r.get('operacao')=='render' and r.get('qa_artistico')=='PENDENTE')
 require(r['id']==ID and r['motor']==MOTOR and r['estado']=='checked' and r['source_pin']==PIN and r['proof_only'] is True and r['gateway_ready'] is False and r['publicacao'] is False and r['master'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['historical_commit']==HISTORICAL and r['source_hashes']==SRC_HASHES)
 cases_gate(r['cases']);require(r['selected'] in r['cases'] and r['selected']['profile']=='curso-longo')
 n=r['native'];require(all(type(n[k]) is int and n[k]==v for k,v in [('frames',540),('unique',540),('seek_pass',16),('reverse_png',16),('native_1to1_rgba_seek_exact',16),('scaled_roi_rgba_seek_exact',16),('warmup_frames',16)]));physical_gate(n['physical']);roi_gate(n['host_roi_motion']);require(n['state_sha256']==r['selected']['state_sha256'])
 for k in ('source_frame_list_sha256','host_roi_frame_list_sha256','physical_samples_sha256'):require(type(n[k]) is str and re.fullmatch('[a-f0-9]{64}',n[k]))
 for k in ('source_hashes','origin_sha256','request_sha256','git_commit','story_sha256','index_sha256','runtime_brief_sha256','warmup_sha256'):require(n[k]==r[k])
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--kit',required=True,type=Path);ap.add_argument('--out',required=True,type=Path);a=ap.parse_args();prepare(a.kit,a.out)
if __name__=='__main__':main()
