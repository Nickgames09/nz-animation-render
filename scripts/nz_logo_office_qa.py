"""Runner-only Logo bridge QA, using the already proven 540-frame Canvas path."""
import argparse,hashlib,json,math,os,re,shutil
from fractions import Fraction
from pathlib import Path
import nz_logo_reveal_fixture as logo
import nz_geo_unified as uni
ROOT=Path(__file__).resolve().parents[1]
STAGE=ROOT/logo.STAGE
PIN=ROOT/'engines/reel/logo-reveal-gateway/pinned'
OUT=ROOT/'gateway-out'
EXPECTED=[0,66,114,147,204,270,315,390,480,539]
HEX=re.compile(r'[0-9a-f]{32}\Z')
def require(ok,msg='Logo office QA rejected'):
    if not ok:raise ValueError(msg)
def raw(p):
    require(p.is_file() and not p.is_symlink() and p.resolve()==p.absolute(),'Not a regular QA file')
    return p.read_bytes()
def read(p):return json.loads(raw(p))
def sha(p):return hashlib.sha256(raw(p)).hexdigest()
def finite(v):return type(v) in (int,float) and math.isfinite(v)
def browser_evidence(r,q,p,c):
    require(type(q)is list and [v['f'] for v in q]==EXPECTED)
    for v in q:
        require(type(v['f'])is int and v['same'] is True and v['stateEqual'] is True)
        a=v['luma'];require(all(finite(a[k]) for k in ('mean','min','max','bright')))
        require(20<=a['mean']<=255 and 0<=a['min']<=a['max']<=255 and a['max']-a['min']>=60 and .15<=a['bright']<=1)
    lag=p['lag'];require(type(lag)is list and len(lag)==34)
    require(all(finite(v['t']) and v['t']==(i+2)*.25 and finite(v['m']) and v['m']>=5 for i,v in enumerate(lag)))
    require(finite(p['min']) and p['min']==min(v['m'] for v in lag))
    windows=[[v for v in lag if a<=v['t']<=b] for a,b in ((0,.85),(6.883,7.483),(8.383,9.))]
    require(all(windows) and p['windows']==windows)
    require(c['mode']=='check-only' and type(c['samples'])is int and c['samples']==10 and c['seek_exact'] is True and c['render_executado'] is False)
    require(c['physical_samples']==34 and type(c['physical_samples'])is int and c['physics_min']==p['min'])
    for key,field in (('source_sha256','sha256_fonte_adaptada'),('brief_sha256','sha256_brief_canonica'),('renderer_sha256','sha256_renderer_adaptado')):
        require(c[key]==r[field] and type(c[key])is str and logo.SHA.fullmatch(c[key]) is not None)
    return {'samples':10,'seek_pass':10,'physical_samples':34,'physics_min':p['min'],
            'source_sha256':c['source_sha256'],'brief_sha256':c['brief_sha256'],'renderer_sha256':c['renderer_sha256'],
            'origin_sha256':r['sha256_peca_canonica'],'raw_evidence_sha256':logo.digest(logo.canonical({'qa':q,'physics':p,'check':c}))}
def write_receipt(r): (OUT/'receipt.json').write_bytes(logo.canonical(r))
def bound_files(r):
    require(STAGE.is_dir() and not STAGE.is_symlink())
    env=logo.decode(raw(STAGE/'envelope.json'))
    expected,files=logo.derive(env,PIN)
    for k,v in expected.items():
        if k not in ('estado','qa_tecnico','render_executado'):
            require(r.get(k)==v,f'Unbound Logo field {k}')
    for n,b in files.items():require(raw(STAGE/n)==b,'Logo staged file changed')
    require(type(r.get('git_commit')) is str and re.fullmatch(r'[0-9a-f]{40}',r['git_commit']) is not None)
    require(r['git_commit']==os.environ.get('GITHUB_SHA'))
    require(logo.digest(logo.canonical(read(OUT/'edicao/peca.json')))==r['sha256_peca_canonica'])
    return env
def stage_check(r):
    bound_files(r)
    local=logo.check_local(STAGE,r,PIN)
    r.update(estado='state_checked_local',kit_lock=local['kit_lock'],kit_checkout=False,
             check_nativo_estados=local['check_nativo_estados'],check_nativo=False)
    write_receipt(r)
def browser_check(r):
    require(r['estado']=='state_checked_local' and r.get('kit_checkout') is False)
    bound_files(r);d=STAGE/'out'
    b=browser_evidence(r,read(d/'qa.json'),read(d/'qa-physical.json'),read(d/'check-only.json'))
    require(not (d/'frames').exists() and not list(d.glob('*.mp4')))
    r.update(estado='state_checked',kit_checkout=True,check_nativo_browser=b)
    r=uni.browser_checked(r);write_receipt(r)
    for n in ('qa.json','qa-physical.json','check-only.json'):
        shutil.copyfile(d/n,OUT/('logo-check-'+n))
