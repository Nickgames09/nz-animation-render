"""Standalone distinct native animation-skills PS2 Stage; no Reel Y2K or shared office changes."""
import argparse,hashlib,json,math,os
from pathlib import Path
HERE=Path(__file__).resolve().parent
PIN='e225238a715e5533c0c8f1579eb159a2b849760a';MOTOR='ps2';PROOF='4776891434dea570e9e0362c8f4ce727ba60307b';RUN=52986319431
TIMES=[0,.6,2.6,3.35,5.6,9.4,11.75,359/30];KEYS=[0,18,78,101,168,282,353,359];PROFILES=('blocos','prismas');N=360;FPS=30;DURATION=12
HASHES={'LICENSE-upstream.txt': '657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7', 'stage-generic.js': '83b573771365b10034063c18dc44058c0f27de260a73ea714ff21be2a8584b0d', 'render-original.mjs': '0beb69ee8b49ef8836807cbef365b501327f14ab6ee834b7d91394ca6577fd54', 'timeline.mjs': 'a71990506d82f17b3b4dfb9e1a032e5a23056b3f86af0f157935498d54bda90c', 'candidate.js': '8751f382e03e3aefd2508f2ad733185c20584d38165f9d60d218c571ec9a4f97', 'scene-adapter.mjs': '7f094965ae2487efc1ccacaa5479074c4565be05c865cd2f2e46e715e9971581', 'scene.html': '7c08c718bb6d2b011985671afa0b7e9d619027474194f3287c756ff28a13cc10'}
def require(x,m='closed native PS2 Stage proof rejected'):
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
 require(type(x['schema'])is int and x['schema']==1 and x['motor']==MOTOR and x['id']=='unit-ps2-stage-native-20270102' and x['tipo']=='prova' and x['publicacao'] is False)
 p=x['peca'];require(type(p)is dict and set(p)=={'version','profile','fps','duration'} and type(p['version'])is int and p['version']==1 and type(p['profile'])is str and p['profile'] in PROFILES and type(p['fps'])is int and p['fps']==30 and type(p['duration'])is int and p['duration']==12)
 require(x['origem_sha256']==sha(canonical(p)));return x
def originals():
 out={}
 for n,h in HASHES.items():
  p=HERE/n;require(p.is_file() and not p.is_symlink());b=p.read_bytes();require(sha(b)==h,n);out[n]=b
 return out
