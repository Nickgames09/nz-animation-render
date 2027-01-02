"""Standalone exact native Reel Cartoon 3D proof, no shared office route or production data."""
import argparse,hashlib,json,math,os,subprocess
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN='abb8f8b0849714fe220bf7a8c49b4e00b6e96079';KIT='c67da262b5484a2885c2f9abede164ac6f058aba6c356180a741438892d64f71'
MOTOR='reel-skills-cartoon-3d';PROOF='90c23423b2a55ca21ab569724df4b64c05f341c0';RUN=52994962472
KEYS=[0,66,179,222,246,280,349,426,480,539];PROFILES=('bloco','cilindro')
HASHES={'LICENSE': 'a7764df1f7d4e22ce497624051b3ab9f9b6defc166291052d10b3d41cfee4c79', 'r3-helpers.js': 'fc4cbe7a63f28c308a805ea1eec557c601e279bb1459e57350dc1714e55a86c6', 'toon-helpers.js': 'f29808e1d7f4c676b5c2f38dba2b6c6d96f3011c103c92b72d9b381c8a5e065a', 'render-original.mjs': '162ed899d321e7a6efcdb08ccfdd6f35e21a65290581f6cfd37bee1c14b5e360', 'candidate.js': '8a763f6c8762a82b3c33eb5a6519b0a065e00523f8abb102ff031af957e8737a', 'scene-adapter.js': '51a5f88a466a6eae744a4329b76699937005d9592587122d13ff93800e09bd7b'}
def require(x,m='closed native proof rejected'):
 if not x:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n').encode()
def unique(p):
 r={}
 for k,v in p:require(k not in r,'duplicate key');r[k]=v
 return r
def decode(raw):
 require(type(raw)is bytes and 0<len(raw)<=1024)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False))
 require(type(x)is dict and set(x)=={'schema','motor','id','tipo','publicacao','peca','origem_sha256'})
 require(type(x['schema'])is int and x['schema']==1 and x['motor']==MOTOR and x['id']=='unit-reel-cartoon3d-native-20270102' and x['tipo']=='prova' and x['publicacao'] is False)
 p=x['peca'];require(type(p)is dict and set(p)=={'version','profile','fps','duration'} and type(p['version'])is int and p['version']==1 and type(p['profile'])is str and p['profile'] in PROFILES and type(p['fps'])is int and p['fps']==60 and type(p['duration'])is int and p['duration']==9)
 require(x['origem_sha256']==sha(canonical(p)));return x
def originals():
 out={}
 for n,h in HASHES.items():
  p=HERE/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(sha(b)==h,n);out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'original renderer anchor');return s.replace(a,b,1)
def renderer(src):
 s=src.decode()
 s=once(s," async function capture(", """ const physical=await page.evaluate(()=>{if(THREE.REVISION!=='169'||SHOWCASE.cues.length!==0)throw Error('native pin or silence');const cases=[{version:1,profile:'bloco',fps:60,duration:9},{version:1,profile:'cilindro',fps:60,duration:9}].map(q=>{const p=NZ_ARM.compile(q);return NZ_ARM.check(p,NZ_ARM.build(p,false));});cases.push(NZ_ARM_REAL.check());return {revision:THREE.REVISION,cases};});
 fs.writeFileSync(path.join(out,'physical.json'),JSON.stringify(physical,null,2));
 async function capture(""")
 s=once(s,"const c=document.getElementById('c'),s=window.nzState();let qa=null;","const c=document.getElementById('c'),s=window.nzState(),expected=NZ_ARM.state(NZ_ARM.compile(NZ_REQUEST),Math.round(t*60));if(JSON.stringify(s)!==JSON.stringify(expected)||SHOWCASE.cues.length!==0)throw Error('actual pose/silence');let qa=null;")
 s=once(s,"luma:a.qa};qa.push(row);","luma:a.qa,hash:a.hash,pixelROI:a.roi};qa.push(row);")
 s=once(s,"return {data:c.toDataURL('image/jpeg',quality),state:s,qa};","""const iw=664,ih=904,rg=c.getContext('2d').getImageData(28,180,iw,ih).data,v=new Uint8Array(iw*ih/4);let n=0,opaqueMismatch=0;
    for(let y=0;y<ih;y+=2)for(let x=0;x<iw;x+=2){const i=(y*iw+x)*4;if(rg[i+3]!==255)opaqueMismatch++;v[n++]=Math.round(.299*rg[i]+.587*rg[i+1]+.114*rg[i+2]);}if(opaqueMismatch)throw Error('nonopaque stage');
    const fi=Math.round(t*60);let adjacent=null;if(!inspect){if(fi===0)window.__NZ_ROI={next:0,prev:null};const q=window.__NZ_ROI;if(!q||q.next!==fi)throw Error('ROI order');if(q.prev){let d=0;for(let i=0;i<n;i++)d+=Math.abs(q.prev[i]-v[i]);adjacent=d/n;}q.prev=v;q.next++;}
    return {data:c.toDataURL('image/jpeg',quality),state:s,qa,roi:{f:fi,opaqueMismatch,sampleCount:n,adjacent}};""")
 s=once(s,"return {b,hash:hash(b),state:result.state,qa:result.qa};","return {b,hash:hash(b),state:result.state,qa:result.qa,roi:result.roi};")
 s=once(s,"const hashes=[],begin=Date.now();","const hashes=[],roiRows=[],begin=Date.now();")
 s=once(s,"hashes.push(a.hash);","hashes.push(a.hash);roiRows.push(a.roi);")
 s=once(s,"if(errors.length)throw Error(errors.join('\\n'));","""if(new Set(qa.map(row=>row.hash)).size!==10)throw Error('duplicate key poses');for(const row of [...qa].reverse()){const q=await capture(row.f,.94,true);if(row.hash!==q.hash||JSON.stringify(row.state)!==JSON.stringify(q.state))throw Error('exact reverse seek '+row.f);row.reverseExact=true;}
 fs.writeFileSync(path.join(out,'qa.json'),JSON.stringify(qa,null,2));fs.writeFileSync(path.join(out,'roi.json'),JSON.stringify(roiRows,null,2));const adj=roiRows.slice(1).map(r=>r.adjacent);
 if(roiRows.length!==540||adj.some(v=>!Number.isFinite(v)||v<0)||adj.slice(29).some((v,j)=>adj.slice(j,j+30).reduce((a,b)=>a+b,0)/30<=.04))throw Error('physical ROI 30-adjacent motion');if(errors.length)throw Error(errors.join('\\n'));""")
 return s.encode()