def decoded(p):
    log=raw(p).decode('utf-8');tb=re.findall(r'^#tb 0: ([1-9]\d{0,9}/[1-9]\d{0,9})\s*$',log,re.M)
    require(len(tb)==1 and len(re.findall(r'^#dimensions 0: 720x1280\s*$',log,re.M))==1,'Decoded dimensions/timebase')
    unit=Fraction(tb[0]);hs=[]
    for l in log.splitlines():
        if not l or l.startswith('#'):continue
        a=[v.strip() for v in l.split(',')]
        require(len(a)==6 and HEX.fullmatch(a[-1]) is not None and all(re.fullmatch(r'\d+',v) for v in a[:5]))
        v=list(map(int,a[:5]));i=len(hs)
        require(v[0]==0 and v[1]*unit==v[2]*unit==Fraction(i,60) and v[3]*unit==Fraction(1,60) and v[4]>0,'Decoded grid')
        hs.append(a[-1])
    require(len(hs)==len(set(hs))==540,'Decoded duplicate or missing frame')
    return len(hs)
def finish(r):
    uni.require_render(r);bound_files(r);d=STAGE/'out'
    ev=browser_evidence(r,read(d/'qa.json'),read(d/'qa-physical.json'),read(d/'check-only.json'))
    require(ev['physics_min']>=5)
    n=read(d/'frames.json');frames=d/'frames'
    require(sorted(x.name for x in frames.iterdir())==[f'f{i:04d}.jpg' for i in range(540)])
    hs=[sha(frames/f'f{i:04d}.jpg') for i in range(540)]
    require(n['native']==n['unique']==540 and n['adjacentDuplicates']==0 and hs==n['hashes'] and len(set(hs))==540)
    for log in ('source-quality.log','master-quality.log','quality.log'):
        s=raw(d/log).decode();require(not re.search(r'freeze_(?:start|end|duration):|black_(?:start|end|duration):',s))
    require(decoded(d/'source-decoded.md5')==540)
    for name in ('master','review'):
        meta=read(d/f'{name}-probe.json');require(len(meta['streams'])==1)
        v=meta['streams'][0];require(v['codec_type']=='video' and (v['width'],v['height'],v['r_frame_rate'],v['avg_frame_rate'],int(v['nb_frames']))==(720,1280,'60/1','60/1',540))
        require(v['color_space']==v['color_transfer']==v['color_primaries']=='bt709' and v['color_range']=='tv' and abs(float(meta['format']['duration'])-9)<.002)
        pts=[float(x['best_effort_timestamp_time']) for x in read(d/f'{name}-pts.json')['frames']]
        require(len(pts)==540 and all(math.isfinite(x) and abs(x-i/60)<.000002 for i,x in enumerate(pts)) and all(abs(b-a-1/60)<.000002 for a,b in zip(pts,pts[1:])))
        require(decoded(d/f'{name}-decoded.md5')==540)
    require((d/'review.mp4').stat().st_size<=5242880)
    for n in ('review.mp4','master.mp4','sheet.jpg','frames.json','source-quality.log','master-quality.log','quality.log','source-decoded.md5','master-decoded.md5','review-decoded.md5','master-probe.json','review-probe.json','master-pts.json','review-pts.json'):
        require((d/n).is_file() and not (d/n).is_symlink());shutil.copyfile(d/n,OUT/n)
    r.update(estado='rendered',qa_tecnico='PASS',qa_artistico='PENDENTE',publicacao=False,render_executado=True,can_export=False,source_decoded_unique=540,
             master_mp4_sha256=sha(OUT/'master.mp4'),review_mp4_sha256=sha(OUT/'review.mp4'),physics_min=ev['physics_min'])
    write_receipt(r)
    print('Logo office receipt rendered PASS: 540 source/master/review, no alerts, artistic pending.')
def main():
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('operation',choices=('state','browser','finish'));x=a.parse_args()
    require(os.environ.get('GITHUB_ACTIONS')=='true' and os.environ.get('RUNNER_ENVIRONMENT')=='github-hosted' and os.environ.get('RUNNER_OS')=='Linux' and os.environ.get('GITHUB_REPOSITORY')=='Nickgames09/nz-animation-render','Runner only')
    r=read(OUT/'receipt.json')
    {'state':stage_check,'browser':browser_check,'finish':finish}[x.operation](r)
if __name__=='__main__':main()