def renderer(src):
 s=src.decode();a=s.index(' for(const t of [.6,2.6,3.35,5.6,9.4,11.75])');b=s.index(' if(errors.length)',a)
 require("await page.screenshot({path:path.join(folder,'frames'" in s[a:b] and 'Math.abs(p[0])>.94||Math.abs(p[1])>.91' in s[a:b])
 ext=""" const physical=await page.evaluate(()=>window.nzCheck());fs.writeFileSync(path.join(folder,'physical.json'),JSON.stringify(physical,null,2));
 const times=[0,.6,2.6,3.35,5.6,9.4,11.75,359/30],hashes=[],roi=[];
 async function cap(t,f,inspect){const m=await seek(t);const q=await page.evaluate(({t,f,inspect})=>{const expected=window.expectedState(t);return {state:expected,roi:window.nzRead(f,inspect)};},{t,f,inspect});if(JSON.stringify(m.state)!==JSON.stringify(q.state)||!m.frame.flat().every(Number.isFinite)||m.frame.some(p=>Math.abs(p[0])>=.94||Math.abs(p[1])>=.91))throw Error('actual state/framing '+t);const bytes=await page.screenshot(inspect?{type:'png'}:{type:'jpeg',quality:93});return {bytes,digest:hash(bytes),state:m.state,roi:q.roi};}
 for(const t of times){const a=await cap(t,Math.round(t*FPS),true);await seek(0);const b=await cap(t,Math.round(t*FPS),true);const row={t,same:a.digest===b.digest,stateEqual:JSON.stringify(a.state)===JSON.stringify(b.state),hash:a.digest,roi:a.roi,state:a.state};qa.push(row);if(!row.same||!row.stateEqual||row.roi.luma.mean<40||row.roi.luma.max-row.roi.luma.min<60||row.roi.luma.bright<.4)throw Error('native seek/luma '+t);}
 if(new Set(qa.map(q=>q.hash)).size!==times.length)throw Error('key duplicate');
 for(const row of [...qa].reverse()){const a=await cap(row.t,Math.round(row.t*FPS),true);if(a.digest!==row.hash||JSON.stringify(a.state)!==JSON.stringify(row.state))throw Error('native reverse seek '+row.t);row.reverseExact=true;}
 fs.writeFileSync(path.join(folder,'determinism.json'),JSON.stringify(qa,null,2));
 const begin=Date.now();for(let f=0;f<FRAME_COUNT;f++){const a=await cap(f/FPS,f,false);hashes.push(a.digest);roi.push(a.roi);fs.writeFileSync(path.join(folder,'frames','f'+String(f).padStart(4,'0')+'.jpg'),a.bytes,{flag:'wx'});if(f%30===0)console.log(f+'/'+FRAME_COUNT);}
 fs.writeFileSync(path.join(folder,'roi.json'),JSON.stringify(roi,null,2));const a=roi.slice(2).map(q=>q.sameParity);if(roi.length!==360||a.some(v=>!Number.isFinite(v)||v<0)||a.slice(14).some((v,j)=>a.slice(j,j+15).reduce((s,b)=>s+b,0)/15<=.04))throw Error('current Stage A pre-post same parity physical motion');
 const duplicates=hashes.slice(1).filter((h,i)=>h===hashes[i]).length;fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify({native:FRAME_COUNT,fps:FPS,duration:12,unique:new Set(hashes).size,adjacentDuplicates:duplicates,seconds:(Date.now()-begin)/1000,hashes},null,2));if(duplicates||new Set(hashes).size!==360)throw Error('native JPEG duplicate');
"""
 return (s[:a]+ext+s[b:]).encode()
def physical(q,cfg):
 require(q['config']==cfg and q['frames']==q['reverse']==360 and q['occluded']==0 and q['contactRays']==720 and q['cameraFixed'] is True)
 for k in ('maxContactError','maxFixtureError','maxPulleyError','maxGroundError','maxRollError','minAxleOverlap','minCrop','minMotion15','minFloorClear','travel'):require(type(q[k])in(int,float) and math.isfinite(q[k]))
 require(0<=q['maxContactError']<.003 and 0<=q['maxPulleyError']<.004 and all(0<=q[k]<1e-6 for k in ('maxFixtureError','maxGroundError','maxRollError')) and q['minAxleOverlap']>.04 and q['minCrop']>0 and q['minMotion15']>8 and q['minFloorClear']>.06 and q['travel']>9)
def roi(rows):
 require(type(rows)is list and len(rows)==N)
 for f,r in enumerate(rows):
  require(r['f']==f and r['sampleCount']==243040 and r['opaqueMismatch']==0 and r['luma'] is None and r['source']=='pre-post Stage A')
  v=r['sameParity'];require(v is None if f<2 else type(v)in(int,float) and math.isfinite(v) and 0<=v<=255)
 a=[q['sameParity'] for q in rows[2:]];w=[sum(a[i:i+15])/15 for i in range(344)];require(min(w)>.04)
 return dict(samples=N,same_parity_pairs=358,window_samples=344,min_window=min(w),opaque_mismatch=0,source='pre-post Stage A')
def luma(q):
 require(all(type(q[k])in(int,float) and math.isfinite(q[k]) for k in ('mean','min','max','bright')) and 40<=q['mean']<=255 and 0<=q['min']<=q['max']<=255 and q['max']-q['min']>=60 and .4<=q['bright']<=1)
