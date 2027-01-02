"""Isolated native animation-skills SVG Graph calibration; no production route."""
import argparse,hashlib,json,math,os,re,subprocess,urllib.request
from pathlib import Path
ENGINE=Path(__file__).resolve().parent;ROOT=ENGINE.parents[1];REL=ENGINE.relative_to(ROOT)
BASE='b2db22558bc6463b3c68cc39b0d05b5fe2c3ffff';PIN='e225238a715e5533c0c8f1579eb159a2b849760a'
TEMPLATE_BLOB='6ddcb3b9e9e353593a7c5b6eda7f9093e0e0218b';TEMPLATE_SHA='f8a1427f6c189113d5eba0f4d28c4cbfc2791958b9981cf905854d9bbd74b599'
GSAP_SHA='28033e449a31ebcc396e5be8b13b63152bf03094288fb5867034321927bce087';GSAP_URL='https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js'
N=300;FPS=60;DURATION=5;BRANCH='test/dot-graph-native-calibration-20270102';ID='unit-graph-native-calibration-20270102';INBOX='geo/gateway/inbox/'+ID+'.json'
WORK=ROOT/'graph-native-work';OUT=ROOT/'graph-native-out';QOUT=ROOT/'graph-proof-out'
LOCK=ROOT/'engines/reel/kinetic-quote-gateway/pinned'
LOCKS={'package.json':'8026d2375799b135e87453f6b4e61564b389f9b9cca1cb5d33ec64cf2fb620c6','package-lock.json':'1fbeb50d499b17b8b5a7c5c38a019353dd379a76135b360a6566224dffbf057f'}
PROFILES={
 'sintetico-a':dict(label='Série sintética A',values=[0,36,88,136,220],labels=['A1','A2','A3','A4','A5'],final=220,prefix='',suffix='',decimals=1,dark=False),
 'sintetico-b':dict(label='Série sintética B',values=[0,64,104,188,240],labels=['B1','B2','B3','B4','B5'],final=240,prefix='',suffix='',decimals=1,dark=False)}
SOURCES=('template-original.html','LICENSE-MIT.txt','prepare.py','render.mjs','qa.py','test_prepare.py')
ALLOWED=tuple(str(REL/p) for p in SOURCES)+('.github/workflows/nz-native-graph-calibration-proof.yml',)
BROAD=('.github/workflows/nz-geo-gateway.yml','.github/workflows/nz-geo-gateway-unified.yml','scripts/nz_bar_race_qa.py','scripts/nz_geo_gateway.py','scripts/nz_geo_unified.py','geo/gateway/envelope.schema.json')
FONTS={
 'inter-500-normal.woff2':(24368,'03aaea1ce7dcce7ccef4cf7fc116a904d50aa204'),
 'inter-tight-latin-700-normal.woff2':(22748,'46b043d5fa195faef25a09d707a0891f186b1411'),
 'OFL-inter.txt':(4377,'21f6aff961064c2e429f570995e446bcdd555422'),
 'OFL-intertight.txt':(4391,'fab2cbf5675ed4159dbd20c1515ce9d3363ad467')}
def need(ok,msg='Isolated native graph rejected'):
 if not ok:raise ValueError(msg)
