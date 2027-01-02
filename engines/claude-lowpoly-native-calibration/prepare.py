"""Standalone native Claude Animation Skills low-poly 30fps proof, no existing office route."""
import argparse,hashlib,json,math,os
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN='e225238a715e5533c0c8f1579eb159a2b849760a';MOTOR='low-poly';PROOF='d6f576051b50bba7ab532eb782020e1ce24d4b60';RUN=52977174418
KEYS=[0,9,57,96,141,168,225,239];PROFILES=('bloco','prisma');N=240;FPS=30;DURATION=8
HASHES={'LICENSE-upstream.txt': '657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7', 'shader-helpers.js': 'afa005d84083336b1a1418c1e817b8bb01ef94955a6aadc4bbf3b0c74a2677a6', 'render-original.mjs': 'e3facbb01977f9bfaa267bca8b851f4a1af8e7250c32555813e248a2ab707c65', 'timeline.mjs': 'ea206b89b0775544b95ba1a16af1f6a836ee4d7841314235213417891890d274', 'candidate.js': 'd1755842743f5e3c98a49b87841acc607a47b0d34511acc9957f80db229dfa4a', 'scene-adapter.mjs': '302bcc07c4fd4ef0c07e20f93715cf406c0d832a4c3ed7c496ce37de13d4afac', 'scene.html': 'c0cf7e252d18cf4346d1d209ed667f753628232b76d4325fa53d444875e2c7fa'}
def require(x,m='closed native low-poly proof rejected'):
 if not x:raise ValueError(m)
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return (json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False)+'\n').encode()
def unique(p):
 r={}
 for k,v in p:require(k not in r,'duplicate key');r[k]=v
 return r
def decode(raw):
 require(type(raw)is bytes and 0<len(raw)<=1024)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:require(False));require(type(x)is dict and set(x)=={'schema','motor','id','tipo','publicacao','peca','origem_sha256'})
 require(type(x['schema'])is int and x['schema']==1 and x['motor']==MOTOR and x['id']=='unit-low-poly-native-20270102' and x['tipo']=='prova' and x['publicacao'] is False)
 p=x['peca'];require(type(p)is dict and set(p)=={'version','profile','fps','duration'} and type(p['version'])is int and p['version']==1 and type(p['profile'])is str and p['profile'] in PROFILES and type(p['fps'])is int and p['fps']==30 and type(p['duration'])is int and p['duration']==8)
 require(x['origem_sha256']==sha(canonical(p)));return x
def originals():
 out={}
 for n,h in HASHES.items():
  p=HERE/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(sha(b)==h,n);out[n]=b
 return out
