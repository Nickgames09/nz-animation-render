"""Physical ROI and exact source-byte binding, run as source-only tests or on free proof runner."""
import hashlib,json,pathlib,re,math,statistics
N=480
W,H=180,320
def check(ok,gate):
    if not ok: raise ValueError(gate)
def sha(data):return hashlib.sha256(data).hexdigest()
def native_frame_bytes(directory,native):
    paths=[directory/f'f{i:04d}.jpg' for i in range(N)]
    check(set(directory.glob('f*.jpg'))==set(paths),'native_frame_names')
    hashes=native['hashes']
    check(len(hashes)==len(set(hashes))==N and all(re.fullmatch('[a-f0-9]{64}',s) for s in hashes),'native_hash_list')
    for f,expected in zip(paths,hashes):
        check(f.is_file() and not f.is_symlink() and sha(f.read_bytes())==expected,'native_frame_bytes')
    return sha(('\n'.join(hashes)+'\n').encode())
def unique_md5(path):
    hashes=[l.split(',')[-1].strip() for l in path.read_text().splitlines() if l and not l.startswith('#')]
    check(len(hashes)==len(set(hashes))==N and all(re.fullmatch('[a-f0-9]{32}',s) for s in hashes),'converted_or_decoded_unique')
    return sha(('\n'.join(hashes)+'\n').encode())
def read_geometry(native):
    q=native['projected_roi'];check(len(q)==N,'roi_count')
    for b in q:
        check(len(b)==4 and all(type(x) in [float,int] and math.isfinite(x) for x in b),'roi_shape')
        check(14<b[0]<b[2]<706 and 50<b[1]<b[3]<1230 and b[2]-b[0]>100 and b[3]-b[1]>90,'roi_bounds')
    raw=native['projected_roi_canonical'].encode(); check(sha(raw)==native['projected_roi_sha256'] and json.loads(raw)==q,'roi_binding')
    lag=[sum(abs(x-y) for x,y in zip(q[i],q[i-30])) for i in range(30,N)]
    check(min(lag)>2 and abs(min(lag)-native['min_roi_lag'])<1e-8,'physical_roi_lag')
    return q
def physical_layer_gaps(n):
    raw=n['physical_gaps_canonical'].encode();g=n['physical_gaps']
    check(sha(raw)==n['physical_gaps_sha256'] and json.loads(raw)==g and len(g)==N,'layer_gap_binding')
    check(all(len(q)==4 and all(type(v) in [int,float] and math.isfinite(v) and v>=-1e-9 for v in q) for q in g),'layer_no_overlap')
    check(all(abs(v)<1e-8 for v in g[0]) and all(v>.70 for v in g[-1]),'layer_initial_final')
    check(all(all(a>=b-1e-9 for a,b in zip(g[f],g[f-1])) for f in range(1,N)),'layer_monotonic')
    return n['physical_gaps_sha256']
def physical_roi_motion(raw,geometry):
    check(len(raw)==N*W*H,'decoded_scaled_y_bytes')
    # At each half-second compare only moving projected clay boundary: the exclusive
    # regions between its two measured bounds. Texture flicker alone can't satisfy
    # the independently required geometric displacement and edge-region movement.
    # Fixed integer sample centers and exact original bound coordinates.
    scores=[];counts=[]
    for f in range(30,N):
        a,b=geometry[f-30],geometry[f];lo=[min(a[0],b[0]),min(a[1],b[1])];hi=[max(a[2],b[2]),max(a[3],b[3])]
        def inside(q,x,y):return q[0]<=x<=q[2] and q[1]<=y<=q[3]
        t0=(f-30)*W*H;t1=f*W*H;d=0;count=0
        for y in range(max(0,int(lo[1]/4)),min(H,math.ceil(hi[1]/4))):
            for x in range(max(0,int(lo[0]/4)),min(W,math.ceil(hi[0]/4))):
                px,py=4*x+2,4*y+2
                if inside(a,px,py)==inside(b,px,py):continue
                i=y*W+x;d+=abs(raw[t0+i]-raw[t1+i]);count+=1
        check(count>0,'decoded_roi_empty_moving_edge')
        scores.append(d/count);counts.append(count)
    moving=sum(v>0 for v in scores);med=statistics.median(scores);near=sum(v<.25 for v in scores)/len(scores)
    check(moving==450 and med>=.22 and near<=.75,'decoded_roi_motion')
    return {'lag_frames':30,'pairs':450,'moving_pairs':moving,'median_luma_mad':med,'near_static_fraction':near,'min_samples':min(counts),'geometry_sha256':sha(json.dumps(geometry,separators=(',',':')).encode()),'luma_sha256':sha(raw)}
if __name__=='__main__':
    import sys
    p=pathlib.Path(sys.argv[1]);n=json.loads((p/'native.json').read_text());r=json.loads((p/'receipt.json').read_text())
    check(n['receipt']==r and n['unique']==n['physical_samples']==N and n['seeks']==8,'native_receipt')
    frame_list=native_frame_bytes(p/'frames',n);check(frame_list==n['frame_list_sha256'],'native_list_binding')
    geometry=read_geometry(n);gap_hash=physical_layer_gaps(n)
    if sys.argv[2]=='pre':print(json.dumps({'native_frame_list_sha256':frame_list,'projected_roi_sha256':n['projected_roi_sha256'],'physical_gaps_sha256':gap_hash}))
    elif sys.argv[2]=='final':
        converted=unique_md5(p/'converted.md5');q={}
        for name in ['master','review']:
            q[name]=physical_roi_motion((p/(name+'-scaled-y.raw')).read_bytes(),geometry)
            q[name]['decoded_frame_list_sha256']=unique_md5(p/(name+'-decoded.md5'))
        print(json.dumps({'native_frame_list_sha256':frame_list,'converted_frame_list_sha256':converted,'projected_roi_sha256':n['projected_roi_sha256'],'physical_gaps_sha256':gap_hash,'decoded_physical_roi':q,'converted_physical_roi':physical_roi_motion((p/'converted-scaled-y.raw').read_bytes(),geometry)},indent=2))
    else:raise ValueError('unknown mode')