def canonical(x):return (json.dumps(x,ensure_ascii=False,sort_keys=True,separators=(',',':'),allow_nan=False)+'\n').encode()
def sha(b):return hashlib.sha256(b).hexdigest()
def blob(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
APPROVED=dict(schema=1,id=ID,motor='graph',modo='prova',destino='github-public-review',operacao='render',profile='sintetico-a',fps=60,duration=5,origem_sha256=sha(canonical(PROFILES['sintetico-a'])))
def unique(p):
 d={}
 for k,v in p:need(k not in d,'duplicate key');d[k]=v
 return d
def decode(raw):
 need(type(raw)is bytes and 0<len(raw)<=4096)
 x=json.loads(raw,object_pairs_hook=unique,parse_constant=lambda _:need(False));need(canonical(x)==canonical(APPROVED),'exact neutral request only');return x
def template():
 f=ENGINE/'template-original.html';need(f.is_file() and not f.is_symlink());b=f.read_bytes();need(len(b)==6287 and sha(b)==TEMPLATE_SHA and blob(b)==TEMPLATE_BLOB,'exact MIT template');return b
def once(s,a,b):need(s.count(a)==1,'source anchor mismatch');return s.replace(a,b,1)
def geometry(profile):
 need(type(profile)is str and profile in PROFILES);v=PROFILES[profile]['values'];need(v[0]==0 and all(a<b for a,b in zip(v,v[1:])))
 P=[[120+i*820/(len(v)-1),1330-y*560/v[-1]] for i,y in enumerate(v)]
 controls=[]
 for i in range(len(P)-1):
  p0,p1,p2,p3=P[max(0,i-1)],P[i],P[i+1],P[min(len(P)-1,i+2)]
  c1=[p1[j]+(p2[j]-p0[j])*.5/3 for j in range(2)];c2=[p2[j]-(p3[j]-p1[j])*.5/3 for j in range(2)]
  a,b=sorted([max(p2[1],min(p1[1],c1[1])),max(p2[1],min(p1[1],c2[1]))],reverse=True);c1[1]=a;c2[1]=b
  c1=[round(x,1) for x in c1];c2=[round(x,1) for x in c2]
  need(p1[0]<c1[0]<c2[0]<p2[0] and p1[1]>=c1[1]>=c2[1]>=p2[1],'monotone cubic controls')
  controls.append([c1,c2])
 return dict(points=P,controls=controls,segments=len(controls),monotone_controls=True)
def progress(f):
 need(type(f)is int and 0<=f<N);return f/(N-1)
def compile_html(profile):
 geometry(profile);s=template().decode()
 s=once(s,'__SPEC__',canonical(PROFILES[profile]).decode().strip())
 need(s.count('__DURATION__')==2);s=s.replace('__DURATION__','5.000')
 s=once(s,'data-fps="30"','data-fps="60"')
 old="  d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0]},${p2[1]}`;".replace('\\','')
 fix="  const yy=[c1[1],c2[1]].map(y=>Math.max(Math.min(p1[1],p2[1]),Math.min(Math.max(p1[1],p2[1]),y))).sort((a,b)=>p2[1]>=p1[1]?a-b:b-a); c1[1]=yy[0]; c2[1]=yy[1];\n"+old
 s=once(s,old,fix)
 s=once(s,"const v = st.p <= 0 ? 0 : Math.max(0, (Y0 - pt.y) / (Y0 - Y1) * vmax);","const v = st.p <= 0 ? 0 : Math.min(vmax, Math.max(0, (Y0 - pt.y) / (Y0 - Y1) * vmax));")
 s=once(s,"const tip = document.getElementById('tip'), halo = document.getElementById('halo');","const tip = document.getElementById('tip'), halo = document.getElementById('halo'), drop = document.getElementById('drop');\ntip.setAttribute('opacity',1);")
 s=once(s,"  halo.setAttribute('cx', pt.x); halo.setAttribute('cy', pt.y);","  halo.setAttribute('cx', pt.x); halo.setAttribute('cy', pt.y);\n  drop.setAttribute('x1',pt.x);drop.setAttribute('x2',pt.x);drop.setAttribute('y1',Math.min(Y0,pt.y+22));drop.setAttribute('y2',Y0);drop.setAttribute('opacity',1);")
 a=s.index('// the line draws itself, the count follows the tip');b=s.index('tl.set({}, {}, 5.000);',a)
 s=s[:a]+"""// Complete the actual data path across all exported frame indices, no payoff hold.
const T0 = 0, TD = 299 / 60, TE = T0 + TD;
tl.to(st, { p: 1, duration: TD, ease: 'none', onUpdate: draw }, T0);
"""+s[b:]
 anchor='window.__timelines["main"] = tl;'
 hook="""
// Native paused GSAP seek, actual SVG geometry, no synthetic substitute.
window.nzGraphSeek = function(f) {
 if(!Number.isInteger(f)||f<0||f>=300)throw Error('native frame range');
 tl.totalTime(f/60,false);draw();
 const q=st.p*L,pt=line.getPointAtLength(Math.max(.01,q)),n=id=>Number(tip.getAttribute(id)),dr=id=>Number(drop.getAttribute(id)),nr=num.getBoundingClientRect();
 const v=st.p<=0?0:Math.min(vmax,Math.max(0,(Y0-pt.y)/(Y0-Y1)*vmax));
 return {f,t:tl.totalTime(),paused:tl.paused(),duration:tl.duration(),p:st.p,totalLength:line.getTotalLength(),dash:Number(line.getAttribute('stroke-dashoffset')),point:[pt.x,pt.y],tip:[n('cx'),n('cy')],drop:[dr('x1'),dr('y1'),dr('x2'),dr('y2')],v,shown:num.textContent,numBounds:[nr.left,nr.top,nr.right,nr.bottom],axes:['g0','g1','g2'].map(id=>Number(document.getElementById(id).getAttribute('x2'))),path:line.getAttribute('d'),points:P};
};"""
 s=once(s,anchor,anchor+hook)
 need(s.count('window.nzGraphSeek')==1 and 'getTotalLength()' in s and 'getPointAtLength' in s and 'paused: true' in s and 'const end = P[P.length - 1]' not in s)
 return s.encode()
def source_hashes():
 d={}
 for n in ALLOWED:
  p=ROOT/n;need(p.is_file() and not p.is_symlink(),'source path');d[n]=sha(p.read_bytes())
 template();need(d[str(REL/'LICENSE-MIT.txt')]=='657b29541a91fe86079cfab018559d1c0bf6595ec30a5383f877f034928b21f7','MIT notice')
 for n,h in LOCKS.items():need((LOCK/n).is_file() and not (LOCK/n).is_symlink() and sha((LOCK/n).read_bytes())==h,'exact existing audited runtime lock')
 return d
def git(*a):return subprocess.check_output(['git','-C',str(ROOT),*a],text=True).strip()
def identity():
 e={'GITHUB_ACTIONS':'true','RUNNER_ENVIRONMENT':'github-hosted','RUNNER_OS':'Linux','GITHUB_REPOSITORY':'Nickgames09/nz-animation-render','GITHUB_REF':'refs/heads/'+BRANCH,'GITHUB_JOB':'proof','GITHUB_RUN_ATTEMPT':'1','GITHUB_EVENT_NAME':'push'}
 need(all(os.getenv(k)==v for k,v in e.items()),'official isolated free runner only')
 h=git('rev-parse','HEAD');need(h==os.getenv('GITHUB_SHA'));p=git('rev-list','--parents','-n','1','HEAD').split();need(len(p)==2 and p[1]==os.getenv('PREVIOUS'))
 need(git('rev-parse','HEAD~2')==BASE and git('diff-tree','--no-commit-id','--name-status','-r','HEAD')=='A\t'+INBOX,'single neutral request')
 need(set(git('diff','--name-status','--no-renames',BASE,'HEAD^').splitlines())=={'A\t'+k for k in ALLOWED},'new technical files only')
 for k in BROAD:need(git('rev-parse',BASE+':'+k)==git('rev-parse','HEAD:'+k),'broad controls unchanged')
 f=ROOT/INBOX;need(f.is_file() and not f.is_symlink());raw=f.read_bytes();need(raw==canonical(APPROVED));decode(raw);need(re.fullmatch('[0-9]+',os.getenv('GITHUB_RUN_ID','')))
 return dict(branch=BRANCH,head=h,parent=p[1],run=os.getenv('GITHUB_RUN_ID'),raw_sha256=sha(raw))
def flags(r):need(r['proof_only'] is True and r['gateway_ready'] is False and r['can_export'] is False and r['publicacao'] is False,'proof-only flags')
def receipt(q,source):
 decode(canonical(q));return dict(motor='graph',style='Animation Skills native SVG GSAP',state='source_only',proof_only=True,gateway_ready=False,can_export=False,publicacao=False,render_executado=False,qa_tecnico='PENDENTE',qa_artistico='PENDENTE',audio='mudo',fps=FPS,frames=N,duration=5,request_sha256=sha(canonical(q)),origem_sha256=q['origem_sha256'],profile=q['profile'],source_pin=PIN,source_template_blob=TEMPLATE_BLOB,source_template_sha256=TEMPLATE_SHA,base=BASE,source_hashes=source,gsap_sha256=GSAP_SHA,gsap_runtime_only=True,gsap_license='https://gsap.com/standard-license/',historical_run=52982418145,historical_commit='ae2329e5200e235360b69c3295871899b2aebe13',historical_decoded_unique=220,historical_repeats=80)
def receipt_write(r):flags(r);(QOUT/'receipt.json').write_bytes(canonical(r));need(json.loads((QOUT/'receipt.json').read_bytes())==r)
def read_runtime(url,limit=2000000):
 with urllib.request.urlopen(url,timeout=30) as r:b=r.read(limit+1)
 need(0<len(b)<=limit,'runtime file size');return b
def prepare():
 i=identity();r=receipt(APPROVED,source_hashes());r['identity']=i
 need(json.loads((ENGINE/'node_modules/playwright/package.json').read_text())['version']=='1.49.1','existing Playwright version')
 WORK.mkdir();QOUT.mkdir();(WORK/'fonts').mkdir();(WORK/'vendor').mkdir()
 for n,(size,h) in FONTS.items():
  b=read_runtime('https://raw.githubusercontent.com/artemnovitckii/claude-animation-skills/'+PIN+'/kit/fonts/'+n);need(len(b)==size and blob(b)==h,'pinned OFL font/runtime');(WORK/'fonts'/n).write_bytes(b)
 g=read_runtime(GSAP_URL);need(sha(g)==GSAP_SHA,'exact licensed GSAP runtime');(WORK/'vendor/gsap.min.js').write_bytes(g)
 html=compile_html(APPROVED['profile']);(WORK/'index.html').write_bytes(html)
 r['runtime_hashes']={'index.html':sha(html),'vendor/gsap.min.js':sha(g),**{'fonts/'+n:sha((WORK/'fonts'/n).read_bytes()) for n in FONTS}};receipt_write(r)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('command',choices=['identity','prepare']);a=p.parse_args();print(identity()) if a.command=='identity' else prepare()