def once(s,a,b):require(s.count(a)==1,'historical renderer anchor');return s.replace(a,b,1)
def renderer(src):
 s=src.decode();a=s.index(' const qa=[];');b=s.index(' if(errors.length)',a)
 require('for(const t of [0.3,1.9,3.2,4.7,5.6,7.5])' in s[a:b] and "await page.screenshot({path:path.join(folder,'frames'" in s[a:b])
 ext=""" const physical=await page.evaluate(()=>window.nzCheck());fs.writeFileSync(path.join(folder,'physical.json'),JSON.stringify(physical,null,2));
 const keys=[0,9,57,96,141,168,225,239],qa=[],hashes=[],roi=[];
 async function cap(f,inspect){await seek(f/FPS);const result=await page.evaluate(({f,inspect})=>{const s=window.nzState(),expected=window.expectedState(f);if(JSON.stringify(s)!==JSON.stringify(expected))throw Error('actual rendered pose mismatch '+f);return {state:s,roi:window.nzRead(f,inspect)};},{f,inspect});const bytes=await page.screenshot(inspect?{type:'png'}:{type:'jpeg',quality:94});return {...result,bytes,digest:hash(bytes)};}
 for(const f of keys){const a=await cap(f,true);await seek(0);const b=await cap(f,true);const row={f,t:f/FPS,same:a.digest===b.digest,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),hash:a.digest,roi:a.roi,state:a.state};qa.push(row);if(!row.same||!row.stateEqual||a.roi.luma.mean<40||a.roi.luma.max-a.roi.luma.min<60||a.roi.luma.bright<.4)throw Error('native seek/luma '+f);}
 if(new Set(qa.map(q=>q.hash)).size!==keys.length)throw Error('key duplicate');
 for(const row of [...qa].reverse()){const a=await cap(row.f,true);if(a.digest!==row.hash||JSON.stringify(a.state)!==JSON.stringify(row.state))throw Error('reverse native screenshot '+row.f);row.reverseExact=true;}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 const begin=Date.now();for(let f=0;f<FRAME_COUNT;f++){const a=await cap(f,false);hashes.push(a.digest);roi.push(a.roi);fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.bytes,{flag:'wx'});if(f%30===0)console.log(f+'/'+FRAME_COUNT);}
 const a=roi.slice(1).map(q=>q.adjacent);if(roi.length!==240||a.some(v=>!Number.isFinite(v)||v<0)||a.slice(14).some((v,j)=>a.slice(j,j+15).reduce((s,b)=>s+b,0)/15<=.04))throw Error('raw native physical ROI motion');
 fs.writeFileSync(path.join(folder,'roi.json'),JSON.stringify(roi,null,2));
 const duplicates=hashes.slice(1).filter((h,i)=>h===hashes[i]).length;
 fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({native:FRAME_COUNT,fps:FPS,duration:8,unique:new Set(hashes).size,adjacentDuplicates:duplicates,seconds:(Date.now()-begin)/1000,hashes},null,2));
 if(duplicates||new Set(hashes).size!==240)throw Error('native JPEG duplicate');
"""
 return (s[:a]+ext+s[b:]).encode()
def physical(q,cfg):
 require(q['config']==cfg and q['frames']==q['reverse']==240 and q['occluded']==0 and q['contacts']==1920 and q['cameraFixed'] is True and q['shader']=='nz-ps1')
 for k in ('maxLinkError','maxSupportError','maxRollError','maxTreadGap','maxGroundError','minCrop','minDepth','minClear','minMotion15','travel','turnTravel','maxTurnError','stroke'):require(type(q[k]) in (int,float) and math.isfinite(q[k]))
 require(all(0<=q[k]<1e-6 for k in ('maxLinkError','maxSupportError','maxRollError','maxGroundError','maxTurnError')) and 0<=q['maxTreadGap']<=.0011 and q['minCrop']>0 and q['minDepth']>0 and q['minClear']>=.04 and q['minMotion15']>8 and q['travel']>3 and q['turnTravel']>8 and q['stroke']>1.6)
def roi(rows):
 require(type(rows)is list and len(rows)==N)
 for f,r in enumerate(rows):
  require(r['f']==f and r['sampleCount']==172032 and r['opaqueMismatch']==0 and r['luma'] is None)
  v=r['adjacent'];require(v is None if f==0 else type(v)in (int,float) and math.isfinite(v) and 0<=v<=255)
 a=[q['adjacent'] for q in rows[1:]];w=[sum(a[i:i+15])/15 for i in range(225)];require(min(w)>.04)
 return dict(samples=N,adjacent_pairs=239,window_samples=225,min_window=min(w),opaque_mismatch=0)
def luma(q):
 require(all(type(q[k])in (int,float) and math.isfinite(q[k]) for k in ('mean','min','max','bright')) and 40<=q['mean']<=255 and 0<=q['min']<=q['max']<=255 and q['max']-q['min']>=60 and .4<=q['bright']<=1)