def physical(q,cfg):
 require(q['config']==cfg and q['frames']==q['reverse']==540 and q['occluded']==0 and q['gripFrames']==337 and q['supportFrames']==203 and q['celBands']==4 and type(q['outline'])is bool)
 for k in ('maxLinkError','maxGripError','maxSupportError','maxGroundError','minCrop','minDepth','minGripOverlap','minStageMotion'):require(type(q[k])in (int,float) and math.isfinite(q[k]))
 require(all(0<=q[k]<1e-6 for k in ('maxLinkError','maxGripError','maxSupportError','maxGroundError')) and q['minCrop']>0 and q['minDepth']>0 and q['minGripOverlap']>.17 and q['minStageMotion']>1)
 require(q['cameraFixed'] is True and type(q['maxPostSupportDrift']) in (int,float) and math.isfinite(q['maxPostSupportDrift']) and 0<=q['maxPostSupportDrift']<=1e-6)
 r=q['releaseProjection'];require(type(r)is dict and set(r)=={'from','to','centers','meanVertices'} and r['from']==338 and r['to']==368)
 for field in ('centers','meanVertices'):
  z=r[field];require(type(z)is dict and set(z)=={'j1','j2','beam','jawL','jawR','link1','link2','piece'})
  require(all(type(v)in (int,float) and math.isfinite(v) and v>=0 for v in z.values()))
 a,b=r['centers'],r['meanVertices'];require(a['j2']>=55 and a['beam']>=55 and a['link2']>=25 and min(a['jawL'],a['jawR'])>=55 and b['link2']>=25 and b['beam']>=55 and a['piece']<=1e-6,'measured release projection')

def roi(rows):
 require(type(rows)is list and len(rows)==540)
 for f,r in enumerate(rows):
  require(r['f']==f and r['sampleCount']==150064 and r['opaqueMismatch']==0)
  v=r['adjacent'];require(v is None if f==0 else type(v)in (int,float) and math.isfinite(v) and 0<=v<=255)
 a=[q['adjacent'] for q in rows[1:]];w=[sum(a[i:i+30])/30 for i in range(510)];require(min(w)>.04)
 return dict(samples=540,adjacent_pairs=539,windows=510,min_window=min(w),opaque_mismatch=0)