def build(raw,dest,commit):
 x=decode(raw);src=originals();require(not dest.exists());dest.mkdir()
 scene=src['scene-adapter.mjs'];require(scene.count(b'// STAGE_GENERIC_INSERT')==scene.count(b'// CANDIDATE_INSERT')==1);scene=scene.replace(b'// STAGE_GENERIC_INSERT',src['stage-generic.js'],1).replace(b'// CANDIDATE_INSERT',src['candidate.js'],1)
 files={'render.mjs':renderer(src['render-original.mjs']),'timeline.mjs':src['timeline.mjs'],'scene.mjs':scene,'scene.html':src['scene.html'],'config.mjs':b'export default '+canonical(x['peca']).rstrip()+b';\n','request.json':raw}
 for n,b in files.items():(dest/n).write_bytes(b)
 r=dict(id=x['id'],motor=MOTOR,config=x['peca'],request_sha256=sha(raw),origem_sha256=x['origem_sha256'],git_commit=commit,frames=N,fps=FPS,duration=12,layout=[720,1280],native_raster=[432,768],canvas=[1080,1920],historical_run=RUN,historical_proof=PROOF,source_pin=PIN,renderer_original_sha256=sha(src['render-original.mjs']),stage_hashes={n:sha(v) for n,v in files.items()},estado='prepared',render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',publicacao=False,audio='mudo',master=False,proof_only=True,gateway_ready=False)
 (dest/'receipt.json').write_bytes(canonical(r));return r
def verify_source(d):
 r=json.loads((d/'receipt.json').read_bytes());require(r['estado']=='prepared' and r['motor']==MOTOR and r['publicacao'] is False and r['render_executado'] is False and r['audio']=='mudo' and r['proof_only'] is True and r['gateway_ready'] is False and r['frames']==360 and r['fps']==30 and r['layout']==[720,1280] and r['native_raster']==[432,768] and r['canvas']==[1080,1920])
 x=decode((d/'request.json').read_bytes());require(r['id']==x['id'] and r['config']==x['peca'] and r['request_sha256']==sha((d/'request.json').read_bytes()) and r['origem_sha256']==x['origem_sha256'])
 require(set(r['stage_hashes'])=={'render.mjs','timeline.mjs','scene.mjs','scene.html','config.mjs','request.json'} and r['renderer_original_sha256']==HASHES['render-original.mjs'] and (d/'render.mjs').read_bytes()==renderer(originals()['render-original.mjs']))
 for n,h in r['stage_hashes'].items():p=d/n;require(p.is_file() and not p.is_symlink() and sha(p.read_bytes())==h)
 o=d/'out';f=json.loads((o/'frames.json').read_bytes());q=json.loads((o/'determinism.json').read_bytes());a=json.loads((o/'physical.json').read_bytes());rb=(o/'roi.json').read_bytes();report=roi(json.loads(rb))
 require(a['revision']=='169' and a['nativeRaster']==[432,768] and a['canvas']==[1080,1920] and a['output']==[720,1280] and len(a['cases'])==3)
 for i,p in enumerate(PROFILES):physical(a['cases'][i],dict(version=1,profile=p,fps=30,duration=12))
 physical(a['cases'][2],r['config']);require(len(q)==8 and [z['t'] for z in q]==TIMES and len({z['hash'] for z in q})==8)
 for z in q:require(z['same'] is z['stateEqual'] is z['reverseExact'] is True and z['roi']['sampleCount']==243040 and z['roi']['opaqueMismatch']==0 and z['roi']['source']=='pre-post Stage A');luma(z['roi']['luma'])
 require(f['native']==f['unique']==N and f['adjacentDuplicates']==0 and f['fps']==30 and f['duration']==12 and len(f['hashes'])==len(set(f['hashes']))==N)
 files=sorted((o/'frames').iterdir());require([p.name for p in files]==[f'f{i:04d}.jpg' for i in range(N)] and all(p.is_file() and not p.is_symlink() for p in files));require([sha(p.read_bytes()) for p in files]==f['hashes'])
 return r,dict(proof_only=True,gateway_ready=False,source_frame_list_sha256=sha('\n'.join(f['hashes']).encode()),source_roi_sha256=sha(rb),source_roi=report,native_geometry=a['cases'][2],native_seeks=8,actual_state_checks=N,native_raster=[432,768])
def runner_guard():
 require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render' and os.environ.get('GITHUB_REF')=='refs/heads/test/dot-ps2-stage-native-20270102' and os.environ.get('GITHUB_RUN_ATTEMPT')=='1')
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--request',type=Path,required=True);p.add_argument('--dest',type=Path,required=True);a=p.parse_args();runner_guard();build(a.request.read_bytes(),a.dest,os.environ['GITHUB_SHA'])