def build(raw,dest,commit):
 x=decode(raw);src=originals();require(not dest.exists());dest.mkdir()
 s=src['candidate.js'];require(s.count(b'// SHADER_HELPERS_INSERT')==1);s=s.replace(b'// SHADER_HELPERS_INSERT',src['shader-helpers.js'],1)
 scene=src['scene-adapter.mjs'];require(scene.count(b'// CANDIDATE_INSERT')==1);scene=scene.replace(b'// CANDIDATE_INSERT',s,1)
 files={'render.mjs':renderer(src['render-original.mjs']),'timeline.mjs':src['timeline.mjs'],'scene.mjs':scene,'scene.html':src['scene.html'],'config.mjs':b'export default '+canonical(x['peca']).rstrip()+b';\n','request.json':raw}
 for n,b in files.items():(dest/n).write_bytes(b)
 r=dict(id=x['id'],motor=MOTOR,config=x['peca'],request_sha256=sha(raw),origem_sha256=x['origem_sha256'],git_commit=commit,frames=N,fps=FPS,duration=8,layout=[1080,1920],native_raster=[360,640],historical_run=RUN,historical_proof=PROOF,source_pin=PIN,renderer_original_sha256=sha(src['render-original.mjs']),stage_hashes={n:sha(v) for n,v in files.items()},estado='prepared',render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',publicacao=False,audio='mudo',master=False,proof_only=True,gateway_ready=False)
 (dest/'receipt.json').write_bytes(canonical(r));return r
def verify_source(d):
 r=json.loads((d/'receipt.json').read_bytes());require(r['estado']=='prepared' and r['motor']==MOTOR and r['publicacao'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['proof_only'] is True and r['gateway_ready'] is False and r['frames']==240 and r['fps']==30 and r['layout']==[1080,1920] and r['native_raster']==[360,640])
 x=decode((d/'request.json').read_bytes());require(r['id']==x['id'] and r['config']==x['peca'] and r['request_sha256']==sha((d/'request.json').read_bytes()) and r['origem_sha256']==x['origem_sha256'])
 require(set(r['stage_hashes'])=={'render.mjs','timeline.mjs','scene.mjs','scene.html','config.mjs','request.json'} and r['renderer_original_sha256']==HASHES['render-original.mjs'] and (d/'render.mjs').read_bytes()==renderer(originals()['render-original.mjs']))
 for n,h in r['stage_hashes'].items():p=d/n;require(p.is_file() and not p.is_symlink() and sha(p.read_bytes())==h)
 o=d/'out';f=json.loads((o/'frames.json').read_bytes());q=json.loads((o/'determinism.json').read_bytes());a=json.loads((o/'physical.json').read_bytes());rb=(o/'roi.json').read_bytes();report=roi(json.loads(rb))
 require(a['revision']=='169' and a['nativeRaster']==[360,640] and a['output']==[1080,1920] and len(a['cases'])==3)
 for i,p in enumerate(PROFILES):physical(a['cases'][i],dict(version=1,profile=p,fps=30,duration=8))
 physical(a['cases'][2],r['config']);require(len(q)==8 and [z['f'] for z in q]==KEYS and len({z['hash'] for z in q})==8)
 for z in q:require(z['same'] is z['stateEqual'] is z['reverseExact'] is True and z['roi']['f']==z['f'] and z['roi']['sampleCount']==172032 and z['roi']['opaqueMismatch']==0);luma(z['roi']['luma'])
 require(f['native']==f['unique']==N and f['adjacentDuplicates']==0 and f['fps']==30 and f['duration']==8 and len(f['hashes'])==len(set(f['hashes']))==N)
 files=sorted((o/'frames').iterdir());require([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(N)] and all(p.is_file() and not p.is_symlink() for p in files));require([sha(p.read_bytes()) for p in files]==f['hashes'])
 return r,dict(proof_only=True,gateway_ready=False,source_frame_list_sha256=sha('\n'.join(f['hashes']).encode()),source_roi_sha256=sha(rb),source_roi=report,native_geometry=a['cases'][2],native_seeks=8,actual_state_checks=N,native_raster=[360,640])
def runner_guard():
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.environ.get('GITHUB_REF')=='refs/heads/test/dot-low-poly-native-20270102' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--request',type=Path,required=True);p.add_argument('--dest',type=Path,required=True);a=p.parse_args();runner_guard();build(a.request.read_bytes(),a.dest,os.environ['GITHUB_SHA'])