def build(raw,kit,dest,commit):
 x=decode(raw);src=originals();require(sha(kit)==KIT,'kit pin')
 require(not dest.exists());dest.mkdir();cfg=x['peca']
 brief={'title':'Calibracao neutra','fps':60,'duration':9,'beats':[dict(t=i,d=3,seconds=3,line='',words=[]) for i in (0,3,6)]}
 prefix=b"import * as THREE from './vendor/three.module.js';globalThis.THREE=THREE;\n"+b'globalThis.NZ_REQUEST='+canonical(cfg).rstrip()+b';\nglobalThis.STORY='+canonical(brief).rstrip()+b';\n'
 s=src['candidate.js'];require(s.count(b'// TOON_HELPERS_INSERT')==1);s=s.replace(b'// TOON_HELPERS_INSERT',src['toon-helpers.js'],1)
 assembled=prefix+b'\n'.join([kit,src['r3-helpers.js'],s,src['scene-adapter.js']])
 idx=b'<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#000}canvas{display:block;width:720px;height:1280px}</style></head><body><canvas id="c"></canvas><script type="module" src="render-scene.mjs"></script></body></html>'
 files={'render.mjs':renderer(src['render-original.mjs']),'render-scene.mjs':assembled,'index.html':idx,'request.json':raw,'config.json':canonical(cfg)}
 for n,v in files.items():(dest/n).write_bytes(v)
 r=dict(id=x['id'],motor=MOTOR,config=cfg,request_sha256=sha(raw),origem_sha256=x['origem_sha256'],git_commit=commit,frames=540,fps=60,layout=[720,1280],historical_run=RUN,historical_proof=PROOF,source_pin=PIN,renderer_original_sha256=sha(src['render-original.mjs']),stage_hashes={n:sha(v) for n,v in files.items()},estado='prepared',render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',publicacao=False,audio='mudo',master=False,proof_only=True,gateway_ready=False)
 (dest/'receipt.json').write_bytes(canonical(r));return r
def verify_source(d):
 r=json.loads((d/'receipt.json').read_bytes());require(r['estado']=='prepared' and r['motor']==MOTOR and r['publicacao'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['proof_only'] is True and r['gateway_ready'] is False)
 x=decode((d/'request.json').read_bytes());require(r['id']==x['id'] and r['config']==x['peca'] and r['request_sha256']==sha((d/'request.json').read_bytes()) and r['origem_sha256']==x['origem_sha256'])
 require(set(r['stage_hashes'])=={'render.mjs','render-scene.mjs','index.html','request.json','config.json'} and r['renderer_original_sha256']==HASHES['render-original.mjs']);require((d/'render.mjs').read_bytes()==renderer(originals()['render-original.mjs']) and (d/'config.json').read_bytes()==canonical(r['config']))
 for n,h in r['stage_hashes'].items():p=d/n;require(p.is_file() and not p.is_symlink() and sha(p.read_bytes())==h)
 o=d/'out';f=json.loads((o/'frames.json').read_bytes());q=json.loads((o/'qa.json').read_bytes());a=json.loads((o/'physical.json').read_bytes());rr=(o/'roi.json').read_bytes();report=roi(json.loads(rr))
 require(a['revision']=='169' and len(a['cases'])==3)
 for i,p in enumerate(PROFILES):physical(a['cases'][i],dict(version=1,profile=p,fps=60,duration=9))
 physical(a['cases'][2],r['config']);require(a['cases'][2]['outline'] is True and all(q['outline'] is False for q in a['cases'][:2]))
 require(len(q)==10 and [k['f'] for k in q]==KEYS and len({k['hash'] for k in q})==10 and all(k['same'] is k['stateEqual'] is k['reverseExact'] is True and k['luma']['mean']>=40 and k['luma']['max']-k['luma']['min']>=60 and k['luma']['bright']>=.4 and k['pixelROI']['opaqueMismatch']==0 and k['pixelROI']['sampleCount']==150064 and k['pixelROI']['f']==k['f'] for k in q))
 require(f['native']==f['unique']==540 and f['adjacentDuplicates']==0 and f['fps']==60 and f['duration']==9 and len(f['hashes'])==len(set(f['hashes']))==540)
 files=sorted((o/'frames').iterdir());require([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(540)] and all(p.is_file() and not p.is_symlink() for p in files));require([sha(p.read_bytes()) for p in files]==f['hashes'])
 return r,dict(proof_only=True,gateway_ready=False,source_frame_list_sha256=sha('\n'.join(f['hashes']).encode()),source_roi_sha256=sha(rr),source_roi=report,native_geometry=a['cases'][2],native_seeks=10,actual_state_checks=540)
def runner_guard():
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.environ.get('GITHUB_REF')=='refs/heads/test/dot-reel-cartoon-3d-native-v3-20270102' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--kit',type=Path,required=True);p.add_argument('--request',type=Path,required=True);p.add_argument('--dest',type=Path,required=True);a=p.parse_args();runner_guard()
 require(subprocess.check_output(['git','-C',str(a.kit),'rev-parse','HEAD'],text=True).strip()==PIN);require(sha((a.kit/'LICENSE').read_bytes())==HASHES['LICENSE'])
 build(a.request.read_bytes(),(a.kit/'kit/story-kit.js').read_bytes(),a.dest,os.environ['GITHUB_SHA'])
